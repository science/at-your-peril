# Milestone 1: A Ship That Sails

Status: built (2026-12-03). The demo script plays through in `test/cli/demo.test.ts`; play it
with `npm start`. Supersedes phases 0–3 of `engine-plan.md` and takes part of
phase 5 (a minimal text REPL). Research: `docs/references/sailing-models.md`.

## Target

One frigate, alone in open water, in changing wind. Through a text interface the player can:

- give captain-level orders: a course, come about, wear, heave to, make or shorten sail
- watch the crew carry them out over game time, with real momentum, leeway, a dead angle, and
  tacks that can fail
- compress time, or run until the order completes or something happens
- see the consequences of carrying too much sail as the wind rises

**There is no AI in this milestone.** The sailing master and helmsman are coded behaviours
behind interfaces that Jev-driven officers can take over later. Fog of war is irrelevant with
no other ships, but the player's status display is already built through `perceive()`, so it
slots in later.

### Demo script (the acceptance test, written as a scripted scenario)

1. Start hove-to under topsails in force 4 from the NE.
2. Make plain sail and bear away onto a broad reach. Speed builds over minutes, not instantly.
3. Order "beat up to" a mark 5 nautical miles to windward. The master tacks repeatedly and
   chooses tacking angles from the ship's polar.
4. The wind rises to force 7. If the player doesn't shorten sail, the officer warns that the
   ship is overpressed; ignored long enough, the fore topgallant mast carries away.
5. A tack in light air and a lumpy sea misses stays, and the master recovers by wearing.

## On the proposed target

The first deliverable is right. Every later system sits on sailing: combat ranges, the weather
gauge, pursuit, time compression and the first-person view. Four adjustments:

1. **No full physics VPP, and no rope-level rig.** No open-source VPP handles square rig, and a
   physically exact model would cost months to build and to tune. A small force model with
   calibrated coefficients (below) gives emergent behaviour (inertia, leeway, missing stays,
   getting caught aback) at a fraction of the cost. The captain never touches braces, so
   neither does the player.
2. **"Water" stays minimal:** sea state as a scalar, a uniform current, open deep water. A
   wave field, depth, shoals and coastlines wait until something needs them: the first-person
   view needs waves, and coastal play needs depth.
3. **Time controller and text REPL are in scope.** Without them, "a ship that sails" exists
   only in tests. Both are thin, and they prove the architecture end to end.
4. **The player gives captain-level orders,** consistent with the game design. Direct rudder
   and sail commands exist only as a `dev` mode, for tuning.

## Components

```
src/
  core/      units & angles (knots, cables, points, degrees, bearings: the single source for all
             conversions), seeded RNG with labelled draws, game clock, World type, step()
  weather/   wind (mean direction and speed + gusts and slow veering), Beaufort table, sea state
  sea/       ("water") current vector, sea-state effects (added resistance, yaw disturbance)
  ship/      class data (JSON) + instance state: hull, masts & spars, sails, standing rigging,
             rudder; sail-plan presets; damage state per component
  sailing/   physics: apparent wind, sail forces, hull resistance, leeway, yaw, heel, rig stress;
             fixed-step integrator
  crew/      coded execution: helmsman (course keeping), sail handling (timed, skill-dependent),
             manoeuvres (tack, wear, heave-to) as state machines. Later handed to officer agents.
  orders/    captain's orders → crew tasks; stay the course / belay
  time/      controller: pause, compression rates, run-until; event bus with significance levels
  present/   perceive() → captain's view; templated progress text; status line
  cli/       REPL
  trials/    "sea trials" harness: measures polars, tack times and turning circles from the
             running simulation, for tests and calibration
```

Dependency direction: `core` ← `weather`, `sea`, `ship` ← `sailing` ← `crew` ← `orders` ←
`time` ← `present` ← `cli`. `trials` depends on everything up to `crew`. A test enforces it.

## The sailing model

The state is a rigid body in the horizontal plane with three degrees of freedom: surge (u),
sway (v) and yaw (r). Position and heading are in a local flat frame, in metres, x east and
y north, using SI units internally. The integrator is semi-implicit Euler with a fixed step of
0.5 s of game time, to be tuned. Each step:

1. **Apparent wind:** true wind (with gusts) minus the ship's velocity over the ground, giving
   the apparent wind angle and speed. Hull forces use velocity through the water; velocity over
   the ground is that plus the current. Apply the 1/7-power height profile to an effective sail height.
2. **Bracing:** the master trims the yards to the apparent wind. Square yards cannot come closer
   than about 3 points to the centreline (a class parameter), and sails need an angle of attack.
   Fore-and-aft sails (jibs, staysails, spanker) have their own limits and point higher.
   Trim quality comes from the master's skill.
