import * as Phaser from 'phaser';
import { TILE, Team } from '../config';
import type { World } from '../world/World';

let NEXT_ID = 1;

/** Base class for everything that lives on the battlefield. */
export abstract class Entity {
  readonly id: number = NEXT_ID++;
  world: World;
  team: Team;
  x = 0;
  y = 0;
  hp = 1;
  maxHp = 1;
  alive = true;
  selected = false;
  sprite!: Phaser.GameObjects.Image;
  radius = 12;
  abstract readonly kind: 'unit' | 'building';

  constructor(world: World, team: Team) {
    this.world = world;
    this.team = team;
  }

  get tileX(): number { return Math.floor(this.x / TILE); }
  get tileY(): number { return Math.floor(this.y / TILE); }

  /** flat damage reduction; units override via the stat pipeline */
  armorNow(): number { return 0; }

  takeDamage(amount: number, by?: Entity | null): void {
    if (!this.alive) return;
    this.hp -= amount;
    this.sprite.setTintFill(0xffffff);
    this.world.scene.time.delayedCall(70, () => {
      if (this.sprite && this.sprite.scene) this.sprite.clearTint();
    });
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      this.world.onEntityDeath(this, by ?? null);
    }
  }
}