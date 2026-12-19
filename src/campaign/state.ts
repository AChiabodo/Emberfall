// ============================================================
// Campaign progress: separate storage key from skirmish saves.
// Corrupt or foreign data degrades to a fresh campaign; the
// caller surfaces a toast so the player knows why.
// ============================================================
import { CAMPAIGN_KEY } from '../config';

export interface CampaignState {
  completed: string[];
  corrupt: boolean;
}

export function loadCampaign(): CampaignState {
  let raw: string | null = null;
  try { raw = localStorage.getItem(CAMPAIGN_KEY); } catch { return { completed: [], corrupt: false }; }
  if (!raw) return { completed: [], corrupt: false };
  try {
    const parsed = JSON.parse(raw) as { completed?: unknown };
    if (!parsed || !Array.isArray(parsed.completed)) throw new Error('bad shape');
    const completed = parsed.completed.filter((id): id is string => typeof id === 'string');
    return { completed, corrupt: false };
  } catch {
    return { completed: [], corrupt: true };
  }
}

export function markComplete(id: string): CampaignState {
  const state = loadCampaign();
  if (!state.completed.includes(id)) state.completed.push(id);
  try { localStorage.setItem(CAMPAIGN_KEY, JSON.stringify({ completed: state.completed })); } catch { /* no storage */ }
  return state;
}

export function isUnlocked(state: CampaignState, unlockedBy: string | null): boolean {
  return unlockedBy === null || state.completed.includes(unlockedBy);
}