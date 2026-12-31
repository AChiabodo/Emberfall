# AGENTS.md — Emberfall: Twilight Accord

WC2-style RTS (Phaser 3.80 + TypeScript strict + Vite). Zero external assets: every sprite is
drawn in code (`src/textures.ts`), every sound synthesized (`src/utils/audio.ts`). Keep that
constraint absolute — no image/audio files, no new npm dependencies.

Gameplay, twist design (day/night + moonstone), and the control table live in `README.md`;
this file covers how to work in the repo safely. Balance numbers live in `src/config.ts`
only — never inline a tunable in logic.

## Workflow

1. Edit. Then `npx tsc --noEmit` — done means zero errors.
2. `npm run build` — done means bundle succeeds (chunk-size warning is known and acceptable).
3. Verify the changed behavior in a browser, not just in the compiler: dev server
   (`npm run dev`, port 8000; if another server holds it Vite prints a fallback port such as
   8001 — trust the printed URL), then drive the game through the checks below.
4. Commit on `main` with a one-line imperative message, one commit per fix/feature.
   `shots/` is gitignored: verification screenshots stay out of commits.

A change is done when step 3 observed the new behavior (an eval state or a screenshot),
never when the code merely compiles.

## Layout

- `src/config.ts` — globals, `MAX_TEAMS`, `Team` (const + `type Team = number`), `SPAWNS`,
  `SAVE_KEY`/`CAMPAIGN_KEY`/`AI_PREFS_KEY`, view metrics. Balance numbers live in `src/data/*`,
  not here.
- `src/data/` — `types.ts` (UnitDef/BuildingDef/UpgradeDef/AbilityDef/FactionDef, each with
  `role`/`notes`; optional `cardLabel` for command-cell labels; AbilityDef carries the ability
  numbers incl. `requiresWounded`; auras/refine numbers on BuildingDef), `stats.ts` (rank curve +
  stat pipeline), `inspect.ts` (defs → panel rows and tooltip
  cards; `contentName`/`cellName`/`cellLabel` resolve display names; no Phaser/entity imports),
  per-entity def files (`abilities.ts` is pure defs — no sim imports), `factions.ts` (AI
  profiles), `ai.ts` (difficulty/behaviour rows + shared `AI_TUNING`), `matches.ts` (match
  rosters: slots + alliances). Registries in `index.ts` are the only lookup surface.
- `src/campaign/` — `types.ts` (MissionDef), `runner.ts` (event-bus driven objective/trigger eval),
  `state.ts` (`CAMPAIGN_KEY` progress), `missions/` one data file per mission + `index.ts` registry.
- `src/save.ts` — save schema v2 (string ids, seed + deltas, per-team `gold/moon/upgrades`,
  optional `ai`/`setup`) and validation.
- `src/ui/tooltip.ts` — the single hover-tooltip surface (spec in, panel out); every command card
  and resource chip feeds it.
- `src/art/` — palette, pixel kit, unit/building/icon drawers keyed by content id, UI skin.
- `src/main.ts` — Phaser bootstrap; exposes `window.__EMBERFALL__` (the game) for eval-based testing.
- `src/textures.ts` — iterates the registries; every texture key derives from a def id.
- `src/entities/` — `Entity` base; `Unit`, `Building`, `Projectile` own their own state and motion.
- `src/world/` — `TileMap`, `Pathfinding`, `Fog`, `DayNight`; `World` mediates orders, combat,
  economy, spawns. Entities never reach across into each other; go through `World`.
- `src/systems/abilities.ts` — ability effect bodies keyed by `AbilityDef.effect`;
  `applyAbility(world, caster, def, target)` runs the effect on the target World already resolved.
- `src/systems/AIController.ts` — thin commander orchestrator: ticks the layers in `ai/layers/`
  (economy, build, research, production, military, abilities) over a shared `AIContext`
  (`ai/context.ts`); `src/systems/aiPrefs.ts` persists the menu's difficulty/style choice.
- `src/scenes/` — `BootScene`, `MenuScene`, `MissionSelectScene`, `GameScene`. `GameScene` owns input, camera, HUD,
  placement ghosts, pause menu, save/load.
- `src/utils/` — seeded `rng`, WebAudio `audio` (sfx).

## Invariants that have bitten us

- **Never truthiness-test enum-valued fields.** `BuildingType.Keep === 0` and `UnitType.Worker === 0`
  are falsy: compare with `!== null` / `=== type`. This once made Keep placement silently dead.
- **`scene.restart()` reuses the scene instance.** `GameScene.create()` must reset every per-game
  field (selection, placing, pause, toasts, seed caches, camera/drag anchors, modal flags), or
  state leaks into the next skirmish. `buildHUD()` *pushes* into `selFactL/selFactV/selPips/
  selQueuePips`, so create() re-creates those arrays too — stale destroyed Texts throw on the
  first panel clear and freeze the loop.
- **Construction is proximity-based.** A site only progresses while a friendly worker stands within
  reach (up to three speed it up); `GameScene.tryPlace` and the AI `AIContext.raise` →
  `assignBuilders` dispatch workers to the site. Any new "place building" path must do the same or
  the building stalls.
