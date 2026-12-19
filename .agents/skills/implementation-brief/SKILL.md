---
name: implementation-brief
description: "Turn one or more implementation requests into a detailed, phased, agent-ready implementation prompt grounded in code and web research. Invoke by hand with /skill:implementation-brief <requests>."
disable-model-invocation: true
---

# Implementation brief

Produce a single self-contained prompt that a fresh coding agent can execute on Emberfall: Twilight Accord without extra context. The prompt must match the depth of a senior implementation spec: hard constraints, project context, web-grounded design lineage, numbered phases with acceptance criteria, mandatory verification, commit workflow and docs updates.

## Input

The text following the invocation names one or more specific implementation requests. If it lists none, ask the human for the requests and stop.

## Step 1 — Load the writing reference

Read the `writing-for-agents` skill if available: on this machine at `C:\Users\aless\.agents\skills\writing-for-agents\SKILL.md` (and `SKILL-MECHANICS.md` beside it); otherwise search the project and user skill directories for `writing-for-agents`. Apply its levers while drafting: sharp completion criteria, leading words, positive phrasing, single source of truth, prune no-ops. If the skill is missing, record that and continue with the same levers.

Completion criterion: the reference is read, or its absence is recorded.

## Step 2 — Explore (mandatory before any drafting)

Two arms, both required. Draft nothing until both have produced notes.

**Code arm.** Read `AGENTS.md`, `README.md`, `src/config.ts`, then the files that own or touch the requested features — typically under `src/data/`, `src/campaign/`, `src/art/`, `src/world/`, `src/entities/`, `src/systems/`, `src/scenes/`, `src/save.ts`. Per request record:
- file paths, symbol names and line anchors for its touchpoints
- the existing pattern the work extends (a registry def, an art drawer, a mission def, the stat pipeline, a save field)
- the `AGENTS.md` invariants the work can break
- the real test hooks: dev server port, `window.__EMBERFALL__`, `GameScene` eval helpers, gitignored `shots/`

**Web arm.** Search the public sources that inform each request — prior art (WC2/WC3/AoE2/SC2 lineage), library docs (Phaser 3.80, Vite, TypeScript), algorithms or standards. Capture the URL and a one-line takeaway per source, including what to borrow and what to reject. Generic filler is not a finding. If a lookup genuinely returns nothing, record that fact.

Completion criterion: every request has at least one verified code touchpoint and at least one external reference (or a recorded reason none exists).

## Step 3 — Draft the prompt

Outline first, then fill. The prompt must contain these sections in order:

1. **Goal** — one-paragraph framing and the restated request list, crisp and without hedging.
2. **Hard constraints** — the project rules the implementing agent must hold: zero external assets and no new npm dependencies (procedural art in `src/art`, synthesized SFX in `src/utils/audio.ts`); no regressions to the existing loop (skirmish, placement auto-dispatch, proximity construction ≤3 workers with stall marker, distance-first harvesting, fog, minimap, rally, pause/ESC/help, toasts, save/load, victory/defeat + Play Again, camera); the `AGENTS.md` invariants the work touches; the visual language (16×16 art baked ×2, `BUILDING_ART_SIZES`, palette ramps, 1px outline, contact shadow, team colour blocks not tint, TILE 32, 64×64 map, 1280×720 view, boot texture gen < ~1.5 s, 60 fps); no `any`. Tailor each constraint to what the requests stress.
3. **Project context** — the file and symbol map from the code arm: where the new work plugs in, the shape of the existing defs/registries/saves/missions, the eval hooks and how to drive the browser.
4. **Design lineage** — the web arm condensed to borrowed-vs-Emberfall-specific decisions that shape the phases.
5. **Phases** — numbered `0..N`, ordered so each ends green (`npx tsc --noEmit` + `npm run build`) and later phases build on earlier ones. Each phase carries: goal, concrete deliverables (files, ids, texture/icon keys, def fields, counts and thresholds when relevant), acceptance criteria the implementing agent can check, and a one-line imperative commit. Where a phase sits mid-refactor, spell out what must stay behaviourally identical.
6. **Verification protocol** — mandatory: `npx tsc --noEmit`, `npm run build`, dev server on port 8000, `agent_browser` driving `window.__EMBERFALL__` (`game.scene.getScene('Game')`), screenshots into gitignored `shots/`, a regression sweep over the untouched loop, an AI sanity run, a balance sanity run. Name the actual eval helpers found in the code arm.
7. **Workflow** — small steps, one imperative commit per logical step on `main`; update `README.md` (including its "Adding content" section when content is added) and `AGENTS.md` layout/invariants; `shots/` stays out of commits.
8. **Definition of done** — a checkable checklist covering every phase, the regression sweep, docs and a clean tree after the final commit.

Apply the writing reference throughout: every instruction carries a checkable, exhaustive completion criterion; positive phrasing; a leading word where one token anchors a concept; cut lines the implementing agent would obey by default.

Completion criterion: every input request appears as a numbered phase with deliverables and acceptance criteria; every touched `AGENTS.md` invariant is named in the constraints; every path, symbol and key in the prompt was verified in Step 2.

## Step 4 — Self-check, then emit

Re-read the draft and fix gaps:
- every input request is covered, with nothing invented beyond scope
- code references exist and web references are integrated into decisions
- the verification protocol is executable in this repo
- no meta-commentary, no fence around the whole prompt

Your final answer is the prompt alone.
