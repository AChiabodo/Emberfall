// ============================================================
// Content registry. Single lookup surface for all string-id
// content; gameplay code imports from here and never from the
// raw data modules, so adding a record is the only step needed.
// ============================================================
import type {
  UnitDef, BuildingDef, UpgradeDef, AbilityDef, FactionDef, AiProfile, Cost
} from './types';
import { UNITS } from './units';
import { BUILDINGS } from './buildings';
import { UPGRADES } from './upgrades';
import { ABILITIES } from './abilities';
import { FACTIONS } from './factions';

export type { UnitDef, BuildingDef, UpgradeDef, AbilityDef, FactionDef, AiProfile, Cost } from './types';
export { UNITS, BUILDINGS, UPGRADES, ABILITIES, FACTIONS };
export { RANKS, KILL_XP, RAZE_XP, rankOf, unitStats, sightPx, moonInterval, moonIncomeOf, upgradesAffecting } from './stats';
export type { UnitStats, RankDef, TempBuff } from './stats';
export { costLine, cellLabel, contentName, cellName, unitFacts, buildingFacts, upgradeEffectLines, unitCard, buildingCard, upgradeCard, abilityCard } from './inspect';
export type { Fact, Card } from './inspect';
export {
  AI_DIFFICULTIES, AI_BEHAVIOURS, AI_TUNING, DIFFICULTY_IDS, BEHAVIOUR_IDS,
  DEFAULT_DIFFICULTY, DEFAULT_BEHAVIOUR, asDifficulty, asBehaviour,
  difficultyDef, behaviourDef
} from './ai';
export type { AIDifficulty, AIBehaviour, DifficultyProfile, BehaviourProfile } from './ai';
export { MATCH_SETUPS, DEFAULT_MATCH_SETUP, MATCH_SETUP_IDS, matchSetup, validateSetup } from './matches';
export type { TeamSlot, MatchSetup } from './matches';

const hasOwn = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

export function unitDef(id: string): UnitDef {
  const d = hasOwn(UNITS, id) ? UNITS[id] : undefined;
  if (!d) throw new Error(`unknown unit id: ${id}`);
  return d;
}
export function buildingDef(id: string): BuildingDef {
  const d = hasOwn(BUILDINGS, id) ? BUILDINGS[id] : undefined;
  if (!d) throw new Error(`unknown building id: ${id}`);
  return d;
}
export function upgradeDef(id: string): UpgradeDef {
  const d = hasOwn(UPGRADES, id) ? UPGRADES[id] : undefined;
  if (!d) throw new Error(`unknown upgrade id: ${id}`);
  return d;
}
export function abilityDef(id: string): AbilityDef {
  const d = hasOwn(ABILITIES, id) ? ABILITIES[id] : undefined;
  if (!d) throw new Error(`unknown ability id: ${id}`);
  return d;
}
export function factionDef(id: string): FactionDef {
  const d = hasOwn(FACTIONS, id) ? FACTIONS[id] : undefined;
  if (!d) throw new Error(`unknown faction id: ${id}`);
  return d;
}

/** ids of content whose def passes a predicate, in registry order */
export function unitIds(): string[] { return Object.keys(UNITS); }
export function buildingIds(): string[] { return Object.keys(BUILDINGS); }
export function upgradeIds(): string[] { return Object.keys(UPGRADES); }
export function abilityIds(): string[] { return Object.keys(ABILITIES); }
export function factionIds(): string[] { return Object.keys(FACTIONS); }