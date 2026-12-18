import * as Phaser from 'phaser';
import { Entity } from './Entity';
import type { World } from '../world/World';
import {
  TILE, Tile, UNIT_DEFS, Team, UnitType, UnitDef,
  NIGHT_SIGHT_MULT, NIGHT_DAMAGE_MULT, NIGHT_SPEED_MULT,
  HARVEST_TIME, CARRY_AMOUNT
} from '../config';
import { sfx } from '../utils/audio';
import { findPath, pathToPixels } from '../world/Pathfinding';

export type UnitState = 'idle' | 'move' | 'attackmove' | 'attack' | 'harvest';
export type HarvestPhase = 'idle' | 'toMine' | 'mining' | 'toDrop';

export class Unit extends Entity {
  readonly kind = 'unit' as const;
  type: UnitType;
  def: UnitDef;

  state: UnitState = 'idle';
  path: { x: number; y: number }[] = [];
  target: Entity | null = null;
  moveTarget: { x: number; y: number } | null = null;

  // attack-move resume data
  resumePath: { x: number; y: number }[] = [];
  resumePoint: { x: number; y: number } | null = null;

  // harvest data
  mineTile: { x: number; y: number } | null = null;
  harvestPhase: HarvestPhase = 'idle';
  harvestTimer = 0;
  carry = 0;

  // timers
  cooldownTimer = 0;
  acquireTimer = 0;
  repathTimer = 0;
  novaCooldown = 0;

  constructor(world: World, type: UnitType, team: Team, x: number, y: number) {
    super(world, team);
    this.type = type;
    this.def = UNIT_DEFS[type];
    this.maxHp = this.def.hp;
    this.hp = this.def.hp;
    this.x = x;
    this.y = y;
    this.radius = type === UnitType.Hero ? 13 : 11;
    this.sprite = world.scene.add.image(x, y, `unit_${type}_${team}`);
    this.sprite.setDepth(y);
    world.units.push(this);
  }

  // ---------------- modifiers ----------------
  speedNow(): number {
    return this.def.speed * (this.def.nightShade && this.world.dayNight.isNight ? NIGHT_SPEED_MULT : 1);
  }

  damageNow(): number {
    return this.def.damage * (this.def.nightShade && this.world.dayNight.isNight ? NIGHT_DAMAGE_MULT : 1);
  }

  /** Vision in pixels — night shrinks it unless you're a NightShade. */
  sightPx(): number {
    const night = this.world.dayNight.isNight;
    const mult = this.def.nightShade || !night ? 1 : NIGHT_SIGHT_MULT;
    return this.def.sight * TILE * mult;
  }

  // ---------------- orders ----------------
  setPathTo(world: World, wx: number, wy: number): boolean {
    const map = world.map;
    let tx = Math.floor(wx / TILE);
    let ty = Math.floor(wy / TILE);
    if (!map.canWalk(tx, ty)) {
      const alt = map.nearestWalkable(tx, ty, 3);
      if (!alt) return false;
      tx = alt.x;
      ty = alt.y;
    }
    const path = findPath(map, this.tileX, this.tileY, tx, ty);
    if (!path) return false;
    this.path = pathToPixels(path);
    return true;
  }

  orderMove(wx: number, wy: number): void {
    this.target = null;
    this.harvestPhase = 'idle';
    this.mineTile = null;
    this.state = 'move';
    this.moveTarget = { x: wx, y: wy };
    this.setPathTo(this.world, wx, wy);
  }

  orderAttackMove(wx: number, wy: number): void {
    this.target = null;
    this.harvestPhase = 'idle';
    this.mineTile = null;
    this.state = 'attackmove';
    this.moveTarget = { x: wx, y: wy };
    this.setPathTo(this.world, wx, wy);
  }

  orderAttack(target: Entity): void {
    this.target = target;
    this.state = 'attack';
    this.path = [];
    this.harvestPhase = 'idle';
    this.mineTile = null;
    this.repathTimer = 0;
  }

