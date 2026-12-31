// ============================================================
// Structured content facts: turns defs into the rows, lines and
// tooltip cards the HUD shows. Pure data — no Phaser, no
// entities. Every number here comes from the def or the stat
// pipeline, so UI text can never drift from balance.
// ============================================================
import { TILE } from '../config';
import type { UnitStats } from './stats';
import { ABILITIES } from './abilities';
import { UNITS } from './units';
import { BUILDINGS } from './buildings';
import { UPGRADES } from './upgrades';
import type { AbilityDef, BuildingDef, Cost, Effect, UnitDef, UpgradeDef } from './types';

export interface Fact {
  label: string;
  value: string;
}

export interface Card {
  title: string;
  subtitle?: string;
  body?: string;
  facts: Fact[];
  footer?: string;
}

/** command-cell label: the short label when set, else the full name */
export function cellLabel(def: { name: string; cardLabel?: string }): string {
  return def.cardLabel ?? def.name;
}

const hasOwn = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

/** display name for any content id (falls back to the id for unknowns) */
export function contentName(id: string): string {
  if (hasOwn(UNITS, id)) return UNITS[id].name;
  if (hasOwn(BUILDINGS, id)) return BUILDINGS[id].name;
  if (hasOwn(UPGRADES, id)) return UPGRADES[id].name;
  if (hasOwn(ABILITIES, id)) return ABILITIES[id].name;
  return id;
}

/** command-cell-width display name: the short label when set */
export function cellName(id: string): string {
  if (hasOwn(UNITS, id)) return cellLabel(UNITS[id]);
  if (hasOwn(BUILDINGS, id)) return cellLabel(BUILDINGS[id]);
  if (hasOwn(UPGRADES, id)) return cellLabel(UPGRADES[id]);
  if (hasOwn(ABILITIES, id)) return ABILITIES[id].name;
  return id;
}

/** `130g`, `90g+40w+15m`, `free` */
export function costLine(cost: Cost): string {
  const parts: string[] = [];
  if (cost.gold > 0) parts.push(`${cost.gold}g`);
  if (cost.wood > 0) parts.push(`${cost.wood}w`);
  if (cost.moon > 0) parts.push(`${cost.moon}m`);
  return parts.length ? parts.join('+') : 'free';
}

const tiles = (px: number): string => `${(px / TILE).toFixed(1)} tiles`;

/** unit rows; `live` (pipeline-resolved) wins over base def stats */
export function unitFacts(def: UnitDef, live?: UnitStats): Fact[] {
  const maxHp = Math.round(live?.maxHp ?? def.stats.hp);
  const damage = Math.round(live?.damage ?? def.stats.damage);
  const armor = live?.armor ?? def.stats.armor;
  const range = live?.range ?? def.stats.range;
  const cooldown = live?.cooldown ?? def.stats.cooldown;
  const speed = live?.speed ?? def.stats.speed;
  const sight = live?.sight ?? def.stats.sight;
  return [
    { label: 'HP / Dmg', value: `${maxHp} / ${damage}` },
    { label: 'Armor', value: `${armor}` },
    { label: 'Range', value: range <= TILE ? 'Melee' : tiles(range) },
    { label: 'Cooldown', value: `${cooldown.toFixed(1)}s` },
    { label: 'Speed', value: tiles(speed) + '/s' },
    { label: 'Sight', value: `${sight.toFixed(1)} tiles` }
  ];
}

export function buildingFacts(def: BuildingDef): Fact[] {
  const facts: Fact[] = [
    { label: 'HP', value: `${def.hp}` },
    { label: 'Footprint', value: `${def.size}×${def.size}` },
    { label: 'Sight', value: `${def.sight} tiles` }
  ];
  if (def.attack) {
    facts.push({
      label: 'Attack',
      value: `${def.attack.damage} dmg / ${tiles(def.attack.range)} / ${def.attack.cooldown}s`
    });
  }
  if (def.aura) {
    facts.push({
      label: 'Aura',
      value: `${tiles(def.aura.radius)} / ${def.aura.heal}/s${def.aura.nightOnly ? ' / night only' : ''}`
    });
  }
  if (def.moonAtNight) {
    facts.push({
      label: 'Moonstone',
      value: def.moonInterval ? `1m / ${def.moonInterval}s at night` : 'Distills at night'
    });
  }
  if (def.refine) {
    facts.push({
      label: 'Refines',
      value: `${def.refine.gold}g → ${def.refine.moon}m / ${def.refine.interval}s${def.refine.nightOnly ? ' / night' : ''}`
    });
  }
  facts.push({
    label: 'Built by',
    value: def.raisedBy.includes('worker') ? 'Workers' : 'Tier-up only'
  });
  return facts;
}

const STAT_LABEL: Record<string, string> = {
  damage: 'damage', speed: 'speed', sight: 'sight', range: 'range',
  cooldown: 'attack cooldown', armor: 'armor', hp: 'health',
  nightDamage: 'night damage', nightSpeed: 'night speed',
  nightSightFlat: 'night sight', moonIncome: 'moon income'
};

