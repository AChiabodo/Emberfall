// ============================================================
// Builds the shared AIContext for one commander: faction strategy
// profile + difficulty/behaviour rows + a seeded rng, plus the
// helper surface the layers use. Helpers only wrap public World
// commands; nothing here mutates entities directly.
// ============================================================
import { World } from '../../world/World';
import type { Unit } from '../../entities/Unit';
import type { Building } from '../../entities/Building';
import type { Entity } from '../../entities/Entity';
import { WORLD_W, WORLD_H, type Team } from '../../config';
import {
  factionDef, difficultyDef, behaviourDef, DEFAULT_DIFFICULTY, DEFAULT_BEHAVIOUR, AI_TUNING,
  type Cost
} from '../../data';
import { mulberry32 } from '../../utils/rng';
import type { AIConfig, AIContext, AIMemory } from './types';

export function createContext(world: World, team: Team, config: AIConfig): AIContext {
  const faction = world.factionOf(team);
  const profile = factionDef(faction).ai;
  const difficulty = difficultyDef(config.difficulty ?? DEFAULT_DIFFICULTY);
  const behaviour = behaviourDef(config.behaviour ?? DEFAULT_BEHAVIOUR);
  const rng = mulberry32(world.seed ^ (0x5f3759df + team * 7919));
  const memory: AIMemory = {
    lastWaveAt: -Infinity, lastHarassAt: -Infinity, lastDefenceAt: -Infinity,
    regroupUntil: 0, lastGather: new Map()
  };

  const workers = (): Unit[] => world.unitsOf(team).filter(u => u.isWorker);
  const military = (): Unit[] => world.unitsOf(team).filter(u => !u.isWorker);
  const buildings = (): Building[] => world.buildingsOf(team);
  const completed = (): Building[] => buildings().filter(b => !b.underConstruction);
  const sites = (): Building[] => buildings().filter(b => b.underConstruction);
  const keeps = (): Building[] => completed().filter(b => b.def.isKeep);
  // hostility is the world's alliance relation, not a two-team branch
  const enemies = (): Entity[] => [
    ...world.units, ...world.buildings
  ].filter(e => e.alive && world.areEnemies(team, e.team));

  const anchor = (): { x: number; y: number } => {
    const keep = keeps()[0];
    if (keep) return { x: keep.x, y: keep.y };
    const first = buildings()[0];
    if (first) return { x: first.x, y: first.y };
    const wk = workers()[0];
    if (wk) return { x: wk.x, y: wk.y };
    return { x: WORLD_W / 2, y: WORLD_H / 2 };
  };

  const canAfford = (cost: Cost, goldReserve = 0, moonReserve = 0): boolean =>
    world.gold[team] >= cost.gold + goldReserve &&
    world.wood[team] >= cost.wood &&
    world.moon[team] >= cost.moon + moonReserve;

  const armyCap = (): number =>
    Math.min(difficulty.armyCapMax,
      difficulty.armyCapBase + difficulty.armyCapPerMin * (world.time / 60));
  const wavePop = (): number =>
    Math.max(1, Math.ceil(difficulty.wavePop * behaviour.waveSizeMul));
  // scripted mission / faction holds suppress every attack order until this time
  const holdUntil = (): number => Math.max(profile.passiveUntil, world.aiPassiveUntil);
  // offensive waves/harass also wait out the difficulty's first-wave delay
  const waveGateAt = (): number =>
    Math.max(holdUntil(), difficulty.firstWaveDelay * behaviour.firstWaveDelayMul);
  const waveCooldown = (): number => difficulty.waveCooldown * behaviour.waveCooldownMul;

  const assignBuilders = (site: Building): void => {
    const otherSites = sites().filter(o => o !== site);
    const ws = world.units
      .filter(u => u.alive && u.team === team && u.isWorker && u.state !== 'attack' &&
        !otherSites.some(o => Math.hypot(u.x - o.x, u.y - o.y) < AI_TUNING.workerSiteRadius))
      .sort((a, c) =>
        Math.hypot(a.x - site.x, a.y - site.y) - Math.hypot(c.x - site.x, c.y - site.y))
      .slice(0, AI_TUNING.buildersPerSite);
    if (ws.length) world.commandMove(ws, site.x, site.y);
  };

  const raise = (typeId: string, nearX: number, nearY: number): Building | null => {
    const spot = world.findFreeSpotNear(typeId, nearX, nearY);
    if (!spot) return null;
    const res = world.placeBuilding(typeId, spot.x, spot.y, team);
    if (typeof res === 'string') return null;
    // proximity construction: march workers to the site or it freezes
    assignBuilders(res);
    return res;
  };

  const ctx: AIContext = {
    world, team, faction, profile, difficulty, behaviour, rng,
    time: world.time, memory,
    workers, military, buildings, completed, sites, keeps, enemies, anchor,
    canAfford, armyCap, wavePop, holdUntil, waveGateAt, waveCooldown,
    raise, assignBuilders,
    queueUnit: (host, id) => world.queueUnit(host, id),
    cast: (unit, abilityId, x, y) => world.castAbility(unit, abilityId, x, y)
  };
  return ctx;
}