  orderHarvest(tx: number, ty: number): void {
    const world = this.world;
    if (world.map.at(tx, ty) !== Tile.Gold) {
      this.orderMove((tx + 0.5) * TILE, (ty + 0.5) * TILE);
      return;
    }
    this.mineTile = { x: tx, y: ty };
    this.state = 'harvest';
    this.harvestPhase = 'toMine';
    this.target = null;
    this.setPathTo(world, (tx + 0.5) * TILE, (ty + 0.5) * TILE);
  }

  orderStop(): void {
    this.state = 'idle';
    this.path = [];
    this.target = null;
    this.moveTarget = null;
    this.harvestPhase = 'idle';
    this.mineTile = null;
  }

  // ---------------- per-frame ----------------
  update(dt: number): void {
    if (!this.alive) return;
    const world = this.world;
    this.cooldownTimer -= dt;
    this.acquireTimer -= dt;
    this.repathTimer -= dt;
    if (this.novaCooldown > 0) this.novaCooldown -= dt;

    switch (this.state) {
      case 'idle': {
        if (this.def.harvest) {
          if (this.carry > 0) {
            // a loaded worker with no orders heads home to deposit
            const drop = world.nearestDropoff(this);
            if (drop) {
              this.state = 'harvest';
              this.harvestPhase = 'toDrop';
              this.setPathTo(world, drop.x, drop.y);
            }
          } else if (this.mineTile) {
            // self-heal: a lost/blocked path back to the mine must retry,
            // not leave the worker idle forever with a mine still assigned
            this.state = 'harvest';
            this.harvestPhase = 'toMine';
            if (!this.setPathTo(world, (this.mineTile.x + 0.5) * TILE,
              (this.mineTile.y + 0.5) * TILE)) {
              this.state = 'idle';
              this.harvestPhase = 'idle';
            }
          }
        } else if (!this.def.harvest && this.acquireTimer <= 0) {
          this.acquireTimer = 0.4;
          const t = world.acquireTarget(this);
          if (t) {
            this.target = t;
            this.state = 'attack';
          }
        }
        break;
      }

      case 'move': {
        if (!this.followPath(dt)) this.state = 'idle';
        break;
      }

      case 'attackmove': {
        if (this.acquireTimer <= 0) {
          this.acquireTimer = 0.35;
          const t = world.acquireTarget(this, 1.3);
          if (t) {
            this.resumePath = this.path.slice();
            this.resumePoint = this.moveTarget;
            this.target = t;
            this.state = 'attack';
            break;
          }
        }
        if (!this.followPath(dt)) {
          this.state = 'idle';
          this.moveTarget = null;
        }
        break;
      }

      case 'attack': {
        const t = this.target;
        if (!t || !t.alive) {
          this.target = null;
          if (this.resumePoint) {
            this.state = 'attackmove';
            this.path = this.resumePath;
            this.moveTarget = this.resumePoint;
            this.resumePoint = null;
          } else {
            this.state = 'idle';
          }
          break;
        }
        const dist = Phaser.Math.Distance.Between(this.x, this.y, t.x, t.y);
        if (dist <= this.def.range + t.radius) {
          this.path = [];
          this.sprite.setFlipX(t.x < this.x);
          if (this.cooldownTimer <= 0) {
            this.cooldownTimer = this.def.cooldown;
            const dmg = this.damageNow();
            if (this.def.melee) {
              t.takeDamage(dmg);
              world.host.spark(t.x, t.y);
              sfx.hit();
            } else {
              world.spawnProjectile(this.x, this.y, t, dmg, this.team, this);
            }
          }
        } else {
          if (this.repathTimer <= 0 || this.path.length === 0) {
            this.repathTimer = 0.5;
            this.setPathTo(world, t.x, t.y);
          }
          this.followPath(dt);
        }
        break;
      }

      case 'harvest': {
        this.updateHarvest(dt);
        break;
      }
    }
  }

