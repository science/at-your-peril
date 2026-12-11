# The Chart Table: the First Build of the Captain's Chart

Status: **proposed 2026-12-10; waiting on the user's go-ahead.** Nothing here is built. The
decisions at the end are taken as recommended unless the user says otherwise.

This is the milestone plan that `captains-chart.md` asks for in its step CH0. It is narrower than
that design, as `the-captains-view.md` was narrower than `first-person-view.md`.
`captains-chart.md` stays the design of the whole chart. Where this plan differs from it, this plan
is the authority for the first build.

## Why now

The user's UAT of the captain's view (2026-12-10) found what the deck lacks. The god view shows
each trial's progress and the officers' objectives. The deck page shows the captain none of it:
he has the briefing in the words, and the typed commands `status`, `orders`, `course` and `marks`.
The user: "we probably need a goals/progress tracking, which exists in god mode. This should
probably be part of the chart view."

There is a second gap. From the deck the captain sees what is round him, but he has no picture of
where he is: the course laid out, the marks behind him, a sail last seen an hour ago. The god view
gives all of that, as truth. The chart gives it as the captain knew it.

The roadmap put the chart after milestone 6, with the rest of the first-person view. The captain's
view was brought forward for the reason the chart now is: levels are being built that the player
will meet without the truth on the screen, and they cannot be judged from the god view. The
captain's view is half a play surface without the chart.

## What the first build is

**In it:**

- **The captain's station:** on deck, or below at the chart. Moving between them takes game time.
  While he is below, the officer of the watch has the deck, and orders are carried up.
- **The master's reckoning of her own position:** dead reckoning from the compass and the log,
  fixed by bearings on charted marks when they are in sight. Today the game's reckoning of her own
  run is perfect.
- **The chart as paper:** charted marks printed on it. Pencilled on it: her positions and track,
  the marks and vessels as reported, each with its time.
- **The three ways the chart is brought up to date:** the deck brief after a dwell on deck, the
  master's glass each half hour, and reports sent below.
- **The captain's orders and how they stand,** beside the chart: what he was ordered to do, and
  how each part stands as he has been told it.
- **A rule with a readout and a pencil:** lay off a leg, read its bearing and distance, and turn it
  into an order in the command line.
- **The god view's comparison:** the master's reckoning and the chart's plot drawn over the truth.

**Left for later,** as `captains-chart.md` designs them:

- rapport, and everything it does to the brief (CH1b);
- the period instruments worked by hand: parallel rules walked to the rose, dividers set against
  the latitude scale, the station pointer (CH4, CH6);
- fixes taken by the player (CH6);
- the master laying off a course on request (CH8);
- coasts, soundings, charts that are wrong, and charts of a sea area (milestone 5).

## What exists today (2026-12-10)

- **Her own position.** Nothing reckons it. The captain's frame and the ship's book of what she
  knows (`src/orders/known.ts`) place a remembered thing by her true run since: "her reckoning of
  her own run is perfect for now". The captain's view plan names the master's reckoning (CR1) as
  the thing that replaces it, without other change.
- **What the ship knows of each vessel and mark** (`src/orders/known.ts`): first and last seen, by
  whom, where, the watch's course and speed for her, and whether she is in sight now. This is
  `captains-chart.md`'s CR2, built by the captain's view.
- **The captain's frame** (`src/present/captain-frame.ts`) on the `/pov` channel. It is relative
  to the ship and holds no position on the earth.
- **The objectives** (`src/orders/objectives.ts`): the first lieutenant's working list of what the
  captain wants. It is read from the true state, and the god view shows it.
- **The written orders:** `trialOrders` and `boardOrders` (`src/exercise/orders.ts`), the
  first command's letter from the admiral, the briefing of each level. The `orders` command prints
  them.
- **The deck page** (`tools/deck`): the 3D view, the officers' words with their filters, and the
  command line.
- **Latitude and longitude** on a plane chart (`src/core/geo.ts`), and the god view's bearing tool
  (`tools/viz/src/bearings.ts`).
- **No land.** No level has a coast or a shoal. The marks are buoys, mark boats, casks, rafts and
  the hoy.

