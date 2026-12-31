import * as Phaser from 'phaser';
import { TileMap } from './TileMap';
import { Fog } from './Fog';
import { DayNight } from './DayNight';
import { Unit } from '../entities/Unit';
import { Building } from '../entities/Building';
import { Projectile } from '../entities/Projectile';
import { Entity } from '../entities/Entity';
import {
  TILE, WORLD_W, WORLD_H, SPAWNS, MAX_TEAMS, Team, Tile,
  START_GOLD, START_WOOD, MOON_CAP, MOON_INTERVAL, QUEUE_LIMIT
} from '../config';
import {
  buildingDef, unitDef, upgradeDef, abilityDef, factionDef,
  UNITS, BUILDINGS, UPGRADES,
  KILL_XP, RAZE_XP, moonInterval as intervalFor, moonIncomeOf,
  matchSetup, type UpgradeDef, type MatchSetup, type AbilityDef, type Cost
} from '../data';
import { applyAbility, hasAbilityEffect, type AbilityTarget } from '../systems/abilities';
import { sfx } from '../utils/audio';
import { buildTerrainTexture } from '../textures';

/** The scene implements this so the simulation can poke the presentation layer. */
export interface WorldHost {
  spark(x: number, y: number, tint?: number): void;
  showToast(msg: string): void;
  notifyAttack(): void;
}

/** Typed event bus: the campaign runner subscribes instead of polling. */
export interface WorldEventMap {
  'unit-spawned': { unit: Unit };
  'unit-died': { unit: Unit; by: Entity | null };
  'kill': { killer: Unit | null; victim: Entity };
  'building-placed': { building: Building };
  'building-completed': { building: Building };
  'building-razed': { building: Building; by: Entity | null };
  'deposit': { unit: Unit; amount: number; kind: 'gold' | 'wood' };
  'research-done': { team: Team; id: string };
  'night': undefined;
  'dawn': undefined;
  'select': { count: number };
  'rank-up': { unit: Unit; rank: number };
}

/** Mission rules that narrow what a match may build/train. */
export interface WorldRules {
  buildings: string[] | null;
  units: string[] | null;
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
  readonly setup: MatchSetup;
  gold: number[] = [];
  wood: number[] = [];
  moon: number[] = [];
  upgrades: Set<string>[] = [];
  winner: Team | null = null;
  fogDirty = true;
  playerKeep: Building | null = null;
  enemyKeep: Building | null = null;
  rules: WorldRules = { buildings: null, units: null };
  /** campaign override: AI holds its line until this mission second */
  aiPassiveUntil = 0;
  private teamFactions: string[] = [];
  keeps: (Building | null)[] = [];
  /** per-team income multiplier (Hard's only edge); unset teams earn 1x */
  private teamIncomeMul: number[] = [];
  /** roster lookup caches: active team ids and symmetric allied pairs */
  private activeSet = new Set<number>();
  private alliedPairs = new Set<number>();

  private fogTimer = 0;
  private victoryTimer = 0;
  /** Sync cached day/night edge after loading a save so night toast doesn't refire. */
  syncDayPhase(): void {
    this.wasNight = this.dayNight.isNight;
  }

  private wasNight = false;
  private listeners = new Map<string, Array<(p: unknown) => void>>();

  readonly seed: number;

  constructor(scene: Phaser.Scene, host: WorldHost, seed: number,
    setup: MatchSetup = matchSetup('duel'), skipSpawn = false) {
    this.seed = seed;
    this.scene = scene;
    this.host = host;
    this.setup = setup;
    this.teamFactions = [];
    for (const slot of setup.slots) this.teamFactions[slot.team] = slot.faction;
    this.activeSet = new Set(setup.slots.map(s => s.team));
    this.alliedPairs = new Set();
    for (const [a, b] of setup.alliances) {
      this.alliedPairs.add(a * MAX_TEAMS + b);
      this.alliedPairs.add(b * MAX_TEAMS + a);
    }
    this.gold = new Array(MAX_TEAMS).fill(0);
    this.wood = new Array(MAX_TEAMS).fill(0);
    this.moon = new Array(MAX_TEAMS).fill(0);
    this.upgrades = Array.from({ length: MAX_TEAMS }, () => new Set<string>());
    this.keeps = new Array(MAX_TEAMS).fill(null);
    for (const slot of setup.slots) {
      this.gold[slot.team] = START_GOLD;
      this.wood[slot.team] = START_WOOD;
    }
    this.map = new TileMap();
    this.fog = new Fog();
    this.dayNight = new DayNight();
    this.map.generate(seed, this.activeTeams().length);
    buildTerrainTexture(scene, this.map);
    if (!skipSpawn) {
      for (const team of this.activeTeams()) this.spawnTeam(team);
      this.syncKeeps();
      this.updateFog();
    }
  }

