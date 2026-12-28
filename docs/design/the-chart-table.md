# The Chart Table: the First Build of the Captain's Chart

Status: **built, CT0 to CT9 (2026-12-10); waiting on the user's UAT.** Go-ahead given
2026-12-10 ("Implement the chart plan"). "As built" at the end says what differs from this plan.
Proposed and
revised the same day with the user's direction and answers. The handoff log's entry "the chart
table" says what is built and where. The user's direction is recorded under
"What the user settled", and the answers under "Open questions". The decisions at the end are taken
as recommended unless the user says otherwise.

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

## What the user settled (2026-12-10)

From the user's reading of the first draft:

1. **Pencil and eraser, not fading.** Marks on the chart do not fade by themselves. Every mark is
   pencil, and stays until it is rubbed out. The captain has an eraser for a single mark, and a
   way to rub out every mark older than a given time: minutes, hours or days.
2. **The chart is as fresh as what is known on deck.** There is no wait on deck before the chart
   is brought up to date. A captain below who goes up and comes straight back down has a fresh
   chart. This replaces the 5-minute dwell of `captains-chart.md` (settled item 3) at the
   baseline. Rapport may add a wait later (CH1b).
3. **The time between the quarterdeck and the cabin belongs to the class.** Ten seconds at the
   most in a small ship like the brig-sloop *Albatross*; longer in a bigger ship. Each class
   carries the figure. Bigger ships are then harder to command from below, as they were.
4. **Orders are shouted up.** In the ships the game has, the captain's cabin lies directly under
   the quarterdeck, so an order given below is heard on deck at once.

## What the first build is

**In it:**

- **The captain's station:** on deck, or below at the chart. Moving between them takes game time.
  While he is below, the officer of the watch has the deck, and orders are shouted up to him.
- **The master's reckoning of her own position:** dead reckoning from the compass and the log,
  fixed by bearings on charted marks when they are in sight. Today the game's reckoning of her own
  run is perfect.
- **The chart as paper:** charted marks printed on it. Pencilled on it: her positions and track,
  the marks and vessels as reported, each with its time. Nothing fades; the captain rubs out what
  he no longer wants.
- **The three ways the chart is brought up to date:** the deck brief each time the captain leaves
  the deck, the master's glass each half hour, and reports sent below.
- **The captain's orders and how they stand,** beside the chart: what he was ordered to do, and
  how each part stands as he has been told it.
