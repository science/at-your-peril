# Milestone 1.5: Sea Trials

**Reorganised 2026-12-04 by `working-up.md`:** the trials become stations on one training board
("working up") with saved progress, grades and the Port Admiral's letters. Part B becomes laying
her alongside a drifting hulk and grappling it. Part C becomes hoisting out the ship's own
cutter, following her flag signals and hoisting her in, which brings `world.ships[]`, boats and
signals. Part D is unchanged and joins the board as a station. Where this file and
`working-up.md` differ, `working-up.md` holds. **Part D was reshaped 2026-12-06 by
`gunnery.md`** (proposed): the great guns at a mark, then a sham fight with blank powder against a
lesser British frigate, with umpires ruling damage. That file holds over Part D below.

Status: **Part A built** (2026-12-03), steps S0 to S9. The user approved the milestone and
asked for all of Parts A to D, with gunnery in full but no firing at derelicts; the decisions at
the end were taken as recommended (see `decisions.md`). Parts B to D are next. This milestone
comes before the enemy ship in `roadmap.md` (milestone 2), and takes over some of milestone 2's
early steps.

**Playing it.** `npm start windward-leeward` (or `out-and-back`, `out-and-back-tide`,
`triangle`, `narrows`, `bring-to`), then `course`, `marks`, and orders such as `make for no. 1`,
`round no. 1`, `sail the course` or `bring to by the mark boat`. With `--viz` the god view
draws the buoys, the course with its rounding arrows, the master's aim point and a trial panel
with splits and par.

**A note on the name.** `src/trials/` and `npm run trials` already exist. They are the
calibration harness that measures the Apollo against period figures. To keep the two apart,
the player-facing mini-game is called "sea trials" in the docs and the game, and its code lives
in `src/exercise/`.

## Target

A newly commissioned frigate works up off Plymouth before joining the fleet. The master
attendant of the dockyard has laid buoys and moored a mark boat, and the captain takes her
round a set of courses against the clock. This is an introductory level. It teaches how the
ship handles (her turning circle, her dead angle, how long a tack takes, and how much ground a
wear loses) before anything shoots back.

The game gains things that are not the player's ship but are still tracked in the world, and
it can tell when the ship hits one of them. There is still no AI. Every other vessel either
lies still, drifts, or sails a scripted route.

The milestone has four parts. Part A is planned in detail below. Parts B to D are outlined and
will get their own detailed plans once A is built.

1. **Part A, the buoy course:** fixed marks, collision with them, rounding them on the correct
   side, timing and a par time, and five trial scenarios.
2. **Part B, derelicts:** a dismasted hulk that drifts with the wind and current, and collisions
   between two bodies that both have mass.
3. **Part C, a target ship under sail:** more than one ship in the world (the refactor from
   roadmap step 2.1), a small second class, and a vessel that sails a scripted route.
4. **Part D, target practice:** the gun, fired at a moored target, the derelict and the target
   ship. This is roadmap step 2.6 without an enemy.

When D is done, milestone 2 shrinks to what genuinely needs an opponent: sighting and
identifying a stranger, the coded enemy captain, and damage taken from her guns.

### Demo script for Part A (the acceptance test)

1. Load the "windward–leeward" trial: the ship is hove to below the start line, wind north-east
   force 4.
2. Make plain sail and cross the start line. The clock starts as she crosses.
3. Beat up to No. 1, the weather mark, 1.5 miles to windward. The player chooses when to tack,
   using the reported bearing of the mark.
4. Round No. 1 to larboard, wear onto the run and come down to the leeward gate.
5. Pass through the gate, cross the finish line, and read the result: elapsed time, the split
   at each mark, penalties, and the time against the master's par.
6. A second run leaves No. 1 on the wrong side. The officer of the watch says so. The ship has
   to go back and round it properly, and the time shows what the mistake cost.

## Components

New and changed modules, with their layer rank. A module may import only from its own rank or
lower ones, and `test/architecture.test.ts` enforces this.

- **`core/geo.ts` (rank 0, built):** latitude and longitude on a plane chart, and formatting
  positions as degrees and minutes.
- **`core/shapes.ts` (rank 0):** generic plane geometry: whether two segments cross and in
  which direction, the distance from a point to a polygon, and whether a circle and a polygon
  overlap. Collision checks, gate and line crossings, and rounding all use it.
- **`ship/outline.ts` (rank 1):** the hull's plan outline at the waterline. It moves here from
  the visualizer's `geometry.ts`. Collision detection needs the same outline the god view draws,
  so it has to be defined once, and the page will import it from here.
- **`objects/` (rank 1, new):** things in the sea that are not ships: buoys and mark boats now,
  derelicts in Part B. Each has an id, a name, a kind, a position, a footprint and a height
  above the water (for how far away it can be seen).
