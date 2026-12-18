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

- `src/config.ts` — all enums, tunables, `SAVE_KEY`, view metrics. Source of truth for balance.
- `src/main.ts` — Phaser bootstrap; exposes `window.__EMBERFALL__` (the game) for eval-based testing.
- `src/textures.ts` — every procedural texture: units, buildings, command icons, terrain, emblems.
- `src/entities/` — `Entity` base; `Unit`, `Building`, `Projectile` own their own state and motion.
- `src/world/` — `TileMap`, `Pathfinding`, `Fog`, `DayNight`; `World` mediates orders, combat,
  economy, spawns. Entities never reach across into each other; go through `World`.
- `src/systems/AIController.ts` — enemy commander (economy, builds, waves, night raids).
- `src/scenes/` — `BootScene`, `MenuScene`, `GameScene`. `GameScene` owns input, camera, HUD,
  placement ghosts, pause menu, save/load.
- `src/utils/` — seeded `rng`, WebAudio `audio` (sfx).

## Invariants that have bitten us

- **Never truthiness-test enum-valued fields.** `BuildingType.Keep === 0` and `UnitType.Worker === 0`
  are falsy: compare with `!== null` / `=== type`. This once made Keep placement silently dead.
- **`scene.restart()` reuses the scene instance.** `GameScene.create()` must reset every per-game
  field (selection, placing, pause, toasts, seed caches), or state leaks into the next skirmish.
- **Construction is proximity-based.** A site only progresses while a friendly worker stands within
  reach (up to three speed it up); `GameScene.tryPlace` and `AIController.raise` dispatch workers
  to the site. Any new "place building" path must do the same or the building stalls.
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

## Automating browser checks

- Scene transitions are frame-deferred: re-query state after ~2 s, not in the same tick.
- `window.__EMBERFALL__` is the Phaser game; `game.scene.getScene('Game')` is the GameScene.
  Eval helpers on it: `worldSeed`, `paused`, `placing`, `world.commandHarvest`, `commandMove`,
  `castNova`, `queueUnit`, `placeBuilding`, `findFreeSpotNear`, `clickSelect`, `setSelection`,
  `togglePause`, `cancelModes`.
- The canvas is FIT-scaled (~0.868, x-offset ~114): scale mouse coordinates from game to screen.
- Synthetic `KeyboardEvent`s carry `keyCode: 0` unless you `Object.defineProperty` the real code
  (Phaser reads `keyCode`, not `code`); send keydown, wait a frame, then keyup, or the key sticks.
- Editing scenes/entities triggers a Vite full reload: `gs.world` is undefined until you re-enter
  the game from the menu.
- Eval must return primitives or strings (CDP rejects deep object chains).
- An undefended base can legitimately lose to the enemy night raid mid-test: a DEFEAT overlay is
  a valid outcome, not a bug.

## House style — lazy senior dev (ponytail)

Follow the philosophy of the `@dietrichgebert/ponytail` skill (opt-in pi package, not installed
here; its `/ponytail-review` audits a diff as a senior dev would):

- The smallest change that satisfies the request; reuse an existing helper or module before
  writing a new one; a new file needs a reason no existing file can carry.
- Laziness applies to code volume, never to validation, error paths, or feedback: invalid actions
  still toast, ghosts still tint red, saves still guard corrupted data.
- One concept per module; small methods named after the game action (`tryPlace`, `confirmRally`,
  `openPauseMenu`); early returns over nesting; `const` and narrow types; no `any` escapes
  (the one cast in `main.ts` for the debug hook is the exception).
- Comments state why, not what; delete dead code instead of commenting it out.
- Prefer editing in place over rewriting files; keep diffs reviewable.
