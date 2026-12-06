# The captain's chart

Status: **designed, built after milestone 6** with the first-person view (design discussion with
the user, 2026-12-05). This records what the user settled, the positions it rests on, the
requirements it puts on earlier milestones, and a first work breakdown. Before building, expand it
into a milestone plan in the format of `working-up.md` and get the user's go-ahead. It replaces
the one-line step P8 of `first-person-view.md`.

## Why

The god view (`tools/viz`) is a top-down map of the truth, used for UAT and, for now, as the play
surface for working up. The final game is played from the deck (`first-person-view.md`). Between
the two sits the captain's chart: the map the captain actually had, which shows only what he had
been told.

The danger is a chart that is always live and always current. The player would then sit at it all
the time, and the game would become a top-down simulator with a fog filter. That is not how a
captain worked. He learned on deck, from his officers and his own eyes, and went below to think.
The rules below make the chart the place where the captain thinks, and the deck the place where
he learns.

## What the user settled (2026-12-05)

1. **The chart is paper, not a screen.**
   - It shows only what has been plotted on it. Each mark carries the time it was made and who
     made it.
   - Marks fade as they age and are labelled with their age, for example "seen 14 min ago".
   - Nothing on the chart moves by itself. Even the ship's own position is a pencilled point
     with a time, not a moving symbol.
2. **Any time rate is allowed while the captain is at the chart:** ×1 to ×100, and `next`.
   - Stale data is what balances it. At ×20 the plot is an hour old after three minutes of real
     time.
   - Auto-pause and the officer of the watch's calls still stop the clock, as they do on deck.
   - This **supersedes item 9 of `first-person-view.md`**, which switched the screen to the chart
     whenever the rate went above ×5. There is no automatic switch. The player chooses where to
     spend fast time, on deck or below.
3. **The chart refreshes from the ship's pooled knowledge, after a dwell on deck.**
   - Knowledge reaches the captain through the whole organisation: the lookouts, the officer of
     the watch and the master. It is not only what he sees with his own eyes. That is the point
     of how these ships were run.
   - When the captain comes on deck, a dwell begins: the time it takes for the reports to come in.
     The default is 5 minutes.
   - If he goes below after the dwell is done, everything the ship knows is plotted, stamped with
     that moment. "Everything the ship knows" means everything not hidden by fog of war, as the
     officers believe it, never the truth.
   - If he goes below before the dwell is done, only the heading and the log reading are added.
4. **Chart work uses period instruments, with modern assists.**
   - By default: parallel rules, dividers, pencil and a three-arm protractor (all described
     below).
   - Assists, on for new players, add direct readouts of bearing and distance, and more. They
     follow the Volunteer, Lieutenant and Post-captain presets of `first-person-view.md`.
5. **Plan now, build later.** The chart is built with the first-person view, after milestone 6.
   Its requirements on the engine (CR1 to CR5 below) apply earlier, so that it can attach without
   rework.

## The rules of the chart

### Where the captain is

- **The captain's station is world state.** He is either on deck or below at the chart. Orders
  move him ("go below", "go on deck"). They are recorded in the command log, so a replay puts him
  in the same places at the same times. This is requirement R4 of `first-person-view.md`, which
  the chart now needs too.
- **Going between deck and cabin takes game time,** about 30 seconds each way. Flicking back and
  forth gains nothing.
- **While he is below, the officer of the watch has the deck.** He cons the ship under the orders
  in force and calls the captain as he does now.
- **What the captain knows below.** The REPL's `status` shows only what could be known in the
  cabin:
  - the heading, from the tell-tale compass. This was a compass hung face-down from the cabin's
    deckhead (its ceiling), so the captain could read the ship's heading from his cot or his
    table.
  - the last log reading. The log was the line and float, heaved over the side, that measured the
    ship's speed through the water.
  - the reports sent down to him
- **Orders given below are carried up by a midshipman,** so they take effect after a delay.

Before the first-person view exists, the text REPL stands for the deck.

### How the chart is refreshed

There are three ways new marks reach the chart.