- **Harvest arrival is distance-first**, not path-exhaustion: crowd separation push exceeds the
  move step, so phases (`toMine`/`mining`/`toDrop`) check distance to the target. Idle workers with
  a mine still assigned re-path (self-heal); `World.nearestDropoff` falls back to any completed own
  building so loaded workers never strand.
- **Fog is one low-res canvas texture** (`fogTex`, MAP_W×MAP_H) upscaled with LINEAR filtering and
  redrawn only when `world.fogDirty`. Do not reintroduce per-tile Graphics rects.
- **Saves are seed + entity deltas** (`SAVE_KEY`), not a full dump: the map regenerates from the
  seed, then units/buildings are recreated. `applySave` runs on a fresh skip-spawn world;
  Load Game is `scene.restart({ save })`. Adding a field to the sim means adding it to `SaveGame`.
- **Completion toasts are player-only** — `Building` checks its team before calling
  `world.host.showToast`; keep new feedback player-facing the same way.
- **Content is id-based, never ordinal**: texture keys (`unit_<id>_<team>`), command cards
  (`cmd_<buildingId>`) and icons (`icon_<upgradeId|abilityId>`) all derive from string ids in the
  registries. Adding content means adding a def (+ art drawer/icon); never switch on ordinals.
- **Night refinery is data**: `BuildingDef.refine` (`gold`→`moon` every `interval`, `nightOnly`)
  is executed by `World.distillMoon` in `Building.update`; the Moon Distillery's numbers live only
  on its def, `buildingFacts` renders the line from it, and the AI raises it from the faction
  `buildOrder` — never a hardcoded conversion in logic.
- **Combat reads the pipeline, not the def**: `unit.statsNow()` applies veterancy ranks and
  researched upgrades; raw `def.stats` is base only. Same for building auras and moon intervals.
- **Missions are data**: a mission is a `MissionDef` file listed in `src/campaign/index.ts`. The
  runner subscribes to `World`'s typed event bus — do not add mission-specific branches to
  `World` or `GameScene`; extend the def or the trigger action set instead.
- **Saves are versioned**: `SAVE_KEY` is `emberfall-save-v4` (string ids + seed deltas); campaign
  progress uses `CAMPAIGN_KEY` (`emberfall-campaign-v1`). Both discard corrupt data with a toast.
  New sim fields must go into `SaveGame` and `validateSave`.
- **HUD geometry lives in one table**: `HUD_LAYOUT` in `src/scenes/GameScene.ts` (mirrored by the
  `gs.hudLayout` getter). Edit the table, never scatter literals; every HUD element reads it.
  Command-grid cells derive from `CELL_W/CELL_H/PITCH_X/PITCH_Y` and `cellX()/cellY()`; the slot
  textures bake 56×62 (`CELL_H = PITCH_Y = 62`).
- **Tooltip/HUD children carry explicit `scrollFactor(0)` + depth** — containers do not propagate
  them for hit-testing or draw order; never nest containers for HUD chrome.
- **UI strings come from `src/data/inspect.ts` over defs** (unitFacts/buildingFacts/upgradeEffect
  Lines/cards): never write a second copy of a balance number into scene code.
- **`GameScene.create()` resets the tooltip and panel caches** (`tooltip`, `selSig`, `selPanelSig`,
  `objSig`, `cmdSig`, `camPan`, drag/pan anchors, `briefingOpen`) or a restart inherits stale HUD
  and camera state.
- **Ability balance lives on `AbilityDef`**: `castRange` (caster→target point), `radius` (blast /
  click slop), `damage`, `heal`, `duration`, `buff`, `auto` and the data target rule
  `requiresWounded`.
  `World.castAbility` validates range and target *before* consuming the cooldown and returns an
  error string; effect bodies and cards read the def, never a copied constant. **Ownership is
  registry data**: a unit casts only the ability
  ids in its `def.abilities`; `castAbility` rejects non-owners with `<Unit> cannot cast <Ability>`
  and consumes nothing, and the command card, `startAbility`, `tryAbility` and `drawTargeting`
  all resolve the caster through `GameScene.selectedUnitForAbility(abilityId)` — the first
  selected owner of that id. No generic first-caster helper returns.
- **Healing/targeting has one owner**: `World.canHeal` (own-team scope — heals never cross an
  alliance), `World.healUnit` (the only hp write for mend and auras), `unitTargetAt` /
  `woundedTeamMate` (the one target rule for manual unit-mode casts and autocast) and
  `hostilesInRadius` (AoE uses `areEnemies`). `castAbility` resolves the target once;
  `commitCast` → `applyAbility` hands it to the effect body in `src/systems/abilities.ts`,
  which never re-searches units nor compares `team ===` directly. `Unit.update` only calls
  `World.autoCast(this)`; the Moon Well aura delegates its hp write to `world.healUnit`.
- **Support units are the `support` tag**, never a damage value: upgrades can add damage to a
  caster without turning it into a skirmisher. Tag-gated rules (no chase, autocast mend) read
  `def.tags`.
