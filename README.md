# Emberfall: Twilight Accord

A Warcraft II–style real-time strategy game built with **Phaser 3 + TypeScript**, with a twist:
a **dynamic day/night cycle** and a second resource — **moonstone** — that only flows at night.

## The unique twist

- **Day/Night cycle** (75s day / 45s night): at night the world darkens, and *all vision except
  Nightshades shrinks by ~45%*. Raids happen in the dark.
- **Three resources**: **Gold** (mines) + **Wood** (forests — right-click trees with Workers) +
  **Moonstone** (distilled by Keeps only at night). Costs are data-driven across every def.
- **Asymmetric houses**:
  - **Ash Pact** — heavy Gold + Wood steel-and-fortress economy (higher HP/armour, long-reach
    archers, timber catapults, slow `2.4s`/moon Keep drip).
  - **Night Coven** — lean Gold/low-Wood blood-alchemy economy (`covenkeep` distills moonstone
    **2× faster** at `1.2s`/moon, **Moon Distillery** transmutes `30g → 15m` every `12s` at night,
    and `moonsinger` costs **no moonstone** so Coven stays active during daylight while NightShades
    and Dreadbrutes bring dusk power spikes).
- **The AI plays the same rules** — it runs a real economy, build order, research, production,
  defence and night raids (see *AI commanders* below).
- **Hero + ability**: Ash Pact fields the Warden (*Twilight Nova*); Night Coven fields the Hexmother (*Night Shroud*).
  Every ability declares its **cast range** and effect **radius** as data in `src/data/abilities.ts`;
  a cast beyond the cast range fails and never burns the cooldown. The reticle shows both rings.

## AI commanders

The enemy (and, in allied matches, your teammates) is a layered commander: single-concern layers
(economy, build, research, production, military, abilities) ticked over a shared context, reading
per-faction strategy from `src/data/factions.ts` and tuning from `src/data/ai.ts`.

- **Difficulty** — Easy / Normal / Hard, selectable in the menu and persisted. Only Hard carries a
  modest edge (`incomeMul 1.15`); Easy and Normal are honest economies. Difficulty scales decision
  tempo, worker/army caps and wave cadence.
- **Style** — Balanced / Aggressive: how the army is spent (wave size/cadence, retreat threshold,
  defence radius, harass squads, raid weight).
- **Match format** — Duel (1v1) or Alliance (2v2: you + an allied AI vs two enemy AIs). Team ids are
  numeric with alliance relations, so a match fields several commanders on both sides. In Alliance
  the per-slot commander profiles are fixed (`src/data/matches.ts`); the DIFFICULTY/STYLE chips
  apply to Duel.
- **Victory** is coalition-based: raze every opposing team's buildings and workers — a team with
  neither is out; you win when every opposing team is eliminated.

## Classic WC2 core

- Two factions (Ash Pact vs Night Coven), procedurally generated skirmish map
- Workers harvest gold from mines and haul it to your Keep
- Buildings placed with a validity ghost; production queues, rally-free spawn, attack-move, stop orders
- Box selection, right-click context commands, fog of war (explored/visible), minimap with
  click-to-jump, HP/progress bars, toasts, synthesized sound effects — **zero external assets**
  (all sprites are drawn in code, all SFX synthesized with WebAudio)
- Victory: raze every opposing building **and** worker — a team with neither is out; win when every
  opposing team is eliminated. Defeat: lose your whole coalition's buildings and workers.

## The two houses

Both sides share the worker, the keep-as-dropoff rule and the moonstone night economy, and differ
by roster, tech buildings and night economics (mirrored WC2 stat parity — flavour lives in data):

| | Ash Pact | Night Coven |
|---|---|---|
| Keep | `keep` | `covenkeep` |
| Barracks | `barracks` (guard, templar) | `shadowhall` (nightshade) |
| ranged / siege | `range` (archer, catapult) | `moonshrine` (moonsinger, dreadbrute, moonmender) |
| tech | `forge` (steel upgrades only) · `sanctum` (priest, embercaller) | — |
| defence | `tower` → tier-up `ballistatower` | `thornspire` |
| utility | — | `moonwell` (night-only heal aura) |
| night refinery | — | `distillery` (Moon Distillery: 30 gold → 15 moonstone / 12 s at night) |
| hero | `warden` (Twilight Nova) | `hexmother` (Night Shroud) |
| techs | iron edges/mail tiers, dawn torches, warden oath | night sprint, moon ritual tiers, moon tithe |

