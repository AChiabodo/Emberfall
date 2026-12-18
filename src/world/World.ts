import * as Phaser from 'phaser';
import { TileMap } from './TileMap';
import { Fog } from './Fog';
import { DayNight } from './DayNight';
import { Unit } from '../entities/Unit';
import { Building } from '../entities/Building';
import { Projectile } from '../entities/Projectile';
import { Entity } from '../entities/Entity';
import {
  TILE, WORLD_W, WORLD_H, SPAWNS, Team, Tile,
  UnitType, BuildingType, UNIT_DEFS, BUILDING_DEFS,
  START_GOLD, MOON_CAP, QUEUE_LIMIT,
  NOVA_DAMAGE, NOVA_RADIUS, NOVA_COOLDOWN
} from '../config';
import { sfx } from '../utils/audio';
import { buildTerrainTexture } from '../textures';

/** The scene implements this so the simulation can poke the presentation layer. */
export interface WorldHost {
  spark(x: number, y: number, tint?: number): void;
  showToast(msg: string): void;
  notifyAttack(): void;
}

export class World {
  readonly scene: Phaser.Scene;
  readonly host: WorldHost;
  readonly map: TileMap;
  readonly fog: Fog;
  readonly dayNight: DayNight;

  time = 0;
  units: Unit[] = [];
  buildings: Building[] = [];
  projectiles: Projectile[] = [];
  gold: [number, number] = [START_GOLD, START_GOLD];
  moon: [number, number] = [0, 0];
  winner: Team | null = null;
  fogDirty = true;
  playerKeep: Building | null = null;
  enemyKeep: Building | null = null;

  private fogTimer = 0;
  private victoryTimer = 0;
  private wasNight = false;

  constructor(scene: Phaser.Scene, host: WorldHost, seed: number, skipSpawn = false) {
    this.scene = scene;
    this.host = host;
    this.map = new TileMap();
    this.fog = new Fog();
    this.dayNight = new DayNight();
    this.map.generate(seed);
    buildTerrainTexture(scene, this.map);
    if (!skipSpawn) {
      this.spawnTeam(Team.Player);
      this.spawnTeam(Team.Enemy);
      this.updateFog();
    }
  }

  // ----------------------------------------------------------
  // Setup
  // ----------------------------------------------------------
  private spawnTeam(team: Team): void {
    const s = SPAWNS[team];
    const keep = new Building(this, BuildingType.Keep, team, s.x - 1, s.y - 1, true);
    if (team === Team.Player) this.playerKeep = keep;
    else this.enemyKeep = keep;

    const offsets = [[2, 0], [-2, 1], [0, 2]] as const;
    for (const [dx, dy] of offsets) {
      this.createUnit(UnitType.Worker, team, (s.x + dx + 0.5) * TILE, (s.y + dy + 0.5) * TILE);
    }
  }

  createUnit(type: UnitType, team: Team, x: number, y: number): Unit {
    return new Unit(this, type, team, x, y);
  }

  // ----------------------------------------------------------
  // Main simulation step
  // ----------------------------------------------------------
  update(dt: number): void {
    this.time += dt;
    this.dayNight.update(dt);

    const night = this.dayNight.isNight;
    if (night !== this.wasNight) {
      this.wasNight = night;
      if (night) {
        this.host.showToast('Night falls — moonstone flows from your Keeps. Vision shrinks in the dark.');
        sfx.night();
      } else {
        this.host.showToast('Dawn breaks — the moonstone sleeps.');
        sfx.dawn();
      }
    }

    for (const u of this.units) if (u.alive) u.update(dt);
    for (const b of this.buildings) if (b.alive) b.update(dt);
    for (const p of this.projectiles) if (!p.dead) p.update(dt, this);
    this.projectiles = this.projectiles.filter(p => !p.dead);

    this.separateUnits();
    this.clampUnits();
    this.syncSprites();

    this.fogTimer -= dt;
    if (this.fogTimer <= 0) {
      this.fogTimer = 0.35;
      this.updateFog();
    }

    this.victoryTimer -= dt;
    if (this.victoryTimer <= 0) {
      this.victoryTimer = 1;
      this.checkVictory();
    }

    this.units = this.units.filter(u => u.alive);
    this.buildings = this.buildings.filter(b => b.alive);
  }

