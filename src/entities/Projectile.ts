import * as Phaser from 'phaser';
import { Entity } from './Entity';
import type { World } from '../world/World';
import { Team } from '../config';
import { teamShot } from '../art/palette';

/** Homing projectile fired by archers and watchtowers. */
export class Projectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
  target: Entity;
  damage: number;
  team: Team;
  source: Entity | null;
  sprite: Phaser.GameObjects.Image;
  dead = false;
  life = 4;

  constructor(world: World, x: number, y: number, target: Entity, damage: number, team: Team, source: Entity | null) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.team = team;
    this.source = source;
    this.tx = target.x;
    this.ty = target.y;
    const isSiege = source !== null && 'def' in source &&
      (source as { def?: { tags?: string[] } }).def?.tags?.includes('siege');
    this.sprite = world.scene.add.image(x, y, 'proj')
      .setTint(teamShot(team))
      .setScale(isSiege ? 1.5 : 1)
      .setRotation(Math.atan2(target.y - y, target.x - x))
      .setDepth(9000);
  }

  update(dt: number, world: World): void {
    if (this.dead) return;
    this.life -= dt;
    if (this.life <= 0) { this.destroy(world); return; }

    if (this.target.alive) {
      this.tx = this.target.x;
      this.ty = this.target.y;
    }
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    const d = Math.hypot(dx, dy);
    const step = 340 * dt;
    if (d <= step + 6) {
      if (this.target.alive) {
        const isSiege = this.source !== null && 'def' in this.source &&
          (this.source as { def?: { tags?: string[] } }).def?.tags?.includes('siege');
        const raw = isSiege && this.target.kind === 'building' ? this.damage * 2 : this.damage;
        this.target.takeDamage(Math.max(1, raw - this.target.armorNow()), this.source);
      }
      world.host.spark(this.tx, this.ty, teamShot(this.team));
      this.destroy(world);
      return;
    }
    this.x += (dx / d) * step;
    this.y += (dy / d) * step;
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
    this.sprite.setRotation(Math.atan2(dy, dx));
  }

  destroy(_world: World): void {
    this.dead = true;
    this.sprite.destroy();
  }
}