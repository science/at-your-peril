# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**At Your Peril** is an age-of-sail naval simulator, loosely themed on the Royal Navy of the
Napoleonic Wars as depicted in Patrick O'Brian's Aubrey–Maturin novels. The player commands a
King's ship under Admiralty commission and orders.

The name comes from the closing formula of an Admiralty commission: *"...hereof nor you nor any
of you may fail as you will answer the contrary at your peril."*

**Status:** milestone 1 (a ship that sails) is built: one Apollo-class frigate, a coded crew,
orders, time compression with optional auto-pause, and a text REPL. A browser dev visualizer
(the "god view", `docs/design/dev-visualizer.md`) shows the truth for UAT. There is no AI yet. The
stack is TypeScript, Vitest, and later the Anthropic TypeScript SDK (LLM game master) and the
TypeSafe SDK (Jev decision model).

### Start here (new machine or new session)

All plans and references live in the repo. There is no outside context. Read in this order:

1. `docs/design/decisions.md`: what has been decided and why (newest first)
2. `docs/design/game-concept.md`: the game design
3. `docs/design/engine-plan.md`: engine architecture and build phases
4. `docs/design/officer-agents.md`: officer and crew agents, the decision stack, fog of war
5. `docs/design/milestone-1-a-ship-that-sails.md`: the milestone 1 plan (built; the next
   milestone is not yet planned)
6. `docs/references/`: methodology sources, Jev research, sailing-model research, the naval
   glossary and sources

Record new decisions in `docs/design/decisions.md` as they are made.

### Originality

The game is *themed on* the period and the novels' tone. It is not an adaptation. Do not use
O'Brian's characters, ship names, plots or prose. Historical people, ships, places and events
are fair game.

## Commands

- `npm start [scenario] [--seed N] [--no-autopause] [--dev] [--viz [port]] [--replay file]`: the
  text prototype (default scenario `demo`). Type `help` in the REPL for the orders.
- `npm run viz:build`, then `npm start -- --viz`: watch the game in the god view at
  `http://localhost:5174`. `record <file>` in the REPL writes a command log that `--replay`
  re-runs exactly.
- `./scripts/test.sh`: typecheck and all tests (see Running Tests).
- `npm run trials`: sea-trials report for the Apollo class against the period targets.
- `npx tsx src/trials/calibrate.ts [iterations]`: refit the hull coefficients (slow).

## Architecture

`src/` is layered. A module may import only from its own or lower layers, and
`test/architecture.test.ts` enforces this (ranks in `test/support/layers.ts`):

