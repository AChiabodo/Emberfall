// Registry of campaign missions: the index the select screen,
// unlock chain and runner all read from. Mission order is this
// array's order.
import type { MissionDef } from './types';
import { MISSION_FIRST_NIGHT } from './missions/first-night';
import { MISSION_HOLD_THE_DAWN } from './missions/hold-the-dawn';
import { MISSION_BREAK_THE_COVEN } from './missions/break-the-coven';

export const MISSIONS: MissionDef[] = [
  MISSION_FIRST_NIGHT,
  MISSION_HOLD_THE_DAWN,
  MISSION_BREAK_THE_COVEN
];

export function missionById(id: string): MissionDef | null {
  return MISSIONS.find(m => m.id === id) ?? null;
}

export function nextMissionId(id: string): string | null {
  const i = MISSIONS.findIndex(m => m.id === id);
  return i >= 0 && i + 1 < MISSIONS.length ? MISSIONS[i + 1].id : null;
}