- **A rule with a readout, a pencil and an eraser:** lay off a leg, read its bearing and distance,
  and turn it into an order in the command line; rub out a mark, or every mark older than a time.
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
  a time, not a moving symbol. Each mark carries the time written beside it and who gave it.
  Nothing fades or vanishes by itself: a mark stays until the captain rubs it out (new: the user's
  direction, replacing `captains-chart.md`'s fading).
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
- **What being below costs** (new). With no wait for the brief and orders shouted up, the cost is
  this: below, the captain sees nothing. No sea, no sails, no glass, no sail on the horizon made out
  by his own eye. The chart is only as fresh as his last trip on deck, the last glass and the last
  report. Each trip costs the class's time there and back.
- **Every order still goes through the parser.** A leg laid off on the chart becomes text in the
  command line, which the captain sends or changes.

## The models

### 1. The captain's station

- **World state:** `on deck`, `going below`, `below`, `going on deck`. Recorded in the command log,
  so a replay puts him in the same places at the same times.
- **The commands:** `go below` and `go on deck` (also `below` and `on deck`). They are the game's
  own controls, like `status`, not orders to the ship's company, so they do not go through the
  parser and need no re-record (decision 2).
- **Going either way takes the class's time between the quarterdeck and the cabin,** a new figure
  on every decked class in `SHIP_CLASSES` (`cabin.seconds`). ESTIMATES, for the research note to
  check, then set from it (`docs/references/chart-work.md`, CT1): 9 s in the brig-sloop
  *Albatross*, which is flush-decked with her cabin aft under the deck a few steps from the wheel;
  18 s in the *Apollo* and 15 s in the *Thames*, whose cabin is under the quarterdeck, reached by
  the companion ladder; 7 s in the gun-brig, 5 s in the lugger and the chasse-maree. A ship of the
  line is quicker than a frigate (about 13 s: her captain's cabin is under the poop, level with the
  quarterdeck, through a door by the wheel); an admiral's cabin, a deck below, about 20 s. Boats have no cabin. A test holds that every
  decked class has the figure.
- **While he is below:**
  - The officer of the watch has the deck. He cons the ship under the orders in force, as he does
    now.
  - The 3D view is gone. No looking round, no glass. The page shows the chart.
  - An order given below is shouted up through the skylight, and is heard on deck at once: every
    class the game has keeps the captain's cabin directly under the quarterdeck or the deck aft
    (`cabin.withinHail`). Answers to questions ("yes", "no") go up the same way. A class whose
    cabin is out of hail (none yet) sends its orders up by a midshipman, arriving after the
    class's cabin time.
  - `status` below shows only what the cabin could know: the heading by the tell-tale compass (a
    compass hung face down from the deckhead, read from below), the last log reading, and the
    reports sent down.
  - The officers' words still reach him (decision 3).
- **At the start of a level he is on deck.** Going below at once gives a chart of everything known
  then (decision 8).

### 2. The master's reckoning of her own position

The master keeps her position as a master did:

- **Dead reckoning,** each half-minute step: her heading by the compass, her speed through the
  water by the log as last hove, and her leeway as last measured, summed into a run. He does not
  know the current.
- **The log is hove** every hour (the practice in ships of war), after a tack or a wear, and when
  her speed has plainly changed (by more than a knot, an ESTIMATE). It is read to a tenth of a
  knot. **The leeway is measured at each heave** from the angle between her wake and her keel, to a
  quarter point, as Hutchinson, Moore and Bowditch say a good officer did. The research note
  (CT1) found that the period rule of thumb by sail carried would put her nearly a mile an hour off
  her track on this game's hulls, which make much more leeway than the rule allows; Hutchinson
  called such rules a school-boy's.
- **A fix** whenever two charted marks are in sight from the deck: the cross bearing puts her where
  the two bearing lines meet, the bearings read to the degree (a compass card could not be read
  finer at sea), and only where the lines cross at 30° to 150°. He takes one at each turn of the
  glass and at the brief. The reckoning starts again from the fix.
- **What the error looks like.** In still water the dead reckoning drifts only by what the log's
  tenth and the wake's quarter point miss: a cable or two in an hour. In `out-and-back-tide` the
  tide sets her off, and he does not know it until a fix shows it. Out of sight of marks, in fog,
  the error grows until the next fix. Nothing is random.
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
- **Marks:** a laid mark where it is charted, printed in ink, and so always there and never rubbed
  out. Pencilled beside it: for a trial, whether it has been passed, and when.
- **Vessels:** where each was reported, with her course and speed if the watch had them, the time,
  and by whom. A vessel reported only by bearing (hull down, or from the masthead) is plotted as a
  bearing line from where the ship was, not as a point.

**Nothing is taken off the chart by the ship.** A new report of a vessel adds a new mark; her
earlier marks stay, so a vessel plotted at three briefs shows as three points, a track of where
she was reported. Each mark is known by what it shows and the time it was seen. A brief adds a mark
only when the ship knows something newer than the chart holds, so a mark the captain has rubbed out
is not put back unless she has been seen since.

Marks reach the record three ways:

- **The deck brief.** Each time the captain leaves the deck, everything the ship knows is plotted,
  stamped with that moment: her position (fixed if she can be), every vessel in the ship's book
  where she was last seen, and every mark passed. There is no wait on deck at the baseline (the
  user's direction, settled item 2): a captain who goes up and straight back down has a fresh
  chart, for twice the class's cabin time. Rapport may add a wait later (CH1b).
- **The master's glass.** Every half hour the master plots her reckoned position, below or not,
  with a fix if he can take one. A captain who never leaves the cabin still has a chart, but a
  stale one.
- **Reports sent below.** While the captain is below, what the officer of the watch would call him
  for (a sail sighted, a vessel lost to sight, a mark passed, a shift of wind) is plotted as
  reported: a vessel at the bearing and range by eye the report gives, or a bearing line when the
  report gives no range.

### 4. The pencil and the eraser

The user's direction (settled item 1): marks do not fade; the captain rubs them out.

- **Every pencil mark has the time written beside it** ("10:47"), as a master wrote it, and who
  gave it. How long ago that was ("14 min ago") is shown when the pointer rests on the mark, as an
  assist.
- **The eraser:** click a mark to rub it out: a vessel's reported position, one of her own plotted
  positions, a bearing line, a pencilled leg.
- **Rub out the old:** every pencil mark older than a time the captain chooses: 15 minutes, half an
  hour, an hour, 4 hours, a day, or a figure typed in. Days matter once passages last days
  (milestone 5); a level lasts an hour or two.
- **Ink is not rubbed out:** the printed marks, the grid, the rose and the scale.
- **Rubbing out is the captain's act, kept in the world** (decision 7). The page sends it as a
  command on the command channel, as it sends a typed order. It is in the command log, so a
  replay and the play harness's pictures show the same chart. It changes nothing but the chart's
  record: no officer knows or cares what the captain has rubbed out.
- **In the text game** the same commands work without the page: `erase older than 30 minutes`,
  `erase the brig`.

### 5. The captain's orders, and how they stand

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

### 6. The chart frame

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

### 7. The page

The deck page gains a second view, shown while the captain is below.

- **The paper:** a chart in the palette of a period print, as the deck is. A latitude and
  longitude grid, a compass rose, a scale of miles at the edge.
- **What is drawn:** the printed marks in ink; in pencil, her plotted positions and track and the
  vessels as reported, each with the time written beside it; a vessel's course as a short arrow; a
  bearing line for a vessel reported by bearing alone; the trial's course with its sides and the
  marks passed.
- **Regions of uncertainty** round a vessel not seen for a while, by the formula the deck's ghosts
  use (an assist, on by default).
- **The orders panel** beside the chart: model 5's list.
- **The eraser** and **rub out the old** (model 4), on a small bar of tools beside the rule.
- **Moving about the sheet:** drag to pan, wheel to zoom.
- **The rule and the pencil:** drag from one point to another to lay off a leg. The readout gives
  its bearing by the compass and its distance ("NE by E, 1.2 miles"), as an assist. A leg from her
  plotted position offers its order: clicked, the command line is filled with "steer NE by E for
  1.2 miles", or "make for No. 3" when the leg ends on a mark. The captain sends it or changes it.
  Pencilled legs are the page's own scratch work, and not in the world (decision 7; the server keeps them for a page loaded again, 2026-12-28); the eraser
  takes them too.
- **On deck** the chart is not shown.

## Demo script (the acceptance test)

1. `npm start -- out-and-back-tide --viz`, and the deck page. The captain is on deck.
2. `go below`. 18 s later (the frigate's cabin time) the view is the chart: the marks of the
   course, her position at the start (fixed), the course drawn, and beside it the orders, the start
   not yet made.
3. `sail the course`, typed below. It is shouted up, and the master answers at once.
4. ×20. At the half hour the master's glass plots her reckoned position. The god view shows it
   lying off her true track, up-tide of it: he does not know the tide.
5. The master reports No. 1 rounded. The orders panel ticks No. 1 with the time and his words, and
   the chart marks it passed.
6. `go on deck`, and 18 s later the 3D view; then straight away `go below`. The chart is fresh: a
   fix on the buoys, and her track jumps from the reckoned point to the fixed one.
7. The captain lays a leg with the rule from her position to No. 2. The readout gives its bearing
   and distance. Clicked, the command line holds "make for No. 2". He sends it.
8. `thick-weather`: below, the masthead's "Sail ho!" is sent down and plotted as a bearing line
   from her position, with its time. Later, once she is in sight from the deck, the captain goes
   up and comes back down, and the brig is plotted as a point with her course and speed. Below for
   half an hour, the brig's region widens. Up and down again: a second point for the brig, the
   first still there. `erase older than 15 minutes` leaves only the newest.
9. The same in `first-command`, in the brig-sloop: the trip to the cabin takes 9 s.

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
- **CT2. The captain's station** (model 1). The state, the two commands, each class's cabin time
  and whether its cabin is within hail, the officer of the watch with the deck, orders shouted up,
  `status` below. The deck page shows a plain "below" screen until CT7. Tests: every decked class
  has a cabin time; the brig-sloop's trip is shorter than the frigate's; a replay puts him in the
  same places; an order given below takes effect at once; nothing in any level moves when he stays
  on deck (golden).
- **CT3. The master's reckoning** (model 2). Dead reckoning, the leeway estimate, fixes. The god
  view's layer. Then the ship's book and the captain's frame read it (decision 4). Tests: in still
  water with no leeway the reckoning is the truth; a known current sets the truth off the
  reckoning by the current times the time; a fix brings it back; no draw on the world's generator.
  The golden hashes move only where an order is about a thing out of sight (to be listed).
- **CT4. The chart's record and the eraser** (models 3 and 4). The brief on leaving the deck, the
  glass, reports sent below; rubbing out one mark, and every mark older than a time, as commands.
  Tests: nothing is plotted that the ship has not reported; up and straight down gives a fresh
  chart; a vessel's earlier marks stay when she is plotted again; a rubbed-out mark is not put back
  unless she is seen since; ink cannot be rubbed out; a replay plots and rubs out the same marks.
- **CT5. The orders and how they stand** (model 5), for every kind of level. The `orders` command
  reads the same record. Tests: a part changes only at a moment a line was said; a mark rounded
  and not yet reported is not ticked; each level kind has its parts.
- **CT6. The chart frame** (model 6), sent on `/pov`. Tests: it holds no true position; it is
  unchanged by anything unreported; the record hashes are the same with a page attached.
- **CT7. The chart page** (model 7, without the tools): the paper, the grid, the rose, the marks,
  the plot with its times, the course, the regions, the orders panel, panning and zooming. Unit
  tests for the pure parts (`test/deck`); the browser test (`./scripts/test.sh deck`) goes below
  and reads the chart.
- **CT8. The rule, the pencil and the eraser on the page.** The leg, the readout, the order put
  into the command line; the eraser and "rub out the old" sending their commands. Browser tests: a
  leg to a mark fills the command line with "make for" that mark; a mark clicked with the eraser is
  gone, and is still gone after the page is reloaded.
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
   parser. They move the captain, not the ship's company, and need no re-record. So are the
   eraser's commands (`erase the brig`, `erase older than 30 minutes`): the captain's own pencil.
3. **Below, the officers' words still reach the captain at once,** through the same skylight his
   orders go up by. Delay and silence below come with rapport (CH1b). Only the chart waits for the
   brief, the glass and the reports.
4. **The master's reckoning replaces the perfect one everywhere the ship's belief is read:** the
   chart, the ship's book and the deck's ghosts. One belief, not two.
5. **The chart is a second view of the deck page,** not a page of its own.
6. **The first build's rule has a direct readout** (the assist on). The period instruments worked
   by hand come later.
7. **What is plotted, and what is rubbed out, is in the world; the captain's pencilled legs are
   not.** The plot and the erasures are the chart's record, so a replay shows the same chart. The
   legs are scratch work for measuring, kept by the page.
8. **At the start of a level the captain is on deck,** and going below plots everything known
   then.
9. **The orders panel is on the chart.** On deck, the `orders` command gives the same in text.
10. **Every order goes up at once** in every class the game has (the user's direction, settled item
    4), not only urgent ones. A cabin out of hail is a figure on the class, ready for a ship that
    needs it.
11. **Quick to the chart out of action** (the user's direction, 2026-12-17: "outside of quarters
    it's possible to switch to chart mode very quickly, and it's only when guns are loaded or firing
    that going below is expensive in time ... play from the chart for strategic/navigation games,
    where standing on deck in the dark is weird"). `ladderSeconds` in `src/orders/cabin.ts`: with no
    gun of ours being worked, either way takes `QUICK_LADDER_S`, 2 s (an ESTIMATE: a few steps); with
    any gun cast loose, run out, or busy (loading, firing, running in or out), the class's cabin time
    as before. The guns' state is the test, not quarters alone: at quarters in the first command the
    guns stay housed until cast loose, and the captain may still go below quickly. Guns loaded but
    housed do not hurry him. The deck page's **F6** sends `go below` or `go on deck` through the
    order line, so it is in the command log. The golden hashes did not move (no golden scenario goes
    below); the chart demo's step 2 and the brig-sloop's test, and `test/cli/cabin.test.ts`'s log
    test, were changed to the quick time.
12. **The sheet is printed paper** (the user's UAT of the first command, 2026-12-18): it holds what
    is printed, her departure, and every place ever pencilled or cast (`ChartRecord.reach`), and
    never shrinks when pencil is rubbed out. Before, "erase all" in the first command, which prints
    nothing, left "The chart is blank." with no grid, rose or scale.
13. **Her own track and positions in red ink** (the user's UAT, 2026-12-18: "the ship's plot should
    be a different line thickness and color from the pencil markings"): the line through her
    positions and the positions themselves in red (`TRACK`, `tools/deck/src/chart-view.ts`),
    heavier than the pencil, as ships' tracks were laid down on the period's charts. A fix is a
    circle with a dot, a reckoned position a cross, as before. Vessels and bearings stay in grey
    pencil.
14. **The eraser takes lines as well as marks, lights what it would take, and a click rubs it out**
    (the user's direction, 2026-12-18: "I zoomed way in with the eraser and precisely clicked on a
    line with no effect. I think the easy way is to build a margin as you describe and highlight the
    line to be deleted, and then a click erases: similar to how you can delete vectors in god
    mode"). With the eraser, the pencil nearest the pointer within 12 screen pixels at any zoom
    (`nearest` in `tools/deck/src/chart.ts`) is drawn over in blue chalk: its lines, a ring at its
    point and a box round its words. A click rubs it out. A line belongs to the mark it was drawn
    from: a vessel's course line to the vessel, a bearing line to the bearing, and a segment of her
    track to the later of its two positions. A mark's own point is taken before a line drawn from
    another that begins on it. Ink (the grid, the rose, the scale, the coast and what is printed) is
    never lit and never rubbed out. The casts of the lead are not taken: they are the leadsman's,
    not the pencil, and have no erase command.
15. **A fix begins her track again** (J6's agent UAT of mission 2, 2026-12-18: the jump from the old
    reckoning to a departure was inked as a leg she had sailed). A fix that moves her more than a
    cable from the master's reckoning, by his own cross bearings or by the captain's departure,
    keeps where the reckoning had her (`from` on the position mark, `src/orders/chart.ts`). Her
    track runs on to that point, ends there in a small cross, and begins again at the fix
    (`trackLegs` in `tools/deck/src/chart.ts`). The captain's departure is pencilled as a fix
    (`pencilFix`, by "departure"). A latitude and longitude he gives are read as off the chart's
    printed lines, so the sheet's error is taken back off them (`chartToTrue`): figures read off the
    margin, or a click on the paper, put her where he read them.
16. **The view stays where the captain left it as the sheet grows** (75's play of the anchorage,
    2026-12-18: a strange sail pencilled widened the sheet, and the page refitted it, shrinking the
    anchorage to a corner). The page fits the first sheet; afterwards a grown sheet carries the
    view across by its centre's latitude and longitude at the same scale (`carryView`), and only
    the Fit button fits it again.
17. **On a coast the sheet takes in the coast's own places, with two miles beyond** (J6's agent
    UAT: the raid's sheet ended at 2°28'W, with Erquy and its bay off it). The real bay's towns,
    harbours and capes (`PLACES`) within three miles of what the level names are printed, unless
    one lies within 300 m of a place the level names, which names it more exactly. The margin is
    two miles on a coast, one at sea. Printed names are placed clear of one another, above or
    below and right or left of the dot (`placeLabel`).
18. **The Fix tool** (the coordinator's item 5, the words agreed with ce). A click puts "our position is
    48°41.5'N 2°28.3'W" in the order line: the point clicked, read off the printed lines (the truth plus the sheet's
    graticule error), to the tenth of a minute (`positionOrder`). It is filled, not sent, as a ruled leg's order is,
    so the captain may change it; sent, it is the departure by position (decision 15), and the master plots it back
    by the same lines.

## Open questions

None. The user answered them all on 2026-12-10, each as proposed:

1. **The dwell:** none at the baseline (settled item 2).
2. **Orders from below:** shouted up and heard at once (settled item 4).
3. **The cabin times:** 8 s in the brig-sloop, 15 s in the frigates, as model 1 gave them, for the
   research note (CT1) to adjust; it set the brig-sloop at 9 s, the *Apollo* at 18 s and the
   *Thames* at 15 s.
4. **Who rubs out:** only the captain. The ship never takes a mark off the chart.
5. **Bearings:** true, as everywhere in the game. Magnetic may come later as a realism option.
6. **The first lieutenant's warnings:** shown on the orders panel against the part they concern,
   with their time, as well as in the words.

## As built (2026-12-10)

What differs from the plan above, and what was found on the way. The handoff log's entry "the chart
table" has the detail and where each piece lives.

- **The cabin times** were set by the research note (CT1): the brig-sloop 9 s, the *Apollo* 18 s,
  the *Thames* 15 s, the gun-brig 7 s, the lugger and the chasse-maree 5 s.
- **The master's leeway** is measured from the wake at each heave of the log, to a quarter point,
  as the period's best practice had it, not estimated by the rule of thumb by sail carried: on this
  game's hulls the rule would put her nearly a mile an hour off her track (model 2 says so).
- **The orders a leg offers** read "set a course ENE 1.1 miles", the form the parser documents,
  rather than "steer ENE for 1.1 miles"; "make for <buoy>" as planned.
- **Added: the `chart` command,** which lists the pencil marks in words with their numbers, so the
  text game can see what `erase mark <n>` would rub out.
- **Added: a sail seen from the deck hull down** (her distance not judged) is pencilled as a
  bearing line, as a masthead report is. A vessel lost from sight keeps the point where she was
  last seen, since the ship's book does not record whether her range was judged then.
- **Found: a command given with the clock stopped** (the eraser) changed the chart but the server
  sent the chart only after a step. It now sends it after every command too.
- **Not done: the time until the brief is complete** in the chart frame, since the brief has no
  wait at the baseline (the user, 2026-12-10).
- **The reckoning is not yet read by the next mark of a trial** in the status line, which is still
  given from her true position (the handoff log, CT3).
- **The demo script** is `test/cli/chart-demo.test.ts` (text) and the browser test's test 10. Two
  of its steps came out differently in detail: while the captain is below in `thick-weather`, the
  brig is lost to sight and seen again, and each report is pencilled, so she has more marks than
  the script's two; and "rub out older than 15 minutes" keeps the newest of them, which may be more
  than one.