| Rank | Folder | Contents |
|---|---|---|
| 0 | `core` | angles and compass points, units, the seeded RNG |
| 1 | `weather`, `sea`, `ship` | wind and gusts, Beaufort, sea state; sea effects; ship classes, state, presets |
| 2 | `sailing` | the 3-DOF step: sail forces and trim, hull, rudder, apparent wind, rig loads, skill |
| 3 | `crew` | helmsman, sail handling, manoeuvres (tack, wear, heave-to), the sailing master |
| 4 | `orders`, `trials` | the world step, orders and events, the officer of the watch; sea trials and calibration |
| 5 | `time` | the clock: rates, auto-pause, `runUntil` ("next") |
| 6 | `present`, `inspect` | `perceive()` (the captain's view, no true position) and text; the god-view `snapshot()` frame and the prediction ghost |
| 7 | `cli` | the REPL session, scenarios, the terminal loop, command logs and replay, the visualizer's server |

The visualizer page lives in `tools/viz` (Vite, PixiJS, uPlot, lil-gui), outside `src/`, so the
game never depends on it. It imports only `Frame` types from `src`. Its pure modules
(`geometry.ts`, `store.ts`) are unit tested in `test/viz`.

The simulation steps at a fixed 0.5 s. All chance goes through the world's single `Rng`.
Presentation reads the world only through `perceive()` and never draws from the RNG. The
god view (`inspect`) reads the whole truth but likewise never draws from the RNG.

## Testing

- Shared fixtures: `test/sailing/support.ts` (a bare ship), `test/crew/support.ts` (a frigate
  settled close-hauled), `test/orders/support.ts` (a whole world at sea).
- `test/cli/demo.test.ts` plays the milestone 1 demo script through the REPL as a player would
  type it. It is the acceptance test.
- `test/trials/` checks the calibrated Apollo against the period figures in
  `src/trials/targets.ts`.
- `test/cli/record.test.ts` checks that replaying a command log reproduces every frame hash.
- `test/viz/e2e.test.ts` drives the god-view page in Chromium against a real game. It is skipped
  unless `VIZ_E2E=1`; `./scripts/test.sh viz` builds the page and runs it.

## Development Methodology: TDD Red/Green

**All new functionality MUST follow Test-Driven Development (TDD) using the red/green
methodology.** Work in small, incremental steps. Never write large amounts of implementation
code without corresponding tests.

### The TDD Cycle

1. **RED: Write a failing test first**
   - Write a small, focused test for the next piece of functionality
   - Run the test to **prove it fails** (this confirms the test is valid)
   - If the test passes immediately, the test is wrong or the functionality already exists

2. **GREEN: Write minimal code to pass**
   - Implement just enough code to make the failing test pass
   - Run the test to **prove it passes**
   - Do not add extra functionality beyond what the test requires

3. **REFACTOR: Clean up (optional)**
   - Improve code structure while keeping tests green
   - Run tests again to confirm nothing broke

4. **REPEAT: Move forward incrementally**
   - Add the next small test, repeat the cycle
   - Build functionality piece by piece, always with test coverage

### Debugging Failures (When Things Go Red)

1. **Add diagnostic logging.** Print the values and state around the failure.
2. **Write a "proving" test that isolates the bug.** Make it a minimal reproduction, run it to
   confirm it fails, and keep it as a regression test.
3. **Identify root cause.** Use the failing test plus the diagnostic output to narrow the
   problem down to a specific line or condition.
4. **Fix and verify.** Run the proving test to confirm it passes, then run the full suite.

### Key Principles

- **Never skip the RED step.** Running a test before implementation proves it can fail.
- **Small increments.** Each test covers one small behavior, not an entire feature.
- **Tests are documentation.** They show exactly what the code should do.
- **Failing tests are information.** They tell you precisely what is broken.
- **Console debugging is temporary.** Remove debug logging after fixing the issue.

### Testing a Simulation

These project-specific rules apply on top of the cycle above:

- **Determinism is a requirement.** All randomness goes through a single seedable RNG service
  that is injected, never called globally. A test that depends on chance must fix the seed.
- **Simulation is separate from presentation.** Game rules (wind, sailing, gunnery, damage,
  crew, economy) live in pure modules with no UI or rendering dependency, so they can be unit
  tested directly.
- **Time is injected.** The simulation advances by an explicit tick or step. Nothing reads the
  wall clock directly.
- **No live AI calls in unit tests.** Decisions go through a `DecisionProvider` interface. Unit
  tests use stub or recorded providers. Live Jev and LLM tests are gated behind `LIVE_JEV=1` /
  `LIVE_GM=1` and skipped by default.
- **AI answers are sampled with the seeded RNG.** Do not take the top answer. Draw from the
  returned probabilities so outcomes vary and remain reproducible.
- **Fixtures for scenarios.** Canonical ship, weather and engagement setups live in shared test
  fixtures, not in copies inside each test.

## Running Tests

**Always use the unified test script:** `./scripts/test.sh` (typecheck plus all tests), or
`./scripts/test.sh unit|typecheck|trials|viz`. For a single file, `npx vitest run <path>`. Do not
run test runners by hand when the script covers them.

**Test counts** (keep these current when adding tests): 215 in 32 files, plus 7 browser tests
skipped by default: architecture 4, cli 28, core 16, crew 24, inspect 8, orders 15, present 7,
sailing 43, sea 3, ship 8, time 9, trials 12, viz 26, weather 12.

Tests that are slow, costly or that call external services must be **skipped by default** and
gated behind an environment variable.

## DRY Principles

Before writing new code, check whether a centralized service already exists for the concern.
Duplicating cross-cutting logic (randomness, time stepping, unit conversion, geometry and
bearings, wind and point-of-sail calculations) leads to subtle, inconsistent bugs. When a
second caller needs such logic, extract it into a shared module rather than copying it.

## Git Workflow

- Work on `main` unless told otherwise.
- A green full test suite is the gate for pushing.
- Never set up or trigger a deployment or release without an explicit user request.