  /** team ids present in the match roster */
  activeTeams(): number[] { return this.setup.slots.map(s => s.team); }
  isAllied(a: number, b: number): boolean {
    return this.alliedPairs.has(a * MAX_TEAMS + b);
  }
  /** hostility is symmetric: different active teams that are not allies */
  areEnemies(a: number, b: number): boolean {
    if (a === b) return false;
    return this.activeSet.has(a) && this.activeSet.has(b) && !this.isAllied(a, b);
  }
  keepOf(team: number): Building | null { return this.keeps[team] ?? null; }

  /**
   * Re-derive the keep references from the per-team array: playerKeep = team 0,
   * enemyKeep = first hostile team's keep (duel = team 1; alliance ignores the
   * allied team 1). Campaign triggers rely on enemyKeep in duel missions.
   */
  syncKeeps(): void {
    this.playerKeep = this.keeps[0] ?? null;
    this.enemyKeep = null;
    for (const t of this.activeTeams()) {
      if (t !== 0 && this.areEnemies(0, t) && this.keeps[t]) { this.enemyKeep = this.keeps[t]; break; }
    }
  }

  // ----------------------------------------------------------
  // Events & derived content
  // ----------------------------------------------------------
  on<K extends keyof WorldEventMap>(type: K, cb: (p: WorldEventMap[K]) => void): () => void {
    const list = this.listeners.get(type) ?? [];
    const wrapped = (p: unknown): void => cb(p as WorldEventMap[K]);
    list.push(wrapped);
    this.listeners.set(type, list);
    return () => {
      const cur = this.listeners.get(type) ?? [];
      const i = cur.indexOf(wrapped);
      if (i >= 0) cur.splice(i, 1);
    };
  }

  emit<K extends keyof WorldEventMap>(type: K, payload: WorldEventMap[K]): void {
    for (const cb of (this.listeners.get(type) ?? []).slice()) cb(payload);
  }

  factionOf(team: Team): string { return this.teamFactions[team] ?? 'ash'; }

  /** income multiplier for a team (derived from the AI difficulty; 1 when unset) */
  incomeMulOf(team: Team): number { return this.teamIncomeMul[team] ?? 1; }
  setIncomeMul(team: Team, mul: number): void { this.teamIncomeMul[team] = mul; }

  upgradesFor(team: Team): UpgradeDef[] {
    const out: UpgradeDef[] = [];
    for (const id of this.upgrades[team]) out.push(upgradeDef(id));
    return out;
  }

  hasUpgrade(team: Team, id: string): boolean { return this.upgrades[team].has(id); }

  moonInterval(team: Team, base: number = MOON_INTERVAL): number {
    return intervalFor(base, moonIncomeOf(this.upgradesFor(team)));
  }

  // ----------------------------------------------------------
  // Setup
  // ----------------------------------------------------------
  private spawnTeam(team: Team): void {
    const s = SPAWNS[team];
    const keepId = factionDef(this.factionOf(team)).keepId;
    const keep = new Building(this, keepId, team, s.x - 1, s.y - 1, true);
    this.keeps[team] = keep;
    if (team === Team.Player) this.playerKeep = keep;

    const offsets = [[2, 0], [-2, 1], [0, 2]] as const;
    for (const [dx, dy] of offsets) {
      this.createUnit('worker', team, (s.x + dx + 0.5) * TILE, (s.y + dy + 0.5) * TILE);
    }
  }