  private separateUnits(): void {
    const us = this.units;
    for (let i = 0; i < us.length; i++) {
      const a = us[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < us.length; j++) {
        const b = us[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minD = (a.radius + b.radius) * 0.9;
        const d2 = dx * dx + dy * dy;
        if (d2 > minD * minD || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (minD - d) / 2;
        const nx = dx / d, ny = dy / d;
        const nax = a.x - nx * push, nay = a.y - ny * push;
        const nbx = b.x + nx * push, nby = b.y + ny * push;
        if (this.map.canWalkPixel(nax, nay)) { a.x = nax; a.y = nay; }
        if (this.map.canWalkPixel(nbx, nby)) { b.x = nbx; b.y = nby; }
      }
    }
  }

  private clampUnits(): void {
    for (const u of this.units) {
      if (!u.alive) continue;
      u.x = Phaser.Math.Clamp(u.x, 10, WORLD_W - 10);
      u.y = Phaser.Math.Clamp(u.y, 10, WORLD_H - 10);
    }
  }

  private syncSprites(): void {
    for (const u of this.units) {
      if (!u.alive) continue;
      u.sprite.setPosition(u.x, u.y);
      u.sprite.setDepth(u.y);
    }
    for (const b of this.buildings) {
      if (!b.alive) continue;
      b.sprite.setPosition(b.x, b.y);
      b.sprite.setDepth(b.y);
    }
  }

  private updateFog(): void {
    this.fog.resetVisible();
    for (const b of this.buildings) {
      if (!b.alive || b.team !== Team.Player) continue;
      const r = b.def.sight * (b.underConstruction ? 0.6 : 1);
      this.fog.stamp(b.tileX, b.tileY, r);
    }
    for (const u of this.units) {
      if (!u.alive || u.team !== Team.Player) continue;
      this.fog.stamp(u.tileX, u.tileY, u.sightPx() / TILE);
    }
    this.fogDirty = true;
  }

  private checkVictory(): void {
    if (this.winner !== null) return;
    for (const team of [Team.Player, Team.Enemy] as Team[]) {
      const hasBuilding = this.buildings.some(b => b.alive && b.team === team);
      const hasWorker = this.units.some(u => u.alive && u.team === team && u.def.harvest);
      if (!hasBuilding && !hasWorker) {
        this.winner = team === Team.Player ? Team.Enemy : Team.Player;
        break;
      }
    }
  }

  // ----------------------------------------------------------
  // Queries
  // ----------------------------------------------------------
  unitsOf(team: Team): Unit[] { return this.units.filter(u => u.alive && u.team === team); }
  buildingsOf(team: Team): Building[] { return this.buildings.filter(b => b.alive && b.team === team); }
  countUnits(team: Team, type: UnitType): number {
    return this.units.filter(u => u.alive && u.team === team && u.type === type).length;
  }

  nearestDropoff(u: Unit): Building | null {
    let best: Building | null = null;
    let bd = Infinity;
    for (const b of this.buildings) {
      if (!b.alive || b.team !== u.team || !b.def.dropoff || b.underConstruction) continue;
      const d = Phaser.Math.Distance.Between(u.x, u.y, b.x, b.y);
      if (d < bd) { bd = d; best = b; }
    }
    if (!best) {
      // emergency drop-off: after a Keep loss any completed own building
      // accepts deposits, otherwise loaded workers strand forever
      let bd2 = Infinity;
      for (const b of this.buildings) {
        if (!b.alive || b.team !== u.team || b.underConstruction) continue;
        const d = Phaser.Math.Distance.Between(u.x, u.y, b.x, b.y);
        if (d < bd2) { bd2 = d; best = b; }
      }
    }
    return best;
  }

  nearestGoldMine(u: Unit): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    for (const g of this.map.goldTiles) {
      const d = Phaser.Math.Distance.Between(u.x, u.y, (g.x + 0.5) * TILE, (g.y + 0.5) * TILE);
      if (d < bd) { bd = d; best = g; }
    }
    return best;
  }

  /** Nearest enemy of `u` within vision. Player units only see fog-visible enemies. */
  acquireTarget(u: Unit, mult = 1): Entity | null {
    const range = u.sightPx() * mult;
    let best: Entity | null = null;
    let bd = range;
    for (const e of this.units) {
      if (!e.alive || e.team === u.team) continue;
      if (u.team === Team.Player && !this.fog.isVisiblePixel(e.x, e.y)) continue;
      const d = Phaser.Math.Distance.Between(u.x, u.y, e.x, e.y);
      if (d <= bd) { bd = d; best = e; }
    }
    for (const b of this.buildings) {
      if (!b.alive || b.team === u.team) continue;
      if (u.team === Team.Player && !this.fog.isExplored(b.tileX, b.tileY)) continue;
      const d = Phaser.Math.Distance.Between(u.x, u.y, b.x, b.y) - b.radius;
      if (d <= bd) { bd = d; best = b; }
    }
    return best;
  }

  acquireTargetForBuilding(b: Building): Entity | null {
    if (!b.def.attack) return null;
    const range = b.def.attack.range;
    let best: Entity | null = null;
    let bd = range;
    for (const e of this.units) {
      if (!e.alive || e.team === b.team) continue;
      if (b.team === Team.Player && !this.fog.isVisiblePixel(e.x, e.y)) continue;
      const d = Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y);
      if (d <= bd) { bd = d; best = e; }
    }
    return best;
  }