3. **Sail forces:** for each sail set, `F = q · A_eff · C(α)`, with drive and side-force
   coefficients looked up by sail type and angle of attack. α can go negative (sails aback),
   giving sternward force. `A_eff` covers reefing, damage, and blanketing by sails astern when
   running. The centre of effort of each sail gives a yaw moment, so sail balance and backing
   the headsails to help a tack come out of the model rather than being scripted.
4. **Hull:** resistance `R(u) = c·u²` with a steep added term near hull speed. Multipliers for
   fouling (coppered against foul) and sea state. Lateral resistance is roughly linear in the
   leeway angle times u², so leeway comes out larger at low speed when close-hauled.
5. **Yaw:** rudder moment proportional to u²·δ in Nomoto first-order form (no steerage way at
   rest), plus the sail-balance moment and a sea-state disturbance. There are large added masses
   in sway and yaw.
6. **Heel:** side force times heeling arm, balanced against a righting moment from GM. Heel
   reduces drive and adds drag. Not a degree of freedom.
7. **Rig stress:** load on each mast section ∝ q · the sail area it carries. Compared against
   the strength of that section (reduced by damage); over the limit, there is a seeded chance of
   it carrying away each minute. This feeds "overpressed" events.

**Calibration:** the coefficient tables and hull constants are fitted so that steady-state
trials match a target polar for the class. The first targets come from the 1828–29 44-gun
frigate figures: at force 5, 7 kn close-hauled, 9.5 kn beam reach, 11 kn broad reach, 8 kn
running; tack ~2 min, wear ~2.5 min. Pointing should come out at no closer than about 6 points
true plus leeway. Calibration runs as a script (`trials/calibrate`) and its outputs are
asserted in tests, so a change that drifts the ship's performance fails the build.

## Ship model, first class

A generic **36-gun, 18-pounder frigate**, the most common RN cruiser of the period. Real
dimensions to be taken from Gardiner and Lavery (see the reference notes).

- **Hull:** length on the waterline, beam, draught, displacement, GM, resistance constants,
  lateral area, copper state, condition.
- **Masts:** fore, main and mizzen, plus the bowsprit. Each is in sections (lower mast,
  topmast, topgallant mast, with the bowsprit and jib-boom), each section with a strength and a
  damage state.
- **Sails:** courses, topsails, topgallants and royals on each mast where carried; jib, fore
  topmast staysail, main and mizzen staysails, spanker; studdingsails (later). Each sail has an
  area, a type (square or fore-and-aft), a centre of effort, reef points and a set state
  (furled, set, reefed ×N, aback).
- **Standing rigging:** shrouds and stays, kept abstract as a strength multiplier per mast.
- **Rudder:** area, maximum angle, condition.
- **Sail-plan presets** (what the captain orders): `bare poles`, `storm staysails`, `courses and
  close-reefed topsails`, `reefed topsails`, `topsails` (fighting sail), `plain sail`, `all plain
  sail`, and `studdingsails` later. The crew resolves a preset into individual sails over time.

## Weather and sea

- **Wind:** a mean direction and speed that drift slowly, with gusts as a seeded
  mean-reverting random process. Scripted scenario wind is allowed for tests and demos. Shown in
  Beaufort force and in points.
- **Sea state:** targets the Beaufort table's wave height for the current wind, approached with
  a lag measured in hours. Affects added resistance, yaw disturbance and the chance of missing
  stays.
- **Current:** a uniform vector, zero by default.
- **Later:** spatial wind fields, squalls, fronts, day and night, visibility (needed for fog of
  war), depth and coasts.

## Crew execution (coded)

- **Helmsman:** keeps a course (or a wind angle, e.g. "full and by") with a PD controller on
  heading. Gain and noise scale with skill and with sea state.
- **Sail handling:** a preset change becomes a queue of sail actions, each taking a time set by
  crew size, training and conditions (setting topgallants in force 7 takes longer and carries
  risk).
- **Manoeuvres** as state machines:
  - Tack: `prepare → helm's a-lee → head to wind (headsails let fly) → mainsail haul → let go and
    haul → steady on new tack`. Success depends on carrying enough momentum through the dead
    angle, which the model decides. The failure branch is `missed stays → in irons → recover`
    (fall off and wear, or box-haul later).
  - Wear: `bear away → wind aft → gybe yards → come up on new tack`. Reliable but loses ground to
    leeward.
  - Heave to: back the main topsail and balance against the others.
- **Beat up to a point:** the master picks tack angles from the polar's VMG (convex hull) and
  tacks on a lay-line rule.
