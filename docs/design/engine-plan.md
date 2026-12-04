# Engine Plan

Status: proposed (2026-12-03). Nothing is implemented yet. Read `game-concept.md` first.

## Idea in one paragraph

The engine is a set of **deterministic coded simulators** (wind, sailing, gunnery, damage,
crew) operated by an **AI game master (GM)**, much like a GM in a tabletop RPG. The simulators
are the authority on physics and numbers. The GM interprets the captain's orders, adjudicates
what the simulators don't model, and turns their data into reports from the ship's officers.
At first the GM handles a lot through general-purpose tools. Every GM decision is logged. When
a kind of decision repeats in a predictable way, it is **promoted into typed, tested code**
(the "decisions API"). That keeps the GM to narration and genuinely ambiguous calls, and it
speeds up the decision loop.

**Update (2026-12-03):** the decisions API now has a middle tier. Officer and crew decisions
run on **Jev**, a typed decision model that answers in about 100 ms at a fraction of a cent.
The LLM GM handles sitreps, new situations and escalations. Promotion runs LLM → Jev → code.
Fog of war is required, and it is implemented by the same per-agent perception function that
builds each decision's state. See `officer-agents.md` and `docs/references/jev.md`.

## Architecture

```
  ┌───────────────────────────── presentation ─────────────────────────────┐
  │  text REPL (now)                     first-person deck view (later)    │
  └───────────────▲──────────────────────────────────────┬─────────────────┘
                  │ events + state snapshots              │ captain's commands
  ┌───────────────┴──────────────────────────────────────▼─────────────────┐
  │                          command & GM layer                            │
  │  structured commands ──────────────┐                                   │
  │  free text ──► GM agent ──(typed tool calls)──► decisions API          │
  │                 ▲  narrates events      │                              │
  └─────────────────┼───────────────────────┼──────────────────────────────┘
                    │ events                ▼ validated Orders / rulings
  ┌─────────────────┴──────────────────────────────────────────────────────┐
  │                         time controller                                │
  │  pause · fixed rates · run-until(order complete | interrupt | predicate)│
  └─────────────────▲──────────────────────────────┬───────────────────────┘
                    │ events                        │ step(dt)
  ┌─────────────────┴──────────────────────────────▼───────────────────────┐
  │                 simulation core (pure, deterministic)                  │
  │  world · weather · ships · kinematics · manoeuvres · gunnery · damage  │
  │  crew & officers · order executors · event detectors · seeded RNG      │
  └────────────────────────────────────────────────────────────────────────┘
```

### Dependency rule

The simulation core imports nothing from the time controller, GM or presentation layers. The
time controller imports only the core. The GM layer reaches state only through the tools it is
given. A test enforces this rule (for example, by scanning imports).

## 1. Simulation core

Pure TypeScript with no I/O, no wall clock and no global randomness.

- **`World` state:** a plain serialisable object holding ships, weather, sea area and the game
  clock. It is serialisable so that saves, replays and test fixtures cost nothing extra.
- **`step(world, dt, rng) → { world, events }`:** advances the simulation by `dt` seconds of
  game time. It is deterministic for a given seed. Likely tick sizes are about 1–5 s of game
  time in action and coarser at sea; this is **Open** and needs to be tuned.
- **RNG service:** a single seedable PRNG passed in explicitly. Each "dice roll" is recorded
  with a label so that a replay can be explained ("why did the tack fail?").
- **Weather:** wind direction (32-point compass internally in degrees, shown in points), wind
  strength (Beaufort-like scale), slow drift and gusts, and sea state.
