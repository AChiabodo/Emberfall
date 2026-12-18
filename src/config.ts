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
export const MOON_CAP = 300;
export const MOON_INTERVAL = 1.6;  // seconds per moonstone drip per completed Keep at night
export const HARVEST_TIME = 1.5;   // seconds per harvest cycle
export const CARRY_AMOUNT = 12;    // gold per haul

// --- Construction / production ---
export const CONSTRUCT_TIME = 12;  // seconds for a building to finish
export const QUEUE_LIMIT = 5;

// --- Hero ability: Twilight Nova ---
export const NOVA_DAMAGE = 50;
export const NOVA_RADIUS = 85;
export const NOVA_COOLDOWN = 25;

// --- Teams ---
export enum Team { Player = 0, Enemy = 1 }

// --- Terrain ---
export enum Tile { Water = 0, Grass = 1, Dirt = 2, Rock = 3, Tree = 4, Gold = 5 }

// --- Unit types ---
export enum UnitType { Worker = 0, Guard = 1, Archer = 2, NightShade = 3, Hero = 4 }

// --- Building types ---
export enum BuildingType { Keep = 0, Barracks = 1, Range = 2, Tower = 3 }

export interface UnitDef {
  name: string;
  hp: number;
  speed: number;       // px/s
  sight: number;       // tiles
  damage: number;
  range: number;       // px
  cooldown: number;    // seconds between attacks
  costGold: number;
  costMoon: number;
  trainTime: number;   // ms
  melee: boolean;
  harvest: boolean;
  nightShade: boolean; // night-buffed unit, full night vision
  hero: boolean;
}

export const UNIT_DEFS: Record<UnitType, UnitDef> = {
  [UnitType.Worker]: {
    name: 'Worker', hp: 50, speed: 72, sight: 3, damage: 5, range: 22, cooldown: 1.2,
    costGold: 60, costMoon: 0, trainTime: 6000, melee: true, harvest: true, nightShade: false, hero: false
  },
  [UnitType.Guard]: {
    name: 'Guard', hp: 140, speed: 66, sight: 5, damage: 13, range: 28, cooldown: 1.0,
    costGold: 130, costMoon: 0, trainTime: 9000, melee: true, harvest: false, nightShade: false, hero: false
  },
  [UnitType.Archer]: {
    name: 'Archer', hp: 75, speed: 68, sight: 6, damage: 11, range: 150, cooldown: 1.3,
    costGold: 150, costMoon: 0, trainTime: 9000, melee: false, harvest: false, nightShade: false, hero: false
  },
  [UnitType.NightShade]: {
    name: 'NightShade', hp: 100, speed: 100, sight: 7, damage: 17, range: 26, cooldown: 0.75,
    costGold: 90, costMoon: 25, trainTime: 7000, melee: true, harvest: false, nightShade: true, hero: false
  },
  [UnitType.Hero]: {
    name: 'Warden', hp: 340, speed: 80, sight: 7, damage: 24, range: 30, cooldown: 0.9,
    costGold: 250, costMoon: 0, trainTime: 20000, melee: true, harvest: false, nightShade: false, hero: true
  }
};

export interface BuildingDef {
  name: string;
  hp: number;
  sight: number;       // tiles
  costGold: number;
  size: number;        // tiles per side
  trains: UnitType[];
  dropoff: boolean;    // workers deposit gold here
  moonAtNight: boolean;
  attack?: { damage: number; range: number; cooldown: number };
}

export const BUILDING_DEFS: Record<BuildingType, BuildingDef> = {
  [BuildingType.Keep]: {
    name: 'Keep', hp: 950, sight: 6, costGold: 500, size: 3,
    trains: [UnitType.Worker, UnitType.Hero, UnitType.NightShade], dropoff: true, moonAtNight: true
  },
  [BuildingType.Barracks]: {
    name: 'Barracks', hp: 650, sight: 5, costGold: 250, size: 2,
    trains: [UnitType.Guard], dropoff: false, moonAtNight: false
  },
  [BuildingType.Range]: {
    name: 'Range', hp: 550, sight: 5, costGold: 300, size: 2,
    trains: [UnitType.Archer], dropoff: false, moonAtNight: false
  },
  [BuildingType.Tower]: {
    name: 'Watchtower', hp: 420, sight: 7, costGold: 220, size: 1,
    trains: [], dropoff: false, moonAtNight: false,
    attack: { damage: 15, range: 190, cooldown: 0.9 }
  }
};

// Player base bottom-left, enemy base top-right
export const SPAWNS = [
  { x: 10, y: MAP_H - 11 },
  { x: MAP_W - 11, y: 10 }
];

export const TEAM_COLORS = [0x2e6fd8, 0xd23b2f];

export const SAVE_KEY = 'emberfall-save-v1';

export const MINIMAP_COLORS: Record<Tile, string> = {
  [Tile.Water]: '#173a6b',
  [Tile.Grass]: '#3c7a3c',
  [Tile.Dirt]: '#7a674a',
  [Tile.Rock]: '#6e7480',
  [Tile.Tree]: '#245224',
  [Tile.Gold]: '#d8a93c'
};