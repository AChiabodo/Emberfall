// ============================================================
// The enemy/allied commander: a thin orchestrator. It owns no
// strategy — it ticks single-concern layers (economy, build,
// research, production, military, abilities) over one shared
// AIContext on the difficulty's think interval. Adding a behaviour,
// difficulty or layer is a data/file addition, never an edit here.
// ============================================================
import { Team } from '../config';
import type { World } from '../world/World';
import { createContext } from './ai/context';
import type { AIConfig, AIContext } from './ai/types';
import { EconomyLayer } from './ai/layers/EconomyLayer';
import { BuildLayer } from './ai/layers/BuildLayer';
import { ResearchLayer } from './ai/layers/ResearchLayer';
import { ProductionLayer } from './ai/layers/ProductionLayer';
import { MilitaryLayer } from './ai/layers/MilitaryLayer';
import { AbilitiesLayer } from './ai/layers/AbilitiesLayer';
import type { AILayer } from './ai/types';

export class AIController {
  readonly team: Team;
  readonly ctx: AIContext;
  private readonly world: World;
  private readonly layers: AILayer[];
  private decisionTimer = 1;

  constructor(world: World, team: Team = Team.Enemy, config: AIConfig = {}) {
    this.world = world;
    this.team = team;
    this.ctx = createContext(world, team, config);
    this.layers = [
      new EconomyLayer(), new BuildLayer(), new ResearchLayer(),
      new ProductionLayer(), new MilitaryLayer(), new AbilitiesLayer()
    ];
  }

  get difficulty() { return this.ctx.difficulty; }
  get behaviour() { return this.ctx.behaviour; }
  get factionId(): string { return this.ctx.faction; }
  /** stable layer order, for eval audits */
  get layerIds(): string[] { return this.layers.map(l => l.id); }

  update(dt: number): void {
    if (this.world.winner !== null) return;
    this.decisionTimer -= dt;
    if (this.decisionTimer > 0) return;
    this.decisionTimer = this.ctx.difficulty.thinkInterval;
    this.ctx.time = this.world.time;
    for (const layer of this.layers) layer.update(this.ctx);
  }
}