- **Ship model:**
  - Class data: polar speed curve (speed by angle off the wind), how close she points, tack
    and wear durations, turning rate, number of guns and their weights, crew size.
  - Instance state: position, heading, speed, sail set (as an abstract level such as "battle
    sail", "all plain sail" or "reefed topsails", not individual sails), damage by system
    (hull, each mast, rigging, rudder, guns) and crew (numbers, fatigue, morale).
  - Captain and officer stats apply as modifiers on the class data, for example
    `effectivePointing = class.pointing − seamanshipBonus`.
- **Manoeuvres** are timed state machines, for example
  `Tack: ordered → helm-a-lee → in-stays → (completed | missed-stays → falling-off)`. Each
  transition can roll against the officer's skill, the crew's training and the wind.
- **Gunnery and damage:** range and bearing, which battery bears, reload cycle, accuracy as a
  function of range and sea state and crew, and type of shot (round, chain, grape). Damage
  falls on systems, and systems failing produce events (a mast going by the board, a fouled
  foremast, a disabled rudder).
- **Event detectors** run after each step and emit **typed events** with a significance level.
  Examples: `EnemyInRange`, `ManoeuvreCompleted`, `MastFouled`, `WindShift`, `SailSighted`.

## 2. Orders

An order is the captain's intent compiled into a structure the simulation can execute:

```ts
type Order = {
  id: string;
  intent: string;                 // as the captain said it, kept for the record and the GM
  plan: OrderStep[];              // e.g. [Tack, CloseTo{target, range: "grape", side: "lee-quarter"}]
  completeWhen: Condition;        // e.g. RangeAtMost(target, GRAPE_RANGE)
  interruptOn: InterruptRule[];   // which events stop the clock while this order runs
  issuedAt: GameTime;
};
```

- **Order executors** are deterministic behaviour code inside the core, representing the
  sailing master and the gunner. They turn plan steps into helm, sail and manoeuvre commands
  on each tick. Officer stats affect how well they do it.
- The order system implements **stay the course / belay**. A new order replaces the current
  one, or the current one continues after an interrupt is acknowledged.
- **Standing orders** (for example "fire as she bears" or "keep the weather gauge") are
  long-lived orders that sit under the active one.

## 3. Time controller

- **Modes:** paused; real time; fixed compression rates (e.g. ×2, ×5, ×20, ×100; **Open**);
  and **run-until**.
- **`runUntil(stopWhen, maxGameTime)`:** steps the simulation at maximum speed without waiting
  for wall-clock time. It stops when the active order completes, an interrupting event fires,
  or the cap is reached. Along the way it emits **progress reports** at sensible intervals
  ("She's coming up into the wind, sir... we have her on the larboard bow, two miles").
- **Interrupts** auto-pause the game and present a decision: stay the course, belay and give a
  new order, or something else.
- **Significance levels** decide which events interrupt at each compression level. A wind shift
  of a point might interrupt at ×2 but not during a passage at ×100. A sail on the horizon
  always interrupts.
- **Auto-pause settings (2026-12-04):** normal (the default) stops for trouble, officers'
  questions and objectives reached, but not for reports that things went as ordered: sail set, a
  tack, wear or course order done, a mark rounded under the master's pilotage (`isRoutine` in
  `src/orders/world.ts`). Aggressive stops for those too, as auto-pause always did. Off never
  stops. `autopause normal|aggressive|off` in the REPL, `--autopause` on the command line.

## 4. Game master (GM)

### Role

- **Interprets** the captain's free-text orders into structured `Order`s by calling typed
  tools. It asks a clarifying question in character when the order is ambiguous ("Which
  quarter, sir?").
- **Narrates** events and progress as officers' reports in period voice.
- **Adjudicates** what the simulators don't model: boarding actions and their outcomes, parley,
  enemy intentions, crew incidents, interpreting written orders, court-martial verdicts. It
  uses the seeded dice tool when chance is involved, so its rulings can be replayed.
- **Invents content** within limits: encounters, Admiralty orders, letters.

### Hard rules

- The GM **never mutates game state directly.** It can only call tools. The engine validates
  each call, and the simulators remain the authority on physics.
- The GM is **not on the per-tick path.** Model calls take seconds, so the GM is called only at
  decision points (interrupts, new orders, pauses) or asynchronously for flavour text. The
  simulation never waits on it while time is running.
- The game must stay playable without the GM, using structured commands only. That keeps tests
  fast and offline and leaves a fallback if the API is unreachable.

### Tool surface (first draft)

| Tool | Purpose |
|---|---|
| `get_situation` | Snapshot of own ship, known contacts, weather and active orders, at the detail the captain would actually know |
| `get_ship_detail` | Damage, crew and stores for a ship |
| `issue_order` | Submit a structured `Order`. The engine validates it and returns either the accepted order or a rejection explaining why |
| `resolve_interrupt` | Stay the course or belay, optionally with a replacement order |
| `roll` | Seeded dice with a labelled purpose and modifiers. The result is recorded |
| `rule` | Record an adjudication (e.g. boarding result) as a typed ruling that the engine applies through validated effects |
| `set_time` | Pause, change rate, or run until a condition |

### Implementation

- TypeScript with the official Anthropic SDK (`@anthropic-ai/sdk`). Tools are defined with
  Zod schemas through the SDK's tool-runner helpers (`betaZodTool` with
  `client.beta.messages.toolRunner`), and with `strict: true` where possible.
  **The same Zod schemas are the start of the typed decisions API.**
- Model: `claude-opus-5-5`, with adaptive thinking. Effort is set per call type: low for
  narration, higher for adjudication. Server-side refusal fallbacks are enabled. Revisit the
  model choice once there is real gameplay to measure.
- Prompt caching applies to the stable prefix: the tool definitions, the GM system prompt with
  its rules, tone and period glossary, and the scenario briefing. Volatile state comes after
  the cache breakpoint.
- Messages API rather than Managed Agents. The GM's tools must run in-process against live game
  state with low latency, so the game hosts the loop itself.
- Credentials: `ant auth login` on a developer machine, or set `ANTHROPIC_API_KEY`.

### Decision journal → decisions API

- Every GM interaction is appended to a **decision journal** in JSONL: the situation, the
  captain's words, the tool calls, any rolls and the resulting ruling.
- Periodically, review the journal for repeated patterns. Examples: "close to range X on side
  Y" always compiles the same way; "boarding with odds N:M" resolves on a consistent table.
- **Promote** each such pattern into a typed decision function in code, for example
  `compileCloseTo(...)` or `resolveBoarding(...)`. Journal entries become its golden test
  fixtures, written test-first per `CLAUDE.md`. The GM then calls the typed function (or the
  command layer calls it directly without the GM), and the GM only narrates the result.