  /** Enemy entities under the cursor (for right-click attack orders). */
  visibleEnemiesAt(wx: number, wy: number): Entity[] {
    const list: Entity[] = [];
    for (const u of this.units) {
      if (u.alive && u.team === Team.Enemy &&
        Phaser.Math.Distance.Between(wx, wy, u.x, u.y) < 26) {
        list.push(u);
      }
    }
    for (const b of this.buildings) {
      if (b.alive && b.team === Team.Enemy &&
        wx >= b.tx * TILE && wx < (b.tx + b.def.size) * TILE &&
        wy >= b.ty * TILE && wy < (b.ty + b.def.size) * TILE) {
        list.push(b);
      }
    }
    return list;
  }

  // ----------------------------------------------------------
  // Commands (player input & AI both use these)
  // ----------------------------------------------------------
  commandMove(units: Unit[], wx: number, wy: number): void {
    units.forEach((u, i) => {
      if (!u.alive) return;
      const angle = i * 2.39996; // golden angle spread
      const r = 24 * Math.sqrt(i);
      const px = Phaser.Math.Clamp(wx + Math.cos(angle) * r, 16, WORLD_W - 16);
      const py = Phaser.Math.Clamp(wy + Math.sin(angle) * r, 16, WORLD_H - 16);
      u.orderMove(px, py);
    });
  }

  commandAttackMove(units: Unit[], wx: number, wy: number): void {
    units.forEach((u, i) => {
      if (!u.alive) return;
      const angle = i * 2.39996;
      const r = 24 * Math.sqrt(i);
      const px = Phaser.Math.Clamp(wx + Math.cos(angle) * r, 16, WORLD_W - 16);
      const py = Phaser.Math.Clamp(wy + Math.sin(angle) * r, 16, WORLD_H - 16);
      u.orderAttackMove(px, py);
    });
  }

  commandAttack(units: Unit[], target: Entity): void {
    for (const u of units) {
      if (u.alive) u.orderAttack(target);
    }
  }

  commandHarvest(workers: Unit[], tx: number, ty: number): void {
    for (const w of workers) {
      if (!w.alive || !w.def.harvest) continue;
      w.orderHarvest(tx, ty);
    }
  }

  commandStop(units: Unit[]): void {
    for (const u of units) {
      if (u.alive) u.orderStop();
    }
  }

  // ----------------------------------------------------------
  // Economy & production
  // ----------------------------------------------------------
  deposit(u: Unit): void {
    this.gold[u.team] += u.carry;
    sfx.coin();
  }

  addMoon(team: Team, n: number): void {
    this.moon[team] = Math.min(MOON_CAP, this.moon[team] + n);
  }

  /** Returns an error message, or null on success. */
  queueUnit(b: Building, type: UnitType): string | null {
    if (!b.alive) return 'That building has fallen';
    if (b.underConstruction) return 'The building is still under construction';
    if (!b.def.trains.includes(type)) return 'Cannot train here';
    if (b.queue.length >= QUEUE_LIMIT) return 'The queue is full';
    if (type === UnitType.NightShade && !this.dayNight.isNight) {
      return 'Nightshades can only be recruited at night';
    }
    if (type === UnitType.Hero && this.countUnits(b.team, UnitType.Hero) > 0) {
      return 'Your Warden has already answered the call';
    }
    const def = UNIT_DEFS[type];
    if (this.gold[b.team] < def.costGold) return 'Not enough gold';
    if (this.moon[b.team] < def.costMoon) return 'Not enough moonstone';
    this.gold[b.team] -= def.costGold;
    this.moon[b.team] -= def.costMoon;
    b.queue.push(type);
    return null;
  }

