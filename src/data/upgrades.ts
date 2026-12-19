// ============================================================
// Research upgrades. Declarative stat modifiers applied through
// the pipeline in stats.ts — defs are never mutated. researchedAt
// names the buildings hosting the research; requires gates chains.
// ============================================================
import type { UpgradeDef } from './types';

export const UPGRADES: Record<string, UpgradeDef> = {};