- **`refreshCommandCard`'s signature includes gold, moon, owned buildings, researched upgrades
  and hero ownership** — the grid must rebuild the moment affordability or a requirement changes,
  not only when the selection does.
- **Tooltip placement flips and clamps with `VIEW_W`/`VIEW_H`** and measures every row's wrapped
  height; never restore fixed per-row increments or a hardcoded 1272.
- **Modals are modal**: while the briefing or field manual is open, `P`/`SPACE` pause toggles and
  the ESC pause menu are inert and the sim does not tick; a loaded mission save skips the briefing.
- **AI tuning lives in data**: every AI number (think interval, caps, wave size/cadence, reserves,
  retreat/defence radii, harass cadence, ability thresholds, income multipliers) is a row in
  `src/data/ai.ts`, `factions.ts`, `matches.ts` or `config.ts`. Layers never inline a tunable;
  adding a difficulty/style/layer/roster is a data or file addition.
- **AI layers are single-concern `AILayer`s over `AIContext`** and only issue public `World`
  commands (`queueUnit`, `placeBuilding`, `startResearch`, `commandMove/AttackMove/Attack/Harvest`,
  `castAbility`); they never mutate entities directly. `AIController` is a thin orchestrator.
- **Construction proximity applies to every AI raise**: `ctx.raise` → `assignBuilders` marches the
  nearest workers to the site, and the economy layer re-dispatches builders onto any stalled site.
- **Team ids are numeric data**: hostility is `world.areEnemies(a, b)` / `isAllied(a, b)` over the
  roster's alliances; per-team state is indexed by team (`gold/moon/upgrades/keeps`). Never use a
  `!== Team.Enemy` two-team shortcut. Fog is computed for the human team (0) only; render/fog gating
  keys off `areEnemies(0, team)`, not a team literal. Victory is coalition-based.
- **AI save fields**: a duel save stores `ai: {difficulty, behaviour}`; a >2-team save stores the
  full `setup`. Both go through `SaveGame` + `validateSave` (unknown ids reject the save); a legacy
  save without either loads onto the default duel with the player's prefs.
- **`GameScene.create()` resets `ais`/`ai`/AI option fields** (`scene.restart()` reuses the
  instance). `gs.ai` is the first controller (eval compat), `gs.ais` all of them; `data.seed` and
  `data.setup` are the deterministic eval hooks. `MenuScene` selectors read/write `AI_PREFS_KEY`
  via `src/systems/aiPrefs.ts` (corrupt prefs degrade to defaults).
- **Map stability**: `TileMap.generate(seed, 2)` is the frozen two-team path (byte-identical tiles)
  so existing v2 saves reload onto the same terrain; only `teamCount > 2` takes the extra branch.

## Automating browser checks

- Scene transitions are frame-deferred: re-query state after ~2 s, not in the same tick.
- `window.__EMBERFALL__` is the Phaser game; `game.scene.getScene('Game')` is the GameScene.
  Eval helpers on it: `worldSeed`, `paused`, `placing`, `world.commandHarvest`, `commandMove`,
  `gs.world.castAbility`, `queueUnit`, `placeBuilding`, `findFreeSpotNear`, `clickSelect`,
  `setSelection`, `togglePause`, `cancelModes`, `gs.ais` (every commander) and `gs.ai.ctx` (one
  commander's context/memory), plus the UI audit hooks `gs.hudLayout`, `gs.selectionLines()` and
  `gs.tooltipState()`; launch deterministic matches with `game.scene.start('Game', { seed, setup })`;
  `window.__EMBERFALL_DATA__` exposes the registries, `inspect.ts` and the AI/match accessors.
  Never screenshot at camera zoom ≠ 1: zoom scales scrollFactor-0 HUD objects with the camera.
- The canvas is FIT-scaled (~0.868, x-offset ~114): scale mouse coordinates from game to screen.
- Synthetic `KeyboardEvent`s carry `keyCode: 0` unless you `Object.defineProperty` the real code
  (Phaser reads `keyCode`, not `code`); send keydown, wait a frame, then keyup, or the key sticks.
- Editing scenes/entities triggers a Vite full reload: `gs.world` is undefined until you re-enter
  the game from the menu.
- Eval must return primitives or strings (CDP rejects deep object chains).
- An undefended base can legitimately lose to the enemy night raid mid-test: a DEFEAT overlay is
  a valid outcome, not a bug.

## Coding practices — lazy senior dev

- The smallest change that satisfies the request; reuse an existing helper or module before
  writing a new one; a new file needs a reason no existing file can carry.
- Laziness applies to code volume only: validation, error paths, security, accessibility and
  player feedback stay absolute — invalid actions still toast, ghosts still tint red,
  saves still guard corrupted data.
- One concept per module; small methods named after the game action (`tryPlace`, `confirmRally`,
  `openPauseMenu`); early returns over nesting; `const` and narrow types; no `any` escapes
  (the one cast in `main.ts` for the debug hook is the exception).
- Comments state why, not what; delete dead code instead of commenting it out.
- Prefer editing in place over rewriting files; keep diffs reviewable.