- **The deck brief.** As described in settled item 3: after the dwell on deck, going below plots
  the ship's pooled knowledge as of that moment. That covers her position (reckoned, or fixed by
  bearings) and her track since the last brief, the contacts, and the marks in sight. Later, the
  crew RPG may shorten or lengthen the dwell by the officers' quality: a sharp first lieutenant
  briefs quickly, a slack one slowly.
- **The master's glass.** The ship's time was kept by sand glasses, turned every half hour. Each
  glass, the master plots her dead-reckoned position, even while the captain stays below. Dead
  reckoning means working out where she is from the courses steered and the distances run by the
  log, with allowances for leeway and current, without any sight of land or sky. It is coarse,
  and its error grows with time. A captain who never leaves the cabin still has a chart, but a
  stale and uncertain one.
- **Reports sent below.** Whatever the officer of the watch judges worth a midshipman's run (a
  sail sighted, a mark coming up, a shift of wind) is plotted as reported, with the reporter's
  imprecision. This uses the judgement that already decides when he calls the captain.

**Pooled knowledge is belief, not truth.** It is the captain's `perceive()` built from every
observer's reports, as `officer-agents.md` requires and as R1 and R5 of `first-person-view.md`
describe. Errors, late reports and plain mistakes all carry through to the chart.

### What is printed, and what is plotted

- **Printed** (the chart as bought or issued): the coast, soundings (depths), landmarks and
  charted buoys.
  - Each printed feature's charted position is kept separate from its true position.
  - In working up they are the same, because the dockyard's master attendant laid the buoys and
    charted them.
  - In milestone 5's sea area a chart may be wrong. Period charts could misplace a coast or a
    shoal by miles.
- **Plotted** (pencil work, each mark with its time and source):
  - the ship's positions: each glass's reckoning, and each fix
  - her track between them
  - contacts: the last reported position, the estimated course and speed, and when
  - events and the officers' inquiries, as flags (which `officers-who-notice.md` asked for)
  - the captain's own pencil work: planned legs, notes, clearing bearings

### The tools

- **Parallel rules:** two rulers joined by hinged arms, so a line's direction can be walked across
  the chart without changing it. The captain lays them along a line, walks them to the nearest
  compass rose printed on the chart, and reads the bearing there.
- **Dividers:** a pair of compass points. He spans two points on the chart, then sets the span
  against the latitude scale at the chart's edge. One minute of latitude is one nautical mile
  (`src/core/geo.ts`), so the scale reads distance directly.
- **Pencil and eraser:** points, lines, labels, and a planned track of legs.
- **Fixes**, working out the ship's position from things in sight:
  - **Cross bearings.** Take the compass bearing of two or three charted marks and draw each back
    from its mark. Where the lines cross is the ship.
  - **The three-arm protractor** (the station pointer). Measure the two angles between three
    charted marks with a sextant, set them on the protractor's arms, and slide it on the chart
    until each arm passes through its mark. The centre is the ship. Its date of invention must be
    checked against period sources before it goes in.
- **Clearing bearings and range rings.** A clearing bearing is the period way past a danger: "keep
  the church bearing no more than north-east and you clear the shoal". A range ring marks a
  distance off a mark or a contact.
- **Assists** (preset by difficulty, each one toggled on its own):
  - a direct readout of bearing and distance on every line drawn
  - a projected "now" point along her last course and speed, ticked off by minutes
  - widening regions of uncertainty round contacts, as the ghosts of `first-person-view.md` step
    P6, drawn on the chart
  - the master laying off a course on request ("Master, a course for No. 3"). He reports the
    course and distance, and the player never measures anything.

### From the chart to an order

A pencilled leg becomes one of the orders the game already has:

- steer a heading for a distance (`OrderSpec` `steer`, which has `distanceNm`)
- beat to a point at a bearing and distance (`beat-to`)
- make for, or round, a charted mark (`make-for`, `round`)

The order's text goes into the command line for the captain to confirm or change, so the parser
remains the one way orders enter the game. If he is below, it is carried up with the usual delay.

## Positions the design rests on

- **The chart has its own frame, built in `present`, holding nothing the captain has not been
  told.** The god view's `Frame` (`src/inspect/frame.ts`) carries the truth and must not be reused
  (R6 of `first-person-view.md`). The chart frame travels the way the god view's does
  (`startVizServer`, `src/cli/viz-server.ts`), on its own channel.
