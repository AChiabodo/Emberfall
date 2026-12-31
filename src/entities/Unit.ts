import * as Phaser from 'phaser';
import { Entity } from './Entity';
import type { World } from '../world/World';
import { TILE, Tile, Team, HARVEST_TIME, CARRY_AMOUNT, WOOD_HARVEST_TIME, CARRY_WOOD } from '../config';
import { unitDef, rankOf, unitStats, sightPx, type UnitDef, type UnitStats, type TempBuff } from '../data';
import { sfx } from '../utils/audio';
import { findPath, pathToPixels } from '../world/Pathfinding';

export type UnitState = 'idle' | 'move' | 'attackmove' | 'attack' | 'harvest';
export type HarvestPhase = 'idle' | 'toMine' | 'mining' | 'toDrop';

export class Unit extends Entity {
  readonly kind = 'unit' as const;
  typeId: string;
  def: UnitDef;
  xp = 0;
  /** temporary combat buff (e.g. Night Shroud); cleared when it expires */
  buff: TempBuff | null = null;
  abilityCooldowns: Record<string, number> = {};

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
  carryKind: 'gold' | 'wood' = 'gold';

  // timers
  cooldownTimer = 0;
  acquireTimer = 0;
  repathTimer = 0;
  /** consecutive failed mine re-paths; two in a row drop the unreachable mine */
  failedRepaths = 0;
  /** animation state (walk cycle, attack swing flash, idle breath) */
  private animTimer = 0;
  private atkAnimTimer = 0;
  private lastTexKey = '';
  private movedThisTick = false;

  constructor(world: World, typeId: string, team: Team, x: number, y: number) {
    super(world, team);
    this.typeId = typeId;
    this.def = unitDef(typeId);
    const st = this.statsNow();
    this.maxHp = st.maxHp;
    this.hp = st.maxHp;
    this.x = x;
    this.y = y;
    this.radius = this.def.tags.includes('hero') ? 13 : 11;
    this.sprite = world.scene.add.image(x, y, `unit_${typeId}_${team}`);
    this.sprite.setDepth(y);
    world.units.push(this);
  }

  // ---------------- stat pipeline ----------------
  get isWorker(): boolean { return this.def.tags.includes('harvest'); }

  rank() { return rankOf(this.xp); }

  statsNow(): UnitStats {
    const activeBuff = this.buff && this.world.time < this.buff.until ? this.buff : null;
    return unitStats(this.def, this.world.upgradesFor(this.team), this.rank(),
      this.world.dayNight.isNight, activeBuff);
  }

  speedNow(): number { return this.statsNow().speed; }
  damageNow(): number { return this.statsNow().damage; }
  armorNow(): number { return this.statsNow().armor; }

  /** Vision in pixels — night shrinks it unless the def grants night vision. */
  sightPx(): number { return sightPx(this.statsNow()); }

  /** re-resolve maxHp after upgrades/ranks change; heal by the gained amount */
  refreshMaxHp(): void {
    const next = this.statsNow().maxHp;
    if (next === this.maxHp) return;
    this.hp = Math.min(next, this.hp + Math.max(0, next - this.maxHp));
    this.maxHp = next;
  }

  addXp(n: number): void {
    if (this.def.tags.includes('harvest')) return; // workers never rank
    const before = this.rank()?.rank ?? 0;
    this.xp += n;
    const after = this.rank()?.rank ?? 0;
    if (after > before) {
      this.refreshMaxHp();
      if (this.team === Team.Player) {
        this.world.host.showToast(`${this.def.name} is now ${this.rank()!.name}!`);
      }
      this.world.emit('rank-up', { unit: this, rank: after });
    }
  }

