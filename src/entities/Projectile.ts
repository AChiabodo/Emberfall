import * as Phaser from 'phaser';
import { Entity } from './Entity';
import type { World } from '../world/World';
import { Team } from '../config';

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
    this.sprite = world.scene.add.image(x, y, 'proj')
      .setTint(team === Team.Player ? 0x9fd4ff : 0xffb0a4)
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
        this.target.takeDamage(Math.max(1, this.damage - this.target.armorNow()), this.source);
      }
      world.host.spark(this.tx, this.ty, this.team === Team.Player ? 0x9fd4ff : 0xffb0a4);
      this.destroy(world);
      return;
    }
    this.x += (dx / d) * step;
    this.y += (dy / d) * step;
    this.sprite.setPosition(this.x, this.y);
  }

  destroy(_world: World): void {
    this.dead = true;
    this.sprite.destroy();
  }
}