  private followPath(dt: number): boolean {
    if (this.path.length === 0) return false;
    const wp = this.path[0];
    const dx = wp.x - this.x;
    const dy = wp.y - this.y;
    const d = Math.hypot(dx, dy);
    const step = this.speedNow() * dt;
    // forgiving consumption: in crowds the separation push can exceed the move
    // step, so consume a waypoint within a small radius instead of requiring
    // exact arrival (else units deadlock orbiting their goal)
    const reach = this.path.length === 1 ? Math.max(step, 10) : Math.max(step, 4);
    if (d <= reach) {
      this.x = wp.x;
      this.y = wp.y;
      this.path.shift();
      return this.path.length > 0;
    }
    this.x += (dx / d) * step;
    this.y += (dy / d) * step;
    this.sprite.setFlipX(dx < 0);
    return true;
  }

  private updateHarvest(dt: number): void {
    const world = this.world;
    switch (this.harvestPhase) {
      case 'toMine': {
        if (!this.mineTile) {
          this.state = 'idle';
          this.harvestPhase = 'idle';
          break;
        }
        const mx = (this.mineTile.x + 0.5) * TILE;
        const my = (this.mineTile.y + 0.5) * TILE;
        // distance-first arrival: in a crowd the separation push exceeds the
        // move step, so the last waypoint may never be consumed — do not gate
        // on path exhaustion
        if (Phaser.Math.Distance.Between(this.x, this.y, mx, my) <= TILE) {
          this.path.length = 0;
          this.harvestPhase = 'mining';
          this.harvestTimer = 0;
          break;
        }
        if (this.path.length === 0) {
          this.setPathTo(world, mx, my);
          if (this.path.length === 0) {
            this.state = 'idle';
            this.harvestPhase = 'idle';
          }
        } else {
          this.followPath(dt);
        }
        break;
      }

      case 'mining': {
        this.harvestTimer += dt;
        if (this.harvestTimer >= HARVEST_TIME) {
          this.carry = CARRY_AMOUNT;
          this.harvestPhase = 'toDrop';
          const drop = world.nearestDropoff(this);
          if (drop) {
            this.setPathTo(world, drop.x, drop.y);
            if (this.path.length === 0) {
              // drop-off unreachable right now — wait here
              this.state = 'idle';
              this.harvestPhase = 'idle';
            }
          } else {
            this.state = 'idle';
            this.harvestPhase = 'idle';
          }
        }
        break;
      }

      case 'toDrop': {
        const drop = world.nearestDropoff(this);
        if (!drop) {
          this.state = 'idle';
          this.harvestPhase = 'idle';
          break;
        }
        // measure to the building's footprint edge, not its center —
        // a 3x3 keep's nearest walkable tile is ~90px from center
        const half = drop.def.size * TILE / 2;
        const dx = Math.max(Math.abs(this.x - drop.x) - half, 0);
        const dy = Math.max(Math.abs(this.y - drop.y) - half, 0);
        if (Math.hypot(dx, dy) <= TILE * 1.5) {
          this.path.length = 0;
          world.deposit(this);
          this.carry = 0;
          if (this.mineTile) {
            this.harvestPhase = 'toMine';
            this.setPathTo(world, (this.mineTile.x + 0.5) * TILE, (this.mineTile.y + 0.5) * TILE);
          } else {
            this.state = 'idle';
            this.harvestPhase = 'idle';
          }
          break;
        }
        if (this.path.length === 0) {
          this.setPathTo(world, drop.x, drop.y);
          if (this.path.length === 0) {
            this.state = 'idle';
            this.harvestPhase = 'idle';
          }
        } else {
          this.followPath(dt);
        }
        break;
      }

      case 'idle':
        this.state = 'idle';
        break;
    }
  }
}