## Positions the build rests on

These carry over from `captains-chart.md` unless marked new.

- **The chart is paper.** Nothing on it moves by itself. Her own position is a pencilled point with
  a time, not a moving symbol. Each mark carries its time and who gave it, and fades with age.
- **What is plotted is decided in the simulation.** When the brief is complete, when the glass
  turns and what a report says are simulation facts. They are kept in the world as a record of the
  chart, so that a replay plots the same marks at the same times. The page only draws the record.
- **The chart holds nothing the captain has not been told.** It has its own frame, built in
  `src/present`, holding no truth. Moving or adding anything the ship has not reported leaves it
  the same, byte for byte, as the captain's frame is tested now.
- **The chart has positions on the earth; the deck frame still has none** (new). Paper is laid out
  in latitude and longitude, so the chart frame carries positions. Every one of them is a charted
  position or a plotted one: a laid buoy where the dockyard charted it, her position where the
  master reckoned it, a vessel where she was reported. None is a true position.
- **One belief** (new). The master's reckoning is the ship's idea of where she is. The chart plots
  it, and the deck's ghosts and the ship's book place remembered things by it (decision 4). The
  text game, the deck and the chart cannot disagree.
- **No chance at the competent baseline.** The captain's view settled that a report is limited by
  what is out of sight, by its age and by period precision, and by nothing drawn at random. The
  master's reckoning keeps to that: its error comes only from what he cannot know (the current,
  and the leeway beyond his estimate), never from a random draw. Error by chance comes with the
  officers' skill in milestone 3.
- **The chart is in the deck page** (new). Going below turns the 3D view into the chart. The words
  and the command line stay where they are, so the game is still played in one window.
- **Any rate of time below.** Stale information is what balances it (`captains-chart.md`, settled
  item 2). The auto-pause stops the clock below as it does on deck.
- **Every order still goes through the parser.** A leg laid off on the chart becomes text in the
  command line, which the captain sends or changes.

## The models

### 1. The captain's station

- **World state:** `on deck`, `going below`, `below`, `going on deck`. Recorded in the command log,
  so a replay puts him in the same places at the same times.
- **The commands:** `go below` and `go on deck` (also `below` and `on deck`). They are the game's
  own controls, like `status`, not orders to the ship's company, so they do not go through the
  parser and need no re-record (decision 2).
- **Going either way takes 30 s of game time** (ESTIMATE, the research note to check). Flicking
  back and forth gains nothing.
- **While he is below:**
  - The officer of the watch has the deck. He cons the ship under the orders in force, as he does
    now.
  - The 3D view is gone. No looking round, no glass. The page shows the chart.
  - An order given below is carried up by a midshipman. It takes effect 30 s later (ESTIMATE),
    and the answer comes when it is given on deck. Questions answered below ("yes", "no") are
    carried up the same way.
  - `status` below shows only what the cabin could know: the heading by the tell-tale compass (a
    compass hung face down from the deckhead, read from below), the last log reading, and the
    reports sent down.
  - The officers' words still reach him (decision 3).
- **At the start of a level he is on deck,** and has had the brief: the chart is fresh at the
  first moment (decision 8).

### 2. The master's reckoning of her own position

The master keeps her position as a master did:

- **Dead reckoning,** each half-minute step: her heading by the compass and her speed through the
  water by the log, with an allowance for leeway, summed into a run. He does not know the current.
  Her true leeway he estimates from what she is doing: the sail she carries and her point of sail,
  by the period's rule (the research note gives it). The difference between his estimate and the
  true sway is his error.
- **A fix** whenever two charted marks are in sight from the deck at a good angle: the cross
  bearing puts her where the two bearing lines meet, to period precision (bearings to half a
  degree). He takes one each glass and at the brief. The reckoning starts again from the fix.
- **What the error looks like.** In still water the dead reckoning drifts only by the error in
  the leeway, perhaps a cable in an hour (ESTIMATE). In `out-and-back-tide` the tide sets her off,
  and he does not know it until a fix shows it. Out of sight of marks, in fog, the error grows
  until the next fix. Nothing is random.
