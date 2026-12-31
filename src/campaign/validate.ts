// ============================================================
// Lightweight mission validator: catches typos in faction ids,
// unit/building/upgrade ids and trigger references right at
// load time, making it safe to author new missions & factions.
// ============================================================
import { FACTIONS, UNITS, BUILDINGS, UPGRADES } from '../data';
import type { MissionDef } from './types';

export function validateMission(def: MissionDef): string[] {
  const issues: string[] = [];
  const has = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

  if (!has(FACTIONS, def.faction)) issues.push(`unknown faction "${def.faction}"`);
  if (!has(FACTIONS, def.rules.ai.faction)) issues.push(`unknown ai faction "${def.rules.ai.faction}"`);
  if (def.rules.playerFaction && !has(FACTIONS, def.rules.playerFaction)) {
    issues.push(`unknown playerFaction "${def.rules.playerFaction}"`);
  }
  for (const extra of def.rules.extraFactions ?? []) {
    if (!has(FACTIONS, extra.faction)) issues.push(`unknown extra faction "${extra.faction}"`);
  }
  for (const b of def.map.buildings) {
    if (!has(BUILDINGS, b.id)) issues.push(`unknown map building "${b.id}"`);
  }
  for (const u of def.map.units) {
    if (!has(UNITS, u.id)) issues.push(`unknown map unit "${u.id}"`);
  }
  const objIds = new Set(def.objectives.map(o => o.id));
  for (const o of def.objectives) {
    if (o.kind === 'build' || o.kind === 'raze') {
      if (o.target && !has(BUILDINGS, o.target)) issues.push(`objective "${o.id}" unknown building "${o.target}"`);
    } else if (o.kind === 'train') {
      if (o.target && !has(UNITS, o.target)) issues.push(`objective "${o.id}" unknown unit "${o.target}"`);
    } else if (o.kind === 'research') {
      if (o.target && !has(UPGRADES, o.target)) issues.push(`objective "${o.id}" unknown upgrade "${o.target}"`);
    }
  }
  for (const tr of def.triggers) {
    if (tr.when.objective && !objIds.has(tr.when.objective)) {
      issues.push(`trigger references unknown objective "${tr.when.objective}"`);
    }
    for (const a of tr.actions) {
      if (a.type === 'spawn' && !has(UNITS, a.unit)) issues.push(`spawn references unknown unit "${a.unit}"`);
      if (a.type === 'reveal' && !objIds.has(a.objective)) issues.push(`reveal references unknown objective "${a.objective}"`);
    }
  }
  return issues;
}