# The first-person captain's view

Status: **a first build is brought forward** (the user, 2026-12-09): the quarterdeck, visibility and
sighting, the captain's frame, the glass and ghosts, planned in `the-captains-view.md` (steps CV0 to
CV12), which is the authority for that build where it differs from this document. The rest (the
stations off the quarterdeck, the captain's eye, wrong reports, pointing, sound, the chart) is
**parked until after milestone 6** (design interview with the user, 2026-12-05). This is
the plan to take up in earnest then. It is not yet a full design: it records what the user
settled, the positions it rests on, the requirements it puts on earlier work, and a first work
breakdown (the captain's chart has its own design, `captains-chart.md`). Before building,
expand it into a milestone plan in the format of `working-up.md` and get the user's go-ahead.

## Why

The game is played today through the text REPL and the god view. The god view (`tools/viz`,
PixiJS, top-down) shows the truth and exists only for UAT. The design has always said the final
presentation is a first-person view from the quarterdeck (`game-concept.md` §6, `decisions.md`
2026-12-03, `engine-plan.md`). The roadmap puts it after milestone 6, because it needs stable
engine interfaces.

A view through a monitor alone is not fair to the player. A captain on a real deck feels the
heel, hears a sail start to shiver, sees the masthead pennant, takes in the whole horizon by
turning his head, and hears his officers and lookouts. So the view adds cues that make up for
the narrow window, and the player can switch them off. What the captain knows is not the truth.
It is what he is told and what he sees, and the view must make that plain.

## What the user settled (2026-12-05)

1. **Timing.** The renderer is built after milestone 6. Its interface requirements (below) apply
   to earlier milestones.
2. **Movement: fixed stations with free look, not free walking.**
   - The stations: the windward and lee sides of the quarterdeck, the taffrail by the stern
     chasers, the gangway, the forecastle and the head, the fore and main tops, and the
     crosstrees.
   - The player looks around freely at each station. Moving between stations is a short
     animation that takes game time.
3. **Leaving the quarterdeck has real costs.**
   - While the captain is away, the officer of the watch has the deck.
   - Orders are shouted or carried by a midshipman, so they arrive late. Some reports reach the
     captain late too.
   - Climbing to the crosstrees takes a minute or two each way.
   - Going aloft is a real choice: he sees much farther, but he commands more slowly.
4. **Technology: Three.js in the browser.** It works the way the god view does. The game process
   owns the simulation and sends frames over a WebSocket, and the page only draws. Three.js is a
   rendering library and does not take over the game loop. Ship, rig and sea are generated from
   the class data, so the prototype needs no hand-made 3D art.
5. **Presentation is period first, with a modern overlay as an assist.**
   - By default, information arrives as it did then: the officers' voices, the log slate, the
     traverse board, the masthead pennant and dog vane, the binnacle, and a chart with the
     reckoning pencilled on it.
   - The overlay, which the player can switch on or off, adds the bearing ribbon, markers at the
     screen edge for contacts out of view, ghost outlines and confidence bands.
   - Every reading shows who gave it, how long ago, and how precise it is.
6. **Whose skill sets the accuracy.**
   - Officers and crew set the accuracy of whatever they observe.
   - The captain has one stat, the **captain's eye**. It is used only for what he sees himself
     from his station: range by eye, and identifying a ship through the glass.
   - The captain's eye starts at a level chosen by difficulty. It then grows with time on deck
     and with ships actually sighted and identified, and it is kept across the career in the
     save.
7. **Reports may be wrong.**
   - Readings are imprecise and late.
   - Sometimes a report is plainly wrong: a merchantman taken for a frigate, a false sighting, a
     reckoning miles out after a day of fog. The reporter's skill and condition set how often.
   - False colours are a separate matter: a deliberate deception by the enemy.
8. **Ghosts for what is out of sight** (in smoke or fog, behind the sails, below the horizon).
   - A faint outline at the last-seen position, labelled with how long ago it was seen.
   - A shaded region ahead of it showing where she may be now. The region widens with time and
     with how unsure her course and speed were. A better observer makes it widen more slowly.
   - When she is sighted again, the region snaps back to a sharp outline.
9. **Fast time.** *Superseded 2026-12-05 by `captains-chart.md`:* there is no automatic switch
   to the chart. The chart is paper that shows only what has been plotted, any rate may run
   there, and the player chooses where to spend fast time. The original text follows.
   - Up to ×5, the deck view keeps running.
   - Above ×5, and for `next`, the screen moves to the captain's chart. The chart is drawn from
     his beliefs: the reckoning, his track, and the reported contacts with their regions.
   - When the clock stops, the screen returns to the deck.
10. **Orders.** Three ways to give them:
    - typed, through the existing free-text parser
    - by pointing at a buoy, a ship or a bearing, then saying "make for that" or "bear down on
      her"; the view supplies the object or the bearing
    - a quick-order wheel for common orders (tack, wear, heave to, make sail)
11. **Assists.**
    - A new player starts with every assist on.
    - Working up suggests turning them down as the player's grades improve.
    - There are three presets, Volunteer, Lieutenant and Post-captain, plus a toggle for each
      assist.

## Positions the design rests on

These were Claude's recommendations in the interview. The user's answers build on them.

- **Keep the fixed step, and interpolate when drawing.**
  - The simulation keeps its 0.5 s step (`DT` in `src/orders/world.ts`), so it stays
    deterministic.
  - The page keeps the last two step snapshots and draws between them at the display rate. That
    puts the picture one step, half a second, behind the simulation. A frigate takes seconds to
    answer her helm, so the delay is invisible.
  - Today nothing interpolates. The god view snaps to whole frames.
- **The deck's motion is presentation only.**
  - The simulation models surge, sway, yaw and a slow, quasi-static heel. It has no pitch, roll
    or heave.
  - The view draws those motions, plus spray, as a pure function of game time and sea state. They
    never draw from the world's random-number generator and never change history.
  - If a seakeeping model is added to the simulation later, the view reads that instead.
- **The first-person view is never fed the truth.**
  - The god view's `Frame` (`src/inspect/frame.ts`) carries true positions. A view built on it
    would make every belief system a coat of paint over the truth.
  - So the first-person view gets its own frame, built in `present` from the captain's beliefs
    plus what can be seen from his station.
  - Noise, delay, update rate, wrongness and silence are simulation facts. They are drawn on
    derived random streams, the way `reckoningSeed()` (`src/orders/reckoning.ts`) already does it.
  - The text REPL and the first-person view therefore show the same beliefs, and replays still
    match.
- **Visibility is decided once, in the simulation.**
  - For each observer and object, the simulation computes a clarity from 0 to 1, from range, the
    horizon at that height of eye, weather and smoke.
  - The horizon distance is d ≈ 2.08 (√h₁ + √h₂) nautical miles, with both heights in metres.
    That is about 5 miles from the deck and about 13 from the crosstrees.
  - The renderer draws what the clarity allows and nothing more. If the renderer's fog decided
    visibility separately, it would disagree with the lookouts.
- **The eye gives bearing; officers give range.**
  - Whatever is in sight appears at its true bearing, because it is on the screen.
  - Range comes from apparent size, or as an estimate with skill: the captain's eye, or an
    officer's (by eye, or from the angle subtended by her masthead).
- **Uncertainty grows by formula, not by many simulated runs.**
  - Along her course, σ = √(σ₀² + (σᵥ t)²).
  - Across her course, σ = √(σ₀² + (v σθ t)²).
  - Together they make an ellipse ahead along her last known course. The observer's skill scales
    σ₀ (how well she was fixed), σᵥ (how well her speed was judged) and σθ (how well her course
    was judged).
- **Lookouts and officers are one kind of thing: an observer.**
  - Each observer has a station, a height of eye, skill, condition and willingness.
  - Each one's view is built by `perceive(world, observer)`, as `officer-agents.md` already
    requires. The captain is one observer among them.
  - Who notices: the lookouts at the crosstrees and on the forecastle, the quartermaster at the
    helm, the officer of the watch, the master, the first lieutenant, the boatswain, and the
    midshipman of signals.
- **Period correction.** A King's ship of 1805 has tops and crosstrees, not a crow's nest. The
  crow's nest was a later fitting, on whalers and Arctic ships. Her lookouts sat at the
  crosstrees.

## What exists today (2026-12-05)

- **Clock.** `advance()` in `src/time/controller.ts` runs as many whole steps as the wall time ×
  rate owes and carries the remainder over. The rates are ×1, ×5, ×20 and ×100, plus `runUntil`
  (`next`). The terminal drives it every 200 ms (`src/cli/main.ts`).
- **Transport.** `startVizServer` (`src/cli/viz-server.ts`) sends `snapshot()` frames over a
  WebSocket at up to 20 Hz, always on a step boundary.
- **Ship geometry.** `HullSpec` gives length, beam and draught. `hullOutline()` gives a 2D plan of
  the waterline. Each sail has an area and a centre of effort (`ceX`, `ceZ`) in
  `src/ship/classes/apollo.ts`. There are no mast heights, yards or sail outlines.
- **Environment.** One uniform wind with gusts and veer (`src/weather/wind.ts`), a single wave
  height (`sea-state.ts`), and a uniform current. There is no wave field, fog, cloud, daylight or
  visibility model.
- **The captain's view.** `perceive(world)` (`src/present/view.ts`) hides only the ship's true
  position. Every other figure is the truth, rounded, and bearings to marks are worked out from
  the true position. Sighting is one fixed range by object height. There is no noise, no skill,
  and no observer position.
- **Officers.** All are the competent baseline (`src/orders/officers.ts`, `lieutenant.ts`).
  `reckon()` runs the world ahead on its own random stream, guessing the gusts, and produces one
  track with no error estimate.
- **Skill.** `CrewSkill` belongs to the ship, not to each person (`src/ship/types.ts`).

## Requirements on earlier milestones

These are why the design is written now. Each names the step where it applies, so the view can
attach after milestone 6 without rework.

- **R1. `perceive(world, observer)`, with the captain as one observer.** Applies to milestone 2
  step 2.4 (detection) and to working up G2 and G3 (the lookout and the signal midshipman).
- **R2. Report noise, delay and wrongness are produced in the simulation, on derived streams.**
  Observing never draws from the world's random-number generator, so attaching a view never
  changes history. Applies wherever reports are made: step 2.4, G2 and G3, and milestone 3.
- **R3. A clarity from 0 to 1 for each observer and object, including the horizon.** Applies to
  step 2.4.
- **R4. The captain's station is world state, set by an order and recorded in the command log.**
  When he is away, the officer of the watch has the deck. `first-lieutenant.md` already notes
  that Article XIII would apply if the captain leaves the deck. Applies to milestone 3, or
  whenever a station first matters. The captain's chart needs it too: going below to the chart
  is a station (`captains-chart.md`, CR3).
- **R5. Each contact has a belief record:** when and where she was last seen, by whom, and her
  estimated course and speed with their σ. Applies to step 2.4.
- **R6. The first-person frame is separate from the god view's `Frame` and holds no truth the
  captain cannot see.** Applies when any player-facing view other than text is built.
- **R7. The class spec gains rig geometry:** mast heights, yard spans and sail outlines. They are
  derived from the existing areas and `ceZ`, so the physics does not change. Applies to milestone
  6's new ship classes at the latest.
- **R8. Gunsmoke is a simulation object that drifts with the wind and thins over time,** so
  clarity can read it. Applies to milestone 2 step 2.9 and to gunnery (Part D).
- **R9. Each event carries its speaker and his station,** so voices can be placed in space.
  Applies to milestone 3.
- **R10. The captain's eye is kept in the save** (following `src/exercise/progress.ts`) **and
  among the crew RPG's attributes.** Applies to milestone 3.

## Work breakdown (after milestone 6, test-first)

Each step is red/green and ends with a green `./scripts/test.sh` and a push. It brings its tests,
a god-view comparison of truth against belief, its help topic and player-guide page, and the test
counts in `CLAUDE.md` kept current.

- **P0. The plan:** expand this document into a milestone plan and get the user's go-ahead.
- **P1. The first-person frame and a `/pov` channel.** Tests: the frame holds nothing out of the
  captain's sight; the frame hashes in `test/cli/record.test.ts` are unchanged with the view
  attached.
- **P2. The Three.js scene** (`tools/pov`, importing only frame types and `src/core`, like
  `tools/viz`): sea, sky, a procedural hull and rig from the class spec, sails that set, reef,
  brace and fill from the frame, heel, and the interpolation buffer. Tests: unit tests for the
  interpolation and geometry maths; a Playwright smoke test like `./scripts/test.sh viz`.
- **P3. Stations and free look.** Moves take game time; the officer of the watch cons while the
  captain is away; orders are relayed with a delay. Tests in `test/orders`, and a replay that
  includes station moves.
- **P4. The captain's eye:** range by eye, the glass as a narrow, shaking zoom, and identification
  in stages.
- **P5. The period HUD,** with the source, age and precision of every reading.
- **P6. Ghosts and their regions.**
- **P7. The assist overlay and its presets.**
- **P8. The captain's chart:** steps CH1 to CH8 of `captains-chart.md`.
- **P9. Pointing to give orders, and the order wheel.**
- **P10. Sound:** the sails shivering, the rigging under strain, the wake rising with speed, and
  voices placed where the speakers stand.

The minimum playable version is P1 to P6 plus P8, with typed orders.

### Demo script (a first draft of the acceptance test)

1. A sea trial in fog. The captain stands on the windward side of the quarterdeck.
2. The next buoy fades out of sight. Its ghost stays where it was last seen, and the shaded region
   ahead of it widens.
3. "Go aloft." The view climbs to the crosstrees, which takes game time. Meanwhile the officer of
   the watch has the deck.
4. From the crosstrees the buoy is in sight again, and its region snaps back to a sharp outline.
5. The captain points at the buoy and says "make for that". The order is relayed down to the deck
   and the ship answers.
6. "Go below." The chart shows what he had at his last brief on deck (`captains-chart.md`).

## Out of scope

- Free walking on deck
- Voice input
- Going below decks
- Night lighting, until there is a day-and-night model
- Hand-made 3D art

## Open questions

- Should a seakeeping model in the simulation drive the deck's motion later?
- Art direction: procedural low-poly, or painterly?
- Text-to-speech for the officers' voices?
- Performance targets: frame rate, and the lowest hardware to support.
- ~~Could the captain's chart be built earlier, in 2D?~~ Answered 2026-12-05: it is designed in
  `captains-chart.md` and built with this view, after milestone 6. That also answers sea-trials
  decision #5 ("a proper captain's chart or deck view later").
