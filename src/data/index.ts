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
export { ABILITY_EFFECTS } from './abilities';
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

export function unitDef(id: string): UnitDef {
  const d = UNITS[id];
  if (!d) throw new Error(`unknown unit id: ${id}`);
  return d;
}
export function buildingDef(id: string): BuildingDef {
  const d = BUILDINGS[id];
  if (!d) throw new Error(`unknown building id: ${id}`);
  return d;
}
export function upgradeDef(id: string): UpgradeDef {
  const d = UPGRADES[id];
  if (!d) throw new Error(`unknown upgrade id: ${id}`);
  return d;
}
export function abilityDef(id: string): AbilityDef {
  const d = ABILITIES[id];
  if (!d) throw new Error(`unknown ability id: ${id}`);
  return d;
}
export function factionDef(id: string): FactionDef {
  const d = FACTIONS[id];
  if (!d) throw new Error(`unknown faction id: ${id}`);
  return d;
}

/** ids of content whose def passes a predicate, in registry order */
export function unitIds(): string[] { return Object.keys(UNITS); }
export function buildingIds(): string[] { return Object.keys(BUILDINGS); }
export function upgradeIds(): string[] { return Object.keys(UPGRADES); }
export function abilityIds(): string[] { return Object.keys(ABILITIES); }
export function factionIds(): string[] { return Object.keys(FACTIONS); }