- Captain's seamanship and master's skill come in as modifiers: trim quality, pointing,
  helmsman noise, and the timing of each manoeuvre phase.

## Time, orders and presentation

- **Orders:** `steer <course>`, `full and by`, `come about`, `wear`, `heave to`, `make sail
  <preset>`, `beat to <bearing> <distance>`, `belay`.
- **Time:** `pause`, `x1`, `x5`, `x20`, `x100`, `next` (run until the current order completes or
  something interrupts). Coded significance rules decide what interrupts. (Since 2026-12-03 a
  bare `next` asks first when no order in hand has a definite end: see `decisions.md`.)
- **Events:** `ManoeuvreCompleted`, `MissedStays`, `Aback`, `Overpressed`, `SparCarriedAway`,
  `WindShift`, `WindRising`, `CourseSteady`, `MarkReached`.
- **Status line:** time, heading (points and degrees), speed in knots, leeway, wind (force and
  direction in points, and its angle relative to the ship), point of sail, sails set, heel, sea.
- **Progress text:** templates chosen by coded rules, for example "She's gathering way, sir,
  six knots and freshening". Jev takes over template selection in a later milestone.
- **`dev` mode:** direct `rudder <deg>` and `set <sail>` / `furl <sail>` commands, and a
  `trace` that writes the state each step to CSV for plotting.

## Work breakdown (test-first, in order)

| # | Module | Deliverable | Key tests |
|---|---|---|---|
| 1.0 | Tooling | `package.json`, TS strict, Vitest, `scripts/test.sh`, dependency-rule test | Suite runs green; a deliberate bad import fails |
| 1.1 | `core` | Angles and units (normalise, relative bearing, points ⇄ degrees, knots ⇄ m/s, cables), seeded RNG with labelled draws, clock, `World` and `step` skeleton | Round-trip conversions; same seed gives the same sequence; draws are logged |
| 1.2 | `weather` | Wind with gusts and veering, Beaufort conversions, sea-state lag | Determinism; gusts revert to the mean; Beaufort boundaries; sea state rises after wind with the lag |
| 1.3 | `ship` | Class schema and the frigate data; instance state; sail-plan presets resolve to sails | Schema validation; preset resolution; total and per-mast sail area |
| 1.4 | `sailing` I | Apparent wind; sail coefficient tables; hull resistance; surge only (fixed heading) | Apparent-wind geometry cases; ship accelerates then levels off at a steady speed; decelerates slowly with sails furled (speed halves from 10 kn in 80–300 s; see sailing-models.md) |
| 1.5 | `sailing` II | Sway and leeway, yaw with rudder and sail balance, heel | No steerage at zero speed; turning circle shrinks with rudder angle; leeway larger close-hauled and slow; aback produces sternway |
| 1.6 | `trials` | Polar measurement harness and calibration script; frigate tuned to targets | Measured polar within tolerance of targets; pointing ≥ 6 points true; tack/wear times in range |
| 1.7 | `sailing` III | Rig stress and carrying away; seamanship and skill modifiers | Over-limit load gives events at a seeded rate; better seamanship points measurably higher |
| 1.8 | `crew` | Helmsman, sail handling queue, tack, wear and heave-to machines, beat-to-windward | Tack completes in F5; misses stays at a measurable rate in light air and heavy sea; recovers; beat reaches the mark |
| 1.9 | `orders` + `time` | Orders → crew tasks, belay; controller with rates and `runUntil`; events and significance | `next` stops on order completion; interrupts stop it early; compression doesn't change outcomes (same seed, same result at any rate) |
| 1.10 | `present` + `cli` | `perceive()`, status line, progress templates, REPL, `dev` mode and trace | REPL smoke test with scripted input; the demo script plays through end to end |

The rule that compression doesn't change outcomes (1.9) matters. Because the simulation steps
at a fixed rate, real-time play and `next` produce identical histories. That makes replays,
debugging and tests reliable.

## Out of scope for milestone 1

Other ships, combat, Jev, the LLM, a strategic map with latitude and longitude, coasts, depth,
anchoring, boats, studdingsails, box-hauling, damage beyond carrying away a spar, and day/night.

## Open questions

- The exact frigate (a real class such as *Apollo* or *Leda*, or a composite). A composite
  avoids historical nitpicks; a real class gives better data.
- How long a tack should take in game terms. The historical 2–3 minutes is fine with time
  compression, but should real-time play be snappier (as Naval Action and others chose)?
  Recommendation: keep historical timing and rely on compression.
- Whether a gust process alone gives enough variety, or a slow weather-system generator is
  needed in milestone 1. Recommendation: gusts plus scripted changes for now.