- **`contact/` (rank 2, new):** collision detection each step, between the ship's hull and
  every object.
- **`crew/pilot.ts` (rank 3):** two new coded tasks for the sailing master: make for a mark, and
  round a mark on a given side.
- **`exercise/` (rank 4, new, beside `orders`):** the course (start line, marks with their
  rounding side, gates, finish line), the rounding tracker, timing, penalties and par.
- **`orders`, `present`, `inspect`, `cli`:** new orders, the marks in the captain's view, new
  frame fields, trial scenarios and REPL commands.

## The models

### Buoys and mark boats

Buoys of the period were wooden casks or cones, moored by a chain to a sinker. The trials use
three kinds, so marks can be told apart in reports:

- **Can buoy:** flat-topped, about 1.5 m across, painted red.
- **Nun buoy:** a double cone, about 1.5 m across, painted black.
- **Mark boat:** a moored ship's boat with a flag, about 7 m long, used for the start and the
  finish lines.

A buoy's footprint is a circle. A mark boat's footprint is a short capsule (a rectangle with
round ends). All of them are moored, so they keep a fixed position. Swinging to the tide and
dragging the mooring come later if anything needs them.

### Collision detection

Each step, the hull's waterline outline (a polygon from `ship/outline.ts`, placed at her true
position and heading) is tested against each object's footprint.

- **No tunnelling.** At 12 knots the ship moves about 3 m per half-second step. That is more
  than a buoy is wide, so a fine bow could pass clean over a buoy between two checks. The test
  is therefore swept: when the relative movement in a step is larger than half the object's
  width, the step is checked at intermediate positions as well.
- **One event per contact.** `ContactStarted` fires when the footprints first overlap and
  `ContactEnded` when they part. Each carries the object, the part of the hull that touched
  (stem, bow, side, quarter or stern), which side, and the speed of impact.
- **No physical response for buoys.** A 1,000-tonne frigate pushes a moored cask aside without
  measurable effect on her motion, so the ship's motion is unchanged and the contact is only
  recorded. Part B adds momentum exchange, for hulls that can push back.
- **The officer of the watch reports it,** for example "We've touched No. 2, sir. She scraped
  down the larboard side."
- **Later refinement:** the bowsprit and jib-boom stick out about 16 m beyond the stem, above
  the water. They pass over a low buoy but could strike a mark boat's mast. This is left out of
  Part A.

### The course, and rounding a mark

A course is a start line, an ordered list of legs, and a finish line. Each leg ends at either
a mark, which has to be left to larboard or to starboard, or a gate, which is a pair of buoys
to pass between.

- **Lines and gates** count as crossed when her track crosses the segment between their two
  ends in the right direction. Only her reference point (midships) is used for this.
- **Rounding uses the "string rule" from yacht racing.** Imagine a string tied to her stern
  that follows her track. When it is drawn tight, it must pass each mark on the required side.
  In code this becomes the bearing from the mark to the ship, tracked continuously without
  wrapping at 360°:
  - Leaving a mark to larboard means going round it anticlockwise, and leaving it to starboard
    means clockwise.
  - The mark counts as rounded once that bearing has swept the required way round, from the
    side she approached on to the bearing of the next mark.
  - Sweeping the wrong way takes progress back off. A ship that passed on the wrong side
    therefore has to go back round it, which sailors call unwinding.
- **Events:** `StartCrossed`, `MarkRounded`, `GatePassed`, `Finished`, and `WrongSide` when she
  passes the bearing of the next mark having gone round the wrong way.

The rule is tested on synthetic tracks with no physics (an arc round the mark, a pass on the
wrong side, a pass followed by unwinding), then on a sailed course.

### Making for a mark, and rounding it (the coded master)

The captain can con the ship with the existing orders: steer, full and by, come about, wear,
heave to, make sail. Two new tasks let the sailing master do the work instead:

- **Make for a mark:** steer straight for it if she can lie the course. If the mark is inside
  the dead angle, beat up to it using the existing beat-to-windward logic, which already tacks
  on lay lines.
- **Round a mark on a side:** approach a point beside the mark on the required side, with
  clearance (one cable plus half her beam). Once abeam of the mark, turn onto the next leg,
  choosing to tack or to wear from the wind.

Tuning these tasks means making the master sail every trial cleanly with no contact. His time
for a trial becomes its **par**.

### Timing, penalties and par

- The clock starts when she crosses the start line and stops at the finish line. The split at
  each mark is recorded.
- Touching a mark adds a time penalty (proposed: 2 minutes per contact; see the decisions).
- Crossing the finish with a mark not rounded counts as did not finish, and she is told which
  mark she missed.
