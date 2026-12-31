// ============================================================
// Emberfall: Twilight Accord — global config & balance data
// ============================================================

export const TILE = 32;
export const MAP_W = 64;
export const MAP_H = 64;
export const WORLD_W = MAP_W * TILE;
export const WORLD_H = MAP_H * TILE;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const HUD_TOP = 48;
export const HUD_BOTTOM = 168;
export const MINIMAP_SIZE = 160;

// --- Day / night cycle (the unique twist) ---
export const DAY_LENGTH = 75;      // seconds of daylight
export const NIGHT_LENGTH = 45;    // seconds of night
export const NIGHT_TRANSITION = 8; // seconds of fade at dusk/dawn edges
export const NIGHT_SIGHT_MULT = 0.55;   // vision multiplier at night (non-Nightshades)
export const NIGHT_DAMAGE_MULT = 1.3;   // Nightshade damage buff at night
export const NIGHT_SPEED_MULT = 1.15;   // Nightshade speed buff at night

// --- Economy ---
export const START_GOLD = 350;
export const START_WOOD = 180;
export const MOON_CAP = 300;
export const MOON_INTERVAL = 2.0;    // default seconds per moonstone drip per Keep at night
export const HARVEST_TIME = 1.5;     // seconds per gold harvest cycle
export const CARRY_AMOUNT = 12;      // gold per haul
export const WOOD_HARVEST_TIME = 1.6; // seconds per wood chop cycle
export const CARRY_WOOD = 10;        // wood per haul

// --- Construction / production ---
export const CONSTRUCT_TIME = 12;  // seconds for a building to finish
export const QUEUE_LIMIT = 5;

// --- Teams ---
// Team ids are numeric data, not an enum: a match fields up to MAX_TEAMS
// slots with alliance relations, so hostility is world.areEnemies(a, b).
export const MAX_TEAMS = 4;
export const Team = { Player: 0, Enemy: 1 } as const;
export type Team = number;

// --- Terrain ---
export enum Tile { Water = 0, Grass = 1, Dirt = 2, Rock = 3, Tree = 4, Gold = 5 }

// Player base bottom-left, enemy base top-right; teams 2/3 fill the other
// corners for >2-player matches (first two entries are unchanged so 2-team
// maps stay byte-identical).
export const SPAWNS = [
  { x: 10, y: MAP_H - 11 },
  { x: MAP_W - 11, y: 10 },
  { x: 10, y: 10 },
  { x: MAP_W - 11, y: MAP_H - 11 }
];

export const TEAM_COLORS = [0x2e6fd8, 0xd23b2f, 0x3fae5a, 0xe8b23c];

// Saves store string ids + a version marker; older schemas are
// discarded with a toast rather than half-applied.
export const SAVE_KEY = 'emberfall-save-v3';
export const CAMPAIGN_KEY = 'emberfall-campaign-v1';
/** persisted AI difficulty/behaviour choice (menu selectors) */
export const AI_PREFS_KEY = 'emberfall-ai-prefs';

export const MINIMAP_COLORS: Record<Tile, string> = {
  [Tile.Water]: '#2a5f70',
  [Tile.Grass]: '#6f9440',
  [Tile.Dirt]: '#8a6f47',
  [Tile.Rock]: '#6f6b66',
  [Tile.Tree]: '#35501f',
  [Tile.Gold]: '#d8a93c'
};