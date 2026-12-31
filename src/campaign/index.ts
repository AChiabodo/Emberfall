// Registry of campaign missions: the index the select screen,
// unlock chain and runner all read from. Adding mission N+1 (or a
// mission for a new faction) is one file plus one line here.
import type { MissionDef } from './types';
import { validateMission } from './validate';
import { MISSION_FIRST_NIGHT } from './missions/first-night';
import { MISSION_HOLD_THE_DAWN } from './missions/hold-the-dawn';
import { MISSION_BREAK_THE_COVEN } from './missions/break-the-coven';
import { MISSION_DUSK_OF_THE_COVEN } from './missions/dusk-of-the-coven';

export const MISSIONS: MissionDef[] = [
  MISSION_FIRST_NIGHT,
  MISSION_HOLD_THE_DAWN,
  MISSION_BREAK_THE_COVEN,
  MISSION_DUSK_OF_THE_COVEN
];

/** Validate every registered mission (safe to run at startup or in audits). */
export function validateAllMissions(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const m of MISSIONS) {
    const issues = validateMission(m);
    if (issues.length) out[m.id] = issues;
  }
  return out;
}

const startupIssues = validateAllMissions();
for (const [id, issues] of Object.entries(startupIssues)) {
  console.warn(`[campaign] ${id}: ${issues.join('; ')}`);
}

export function missionById(id: string): MissionDef | null {
  return MISSIONS.find(m => m.id === id) ?? null;
}

export function nextMissionId(id: string): string | null {
  const i = MISSIONS.findIndex(m => m.id === id);
  return i >= 0 && i + 1 < MISSIONS.length ? MISSIONS[i + 1].id : null;
}