- Over time more decisions run as code, the loop gets faster and cheaper, and the GM's remaining
  work is the interpretive part.

### Testing the GM

- Unit tests use a **scripted GM**: a stub that returns predetermined tool calls. This
  exercises the command layer deterministically and offline.
- **Live GM tests** call the real API and are skipped by default, gated by
  `LIVE_GM=1 ANTHROPIC_API_KEY=...` (the same pattern as ai-translator's live harness). They
  assert on structure (valid tool calls, accepted orders), not on prose.

## 5. Presentation: text REPL (prototype)

- One line of status per refresh: time, own heading and speed, wind (direction in points,
  strength), point of sail, and each contact's bearing (relative and in points), range and
  aspect.
- Input:
  - Structured commands such as `/tack`, `/wear`, `/sail battle`, `/close <target> grape lee`,
    `/time next`, `/time x20` and `/pause`.
  - Free text, which is passed to the GM.
- Output: officers' reports and interrupt prompts with the choices numbered.
- The REPL only consumes events and snapshots and sends commands. The later first-person
  renderer will plug into the same interface.

## Stack

- TypeScript (strict) on Node, using ES modules.
- Vitest for unit tests. Add Playwright later, when there is a browser-based view.
- `./scripts/test.sh` as the single test entry point (see `CLAUDE.md`).
- Start as one package with internal folders (`src/sim`, `src/orders`, `src/time`, `src/gm`,
  `src/cli`), with the dependency rule enforced by a test. Split into workspace packages only if
  that becomes useful.

## Build phases

**Update (2026-12-03):** phases 0–3 (plus a minimal REPL) are now planned in detail as
`milestone-1-a-ship-that-sails.md`, which supersedes them where the two differ.

Each phase is a vertical slice built test-first. The first playable target is **one frigate
against one enemy frigate in open sea with a steady wind**. The player orders "tack and close to
grape range", the game advances to the next event, and a "foremast fouled" interrupt asks the
player to stay the course or belay.

| Phase | Deliverable | Done when |
|---|---|---|
| 0 | Tooling: TS, Vitest, `scripts/test.sh`, seeded RNG service, game clock, `World` type, dependency-rule test | `./scripts/test.sh` runs green and the RNG is reproducible from a seed |
| 1 | Sailing: wind, points of sail, polar speed curves, heading and speed integration, tack and wear as timed state machines, seamanship modifiers | A ship beats to windward by tacking, in tests, with plausible made-good speeds |
| 2 | Time controller and events: event bus, significance levels, fixed rates, `runUntil` | `runUntil(order complete)` stops on the right tick, and interrupts stop it early |
| 3 | Orders: `Order` model, sailing-master executor, `CloseTo` and `Tack` steps, stay/belay | "Tack and close to grape range" completes in simulation from a fixture |
| 4 | Second ship, perception and combat: `perceive()` with detection and identification stages (fog of war), simple enemy AI, range and bearing, weather gauge, gunnery, system damage, `MastFouled` and similar events | A seeded engagement plays out reproducibly; the player's view differs from the true state; the foremast-fouled interrupt fires |
| 5 | Text REPL with structured commands; progress templates (chosen by coded rules for now) | The first-playable scenario can be played with no AI at all |
| 5a | **Jev spike** (can run alongside phases 1–5): gated live tests measuring latency, rate limits, run-to-run stability, option-position bias, and how sensible answers are on 3–4 officer decisions | A short report in `docs/references/jev.md` with measured numbers; go / no-go for crew scale |
| 6 | Decision layer: `DecisionProvider` interface; stub, recorded and Jev providers; first decision specs (`call-captain`, sailing master's execution of a tack, gun crew's fire discipline, template selection); seeded sampling | The MVP's officers decide through Jev, with interrupts that happen in the story, and tests run offline from recordings |
| 7 | LLM GM: sitreps, free-text orders (Jev parse first, LLM fallback), escalation from low-confidence Jev answers, decision journal | The scenario is playable by talking to it, with LLM sitreps at each stop |
| 8 | Crew scale: named agents plus groups, crew generated by the LLM, fan-out requests, morale under fire | A full ship's company takes part in the action within the measured latency and cost budget |
| 9 | Promotions: journal-driven moves LLM → Jev → code, with agreement tests between providers | At least one decision type promoted with a measured agreement rate |
| Later | Strategic layer (orders, navigation, prizes, court-martial), shipboard layer, career and stats progression, first-person deck renderer | — |

## Open questions

- Tick size and integration method (fixed step is preferred for determinism).
- How much of the enemy's behaviour is coded AI and how much is GM-directed.
- ~~Whether progress reports come from templates or the GM~~. Decided: templates during time
  compression, chosen by Jev; sitreps generated by the LLM. See `officer-agents.md`.
- Jev's rate limits and latency at crew scale (phase 5a spike).
- Save format and how the decision journal relates to saves and replays.
- Cost budget per hour of play for GM calls, which affects how much the GM narrates.
