import * as Phaser from 'phaser';
import { Entity } from './Entity';
import type { World } from '../world/World';
import {
  TILE, Team, BuildingType, BuildingDef, BUILDING_DEFS, UNIT_DEFS,
  CONSTRUCT_TIME, MOON_INTERVAL
} from '../config';
import type { UnitType } from '../config';

export class Building extends Entity {
  readonly kind = 'building' as const;
  type: BuildingType;
  def: BuildingDef;
  tx: number;
  ty: number;

  underConstruction = true;
  constructProgress = 0;
  buildersHere = 0;
  queue: UnitType[] = [];
  trainProgress = 0;
  rally: { x: number; y: number } | null = null;
  attackCooldown = 0;
  moonTimer = 0;

  constructor(world: World, type: BuildingType, team: Team, tx: number, ty: number, completed: boolean) {
    super(world, team);
    this.type = type;
    this.def = BUILDING_DEFS[type];
    this.tx = tx;
    this.ty = ty;
    const size = this.def.size;
    this.x = (tx + size / 2) * TILE;
    this.y = (ty + size / 2) * TILE;
    this.maxHp = this.def.hp;
    this.underConstruction = !completed;
    this.hp = completed ? this.def.hp : Math.floor(this.def.hp * 0.3);
    this.radius = size * TILE * 0.45;
    this.sprite = world.scene.add.image(this.x, this.y, `bld_${type}_${team}`);
    this.sprite.setDepth(this.y);
    world.map.claim(tx, ty, size, this.id);
    world.buildings.push(this);
  }

  takeDamage(amount: number): void {
    const wasAlive = this.alive;
    super.takeDamage(amount);
    if (wasAlive && this.alive && this.team === Team.Player) {
      this.world.host.notifyAttack();
    }
  }

  update(dt: number): void {
    if (!this.alive) return;
    const world = this.world;

    // Construction — needs at least one team worker on site; each extra
    // worker (up to three) speeds the work up
    if (this.underConstruction) {
      const reach = (this.def.size * TILE) / 2 + TILE * 1.5;
      let n = 0;
      for (const u of world.units) {
        if (u.alive && u.team === this.team && u.def.harvest &&
          Phaser.Math.Distance.Between(u.x, u.y, this.x, this.y) <= reach) n++;
      }
      this.buildersHere = n;
      if (n > 0) this.constructProgress += (dt / CONSTRUCT_TIME) * Math.min(n, 3);
      if (this.constructProgress >= 1) {
        this.underConstruction = false;
        this.hp = this.maxHp;
        if (this.team === Team.Player) {
          world.host.showToast(`${this.def.name} completed`);
        }
        if (this.type === BuildingType.Keep) {
          // a rebuilt keep must become the team's keep reference again
          if (this.team === Team.Player) {
            if (!world.playerKeep || !world.playerKeep.alive) world.playerKeep = this;
          } else if (!world.enemyKeep || !world.enemyKeep.alive) {
            world.enemyKeep = this;
          }
        }
      } else {
        this.hp = Math.max(1, Math.floor(this.maxHp * (0.3 + 0.7 * this.constructProgress)));
      }
    } else {
      this.buildersHere = 0;
    }

    // Moonstone distillation (the night economy)
    if (this.def.moonAtNight && !this.underConstruction && world.dayNight.isNight) {
      this.moonTimer += dt;
      if (this.moonTimer >= MOON_INTERVAL) {
        this.moonTimer = 0;
        world.addMoon(this.team, 1);
      }
    }

    // Watchtower auto-attack
    if (this.def.attack && !this.underConstruction) {
      this.attackCooldown -= dt;
      if (this.attackCooldown <= 0) {
        const target = world.acquireTargetForBuilding(this);
        if (target) {
          this.attackCooldown = this.def.attack.cooldown;
          world.spawnProjectile(this.x, this.y - 10, target, this.def.attack.damage, this.team, null);
        }
      }
    }

    // Training queue
    if (this.queue.length > 0 && !this.underConstruction) {
      const type = this.queue[0];
      this.trainProgress += dt * 1000;
      if (this.trainProgress >= UNIT_DEFS[type].trainTime) {
        this.trainProgress = 0;
        this.queue.shift();
        world.spawnUnitFrom(this, type);
      }
    } else {
      this.trainProgress = 0;
    }
  }
}