- **Where it is read:**
  - the chart, for her plotted positions;
  - the ship's book (`known.ts`), to place a thing last seen: where she was by the reckoning, plus
    the bearing and range it lay at;
  - the captain's frame, to place a ghost: where it was last seen, from where she now is by the
    reckoning.
- **The god view's layer:** her reckoned position and its track over the true track, with the
  fixes marked.

### 3. The chart's record: what is plotted, and when

A record in the world for our ship, like the ship's book. It holds pencil marks, each with the
time it was plotted and who gave it:

- **Her positions:** each a point, marked "reckoned" or "fixed", with the time. Her track is the
  line through them.
- **Marks:** a laid mark where it is charted, printed and so always there. Plotted with it: when
  it was last reported seen, and, for a trial, whether it has been passed.
- **Vessels:** where each was reported, with her course and speed if the watch had them, the time,
  and by whom. A vessel reported only by bearing (hull down, or from the masthead) is plotted as a
  bearing line from where the ship was, not as a point.

Marks reach the record three ways:

- **The deck brief.** When the captain comes on deck, a dwell begins: the time the reports take to
  come in, 5 minutes at the baseline. If he goes below after the dwell, everything the ship knows
  is plotted, stamped with that moment: her position (fixed if she can be), her track since the
  last brief, every vessel and mark in the ship's book. If he goes below before the dwell is done,
  only her heading and the log reading are added.
- **The master's glass.** Every half hour the master plots her reckoned position, below or not,
  with a fix if he can take one. A captain who never leaves the cabin still has a chart, but a
  stale one.
- **Reports sent below.** While the captain is below, what the officer of the watch would call him
  for (a sail sighted, a vessel lost to sight, a mark passed, a shift of wind) is plotted as
  reported: a vessel at the bearing and range by eye the report gives, or a bearing line when the
  report gives no range.

### 4. The captain's orders, and how they stand

A second record, beside the chart's: the captain's orders and his notes on them. It is the user's
request of 2026-12-10, written up in `captains-chart.md`, "The captain's orders and how they stand".

- **The orders in hand,** in the captain's words, as the briefing and the written orders gave
  them, broken into their parts:
  - a course trial: the start, each mark with the side to leave it, the finish, the time allowed;
  - a station trial: the station and how long to hold it;
  - working up: each of the day's exercises on the board;
  - the hoy, the boat, the sham fight, the mark: the task the orders set;
  - the first command: the admiral's orders, part by part (escorts, merchants, the letter);
  - `thick-weather` and any other level: its briefing's aims.