- **Par** is the master's time for the same trial, with the same seed and the same wind. It is
  computed when the trial loads, by copying the world (`cloneWorld`, which also copies the
  random-number stream) and letting the master sail the course. The copy draws from its own
  stream, so it cannot change the player's game. One ship runs at about 18,000 steps a second,
  so a one-hour trial is about 7,200 steps and takes under half a second.
- The result is written as the master's remarks, for example "Round in 52 minutes, 3 inside my
  own time, sir. One touch at No. 2, two minutes added."

### What the captain is told

The REPL is still the player's main interface, so the marks have to be usable from text:

- `perceive()` gains the marks in sight: each one's name, its bearing (in points, and as a
  relative bearing such as "two points on the larboard bow"), and its range by eye, rounded
  to the nearest cable. True positions stay hidden.
- Buoys are sighted only within a few miles, depending on their height and the height of eye.
  The weather in this milestone is clear, so there is no fog of war yet.
- The status line names the next mark and the side to leave it on.

## The trials (scenario library)

All five are off Plymouth (the default origin, 50°00′N 4°20′W) in clear weather. They are
ordered by difficulty, and each is a seeded fixture that tests and demos share.

1. **Out and back:** reach out to No. 1, about a mile across the wind; round it to larboard;
   reach back. There is no tacking. It teaches steering and wearing round a mark.
2. **Windward–leeward:** a start line, a weather mark 1.5 miles upwind, a leeward gate, and the
   finish. It teaches tacking, lay lines and wearing onto a run. This is the demo script.
3. **Triangle:** a weather mark, a wing mark and a leeward mark. It adds reaching legs and a
   wear at the wing mark.
4. **The narrows:** a line of buoys two cables apart, passed alternately, then a gate. It tests
   the turning circle and the timing of the helm, and is the trial where contacts happen.
5. **Bring to by the mark boat:** close the mark boat, heave to within half a cable of it, and
   hold station within a cable for five minutes. This is the seamanship of a rendezvous or of
   picking up a boat.

A variant of trial 1 runs with a 1.5-knot tidal stream, using the uniform current that the
sea model already has. It shows the difference between the course steered and the course made
good, which the latitude and longitude grid makes visible.

## God view

Every new system arrives with its layer:

- **Marks:** drawn to true scale up close, and as fixed-size symbols when zoomed out, like the
  ship. Can, nun and mark boat each have their own shape and colour.
- **The course:** legs as dashed lines, an arrow at each mark showing the rounding side, start
  and finish lines, gates, and the next mark highlighted.
- **Contacts:** the hull outline flashes, and a marker stays where the contact happened.
- **Trial panel:** the current leg, elapsed time, splits, penalties, and the time against par.
- **Water reference (optional):** a field of dots that drift with the current. The latitude and
  longitude grid shows motion over the ground; these dots would show motion through the water.
  The two differ only when there is a current, which is why this pairs with the tidal variant.
- **The frame** gains `objects[]` (each object's kind, name, position, footprint and contact
  state) and `exercise` (the course, progress, timing and par). Both are additions, so the frame
  version stays 1.

## Work breakdown for Part A (test-first, in order)

Each step follows the red/green cycle and ends with a green `./scripts/test.sh`, the god-view
layer for anything new, and a push.

- **S0, chart grid (built):** `core/geo.ts`, `world.origin`, `chart.origin` in the frame, and
  the god-view grid layer. Tests: conversions and formatting; the frame carries the origin;
  grid spacing, line positions and clipping, north-up and heading-up.
- **S1, shared geometry (built):** `core/shapes.ts`, and the hull outline moved into `ship/outline.ts`.
  Tests: segment crossing and its direction; point-to-polygon distance; circle–polygon overlap;
  the visualizer's geometry tests still pass against the moved outline.
- **S2, sea objects (built):** `objects/` with buoys and mark boats; `world.objects`; `objects[]` in the
  frame; the god-view marks layer. Tests: the snapshot carries objects; `cloneWorld` copies them;
  the existing "snapshots never change what happens" test still passes.
- **S3, collisions (built):** `contact/`, the contact events, and the officer's words. Tests: head-on,
  glancing, a miss by a metre that does not count, no tunnelling at 15 knots, one event per
  contact, and the hull part and side reported.
- **S4, course and rounding (built):** `exercise/course.ts`, line and gate crossing, and the rounding
  tracker with unwinding. Tests: synthetic tracks for each case, then one sailed course.
- **S5, the master's tasks (built):** make for a mark and round a mark, in `crew/pilot.ts`. Tests: the
  master sails every trial with no contact, inside a time window; the times become the par
  values.