  // ---------------- orders ----------------
  setPathTo(world: World, wx: number, wy: number): boolean {
    const map = world.map;
    // clear first: a failed order must never leave the unit walking its
    // previous route
    this.path = [];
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

  private clearResume(): void {
    this.resumePoint = null;
    this.resumePath = [];
  }

  orderMove(wx: number, wy: number): void {
    this.clearResume();
    this.target = null;
    this.harvestPhase = 'idle';
    this.mineTile = null;
    this.state = 'move';
    this.moveTarget = { x: wx, y: wy };
    if (!this.setPathTo(this.world, wx, wy)) {
      this.state = 'idle';
      this.moveTarget = null;
    }
  }

  orderAttackMove(wx: number, wy: number): void {
    this.clearResume();
    this.target = null;
    this.harvestPhase = 'idle';
    this.mineTile = null;
    this.state = 'attackmove';
    this.moveTarget = { x: wx, y: wy };
    if (!this.setPathTo(this.world, wx, wy)) {
      this.state = 'idle';
      this.moveTarget = null;
    }
  }

  orderAttack(target: Entity): void {
    if (!this.world.areEnemies(this.team, target.team)) return;
    this.clearResume();
    this.target = target;
    this.failedRepaths = 0;
    this.state = 'attack';
    this.path = [];
    this.harvestPhase = 'idle';
    this.mineTile = null;
    this.repathTimer = 0;
  }

  orderHarvest(tx: number, ty: number): void {
    this.clearResume();
    const world = this.world;
    const tile = world.map.at(tx, ty);
    if (tile !== Tile.Gold && tile !== Tile.Tree) {
      this.orderMove((tx + 0.5) * TILE, (ty + 0.5) * TILE);
      return;
    }
    this.carryKind = tile === Tile.Tree ? 'wood' : 'gold';
    this.mineTile = { x: tx, y: ty };
    this.failedRepaths = 0;
    this.state = 'harvest';
    this.harvestPhase = 'toMine';
    this.target = null;
    if (!this.setPathTo(world, (tx + 0.5) * TILE, (ty + 0.5) * TILE)) {
      this.mineTile = null;
      this.state = 'idle';
      this.harvestPhase = 'idle';
    }
  }

  orderStop(): void {
    this.clearResume();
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
    this.movedThisTick = false;
    this.animTimer += dt;
    this.cooldownTimer -= dt;
    this.acquireTimer -= dt;
    this.repathTimer -= dt;
    if (this.atkAnimTimer > 0) this.atkAnimTimer -= dt;
    for (const k of Object.keys(this.abilityCooldowns)) {
      if (this.abilityCooldowns[k] > 0) this.abilityCooldowns[k] -= dt;
    }
    // autocast: support casters mend the most-wounded team mate in range when
    if (this.buff && this.world.time >= this.buff.until) this.buff = null;
    // the cooldown is ready; casting never cancels the current order. Target
    // choice and effect live behind World (one rule for manual and auto casts).
    world.autoCast(this);

    switch (this.state) {
      case 'idle': {
        if (this.isWorker) {
          if (this.carry > 0) {
            // a loaded worker with no orders heads home to deposit (rate-limited)
            if (this.repathTimer <= 0) {
              const drop = world.nearestDropoff(this);
              if (drop) {
                if (this.setPathTo(world, drop.x, drop.y) || this.nearDropoff(drop, TILE * 1.5)) {
                  this.state = 'harvest';
                  this.harvestPhase = 'toDrop';
                  this.failedRepaths = 0;
                } else {
                  this.repathTimer = 0.7;
                  this.failedRepaths++;
                }
              }
            }
          } else if (this.mineTile) {
            // self-heal: a lost/blocked path back to the mine must retry,
            // not leave the worker idle forever with a mine still assigned —
            // but rate-limited, and an unreachable mine is dropped after two
            // failed attempts instead of burning A* every frame
            if (this.repathTimer <= 0) {
              this.state = 'harvest';
              this.harvestPhase = 'toMine';
              if (!this.setPathTo(world, (this.mineTile.x + 0.5) * TILE,
                (this.mineTile.y + 0.5) * TILE)) {
                this.state = 'idle';
                this.harvestPhase = 'idle';
                this.repathTimer = 0.5;
                this.failedRepaths++;
                if (this.failedRepaths >= 2) this.mineTile = null;
              } else {
                this.failedRepaths = 0;
              }
            }
          }
        } else if (!this.def.tags.includes('support') && this.acquireTimer <= 0) {
          // support casters never chase: their job is mending the line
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
        if (!this.def.tags.includes('support') && this.acquireTimer <= 0) {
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
        const st = this.statsNow();
        const dist = Phaser.Math.Distance.Between(this.x, this.y, t.x, t.y);
        if (dist <= st.range + t.radius) {
          this.path = [];
          this.sprite.setFlipX(t.x < this.x);
          if (this.cooldownTimer <= 0) {
            this.cooldownTimer = st.cooldown;
            this.atkAnimTimer = 0.24;
            const dmg = st.damage;
            if (dmg <= 0) break; // healers strike only through abilities
            if (this.def.tags.includes('ranged') || st.range > 48) {
              world.spawnProjectile(this.x, this.y, t, dmg, this.team, this);
            } else {
              const raw = this.def.tags.includes('siege') && t.kind === 'building' ? dmg * 2 : dmg;
              t.takeDamage(Math.max(1, raw - t.armorNow()), this);
              world.host.spark(t.x, t.y);
              sfx.hit();
            }
          }
        } else {
          if (this.repathTimer <= 0) {
            this.repathTimer = 0.5;
            if (!this.setPathTo(world, t.x, t.y)) {
              this.failedRepaths++;
              if (this.failedRepaths >= 3) {
                this.orderStop();
                break;
              }
            } else {
              this.failedRepaths = 0;
            }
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
    this.updateAnim();
  }

  /** Drive idle/walk1/walk2/atk sprite frames cleanly; gait cadence scales with unit speed. */
  private updateAnim(): void {
    const base = `unit_${this.typeId}_${this.team}`;
    let key = base;
    let rot = 0;
    if (this.atkAnimTimer > 0) {
      key = `${base}_atk`;
      rot = this.sprite.flipX ? -0.06 : 0.06;
    } else if (this.state === 'harvest' && this.harvestPhase === 'mining') {
      const swing = Math.floor(this.animTimer * 4.5) % 2 === 0;
      key = swing ? `${base}_atk` : base;
      rot = swing ? (this.sprite.flipX ? -0.07 : 0.07) : 0;
    } else if (this.movedThisTick) {
      // Match stride frequency to actual speed so fast NightShades dart and Catapults lumber
      const freq = Math.max(4.5, Math.min(11, this.speedNow() / 9.5));
      const idx = Math.floor(this.animTimer * freq) % 2;
      key = idx === 0 ? `${base}_w1` : `${base}_w2`;
      rot = (idx === 0 ? -0.035 : 0.035) * (this.sprite.flipX ? -1 : 1);
    }
    if (key !== this.lastTexKey) {
      this.lastTexKey = key;
      this.sprite.setTexture(key);
    }
    this.sprite.setRotation(rot);
    if (!this.movedThisTick && this.atkAnimTimer <= 0 && this.harvestPhase !== 'mining') {
      const bob = Math.sin(this.animTimer * 3.1 + this.id * 1.7) * 0.025;
      this.sprite.setScale(1 - bob * 0.5, 1 + bob);
    } else {
      this.sprite.setScale(1, 1);
    }
  }

  /**
   * Smooth waypoint follower: consumes remaining movement budget continuously
   * around corners instead of snapping/teleporting to waypoints from 12px away.
   */
  private followPath(dt: number): boolean {
    if (this.path.length === 0) return false;
    let remain = this.speedNow() * dt;
    while (remain > 0 && this.path.length > 0) {
      const wp = this.path[0];
      const dx = wp.x - this.x;
      const dy = wp.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d <= 0.001) {
        this.path.shift();
        continue;
      }
      if (Math.abs(dx) > 0.25) this.sprite.setFlipX(dx < 0);
      if (d <= remain) {
        this.x = wp.x;
        this.y = wp.y;
        remain -= d;
        this.path.shift();
        this.movedThisTick = true;
      } else {
        this.x += (dx / d) * remain;
        this.y += (dy / d) * remain;
        this.movedThisTick = true;
        // Consume final waypoint softly only once genuinely close (4px), never teleport
        if (this.path.length === 1 && d - remain <= 4) this.path.shift();
        remain = 0;
      }
    }
    return this.path.length > 0;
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
        // Distance-first arrival: trees are impassable so ALL 8 adjacent tiles
        // (including diagonals at sqrt(2)*TILE ≈ 45.2px) must comfortably reach.
        const adjTree = this.carryKind === 'wood' &&
          Math.abs(this.tileX - this.mineTile.x) <= 1 &&
          Math.abs(this.tileY - this.mineTile.y) <= 1;
        const reach = this.carryKind === 'wood' ? TILE * 1.65 : TILE * 1.05;
        if (adjTree || Phaser.Math.Distance.Between(this.x, this.y, mx, my) <= reach) {
          this.path.length = 0;
          this.harvestPhase = 'mining';
          this.harvestTimer = 0;
          this.failedRepaths = 0;
          this.sprite.setFlipX(mx < this.x);
          break;
        }
        if (this.path.length === 0) {
          const ok = this.setPathTo(world, mx, my);
          if (!ok) {
            this.failedRepaths++;
            if (this.failedRepaths >= 3) {
              this.state = 'idle';
              this.harvestPhase = 'idle';
              this.mineTile = null;
            }
          } else {
            this.failedRepaths = 0;
          }
        } else {
          this.followPath(dt);
        }
        break;
      }

      case 'mining': {
        this.harvestTimer += dt;
        const need = this.carryKind === 'wood' ? WOOD_HARVEST_TIME : HARVEST_TIME;
        if (this.harvestTimer >= need) {
          this.carry = this.carryKind === 'wood' ? CARRY_WOOD : CARRY_AMOUNT;
          this.harvestPhase = 'toDrop';
          const drop = world.nearestDropoff(this);
          if (drop) {
            this.setPathTo(world, drop.x, drop.y);
            if (this.path.length === 0 && !this.nearDropoff(drop, TILE * 1.5)) {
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
        // Walk tightly up to the Keep's wall (<= 0.65 tile), with a crowd fallback
        // (<= 1.4 tile) only when the path is already exhausted.
        const close = this.nearDropoff(drop, TILE * 0.65);
        const crowdDone = this.path.length === 0 && this.nearDropoff(drop, TILE * 1.4);
        if (close || crowdDone) {
          this.path.length = 0;
          world.deposit(this);
          this.carry = 0;
          if (this.mineTile) {
            this.harvestPhase = 'toMine';
            this.failedRepaths = 0;
            this.setPathTo(world, (this.mineTile.x + 0.5) * TILE, (this.mineTile.y + 0.5) * TILE);
          } else {
            this.state = 'idle';
            this.harvestPhase = 'idle';
          }
          break;
        }
        if (this.path.length === 0) {
          if (this.repathTimer <= 0) {
            if (!this.setPathTo(world, drop.x, drop.y)) {
              this.repathTimer = 0.7;
              this.failedRepaths++;
              if (this.failedRepaths >= 3) {
                this.state = 'idle';
                this.harvestPhase = 'idle';
              }
            } else {
              this.failedRepaths = 0;
            }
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

  private nearDropoff(drop: { x: number; y: number; def: { size: number } }, margin: number): boolean {
    const half = (drop.def.size * TILE) / 2;
    const dx = Math.max(Math.abs(this.x - drop.x) - half, 0);
    const dy = Math.max(Math.abs(this.y - drop.y) - half, 0);
    return Math.hypot(dx, dy) <= margin;
  }
}