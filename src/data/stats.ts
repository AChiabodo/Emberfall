// ============================================================
// The stat pipeline. Base def stats + the team's researched
// upgrades + veterancy rank + night modifiers resolve here and
// nowhere else — defs are never mutated. Night rules live in
// config (NIGHT_*), rank tables here so progression stays data.
// ============================================================
import {
  NIGHT_SIGHT_MULT, NIGHT_DAMAGE_MULT, NIGHT_SPEED_MULT, TILE
} from '../config';
import type { Effect, StatName, UnitDef, UpgradeDef } from './types';

export interface RankDef {
  rank: number;
  xp: number;
  name: string;
  damage: number;   // multiplicative bonus
  hp: number;
  armor: number;    // flat
}

export const RANKS: RankDef[] = [
  { rank: 1, xp: 30, name: 'Veteran', damage: 0.1, hp: 0.1, armor: 0 },
  { rank: 2, xp: 80, name: 'Elite', damage: 0.2, hp: 0.2, armor: 1 },
  { rank: 3, xp: 160, name: 'Legendary', damage: 0.35, hp: 0.35, armor: 1 }
];

/** XP awarded to a killer per kill / per raze (heroes rank too). */
export const KILL_XP = 10;
export const RAZE_XP = 20;

export function rankOf(xp: number): RankDef | null {
  let best: RankDef | null = null;
  for (const r of RANKS) if (xp >= r.xp) best = r;
  return best;
}

export interface UnitStats {
  damage: number; speed: number; sight: number; range: number;
  cooldown: number; armor: number; maxHp: number;
}

export interface TempBuff {
  speedMul: number;
  sightFlat: number;
  until: number;   // world time
}

function effectMatches(e: Effect, def: UnitDef): boolean {
  const t = e.target;
  if (t.all) return true;
  if (t.factions) {
    if (!t.factions.includes(def.faction) && !t.factions.includes('both')) return false;
    // a 'both' entry only covers shared units unless tags/ids name them too
    if (t.factions.includes('both') && def.faction !== 'both' &&
      !t.tags?.some(tag => def.tags.includes(tag)) && !t.unitIds?.includes(def.id)) return false;
  }
  if (t.tags && !t.tags.some(tag => def.tags.includes(tag))) return false;
  if (t.unitIds && !t.unitIds.includes(def.id)) return false;
  return true;
}

/**
 * Resolve a unit's live stats: base def, team upgrades (add/mul per stat),
 * veterancy rank, night modifiers and a temporary buff (e.g. Night Shroud).
 */
export function unitStats(
  def: UnitDef, upgrades: UpgradeDef[], rank: RankDef | null,
  night: boolean, buff: TempBuff | null
): UnitStats {
  let damage = def.stats.damage, speed = def.stats.speed, sight = def.stats.sight;
  let range = def.stats.range, cooldown = def.stats.cooldown, armor = def.stats.armor;
  let hp = def.stats.hp;
  let nightDamage = 0, nightSpeed = 0, nightSightFlat = 0;

  for (const up of upgrades) {
    for (const e of up.effects) {
      if (!effectMatches(e, def)) continue;
      const apply = (cur: number): number => (e.op === 'add' ? cur + e.value : cur * e.value);
      switch (e.stat) {
        case 'damage': damage = apply(damage); break;
        case 'speed': speed = apply(speed); break;
        case 'sight': sight = apply(sight); break;
        case 'range': range = apply(range); break;
        case 'cooldown': cooldown = apply(cooldown); break;
        case 'armor': armor = apply(armor); break;
        case 'hp': hp = apply(hp); break;
        case 'nightDamage': nightDamage += e.value; break;
        case 'nightSpeed': nightSpeed += e.value; break;
        case 'nightSightFlat': nightSightFlat += e.value; break;
        case 'moonIncome': break; // team-level, resolved by the caller
      }
    }
  }

  if (rank) {
    damage *= 1 + rank.damage;
    hp *= 1 + rank.hp;
    armor += rank.armor;
  }
  if (buff) {
    speed *= buff.speedMul;
    sight += buff.sightFlat;
  }

  const shade = def.tags.includes('night');
  if (night) {
    if (shade) {
      damage *= NIGHT_DAMAGE_MULT + nightDamage;
      speed *= NIGHT_SPEED_MULT + nightSpeed;
    } else {
      // Non-night units still receive nightSpeed upgrades (e.g. Night Sprint for Coven melee)
      if (nightSpeed !== 0) speed *= 1 + nightSpeed;
      if (!def.nightVision) {
        sight *= NIGHT_SIGHT_MULT;
        sight += nightSightFlat;
      }
    }
  }
  return { damage, speed, sight, range, cooldown, armor, maxHp: hp };
}

export function sightPx(stats: UnitStats): number {
  return stats.sight * TILE;
}

/** upgrades whose effects actually touch this unit def (for the selection panel) */
export function upgradesAffecting(def: UnitDef, upgrades: UpgradeDef[]): UpgradeDef[] {
  return upgrades.filter(up => up.effects.some(e => effectMatches(e, def)));
}

/** Moonstone drip interval for a team: base interval sped up by moon income. */
export function moonInterval(base: number, moonIncome: number): number {
  return base / (1 + moonIncome);
}

export function moonIncomeOf(upgrades: UpgradeDef[]): number {
  let income = 0;
  for (const up of upgrades) {
    for (const e of up.effects) if (e.stat === 'moonIncome') income += e.value;
  }
  return income;
}