- **How each part stands,** as the captain has been told: not begun, in hand, done, or failed.
  Each change carries the line that told him and its time ("No. 2 rounded to larboard, 10:47, the
  master"). The first lieutenant's warnings ("we shall not finish in the time allowed") show
  against the part they are about, with their time.
- **The rule, and its test:** a part's state changes only at a moment when the captain was told
  something in the words. A mark rounded and not reported is not ticked.
- **On the chart itself:** the trial's course is drawn, each mark with its side and whether it has
  been passed as reported.
- **No par,** on the chart as everywhere (decisions.md, 2026-12-08).
- The `orders` command prints the same, as text, on deck or below, so the text game and the chart
  agree.

### 5. The chart frame

Built in `src/present/chart-frame.ts` from the chart's record, the orders record and the
captain's station. It carries:

- the sheet: its bounds in latitude and longitude, set by the level's charted marks with a margin;
- the printed marks;
- the plotted positions, track, marks and vessels, each with its time and source;
- the orders and how they stand;
- where the captain is, and when the brief will be complete if he is on deck.

It is sent on `/pov` as its own message, only when it changes (the chart is paper: it changes at
a brief, a glass or a report, not every step). It is tested as the captain's frame is: moving or
adding a thing the ship has not reported leaves it the same, and the record hashes are the same
with the page attached.

### 6. The page

The deck page gains a second view, shown while the captain is below.

- **The paper:** a chart in the palette of a period print, as the deck is. A latitude and
  longitude grid, a compass rose, a scale of miles at the edge.
- **What is drawn:** the printed marks; her pencilled positions and track, each point with its
  time; the marks and vessels as reported, with their ages ("seen 14 min ago"), faded by age; a
  vessel's course as a short arrow; a bearing line for a vessel reported by bearing alone; the
  trial's course with its sides and the marks passed.
- **Regions of uncertainty** round a vessel not seen for a while, by the formula the deck's ghosts
  use (an assist, on by default).
- **The orders panel** beside the chart: model 4's list.
- **Moving about the sheet:** drag to pan, wheel to zoom.
- **The rule and the pencil:** drag from one point to another to lay off a leg. The readout gives
  its bearing by the compass and its distance ("NE by E, 1.2 miles"), as an assist. A leg from her
  plotted position offers its order: clicked, the command line is filled with "steer NE by E for
  1.2 miles", or "make for No. 3" when the leg ends on a mark. The captain sends it or changes it.
  Pencilled legs stay on the page, and are not in the world (decision 7).
- **On deck** the chart is not shown. The words say when the brief is complete ("Officer of the
  watch: the reports are all in, sir.", wording to be settled), so the captain knows the chart
  will be fresh if he goes below.

## Demo script (the acceptance test)

1. `npm start -- out-and-back-tide --viz`, and the deck page. The captain is on deck.
2. `go below`. 30 s later the view is the chart: the marks of the course, her position at the
   start (fixed), the course drawn, and beside it the orders, the start not yet made.
3. `sail the course`, typed below. The master answers 30 s later, when the order reaches the deck.
4. ×20. At the half hour the master's glass plots her reckoned position. The god view shows it
   lying off her true track, up-tide of it: he does not know the tide.
5. The master reports No. 1 rounded. The orders panel ticks No. 1 with the time and his words, and
   the chart marks it passed.
6. `go on deck`. 30 s later, the 3D view. After 5 minutes the words say the reports are in.
   `go below`. The chart is fresh: a fix on the buoys, and her track jumps from the reckoned point
   to the fixed one.
7. The captain lays a leg with the rule from her position to No. 2. The readout gives its bearing
   and distance. Clicked, the command line holds "make for No. 2". He sends it.
8. `thick-weather`: below, the masthead's "Sail ho!" is sent down and plotted as a bearing line
   from her position, with its time. Later, on deck and below again after the dwell, the brig is
   plotted as a point with her course and speed. Below for half an hour, the brig's mark ages and
   its region widens.

## Work breakdown (test-first, in order)

Each step is red and green, ends with a green suite and is landed with `coord land`. Each brings
its tests, its god-view layer, its help topic and player-guide page where the player meets it,
and its entry in the handoff log. A step that touches the simulation runs
`./scripts/test.sh golden save` before and `golden check` after, and says which hashes moved and
why.

- **CT0. This plan,** the roadmap and the decision log, and the user's go-ahead.
- **CT1. The research note,** `docs/references/chart-work.md`: the half-hour glass and the
  hourly log, dead reckoning and the traverse board, the period rule for leeway, fixes by cross
  bearings, the time from the quarterdeck to the cabin and back, the tell-tale compass, the date of
  the station pointer, and how a master kept his chart. It sets the constants marked ESTIMATE.
- **CT2. The captain's station** (model 1). The state, the two commands, the 30 s each way, the
  officer of the watch with the deck, orders and answers carried up, `status` below. The deck page
  shows a plain "below" screen until CT7. Tests: a replay puts him in the same places; an order
  below takes effect 30 s later; nothing in any level moves when he stays on deck (golden).
- **CT3. The master's reckoning** (model 2). Dead reckoning, the leeway estimate, fixes. The god
  view's layer. Then the ship's book and the captain's frame read it (decision 4). Tests: in still
  water with no leeway the reckoning is the truth; a known current sets the truth off the
  reckoning by the current times the time; a fix brings it back; no draw on the world's generator.
  The golden hashes move only where an order is about a thing out of sight (to be listed).
- **CT4. The chart's record** (model 3). The brief and its dwell, the glass, reports sent below.
  Tests: nothing is plotted that the ship has not reported; going below before the dwell adds only
  her heading and the log; a replay plots the same marks at the same times.
- **CT5. The orders and how they stand** (model 4), for every kind of level. The `orders` command
  reads the same record. Tests: a part changes only at a moment a line was said; a mark rounded
  and not yet reported is not ticked; each level kind has its parts.
- **CT6. The chart frame** (model 5), sent on `/pov`. Tests: it holds no true position; it is
  unchanged by anything unreported; the record hashes are the same with a page attached.
- **CT7. The chart page** (model 6, without the rule): the paper, the grid, the rose, the marks,
  the plot with its ages, the course, the regions, the orders panel, panning and zooming. Unit
  tests for the pure parts (`test/deck`); the browser test (`./scripts/test.sh deck`) goes below
  and reads the chart.
- **CT8. The rule and the pencil.** The leg, the readout, the order put into the command line.
  Browser test: a leg to a mark fills the command line with "make for" that mark.
- **CT9. Acceptance.** The demo script as a test and in the browser; the play harness
  (`src/cli/play.ts`) saving a picture of the chart when the captain is below; the help topic
  `chart` and `docs/player/chart.md`; `CLAUDE.md`; `captains-chart.md`'s status.

How it maps onto `captains-chart.md`'s steps: CT2 and CT4 are CH1; CT6 is CH2; CT7 is CH3 and the
regions of CH7; CT8 is CH5 and the readout assist of CH4. Not built: CH1b, the period instruments
of CH4, CH6 and CH8. Of its requirements, CR1, CR3 and CR4 are built here; CR2 was built by the
captain's view; CR5 stands as charted positions equal to laid ones; CR6 waits for rapport.

## What this asks of the other sessions

- **A level's orders come with their parts** (model 4). The first command's convoy work
  (`the-convoy-and-the-summons.md`) and gunnery's levels add their parts to the orders record when
  they add an aim, as they now add an objective for the god view.
- **A report that tells the captain where something is** goes through the ship's book, so the chart
  can plot it from below. No new line gives a position the book does not hold.
- **After CT3, her own position is asked of the master's reckoning** wherever it stands for what
  the ship believes. The truth is still read for physics, judging and the god view.

## Decisions (taken as recommended unless the user says otherwise)

1. **The station is built now.** Without it the chart is a live map the captain can always open,
   which `captains-chart.md` rejected, and which would have to be taken away later.
2. **`go below` and `go on deck` are typed commands,** like `status`, not orders through the
   parser. They move the captain, not the ship's company, and need no re-record.
3. **Below, the officers' words still reach the captain at once,** as through the skylight. Delay
   and silence below come with rapport (CH1b). Only the chart waits for the brief, the glass and
   the reports.
4. **The master's reckoning replaces the perfect one everywhere the ship's belief is read:** the
   chart, the ship's book and the deck's ghosts. One belief, not two.
5. **The chart is a second view of the deck page,** not a page of its own.
6. **The first build's rule has a direct readout** (the assist on). The period instruments worked
   by hand come later.
7. **Pencilled legs are the page's own,** not world state, and not in a replay. Only what the ship
   plots is in the simulation.
8. **At the start of a level the captain has had his brief:** the chart is fresh at the first
   moment, and the dwell is needed only after he has been below.
9. **The orders panel is on the chart.** On deck, the `orders` command gives the same in text.

## Open questions (none blocks the build)

1. **The dwell.** 5 minutes at the baseline, as `captains-chart.md` proposed. Shorter for a first
   build, while there is no rapport to shorten it?
2. **The delay for an order carried up.** 30 s is proposed, the same as the captain's own walk.
   Should urgent orders ("hard a-starboard!") be shouted up through the skylight instead, at once?
3. **Bearings true or magnetic.** The game uses true bearings throughout. Period courses were
   steered by the magnetic compass (variation about 24° west in the Channel in 1805). Proposed:
   true for now, as `captains-chart.md` leaves it open.
4. **The first lieutenant's warnings on the panel.** Proposed: shown against the part they concern,
   with their time. Or only in the words?