  createUnit(typeId: string, team: Team, x: number, y: number): Unit {
    const u = new Unit(this, typeId, team, x, y);
    this.emit('unit-spawned', { unit: u });
    return u;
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
        this.emit('night', undefined);
      } else {
        this.host.showToast('Dawn breaks — the moonstone sleeps.');
        sfx.dawn();
        this.emit('dawn', undefined);
      }
    }

    for (const u of this.units) if (u.alive) u.update(dt);
    for (const b of this.buildings) if (b.alive) b.update(dt);
    for (const p of this.projectiles) if (!p.dead) p.update(dt, this);
    this.projectiles = this.projectiles.filter(p => !p.dead);

    this.separateUnits(dt);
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

  private separateUnits(dt: number): void {
    const us = this.units;
    const maxPush = Math.max(1, 46 * dt);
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
        // Clamp per-frame push so overlapping crowds slide smoothly instead of teleport-popping
        const push = Math.min((minD - d) * 0.45, maxPush);
        const nx = dx / d, ny = dy / d;
        const nax = a.x - nx * push, nay = a.y - ny * push;
        const nbx = b.x + nx * push, nby = b.y + ny * push;
        if (this.map.canWalkPixel(nax, nay)) { a.x = nax; a.y = nay; }
        else if (this.map.canWalkPixel(nax, a.y)) { a.x = nax; }
        else if (this.map.canWalkPixel(a.x, nay)) { a.y = nay; }
        if (this.map.canWalkPixel(nbx, nby)) { b.x = nbx; b.y = nby; }
        else if (this.map.canWalkPixel(nbx, b.y)) { b.x = nbx; }
        else if (this.map.canWalkPixel(b.x, nby)) { b.y = nby; }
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
      u.sprite.setPosition(Math.round(u.x + u.animOx), Math.round(u.y + u.animOy));
      u.sprite.setDepth(u.y);
    }
    for (const b of this.buildings) {
      if (!b.alive) continue;
      b.sprite.setPosition(Math.round(b.x), Math.round(b.y));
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
    const teams = this.activeTeams();
    const alive = (t: number): boolean =>
      this.buildings.some(b => b.alive && b.team === t) ||
      this.units.some(u => u.alive && u.team === t);
    // a coalition is a team plus its allies; win/lose is coalition-level
    const coal0 = [0, ...teams.filter(t => t !== 0 && this.isAllied(0, t))];
    const foes = teams.filter(t => this.areEnemies(0, t));
    const c0Alive = coal0.some(alive);
    const fAlive = foes.some(alive);
    if (!c0Alive && !fAlive) { this.winner = 0; return; }
    if (!c0Alive) { this.winner = foes.find(alive) ?? foes[0] ?? Team.Enemy; return; }
    if (!fAlive) { this.winner = 0; }
  }

  // ----------------------------------------------------------
  // Queries
  // ----------------------------------------------------------
  unitsOf(team: Team): Unit[] { return this.units.filter(u => u.alive && u.team === team); }
  buildingsOf(team: Team): Building[] { return this.buildings.filter(b => b.alive && b.team === team); }
  countUnits(team: Team, typeId: string): number {
    return this.units.filter(u => u.alive && u.team === team && u.typeId === typeId).length;
  }
  countTag(team: Team, tag: string): number {
    return this.units.filter(u => u.alive && u.team === team && u.def.tags.includes(tag)).length;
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

  /** Nearest walkable-adjacent forest tile so workers can chop wood reliably. */
  nearestTree(u: Unit): { x: number; y: number } | null {
    const map = this.map;
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    const tx0 = Math.max(0, u.tileX - 24);
    const tx1 = Math.min(map.w - 1, u.tileX + 24);
    const ty0 = Math.max(0, u.tileY - 24);
    const ty1 = Math.min(map.h - 1, u.tileY + 24);
    for (let y = ty0; y <= ty1; y++) {
      for (let x = tx0; x <= tx1; x++) {
        if (map.at(x, y) !== Tile.Tree) continue;
        // Skip interior forest tiles that no worker can stand beside
        const open = map.canWalk(x - 1, y) || map.canWalk(x + 1, y) ||
          map.canWalk(x, y - 1) || map.canWalk(x, y + 1);
        if (!open) continue;
        const d = Phaser.Math.Distance.Between(u.x, u.y, (x + 0.5) * TILE, (y + 0.5) * TILE);
        if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    return best;
  }

  /** Nearest enemy of `u` within vision or weapon range. Player units only see fog-visible enemies. */
  acquireTarget(u: Unit, mult = 1): Entity | null {
    const range = Math.max(u.sightPx(), u.statsNow().range) * mult;
    let best: Entity | null = null;
    let bd = range;
    for (const e of this.units) {
      if (!e.alive || !this.areEnemies(u.team, e.team)) continue;
      if (u.team === Team.Player && !this.fog.isVisiblePixel(e.x, e.y)) continue;
      const d = Phaser.Math.Distance.Between(u.x, u.y, e.x, e.y);
      if (d <= bd) { bd = d; best = e; }
    }
    for (const b of this.buildings) {
      if (!b.alive || !this.areEnemies(u.team, b.team)) continue;
      if (u.team === Team.Player && !this.fog.isVisiblePixel(b.x, b.y)) continue;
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
      if (!e.alive || !this.areEnemies(b.team, e.team)) continue;
      if (b.team === Team.Player && !this.fog.isVisiblePixel(e.x, e.y)) continue;
      const d = Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y);
      if (d <= bd) { bd = d; best = e; }
    }
    return best;
  }

  // ----------------------------------------------------------
  // Healing & ability targeting (one rule for every heal path)
  // ----------------------------------------------------------
  /** Own-team heal scope: mend and auras never cross an alliance. */
  canHeal(healerTeam: Team, targetTeam: Team): boolean { return healerTeam === targetTeam; }

  /** Single place that writes healed hp: clamps to maxHp, returns hp actually restored. */
  healUnit(unit: Unit, amount: number): number {
    if (!unit.alive || amount <= 0) return 0;
    const before = unit.hp;
    unit.hp = Math.min(unit.maxHp, unit.hp + amount);
    return unit.hp - before;
  }

  /** Unit-mode target: nearest own-team unit to the cast point within the click slop. */
  unitTargetAt(caster: Unit, wx: number, wy: number, radius: number, onlyWounded = false): Unit | null {
    let best: Unit | null = null;
    let bd = radius;
    for (const u of this.units) {
      if (!u.alive || !this.canHeal(caster.team, u.team)) continue;
      if (onlyWounded && u.hp >= u.maxHp) continue;
      const d = Phaser.Math.Distance.Between(wx, wy, u.x, u.y);
      if (d <= bd) { bd = d; best = u; }
    }
    return best;
  }

  /** Autocast target: most-wounded own-team unit in range (lowest hp fraction, ties by distance). */
  woundedTeamMate(caster: Unit, range: number): Unit | null {
    let best: Unit | null = null;
    let bestFrac = 1;
    let bestDist = Infinity;
    for (const u of this.units) {
      if (u === caster || !u.alive || u.hp >= u.maxHp) continue;
      if (!this.canHeal(caster.team, u.team)) continue;
      const d = Phaser.Math.Distance.Between(caster.x, caster.y, u.x, u.y);
      if (d > range) continue;
      const frac = u.hp / u.maxHp;
      if (frac < bestFrac - 1e-9 || (Math.abs(frac - bestFrac) <= 1e-9 && d < bestDist)) {
        best = u;
        bestFrac = frac;
        bestDist = d;
      }
    }
    return best;
  }

  /** Live enemy units of `team` inside a radius — the AoE rule uses the alliance relation. */
  hostilesInRadius(team: Team, wx: number, wy: number, radius: number): Unit[] {
    return this.units.filter(u => u.alive && this.areEnemies(team, u.team) &&
      Phaser.Math.Distance.Between(wx, wy, u.x, u.y) <= radius);
  }

  /** Enemy entities under the cursor (for right-click attack orders).
   *  Fog-gated like acquireTarget: no orders into unexplored or hidden fog. */
  visibleEnemiesAt(wx: number, wy: number): Entity[] {
    const list: Entity[] = [];
    for (const u of this.units) {
      if (u.alive && this.areEnemies(Team.Player, u.team) && this.fog.isVisiblePixel(u.x, u.y) &&
        Phaser.Math.Distance.Between(wx, wy, u.x, u.y) < 26) {
        list.push(u);
      }
    }
    for (const b of this.buildings) {
      if (b.alive && this.areEnemies(Team.Player, b.team) && this.fog.isVisiblePixel(b.x, b.y) &&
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
      if (!w.alive || !w.isWorker) continue;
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
  canAfford(team: Team, cost: Cost): boolean {
    return this.gold[team] >= cost.gold &&
      this.wood[team] >= cost.wood &&
      this.moon[team] >= cost.moon;
  }

  missingResource(team: Team, cost: Cost): string | null {
    if (this.gold[team] < cost.gold) return 'Not enough gold';
    if (this.wood[team] < cost.wood) return 'Not enough wood';
    if (this.moon[team] < cost.moon) return 'Not enough moonstone';
    return null;
  }

  private spend(team: Team, cost: Cost): void {
    this.gold[team] -= cost.gold;
    this.wood[team] -= cost.wood;
    this.moon[team] -= cost.moon;
  }

  deposit(u: Unit): void {
    if (u.carry <= 0) return;
    const amount = Math.round(u.carry * this.incomeMulOf(u.team));
    if (u.carryKind === 'wood') {
      this.wood[u.team] += amount;
    } else {
      this.gold[u.team] += amount;
    }
    sfx.coin();
    this.emit('deposit', { unit: u, amount, kind: u.carryKind });
  }

  addMoon(team: Team, n: number): void {
    this.moon[team] = Math.min(MOON_CAP, this.moon[team] + Math.round(n * this.incomeMulOf(team)));
  }

  /** Moon Distillery: spend gold to distil moonstone. False when unaffordable or at cap. */
  distillMoon(team: Team, gold: number, moon: number): boolean {
    if (this.gold[team] < gold || this.moon[team] >= MOON_CAP) return false;
    this.gold[team] -= gold;
    this.addMoon(team, moon);
    return true;
  }

  /** Returns an error message, or null on success. */
  queueUnit(b: Building, typeId: string): string | null {
    if (!b.alive) return 'That building has fallen';
    if (b.underConstruction) return 'The building is still under construction';
    if (!b.def.trains.includes(typeId)) return 'Cannot train here';
    if (this.rules.units && !this.rules.units.includes(typeId)) return 'Banned by mission rules';
    if (b.queue.length >= QUEUE_LIMIT) return 'The queue is full';
    const def = unitDef(typeId);
    if (def.nightOnly && !this.dayNight.isNight) {
      return `${def.name}s can only be recruited at night`;
    }
    const queuedHeroes = this.buildings.reduce(
      (n, ob) => n + (ob.alive && ob.team === b.team
        ? ob.queue.filter(q => unitDef(q).tags.includes('hero')).length : 0),
      0
    );
    if (def.tags.includes('hero') && this.countTag(b.team, 'hero') + queuedHeroes > 0) {
      return 'Your hero has already answered the call';
    }
    if (def.requires) {
      for (const req of def.requires) {
        if (!this.requirementMet(b.team, req)) return `Requires ${this.requirementName(req)}`;
      }
    }
    const miss = this.missingResource(b.team, def.cost);
    if (miss) return miss;
    this.spend(b.team, def.cost);
    b.queue.push(typeId);
    return null;
  }

  requirementMet(team: Team, req: string): boolean {
    if (this.upgrades[team].has(req)) return true;
    return this.buildings.some(b => b.alive && b.team === team && b.typeId === req);
  }

  requirementName(req: string): string {
    if (req in UNITS) return UNITS[req].name;
    if (req in BUILDINGS) return BUILDINGS[req].name;
    if (req in UPGRADES) return UPGRADES[req].name;
    return req;
  }

  canPlace(typeId: string, tx: number, ty: number): boolean {
    const size = buildingDef(typeId).size;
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
  placeBuilding(typeId: string, tx: number, ty: number, team: Team): Building | string {
    const def = buildingDef(typeId);
    if (def.faction !== 'both' && def.faction !== this.factionOf(team)) return 'Not of this house';
    if (this.rules.buildings && !this.rules.buildings.includes(typeId)) return 'Banned by mission rules';
    if (!this.canPlace(typeId, tx, ty)) return 'Invalid location';
    const miss = this.missingResource(team, def.cost);
    if (miss) return miss;
    this.spend(team, def.cost);
    const b = new Building(this, typeId, team, tx, ty, false);
    this.emit('building-placed', { building: b });
    sfx.build();
    return b;
  }

  findFreeSpotNear(typeId: string, wx: number, wy: number): { x: number; y: number } | null {
    const size = buildingDef(typeId).size;
    const cx = Math.floor(wx / TILE) - Math.floor(size / 2);
    const cy = Math.floor(wy / TILE) - Math.floor(size / 2);
    for (let r = 1; r <= 16; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (this.canPlace(typeId, cx + dx, cy + dy)) return { x: cx + dx, y: cy + dy };
        }
      }
    }
    return null;
  }

  spawnUnitFrom(b: Building, typeId: string): Unit {
    const size = b.def.size;
    for (let r = 1; r <= 4; r++) {
      for (let yy = b.ty - r; yy <= b.ty + size - 1 + r; yy++) {
        for (let xx = b.tx - r; xx <= b.tx + size - 1 + r; xx++) {
          const edge = xx === b.tx - r || xx === b.tx + size - 1 + r ||
            yy === b.ty - r || yy === b.ty + size - 1 + r;
          if (!edge) continue;
          if (this.map.canWalk(xx, yy)) {
            const u = this.createUnit(typeId, b.team, (xx + 0.5) * TILE, (yy + 0.5) * TILE);
            if (b.rally) u.orderMove(b.rally.x, b.rally.y);
            sfx.ready();
            return u;
          }
        }
      }
    }
    return this.createUnit(typeId, b.team, b.x, b.y);
  }

  // ----------------------------------------------------------
  // Research & building tiers
  // ----------------------------------------------------------
  /** Begin an upgrade or tier-up research. Returns an error or null. */
  startResearch(b: Building, id: string): string | null {
    if (!b.alive || b.underConstruction) return 'The building is not ready';
    if (b.research) return 'Already researching';
    if (id === '__tier') {
      const up = b.def.upgradesTo;
      if (!up) return 'Cannot upgrade';
      const miss = this.missingResource(b.team, up.cost);
      if (miss) return miss;
      this.spend(b.team, up.cost);
      b.research = { id: '__tier', time: up.time, progress: 0 };
      return null;
    }
    const def = upgradeDef(id);
    if (!b.def.researches.includes(id)) return 'Cannot research here';
    if (this.hasUpgrade(b.team, id)) return 'Already researched';
    if (def.faction !== 'both' && def.faction !== this.factionOf(b.team)) return 'Not of this house';
    for (const req of def.requires) {
      if (!this.requirementMet(b.team, req)) return `Requires ${this.requirementName(req)}`;
    }
    const miss = this.missingResource(b.team, def.cost);
    if (miss) return miss;
    this.spend(b.team, def.cost);
    b.research = { id, time: def.researchTime, progress: 0 };
    return null;
  }

  completeResearch(b: Building, id: string): void {
    if (id === '__tier') { this.tierUp(b); return; }
    this.upgrades[b.team].add(id);
    for (const u of this.unitsOf(b.team)) u.refreshMaxHp();
    if (b.team === Team.Player) this.host.showToast(`${upgradeDef(id).name} researched`);
    this.emit('research-done', { team: b.team, id });
  }

  /** Tier-up keeps position, queue, research, rally and health ratio. */
  private tierUp(old: Building): void {
    const up = old.def.upgradesTo;
    if (!up) return;
    const ratio = old.maxHp > 0 ? old.hp / old.maxHp : 1;
    // Release old footprint BEFORE constructing the replacement so the new building keeps occupancy
    this.map.release(old.tx, old.ty, old.def.size);
    const nb = new Building(this, up.to, old.team, old.tx, old.ty, true);
    nb.hp = Math.max(1, Math.floor(nb.maxHp * ratio));
    nb.queue = old.queue.slice();
    nb.trainProgress = old.trainProgress;
    nb.research = old.research;
    nb.rally = old.rally;
    old.alive = false;
    old.sprite.destroy();
    this.buildings = this.buildings.filter(x => x !== old);
    if (old.def.isKeep) {
      this.keeps[old.team] = nb;
      this.syncKeeps();
    }
    if (old.team === Team.Player) this.host.showToast(`${nb.def.name} complete`);
    this.emit('building-completed', { building: nb });
  }

  // ----------------------------------------------------------
  // Combat helpers
  // ----------------------------------------------------------
  spawnProjectile(x: number, y: number, target: Entity, damage: number, team: Team, source: Entity | null): void {
    this.projectiles.push(new Projectile(this, x, y, target, damage, team, source));
  }

  /**
   * Fire a unit's ability at a world point (point mode) or on self.
   * Validates alive, ownership, cooldown, cast range and (unit mode) the
   * resolved target before anything is consumed; same convention as
   * queueUnit/startResearch: error string on rejection (cooldown untouched),
   * null on success. Target selection lives here, so effect bodies only
   * apply themselves to the target they are handed.
   */
  castAbility(u: Unit, abilityId: string, wx: number, wy: number): string | null {
    if (!u.alive) return 'The caster has fallen';
    const def = abilityDef(abilityId);
    // ownership comes from the registry list, never from a unit-id special case
    if (!u.def.abilities.includes(abilityId)) return `${u.def.name} cannot cast ${def.name}`;
    if ((u.abilityCooldowns[abilityId] ?? 0) > 0) return `${def.name} is still recharging`;
    if (def.mode === 'point' &&
      Phaser.Math.Distance.Between(u.x, u.y, wx, wy) > (def.castRange ?? 0)) {
      return `${def.name} is out of range`;
    }
    const target: AbilityTarget = { x: wx, y: wy };
    if (def.mode === 'unit') {
      const picked = this.unitTargetAt(u, wx, wy, def.radius ?? 0, Boolean(def.requiresWounded));
      if (!picked) return def.requiresWounded ? `${def.name} needs a wounded ally` : `${def.name} needs a valid target`;
      if (Phaser.Math.Distance.Between(u.x, u.y, picked.x, picked.y) > (def.castRange ?? 0)) {
        return `${def.name} is out of range`;
      }
      target.unit = picked;
    }
    return this.commitCast(u, abilityId, def, target);
  }

  /**
   * Autocast: a support caster mends the most-wounded team mate in range
   * without cancelling its current order. The caster itself is never picked
   * (manual unit-mode casts may still target the caster). The chosen target
   * is passed straight through commitCast — resolved once, never re-picked.
   */
  autoCast(u: Unit): void {
    if (!u.alive) return;
    for (const id of u.def.abilities) {
      const def = abilityDef(id);
      if (def.auto !== 'wounded-ally') continue;
      if ((u.abilityCooldowns[id] ?? 0) > 0) continue;
      const picked = this.woundedTeamMate(u, def.castRange ?? 0);
      if (!picked) continue;
      this.commitCast(u, id, def, { x: picked.x, y: picked.y, unit: picked });
    }
  }

  /** Shared cast tail: the effect must exist, the cooldown is spent, the effect runs. */
  private commitCast(u: Unit, abilityId: string, def: AbilityDef, target: AbilityTarget): string | null {
    if (!hasAbilityEffect(def.effect)) return `${def.name} has no effect registered`;
    u.abilityCooldowns[abilityId] = def.cooldown;
    applyAbility(this, u, def, target);
    return null;
  }

  onEntityDeath(e: Entity, by: Entity | null): void {
    const victimUnit = e instanceof Unit ? e : null;
    if (victimUnit) {
      this.emit('unit-died', { unit: victimUnit, by });
    } else if (e instanceof Building) {
      this.map.release(e.tx, e.ty, e.def.size);
      if (e.def.isKeep) {
        this.keeps[e.team] = null;
        this.syncKeeps();
      }
      this.emit('building-razed', { building: e, by });
    }
    if (by instanceof Unit) by.addXp(e instanceof Building ? RAZE_XP : KILL_XP);
    this.emit('kill', { killer: by instanceof Unit ? by : null, victim: e });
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
    if (e instanceof Unit && e.def.tags.includes('hero')) {
      this.host.showToast(e.team === Team.Player ? `Your ${e.def.name} has fallen!` : `The enemy ${e.def.name} has fallen!`);
    }
  }
}
