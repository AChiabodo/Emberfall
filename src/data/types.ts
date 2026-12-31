// ============================================================
// Content definition types. Every unit, building, upgrade,
// ability and faction is a plain record keyed by a stable
// string id; gameplay reads behaviour from these defs instead
// of branching on enums or literal names.
// ============================================================

export interface Cost {
  gold: number;
  wood: number;
  moon: number;
}

export interface Stats {
  hp: number;
  speed: number;      // px/s
  sight: number;      // tiles
  damage: number;
  range: number;      // px
  cooldown: number;   // seconds between attacks
  armor: number;      // flat damage reduction
}

export interface UnitDef {
  id: string;
  name: string;
  /** short label for command-card cells when `name` does not fit */
  cardLabel?: string;
  blurb: string;
  role: string;             // 1-3 word category, shown in panel/tooltip
  notes: string;            // one line on using or countering it
  faction: string;          // faction id, or 'both' for shared units
  cost: Cost;
  trainTime: number;        // seconds
  producedAt: string[];     // building ids
  stats: Stats;
  tags: string[];           // worker, harvest, melee, ranged, caster, heavy, night, hero, support
  abilities: string[];
  nightVision?: boolean;    // keeps full sight at night
  nightOnly?: boolean;      // may only be recruited at night
  requires?: string[];      // building or upgrade ids that must exist first
}

export interface BuildingDef {
  id: string;
  name: string;
  /** short label for command-card cells when `name` does not fit */
  cardLabel?: string;
  blurb: string;
  role: string;             // 1-3 word category, shown in panel/tooltip
  notes: string;            // one line on using or countering it
  faction: string;
  cost: Cost;
  size: number;             // footprint in tiles; art must match size * TILE
  hp: number;
  sight: number;
  trains: string[];
  researches: string[];
  dropoff: boolean;         // workers deposit gold & wood here
  moonAtNight: boolean;     // distills moonstone while night lasts
  moonInterval?: number;    // per-building drip interval override (seconds)
  isKeep?: boolean;         // the win-condition keep + team keep reference
  raisedBy: string[];       // unit ids that may raise this building
  attack?: { damage: number; range: number; cooldown: number };
  upgradesTo?: { to: string; cost: Cost; time: number };
  aura?: { radius: number; heal: number; tags: string[]; nightOnly?: boolean };
  /** night-time gold→moonstone conversion (Moon Distillery); numbers are data */
  refine?: { gold: number; moon: number; interval: number; nightOnly?: boolean };
  artSize: [number, number];
  requires?: string[];
}

/** stats an upgrade effect may modify */
export type StatName =
  | 'damage' | 'speed' | 'sight' | 'range' | 'cooldown' | 'armor' | 'hp'
  | 'nightDamage' | 'nightSpeed' | 'nightSightFlat' | 'moonIncome';

export interface EffectTarget {
  unitIds?: string[];
  tags?: string[];
  factions?: string[];
  all?: boolean;            // every unit (faction-agnostic)
}

export interface Effect {
  target: EffectTarget;
  stat: StatName;
  op: 'add' | 'mul';
  value: number;
}

export interface UpgradeDef {
  id: string;
  name: string;
  /** short label for command-card cells when `name` does not fit */
  cardLabel?: string;
  blurb: string;
  faction: string;
  cost: Cost;
  researchTime: number;     // seconds
  researchedAt: string[];   // building ids that host this research
  requires: string[];
  effects: Effect[];
}

export type AbilityMode = 'point' | 'unit' | 'self';

export interface AbilityDef {
  id: string;
  name: string;
  blurb: string;
  icon: string;
  cooldown: number;
  mode: AbilityMode;
  castRange?: number;       // px from caster to target point/unit
  radius?: number;          // px effect area for point blasts, click slop for unit mode
  damage?: number;          // point-blast damage
  heal?: number;            // unit-mode heal amount
  duration?: number;        // seconds, self mode
  /** self-mode stat buff numbers (e.g. Night Shroud); read by the effect and cards */
  buff?: { speedMul: number; sightFlat: number };
  auto?: 'wounded-ally';    // support casters fire it on their own
  /** unit-mode: the picked target must be below max hp (heals); engine reads this, never the effect id */
  requiresWounded?: boolean;
  effect: string;           // key into the ability effect registry in systems/abilities
}

export interface AiProfile {
  workerTarget: (t: number) => number;
  buildOrder: Array<{ id: string; atTime: number; reserve: number; count: number }>;
  unitMix: Array<{ id: string; weight: number }>;   // id or tag
  raidUnit: string | null;
  raidMoonReserve: number;
  /** living + queued raiders the profile keeps in reserve at night */
  raidCount: number;
  heroUnit: string | null;
  heroAfter: number;
  /** gold held back so the hero never empties the war chest */
  heroReserve: number;
  researchOrder: string[];
  passiveUntil: number;     // no army/waves before this sim time
}

export interface FactionDef {
  id: string;
  name: string;
  blurb: string;
  team: number;
  keepId: string;
  ai: AiProfile;
}