- **Refreshes are simulation facts.** When the brief completes, what the master reckons and what a
  report says are decided in the simulation. Any noise is drawn on derived random streams, the
  way `reckoningSeed()` (`src/orders/reckoning.ts`) already does it, never on the world's random
  number generator. So attaching the chart never changes history, replays still match, and the
  text game agrees with the chart.
- **The page is 2D, in the browser, styled as paper, ink and pencil.** Like `tools/viz` it imports
  only frame types and pure helpers from `src/core`.
- **The god view gains a layer for UAT:** what the chart shows set against the truth, so that
  stale and wrong plots can be checked.

## What exists today (2026-12-05)

- `perceive()` (`src/present/view.ts`) hides only her true position. Bearings to marks are still
  worked out from the true position.
- Nothing reckons her own position. The only dead reckoning is the officer of the watch's
  projection of her course and speed to warn of objects ahead (`closestApproaches` in
  `src/orders/reckoning.ts`).
- `src/core/geo.ts` places the world on a plane chart with latitude and longitude.
- The god view has a latitude and longitude grid and a bearing tool (`tools/viz/src/bearings.ts`)
  that is a modern version of parallel rules and dividers.
- The REPL can pause at any time.

## Requirements on earlier milestones

- **CR1. The master's reckoning of her own position.** Dead reckoning from the log and the
  compass, with an error that grows from the log's error, the guess at leeway and an unknown
  current. Fixes when charted marks are in sight. Applies to milestone 5's sea area ("dead
  reckoning against true position") at the latest.
- **CR2. The ship's pooled knowledge as one record,** each item with its source and time. This is
  R1 and R5 of `first-person-view.md`. Applies to milestone 2 step 2.4 (perception and contacts).
- **CR3. The captain's station as world state.** The same as R4. Applies to milestone 3.
- **CR4. The time of the captain's last brief, and reports sent below as events.** Applies with
  CR3.
- **CR5. Charted positions kept apart from true positions** for objects and hazards. Applies to
  milestone 5.

## Work breakdown (after milestone 6, test-first)

Each step is red/green and ends with a green `./scripts/test.sh` and a push. Each brings its tests,
its god-view comparison, its help topic and player-guide page, and the test counts in `CLAUDE.md`
kept current.

- **CH0.** Expand this document into a milestone plan and get the user's go-ahead.
- **CH1. The station and the deck brief in the REPL:** "go below" and "go on deck", `status` below,
  the dwell, the master's glass, reports sent below.
- **CH2. The chart frame and its channel.** Tests: the frame holds nothing the captain has not been
  told; the frame hashes in `test/cli/record.test.ts` are unchanged with the chart attached.
- **CH3. The chart page:** printed features, and plotted marks with their age.
- **CH4. Dividers, parallel rules and pencil,** with readouts as assists.
- **CH5. From a leg to an order,** carried up from below.
- **CH6. Fixes** by cross bearings and the station pointer.
- **CH7. Contacts** and their regions of uncertainty.
- **CH8. The master lays off a course** (assist).

### Demo script (a first draft of the acceptance test)

1. A working-up trial. The captain goes below. The chart shows what he had at his last brief.
2. At ×20 the master's glass adds a dead-reckoned position. A buoy's mark ages and fades.
3. A midshipman comes down to report a mark coming up. It is plotted as reported.
4. The captain lays off a leg to No. 3 with the parallel rules and dividers. The order is carried
   up, and she answers late.
5. He goes on deck. After five minutes there he goes below again, and the chart is fresh.

## Out of scope

- A live chart that updates by itself
- Plotting by the player while on deck
- Charts of hundreds of miles (a Mercator chart, milestone 5)

## Open questions

- Magnetic courses. Period courses were steered by magnetic compass, and the variation in the
  Channel in 1805 was about 24° west. The game uses true bearings throughout. Should the chart's
  roses carry both, and should orders be given in magnetic?
- How wrong may period charts be in milestone 5?
- The dwell's length, and whether officer quality sets it.
- Night and fog: what can be fixed, and what the brief contains.
- Is CH1 (the station and the brief in the text game) worth building before the chart itself?
