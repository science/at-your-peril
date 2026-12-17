# The captain's chart

Status: **designed; a first build is built** in [`the-chart-table.md`](the-chart-table.md)
(2026-12-10, CT0 to CT9; waiting on the user's UAT). The rest is built after milestone 6. A first
build of the first-person view was brought forward (the user, 2026-12-09, `the-captains-view.md`);
the chart is not in it. That build gives
the god view a layer of what the ship believes, drawn over the truth, for UAT; it is not a chart
to play from, and the rules below stand. Designed with the first-person view (design discussion with
the user, 2026-12-05; rapport added the same day). This records what the user settled, the positions it rests on, the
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

**Revised by the user, 2026-12-10** (`the-chart-table.md`, "What the user settled"):
- Marks do not fade. They are pencil, and stay until the captain rubs them out, one at a time or
  all those older than a chosen time. This replaces the fading in item 1.
- At the baseline there is no dwell. The chart is as fresh as what is known on deck at the moment
  the captain leaves it, so going up and straight back down refreshes it. Rapport may add a wait
  later. This replaces the 5-minute dwell in item 3.
- The time between the quarterdeck and the cabin is a figure on each class: ten seconds at most in
  a brig-sloop, longer in bigger ships. It replaces the flat 30 seconds under "Where the captain
  is".
- Orders given below are shouted up and heard at once, because the captain's cabin lies under the
  quarterdeck. A midshipman carries them only where the cabin is out of hail.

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
   - **How long the dwell takes is set by rapport, not skill** (settled item 6).
4. **Chart work uses period instruments, with modern assists.**
   - By default: parallel rules, dividers, pencil and a three-arm protractor (all described
     below).
   - Assists, on for new players, add direct readouts of bearing and distance, and more. They
     follow the Volunteer, Lieutenant and Post-captain presets of `first-person-view.md`.
5. **Plan now, build later.** The chart is built with the first-person view, after milestone 6.
   Its requirements on the engine (CR1 to CR6 below) apply earlier, so that it can attach without
   rework.
6. **Skill spots things; rapport passes them on. The chart needs both.**
   - Skill decides what an observer notices, how soon, and how accurately: a sharp lookout
     sights a sail sooner, and a good master's reckoning drifts less.
   - Rapport decides how quickly and how completely what was noticed reaches the captain. If the
     officers are not afraid of him or upset with him, the information flows smoothly and fast.
     If they are, it comes late, comes only when asked for, or does not come at all.
   - Rapport is a matter of communication, not of competence. A skilled officer who dreads the
     captain still spots the danger; he just does not say so in time. An officer at ease with the
     captain but poorly skilled passes on everything at once, but there is less of it and more of
     it is wrong.
   - So a quick, full, accurate chart needs a skilled company and a captain they are willing to
     talk to. This is the crew RPG of `roadmap.md` (long-term direction) applied to information:
     how the captain treats his officers decides how well he is informed.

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
  bearings) and her track since the last brief, the contacts, and the marks in sight.
  - The brief arrives in parts, one from each officer who reports to the captain: the officer of
    the watch (the state of the ship, sightings from the lookouts), the master (her position and
    track), the first lieutenant (the objectives and anything he thinks threatens them).
  - Each part arrives after a delay set by that officer's rapport with the captain. "Going below
    plots what the ship knows" means, precisely, what each officer had finished telling him by
    then. The 5 minutes of settled item 3 is the time for the whole brief at the baseline.
  - How rapport works on the brief is described below, under "Rapport: how knowledge reaches the
    captain".
- **The master's glass.** The ship's time was kept by sand glasses, turned every half hour. Each
  glass, the master plots her dead-reckoned position, even while the captain stays below. Dead
  reckoning means working out where she is from the courses steered and the distances run by the
  log, with allowances for leeway and current, without any sight of land or sky. It is coarse,
  and its error grows with time. A captain who never leaves the cabin still has a chart, but a
  stale and uncertain one.
- **Reports sent below.** Whatever the officer of the watch judges worth a midshipman's run (a
  sail sighted, a mark coming up, a shift of wind) is plotted as reported, with the reporter's
  imprecision. This uses the judgement that already decides when he calls the captain. His
  rapport with the captain decides whether he sends it, and how soon: an officer who was last
  told off for disturbing the captain thinks twice before sending the boy down again.

### Rapport: how knowledge reaches the captain

Every piece of knowledge passes two gates before it is plotted.

1. **Spotting, set by skill.** Whether the observer notices it at all, how soon, and how
   accurately he judges it. This is the observer's skill and condition, as `first-person-view.md`
   and `officer-agents.md` already describe.
2. **Passing it on, set by rapport.** Whether, how soon and how fully he tells the captain. This
   is the officer's rapport with the captain.

Rapport is how willing an officer is to talk to his captain: whether he is at ease, or afraid,
resentful or sulking. It is shaped by how the captain has treated him, which is the crew RPG's
"status that changes over time" in `roadmap.md`. The treatments that count include:

- how the captain answers advice. The game already records these answers: yes, no, "noted",
  "say no more of it", and "don't trouble me with such things", which silences a whole kind of
  report until the captain says the officers may speak freely (`src/orders/officers.ts`,
  `officers-who-notice.md`)
- praise and blame, and whether blame was fair
- punishment, leave and recommendations for promotion, when those exist