Counter-play is in the data: templars tank archers, catapults crack buildings, dreadbrutes win
melee but lose to ranged kiting, moonmenders out-heal embercallers at night, and every combat
unit's `tags` describe what it counters.

Both support casters — the Ash **Priest** and the Coven **Moonmender** — mend automatically: the
most wounded ally within the Mend cast range is healed whenever the cooldown is ready, for either
side, and they never chase enemies. The Mend command card still casts manually.

## Progression

- **Veterancy**: combat units gain XP from kills (workers excluded). Veteran / Elite / Legendary
  at 30 / 80 / 160 XP — pips above the health bar, a rank line in the selection panel and a modest
  damage/health bonus per rank. Heroes level on the same curve.
- **Research**: buildings carry upgrade lists (`forge` → iron edges/mail steel tiers, `tower` →
  dawn torches, `moonshrine` → moon rituals, `keep` → warden oath). Progress shows as a bar on
  the building and in the selection panel; the AI researches from its faction profile.
- **Tier-ups**: the Watchtower upgrades in place to the Ballista Tower keeping position, HP ratio,
  queue and rally (`research: '__tier'`).

## Campaign

`src/campaign/` runs missions parallel to skirmish: a data-only `MissionDef` (map seed, start
entities, rules, objectives, triggers, hints) plus a `MissionRunner` that subscribes to the typed
world event bus — the engine never knows a mission exists. Mission select, briefing cards,
an objective tracker panel and context-adaptive victory/defeat overlays are all driven by the def.
Progress lives in `emberfall-campaign-v1` (corrupt data degrades to a fresh campaign).

- **1. The Ash Pact** — tutorial: select → harvest → build → train → rally → first night,
  moonstone and a scripted raid.
- **2. Hold the Dawn** — survive two scripted night waves while keeping the economy alive.
- **3. Break the Coven** — counterattack: march out and raze the Coven Keep.
- **4. Dusk of the Coven** — playable Night Coven mission: build a Moon Distillery, chop wood,
  recruit NightShades at night and raze the Ash Pact Keep (proves campaign is faction-agnostic).

Adding missions (or new factions) needs zero engine changes: use `defineMission(...)` in
`src/campaign/missions/<id>.ts`, list it in `src/campaign/index.ts`, and `validateMission`
automatically checks faction/unit/building/upgrade/objective references at startup. Missions
support any team id (`0..MAX_TEAMS-1`), `extraFactions`, `alliances`, `startWood`,
`harvestKind: 'gold' | 'wood' | 'any'`, and `grant` actions.

## Adding content

Everything is data-first; the registries in `src/data/index.ts` pick it up automatically:

1. **Unit / building / upgrade / ability**: add a def to `src/data/units.ts` (or the matching
   file) with a stable string id **and `role` + `notes`** (the selection panel and tooltips print
   them). `producedAt`, `requires`, `upgradesTo`, `researches`, `abilities` wire the command
   card, AI mix and texture keys (`unit_<id>_<team>`, `bld_<id>_<team>`, `cmd_<id>`,
   `icon_<upgradeId|abilityId>`) with no scene changes. If a name is too long for a command-cell
   label, set `cardLabel` — the grid prints `cellLabel(def)`, tooltips keep the full `name`.
   Ability numbers (`castRange`, `radius`, `damage`, `heal`, `duration`, `buff`, `auto`,
   `requiresWounded`) live only on the `AbilityDef`; effect bodies (in `src/systems/abilities.ts`)
   and cards read them, never a copy. UI text resolves ids through
   `contentName`/`cellName` in `src/data/inspect.ts`. A unit casts only the ability ids listed in
   its `abilities` array: the command card shows one cell per ability id across the selection and
   each cell always casts through the owning selected unit. Healing scope (own team only, never
   across an alliance), target selection and the hp write live in `World`
   (`canHeal`/`unitTargetAt`/`woundedTeamMate`/`healUnit`); effects never re-search targets.
   Building behaviour stays on the def
   too (`attack`, `aura`, `refine` for the Moon Distillery's gold→moonstone night conversion,
   `upgradesTo`); `buildingFacts` renders `attack`/`aura`/`refine` into panel rows and tooltips,
   and `upgradesTo` appears in the building card footer.
2. **Art**: add a drawer to `UNIT_DRAWERS` (32×32 native, baked 1:1) / `BUILDING_DRAWERS`
   (native 32px/tile, `artSize * 2` baked 1:1) in `src/art/` (1px outline, contact shadow,
   team colour blocks, `crescent()` for transparent moons) and an icon glyph in `src/art/icons.ts`.
   UI chrome textures are baked once by `drawUiTextures` in `src/art/ui.ts`.
