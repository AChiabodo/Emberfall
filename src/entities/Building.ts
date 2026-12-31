import * as Phaser from 'phaser';
import { Entity } from './Entity';
import type { World } from '../world/World';
import { TILE, Team, CONSTRUCT_TIME } from '../config';
import { unitDef, buildingDef, type BuildingDef, type UnitDef } from '../data';

export interface ResearchJob {
  id: string;        // upgrade id, or '__tier' for a building tier-up
  time: number;      // total seconds
  progress: number;  // seconds done
}

export class Building extends Entity {
  readonly kind = 'building' as const;
  typeId: string;
  def: BuildingDef;
  tx: number;
  ty: number;

  underConstruction = true;
  constructProgress = 0;
  buildersHere = 0;
  queue: string[] = [];
  trainProgress = 0;
  research: ResearchJob | null = null;
  rally: { x: number; y: number } | null = null;
  attackCooldown = 0;
  moonTimer = 0;
  refineTimer = 0;

  constructor(world: World, typeId: string, team: Team, tx: number, ty: number, completed: boolean) {
    super(world, team);
    this.typeId = typeId;
    this.def = buildingDef(typeId);
    this.tx = tx;
    this.ty = ty;
    const size = this.def.size;
    this.x = (tx + size / 2) * TILE;
    this.y = (ty + size / 2) * TILE;
    this.maxHp = this.def.hp;
    this.underConstruction = !completed;
    this.hp = completed ? this.def.hp : Math.floor(this.def.hp * 0.3);
    this.radius = size * TILE * 0.45;
    this.sprite = world.scene.add.image(this.x, this.y, `bld_${typeId}_${team}`);
    this.sprite.setDepth(this.y);
    world.map.claim(tx, ty, size, this.id);
    world.buildings.push(this);
  }

  takeDamage(amount: number, by?: Entity | null): void {
    const wasAlive = this.alive;
    super.takeDamage(amount, by);
    if (wasAlive && this.alive && this.team === Team.Player) {
      this.world.host.notifyAttack();
    }
  }

  update(dt: number): void {
    if (!this.alive) return;
    this.tickFlash(dt);
    const world = this.world;

    // Construction — needs at least one team worker on site; each extra
    // worker (up to three) speeds the work up
    if (this.underConstruction) {
      const reach = (this.def.size * TILE) / 2 + TILE * 1.5;
      let n = 0;
      for (const u of world.units) {
        if (u.alive && u.team === this.team && u.isWorker &&
          Phaser.Math.Distance.Between(u.x, u.y, this.x, this.y) <= reach) n++;
      }
      this.buildersHere = n;
      if (n > 0) {
        const prevCap = Math.max(1, Math.floor(this.maxHp * (0.3 + 0.7 * this.constructProgress)));
        this.constructProgress += (dt / CONSTRUCT_TIME) * Math.min(n, 3);
        const nextCap = Math.max(1, Math.floor(this.maxHp * (0.3 + 0.7 * Math.min(1, this.constructProgress))));
        const gain = nextCap - prevCap;
        if (gain > 0) this.hp = Math.min(this.maxHp, this.hp + gain);
      }
      if (this.constructProgress >= 1) {
        this.underConstruction = false;
        this.sprite.setAlpha(1);
        this.sprite.setScale(1, 1);
        this.sprite.setCrop();
        if (this.team === Team.Player) {
          world.host.showToast(`${this.def.name} completed`);
        }
        if (this.def.isKeep) {
          // a rebuilt keep must become the team's keep reference again
          world.keeps[this.team] = this;
          world.syncKeeps();
        }
        world.emit('building-completed', { building: this });
      } else {
        // Reveal bricks from the foundation upward with zero fractional scaling shimmer
        const vis = 0.28 + 0.72 * this.constructProgress;
        const th = this.sprite.height;
        const cropY = Math.floor(th * (1 - vis));
        this.sprite.setCrop(0, cropY, this.sprite.width, Math.max(1, th - cropY));
        this.sprite.setAlpha(0.75 + 0.25 * this.constructProgress);
        this.sprite.setScale(1, 1);
      }
    } else {
      this.buildersHere = 0;
    }

    // Moonstone distillation (the night economy), per-building rate + moon-income techs
    if (this.def.moonAtNight && !this.underConstruction && world.dayNight.isNight) {
      this.moonTimer += dt;
      if (this.moonTimer >= world.moonInterval(this.team, this.def.moonInterval)) {
        this.moonTimer = 0;
        world.addMoon(this.team, 1);
      }
    }

    // Moon Distillery: at night, transmute gold into moonstone (a second night
    // economy). A full-timer batch re-tries each frame when unaffordable, so
    // it resumes the moment the treasury allows; day-time progress is lost.
    const refine = this.def.refine;
    if (refine && !this.underConstruction && (!refine.nightOnly || world.dayNight.isNight)) {
      this.refineTimer += dt;
      if (this.refineTimer >= refine.interval) {
        if (world.distillMoon(this.team, refine.gold, refine.moon)) this.refineTimer = 0;
        else this.refineTimer = refine.interval;
      }
    } else {
      this.refineTimer = 0;
    }

    // Aura (e.g. moon well): slow mending of friendly tagged units nearby;
    // the scope rule and the hp write both live in World
    const aura = this.def.aura;
    if (aura && !this.underConstruction && (!aura.nightOnly || world.dayNight.isNight)) {
      for (const u of world.units) {
        if (!u.alive || !world.canHeal(this.team, u.team) || u.hp >= u.maxHp) continue;
        if (!aura.tags.some(tag => u.def.tags.includes(tag))) continue;
        if (Phaser.Math.Distance.Between(u.x, u.y, this.x, this.y) <= aura.radius) {
          world.healUnit(u, aura.heal * dt);
        }
      }
    }

    // Watchtower-style auto-attack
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

    // Research runs in its own slot beside the training queue
    if (this.research) {
      this.research.progress += dt;
      if (this.research.progress >= this.research.time) {
        const job = this.research;
        this.research = null;
        world.completeResearch(this, job.id);
      }
    }

    // Training queue
    if (this.queue.length > 0 && !this.underConstruction) {
      const type = this.queue[0];
      this.trainProgress += dt;
      const def: UnitDef = unitDef(type);
      if (this.trainProgress >= def.trainTime) {
        this.trainProgress = 0;
        this.queue.shift();
        world.spawnUnitFrom(this, type);
      }
    } else {
      this.trainProgress = 0;
    }
  }
}