This is the same relationship `officers-who-notice.md` already names for whether an officer
speaks up ("a captain who snaps hears less"). One rapport serves both: whether he raises a
concern, and how readily he reports what he has seen.

Low rapport shows on the chart in four ways:

- **A slower brief.** Each officer's part of the brief takes longer to arrive, so the dwell on
  deck before a fresh chart grows.
- **Gaps.** Some things are offered only when the captain asks for them, or not at all: the doubt
  about the reckoning, the contact half-seen at dusk, the bad news.
- **Softened reports.** An officer who fears the captain may round bad news toward good: the
  reckoning reported as surer than it is, a danger as further off.
- **Fewer and later reports sent below.**

Rapport never changes what was spotted, only what reaches the captain. The ship can know a thing
the captain does not, and the god view's comparison layer shows exactly that gap: what was
spotted against what was passed on.

**The baseline is full rapport.** Today every officer is competent, unafraid and respectful
(`roadmap.md`, "a competent baseline"). At the baseline the brief takes 5 minutes, nothing is held
back and nothing is softened. Following the crew RPG's guard rails, lower rapport degrades the
baseline through a modifier or a seeded roll, so the baseline stays testable on its own.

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

### The captain's orders and how they stand (the user, 2026-12-10)

From the captain's view's UAT: "we probably need a goals/progress tracking, which exists in god
mode. This should probably be part of the chart view."

The god view shows each trial's progress (its legs and splits, the start and the finish, the hoy
taken, the cutter led) and the officers' objectives (`objectives.ts`, each with its state). The
deck page shows none of it: the captain at the con has only the briefing in the words and the
`status` command. On the chart table this belongs beside the chart, as the captain's written orders
and his notes on them:

- **The orders in hand,** as the briefing gave them: the level's or the day's objectives, in the
  captain's words ("Make for the buoys, and keep a lookout").
- **How each stands, as the captain knows it,** not the truth: a mark rounded when the master
  reported it rounded, a time when the log was read, the hoy "taken" when the boarding officer
  said so. Like the plot, it is fed by reports and kept with their times; a trial judged by the
  umpires shows their rulings when they are given.
- **The course drawn on the chart:** the marks of a trial in hand, each with its side to leave it
  and whether it has been passed, so the chart itself shows the progress.
- **No par.** Par stays undisclosed (decisions.md, 2026-12-08), on the chart as everywhere.

The captain's frame (`src/present/captain-frame.ts`) would carry it as told, under the same rule
as the rest: nothing in it that the captain has not been told.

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
- come to an anchor at a pencilled anchorage (the user, 2026-12-16: until this exists, the captain
  chooses the spot himself with "let go the anchor" or "anchor here"; `anchoring.md`)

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
- **The god view gains a layer for UAT:** three things set side by side: the truth, what the ship
  has spotted, and what has reached the captain's chart. That shows separately where skill failed
  (not spotted, or wrongly judged) and where rapport failed (spotted but not passed on).
- **Spotting and passing on are separate steps in the simulation.** Each item of knowledge records
  who spotted it and when, and when (if ever) it reached the captain. Rapport is applied only to
  the second step, so the two can be tested apart.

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
- **CR6. Rapport, per officer, as world state,** separate from skill, and changed by how the
  captain treats him. The captain's replies to the officers' advice are the first input; they
  are recorded already. Each item of the pooled knowledge (CR2) also records when, if ever, it
  was passed to the captain. Applies to milestone 3 (officer stats) and the crew RPG.

## Work breakdown (after milestone 6, test-first)

Each step is red/green and ends with a green `./scripts/test.sh` and a push. Each brings its tests,
its god-view comparison, its help topic and player-guide page, and the test counts in `CLAUDE.md`
kept current.

- **CH0.** Expand this document into a milestone plan and get the user's go-ahead.
- **CH1. The station and the deck brief in the REPL:** "go below" and "go on deck", `status` below,
  the brief in parts, the master's glass, reports sent below, all at the baseline (full rapport).
- **CH1b. Rapport on the brief:** slower parts, gaps, softened reports and fewer reports sent
  below, with seeded tests at fixed rapport, and the god view's spotted-against-passed-on layer.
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
6. The same trial with a master the captain has silenced ("don't trouble me with such things"):
   the master's part of the brief comes late, and his doubt about the reckoning is not offered.
   The god view shows the doubt the master held and the chart never received.

## Out of scope

- A live chart that updates by itself
- Plotting by the player while on deck
- Charts of hundreds of miles (a Mercator chart, milestone 5)

## Open questions

- Magnetic courses. Period courses were steered by magnetic compass, and the variation in the
  Channel in 1805 was about 24° west. The game uses true bearings throughout. Should the chart's
  roses carry both, and should orders be given in magnetic?
- How wrong may period charts be in milestone 5?
- The dwell's length at the baseline (5 minutes proposed), and how far low rapport stretches it.
- ~~Can rapport earned above the baseline shorten the brief?~~ Yes (the user, 2026-12-05):
  rapport can go well above par (`ships-company.md`, section 5), and above par the brief is
  shorter than five minutes.
- Rapport down the chain: a lookout's willingness to hail the officer of the watch, not only the
  officers' willingness to tell the captain.
- Can the captain ask one officer directly for his report ("Mr. Master, our position?") to hurry
  that part, and does asking cost anything?
- Night and fog: what can be fixed, and what the brief contains.
- Is CH1 (the station and the brief in the text game) worth building before the chart itself?