  canPlace(type: BuildingType, tx: number, ty: number): boolean {
    const size = BUILDING_DEFS[type].size;
    for (let y = ty; y < ty + size; y++) {
      for (let x = tx; x < tx + size; x++) {
        if (!this.map.inBounds(x, y)) return false;
        const t = this.map.at(x, y);
        if (t !== Tile.Grass && t !== Tile.Dirt) return false;
        if (this.map.occupancy[this.map.idx(x, y)] !== -1) return false;
      }
    }
    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.tileX >= tx && u.tileX < tx + size && u.tileY >= ty && u.tileY < ty + size) {
        return false;
      }
    }
    return true;
  }

  /** Returns the new Building, or an error message. */
  placeBuilding(type: BuildingType, tx: number, ty: number, team: Team): Building | string {
    if (!this.canPlace(type, tx, ty)) return 'Invalid location';
    const def = BUILDING_DEFS[type];
    if (this.gold[team] < def.costGold) return 'Not enough gold';
    this.gold[team] -= def.costGold;
    new Building(this, type, team, tx, ty, false);
    sfx.build();
    return this.buildings[this.buildings.length - 1];
  }

  findFreeSpotNear(type: BuildingType, wx: number, wy: number): { x: number; y: number } | null {
    const size = BUILDING_DEFS[type].size;
    const cx = Math.floor(wx / TILE) - Math.floor(size / 2);
    const cy = Math.floor(wy / TILE) - Math.floor(size / 2);
    for (let r = 1; r <= 16; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (this.canPlace(type, cx + dx, cy + dy)) return { x: cx + dx, y: cy + dy };
        }
      }
    }
    return null;
  }

  spawnUnitFrom(b: Building, type: UnitType): Unit {
    const size = b.def.size;
    for (let r = 1; r <= 4; r++) {
      for (let yy = b.ty - r; yy <= b.ty + size - 1 + r; yy++) {
        for (let xx = b.tx - r; xx <= b.tx + size - 1 + r; xx++) {
          const edge = xx === b.tx - r || xx === b.tx + size - 1 + r ||
            yy === b.ty - r || yy === b.ty + size - 1 + r;
          if (!edge) continue;
          if (this.map.canWalk(xx, yy)) {
            const u = this.createUnit(type, b.team, (xx + 0.5) * TILE, (yy + 0.5) * TILE);
            if (b.rally) u.orderMove(b.rally.x, b.rally.y);
            sfx.ready();
            return u;
          }
        }
      }
    }
    return this.createUnit(type, b.team, b.x, b.y);
  }

  // ----------------------------------------------------------
  // Combat helpers
  // ----------------------------------------------------------
  spawnProjectile(x: number, y: number, target: Entity, damage: number, team: Team, source: Entity | null): void {
    this.projectiles.push(new Projectile(this, x, y, target, damage, team, source));
  }

  castNova(hero: Unit, wx: number, wy: number): boolean {
    if (!hero.alive || hero.novaCooldown > 0) return false;
    hero.novaCooldown = NOVA_COOLDOWN;

    const ring = this.scene.add.image(wx, wy, 'fx_ring')
      .setTint(0x9fe8ff).setDepth(9500).setScale(0.2).setAlpha(1);
    this.scene.tweens.add({
      targets: ring,
      scale: NOVA_RADIUS / 42,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy()
    });
    this.scene.cameras.main.shake(140, 0.005);

    for (const u of this.units) {
      if (!u.alive || u.team === hero.team) continue;
      if (Phaser.Math.Distance.Between(wx, wy, u.x, u.y) <= NOVA_RADIUS) {
        u.takeDamage(NOVA_DAMAGE);
      }
    }
    sfx.boom();
    return true;
  }

  onEntityDeath(e: Entity): void {
    if (e instanceof Building) {
      this.map.release(e.tx, e.ty, e.def.size);
      if (e === this.playerKeep) this.playerKeep = null;
      if (e === this.enemyKeep) this.enemyKeep = null;
    }
    // ghost effect, then remove the real sprite
    const key = e.sprite.texture.key;
    const ghost = this.scene.add.image(e.x, e.y, key).setDepth(e.y).setAlpha(0.8);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scale: 1.25,
      duration: 260,
      onComplete: () => ghost.destroy()
    });
    e.sprite.destroy();
    this.host.spark(e.x, e.y);
    if (e instanceof Unit && e.def.hero) {
      this.host.showToast(e.team === Team.Player ? 'Your Warden has fallen!' : 'The enemy Warden has fallen!');
    }
  }
}