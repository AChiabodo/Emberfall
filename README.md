# Emberfall: Twilight Accord

A Warcraft II–style real-time strategy game built with **Phaser 3 + TypeScript**, with a twist:
a **dynamic day/night cycle** and a second resource — **moonstone** — that only flows at night.

## The unique twist

- **Day/Night cycle** (75s day / 45s night): at night the world darkens, and *all vision except
  Nightshades shrinks by ~45%*. Raids happen in the dark.
- **Moonstone economy**: completed Keeps distill moonstone while night lasts. It funds the
  **NightShade** — a fast, hard-hitting unit that can *only be recruited at night* and sees (and
  buffs) in the dark. Gold funds everything else, so night forces a gamble: expand your night
  economy or turtle and guard your miners.
- **The AI plays the same rules** — it queues Nightshades after dusk and sends night raids.
- **Hero + ability**: each side can field one Warden with *Twilight Nova* (targeted AoE burst).

## Classic WC2 core

- Two factions (Ash Pact vs Night Coven), procedurally generated skirmish map
- Workers harvest gold from mines and haul it to your Keep
- Buildings: Keep, Barracks, Range, Watchtower (auto-attacking) — placed with a validity ghost
- Unit production queues, rally-free spawn, attack-move, stop orders
- Box selection, right-click context commands, fog of war (explored/visible), minimap with
  click-to-jump, HP/progress bars, toasts, synthesized sound effects — **zero external assets**
  (all sprites are drawn in code, all SFX synthesized with WebAudio)
- Victory: raze every enemy building. Defeat: lose all buildings and workers.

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
| Minimap click | Jump camera |
| ESC | Cancel placement / targeting / selection |
| H | Field manual |

Select a **Worker** → command card shows building options.
Select a **building** → command card shows trainable units (NightShade appears at night).
Select the **Warden** → Twilight Nova button.

## Structure

```
src/
  config.ts            all balance data & constants
  textures.ts          procedural sprite/terrain generation
  utils/               rng, synthesized audio
  world/               TileMap (gen + corridors), A* pathfinding, fog, day/night, World sim
  entities/            Entity, Unit (state machine), Building, Projectile
  systems/             EnemyAI controller
  scenes/              Boot, Menu, Game (sim + HUD + input)
```