- **S6, orders and perception (built):** `make for`, `round` and `beat to` taking a mark, the marks in
  `perceive()`, the next mark in the status line, and a `course` command. Tests: the present
  tests; `perceive()` exposes no true positions.
- **S7, trials and scoring (built):** `exercise/trial.ts`, the five scenarios, timing, penalties, par
  and the result text. Tests: each trial's par run completes; a result is reproduced exactly by
  its seed and command log.
- **S8, god view for trials (built):** the course and contact layers and the trial panel, plus the
  optional water reference. Tests: unit tests for the arrow and line geometry; the browser test
  runs a trial scenario.
- **S9, acceptance (built):** `test/cli/trial.test.ts` plays the demo script through the REPL as a
  player would type it, including the wrong-side run.

## Parts B to D, in outline

### Part B: derelicts

Superseded by `working-up.md`, model 5 (the hulk: lay her alongside and grapple).

- A dismasted hulk as an object with mass, hull windage and water drag. A simple drift model
  is enough: a hulk lies roughly beam-on to the wind and drifts at a few per cent of the wind
  speed, plus the current. This needs a short research note with sources in
  `docs/references/`.
- Collisions between two bodies that both have mass: an impulse exchange with little bounce,
  conserving momentum. The impact energy is recorded for the damage model that milestone 2
  brings. Speed lost in the collision comes out of the exchange.
- Trials: lay her alongside the hulk without touching (coming alongside), and take her in tow
  later if boats and towing are added.

### Part C: a target ship under sail

Superseded by `working-up.md`, model 6 (the boat ahead: the ship's own cutter, sent ahead to lead
her with flag signals, then hoisted in).

- **More than one ship in the world:** `world.ship` becomes `world.ships[]`, each ship with her
  own crew and orders. This is roadmap step 2.1. It is done alone, and the milestone 1 suite
  must pass unchanged against a list of one ship.
- **A small second class:** a hired cutter or brig with a fore-and-aft rig (the sail model
  already handles fore-and-aft sails), calibrated with the trials harness like the Apollo.
- **A scripted route:** she sails a list of waypoints using the same coded master and the same
  orders the player uses. There is no intent machine and no AI.
- **Relative geometry:** range and bearing between ships, aspect, closing rate, and the closest
  point of approach and the time to it. These are roadmap step 2.3, needed now so the officer
  of the watch can warn of a risk of collision ("She'll pass close under our bows, sir").
- **Ship-to-ship collisions,** using the Part B impulse model.
- Trials: take station on her quarter and hold it; cross ahead of her at a safe distance.

### Part D: target practice

Superseded by `gunnery.md` (2026-12-06): Broke's cask as the mark, then a sham fight against a
Thames-class 32 with blank powder and umpires' rulings.

- The gun, and broadside arcs, reloading and hit chance, built as roadmap step 2.6 but aimed at
  a moored target raft, the derelict, and the target ship (or a target she tows).
- Rates of fire and ranges are tested against sourced period figures, the way the sailing model
  was calibrated.
- Trials: a timed exercise at the great guns. Damage to the target is a hit count until
  milestone 2's damage model arrives.

## Out of scope for this milestone

The enemy captain, sighting and identifying strangers, fog of war beyond buoys in clear
weather, damage to the player's ship, boarding, tides that vary in space and time, shoals and
coastlines, and saved best times.

## Decisions needed

Settled 2026-12-03: all six as proposed, except that the penalty became 15 minutes and each
trial gained a time allowed (see `decisions.md`) (the user said to build it with god mode as the play
surface for now, and to keep the levels replayable in a later first-person captain's mode).

1. **Placing the milestone.** Proposed: sea trials as milestone 1.5, ahead of the enemy ship,
   with the code in `src/exercise/` so it is not confused with the calibration harness in
   `src/trials/`.
2. **The penalty for touching a mark.** Proposed: 2 minutes added per contact. The alternatives
   are to go back and round the mark again, or to be disqualified from the trial.
3. **How a trial starts.** Proposed: the clock starts when she crosses the start line. The
   alternative is a starting gun at a set time, with time beforehand to manoeuvre and a recall
   for crossing early. That is more interesting but much more fiddly.
4. **Letting the master do it.** Proposed: the captain may order "round No. 1" and the master
   sails it. Par is the master's own time, so beating par means conning her better than he
   does. The alternative is to make the player give every helm order.
5. **What the player looks at.** Today the god view is a development tool that shows the truth,
   and the player's interface is the text REPL. A buoy course has no hidden information beyond
   exact positions. Proposed: allow the god view as the play surface for sea trials for now, and
   build a proper captain's chart or deck view later, when fog of war makes the difference
   matter.
6. **Setting.** Proposed: off Plymouth, working up a new ship before she joins the Channel
   Fleet, with buoys laid by the dockyard's master attendant.