const FACTION_LABEL: Record<string, string> = {
  ash: 'Ash Pact', coven: 'Night Coven', both: 'both houses'
};

function targetLabel(e: Effect): string {
  const t = e.target;
  if (t.all) return 'all units';
  if (t.unitIds) return t.unitIds.map(contentName).join(', ');
  const parts: string[] = [];
  if (t.factions) parts.push(t.factions.map(f => FACTION_LABEL[f] ?? f).join(' + '));
  if (t.tags) parts.push(t.tags.join('/'));
  if (parts.length > 0) return `${parts.join(' ')} units`;
  return 'all units';
}

/** stats whose additive value is a fraction of a percent, not a flat number */
const PERCENT_STATS = new Set(['nightDamage', 'nightSpeed', 'moonIncome']);

function effectLine(e: Effect): string {
  let value: string;
  if (PERCENT_STATS.has(e.stat)) {
    value = e.op === 'add'
      ? `${e.value > 0 ? '+' : ''}${Math.round(e.value * 100)}%`
      : `${Math.round((e.value - 1) * 100)}%`;
  } else {
    value = e.op === 'add' ? `+${e.value}` : `${Math.round((e.value - 1) * 100)}%`;
  }
  const target = e.stat === 'moonIncome' ? 'your Keeps' : targetLabel(e);
  return `${value} ${STAT_LABEL[e.stat] ?? e.stat} — ${target}`;
}

/** one line per effect so panel/tooltip text mirrors balance exactly */
export function upgradeEffectLines(def: UpgradeDef): string[] {
  return def.effects.map(effectLine);
}

/** one tooltip fact summarising what an ability does, from the def */
function abilityFact(id: string): Fact {
  const def = ABILITIES[id];
  const bits: string[] = [];
  if (def.damage) bits.push(`${def.damage} dmg`);
  if (def.heal) bits.push(`Heal ${def.heal}`);
  if (def.mode === 'point' && def.radius) bits.push(`radius ${tiles(def.radius)}`);
  if (def.mode === 'self' && def.duration) bits.push(`${def.duration}s`);
  if (def.buff) bits.push(`×${def.buff.speedMul} speed · +${def.buff.sightFlat} sight`);
  bits.push(`${def.cooldown}s`);
  if (def.auto) bits.push('autocast');
  return { label: def.name, value: bits.join(' · ') };
}

export function unitCard(def: UnitDef): Card {
  return {
    title: def.name,
    subtitle: `${def.role} · ${costLine(def.cost)} · ${def.trainTime}s`,
    body: `${def.blurb} ${def.notes}`,
    facts: [...unitFacts(def), ...def.abilities.map(abilityFact)],
    footer: `Trains at ${def.producedAt.map(contentName).join(', ')}`
  };
}

export function buildingCard(def: BuildingDef): Card {
  const parts: string[] = [];
  if (def.trains.length) parts.push(`Trains: ${def.trains.map(contentName).join(', ')}`);
  if (def.researches.length) parts.push(`Researches: ${def.researches.map(contentName).join(', ')}`);
  if (def.upgradesTo) parts.push(`Upgrades to ${contentName(def.upgradesTo.to)}`);
  return {
    title: def.name,
    subtitle: `${def.role} · ${costLine(def.cost)}`,
    body: `${def.blurb} ${def.notes}`,
    facts: buildingFacts(def),
    footer: parts.length ? parts.join(' · ') : undefined
  };
}

export function upgradeCard(def: UpgradeDef): Card {
  return {
    title: def.name,
    subtitle: `${costLine(def.cost)} · ${def.researchTime}s`,
    body: def.blurb,
    facts: upgradeEffectLines(def).map(line => {
      const cut = line.indexOf(' — ');
      return cut < 0
        ? { label: line, value: '' }
        : { label: line.slice(0, cut), value: line.slice(cut + 3) };
    }),
    footer: `Researched at ${def.researchedAt.map(contentName).join(', ')}`
  };
}

export function abilityCard(def: AbilityDef): Card {
  const facts: Fact[] = [{ label: 'Cooldown', value: `${def.cooldown}s` }];
  if (def.mode !== 'self') facts.push({ label: 'Cast range', value: tiles(def.castRange ?? 0) });
  if (def.mode === 'point') facts.push({ label: 'Radius', value: tiles(def.radius ?? 0) });
  if (def.mode === 'unit' && def.heal) facts.push({ label: 'Heal', value: `${def.heal}` });
  if (def.mode === 'self') facts.push({ label: 'Duration', value: `${def.duration}s` });
  if (def.buff) facts.push({ label: 'Buff', value: `×${def.buff.speedMul} speed · +${def.buff.sightFlat} sight` });
  if (def.auto) facts.push({ label: 'Autocast', value: 'wounded allies' });
  return { title: def.name, body: def.blurb, facts };
}