3. **Faction AI**: extend `src/data/factions.ts` — build order, unit mix, raid unit (`raidCount`),
   hero timing (`heroReserve`), research order and passive timing are all profile data the AI reads.
   Difficulty/behaviour rows and the shared `AI_TUNING` live in `src/data/ai.ts`; a new layer is a
   file in `src/systems/ai/layers/` registered in `AIController`; a new match roster is a setup in
   `src/data/matches.ts`. Team ramps/textures cover `MAX_TEAMS` (4).
4. **Mission**: write `src/campaign/missions/<name>.ts` exporting a `MissionDef`, list it in
   `src/campaign/index.ts`. Objectives use the typed kinds the runner evaluates (`select`,
   `harvest`, `build`, `train`, `research`, `kill`, `raze`, `survive`, `rally`); triggers fire on
   mission time, day/night phase or objective completion.
5. **Balance**: numbers live only in the data modules and `src/config.ts` — never inline tunables
   in logic. `src/data/inspect.ts` turns defs into panel rows and tooltip cards, so UI text is
   generated from the same numbers the sim reads — never a second copy.

Saves are versioned (`emberfall-save-v3`, seed + entity deltas by string id incl. wood and
worker carry kind); older or corrupt saves are discarded with a toast, never half-applied.

## Design lineage (what we borrow, what stays ours)

Studied before expanding the rosters and campaign:

- **Warcraft II** — mirrored stat parity between the two houses with faction flavour carried by
  upgrades and a few exclusive units, not by divergent base stats. Borrowed: the Ash Pact and the
  Night Coven share structure (same workers, same keep-as-dropoff rule) and differ by roster,
  tech and night economics.
- **Warcraft III** — heroes level from kill XP; tech trees gate advanced units behind buildings.
  Borrowed: veterancy ranks on combat units and `requires` gates on unit/building defs.
- **Age of Empires II** — civilization tech trees as "same skeleton, limited options", plus
  additive blacksmith-style upgrade tiers. Borrowed: two-tier weapon/armor chains per house and
  faction-scoped upgrade targets.
- **StarCraft II campaigns** — one gimmick per mission, tutorials that teach a single mechanic at
  a time. Borrowed: the mission framework in `src/campaign/` — data-only `MissionDef`s, scripted
  triggers, and a tutorial that teaches harvest → build → train → rally → night in that order.

What stays **Emberfall-specific**: night is both danger and fortune. Moonstone only flows at night
from Keeps; vision shrinks for everyone except NightShades; the Night Coven raids after dusk.
New content reinforces this — Coven techs peak at night, Ash Pact techs buy night defence, and no
mission drops the day/night cycle.

## Run it

```bash
npm install
npm run dev      # http://localhost:8000
npm run build    # type-check + production bundle in dist/
```

## Controls

| Input | Action |
|---|---|
| Left-drag / left-click | Box select / select |
| Right-click | Move · attack · harvest gold (Worker selected) |
| WASD / arrows / screen edges | Scroll camera |
| Middle-drag | Pan camera |
| Minimap click / drag | Jump camera |
| P / SPACE | Quick pause |
| ESC | Cancel modes / pause menu |
| H | Field manual |
| Hover a command card or resource chip | Tooltip: role, cost, live stats, what blocks it now |

Select a **Worker** → command card shows building options.
Select a **building** → command card shows trainable units (NightShade appears at night).
Select the **Warden** → Twilight Nova button.

## Structure

```
src/
  config.ts            Team/MAX_TEAMS, globals & view metrics (balance lives in data/)
  main.ts              Phaser bootstrap + __EMBERFALL__ eval hooks
  data/                defs + stat pipeline + inspect.ts + ai.ts (difficulty/behaviour) + matches.ts (rosters)
  campaign/            MissionDef types, runner, progress state, missions/
  textures.ts          procedural sprite/terrain generation
  art/                 palette, pixel kit, unit/building/icon drawers, UI skin
  ui/                  hover-tooltip surface
  save.ts              save schema v4 + validation
  utils/               rng, synthesized audio
  world/               TileMap (gen + corridors), A* pathfinding, fog, day/night, World sim
  entities/            Entity, Unit (state machine), Building, Projectile
  systems/             layered AI commander (ai/ layers + context), abilities, aiPrefs
  scenes/              Boot, Menu, MissionSelect, Game (sim + HUD + input)
```