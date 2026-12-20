# The Captain's View: the First Build

Status: **go-ahead given 2026-12-09; being built.** The user's direction and five answers of
2026-12-09 are recorded below, and his answers to the three open questions at the end. Built:
CV0 to CV12. The handoff log's entry "the captain's view" says where each step lives in the code.

This is the milestone plan that `first-person-view.md` asked for in its step P0, for a first build
narrower than that document's "minimum playable version". `first-person-view.md` stays the design
of the whole view, and `captains-chart.md` the design of the chart. Where this plan differs from
either, this plan is the authority for the first build.

## Why now

The design put the view after milestone 6, because it "needs stable engine interfaces". The user
moved it up (2026-12-09) for this reason: he does UAT in the god view, which shows the truth, and
levels are now being built that the player will meet without the truth.

- **What god-view UAT settles for good:** the physics, the rules, the officers' words. That is the
  simulation, and it is the same in any view.
- **What it cannot settle:** anything tuned to what the player knows. Par, the smart ways and how
  hard the opposing captain is to beat were all tuned with true positions on the screen. Whether
  the officers tell the captain enough is never felt while the truth is in front of him.
- **The first command makes it urgent.** That level is fog lifting, a sail made out by stages, and
  false colours (`the-first-command.md`). A top-down map of the truth cannot test it at all.
- **The interfaces that were not stable are the ones this plan builds.** The engine now has what
  the view must draw: several vessels, boats, guns, shot in flight, signals, the roll. What it
  lacks is perception: visibility, sighting and what the ship knows of each vessel. The first
  command was about to build those for the text game alone. Built here, to the view's
  requirements, they are built once.

## What the user settled (2026-12-09)

1. **The view is built now,** in its own worktree (`captains-view`), beside the first command and
   gunnery.
2. **A narrow first build.** In it:
   - the captain's frame: a record of what the captain knows and can see, holding no truth;
   - visibility and sighting, decided once in the simulation;
   - a 3D view from the quarterdeck, with free look;
   - the glass;
   - ghosts for what has gone out of sight;
   - a small period set of instruments;
   - the command line and the officers' words in the page, so the game is played in one window.
3. **Left for later,** as `first-person-view.md` and `captains-chart.md` design them: going aloft
   and every station off the quarterdeck, with their delayed orders; the captain's station as
   world state; the captain's eye as a skill; rapport; wrong reports; the paper chart; giving
   orders by pointing; the order wheel; sound; the assist presets.
   - Going aloft is left out on purpose. Without the cost of leaving the deck it would be a free
     advantage, taken away later.
4. **Visibility and sighting move here from the first command.** That plan's step 8 (V, fog and
   visibility), step 15 (W, sighting in stages) and the perceived half of step 9 (F, a vessel's
   colours as the captain makes them out) are built in this worktree. The first command keeps
   colours as ship state and the orders to hoist them.
5. **No random error at the competent baseline.** A report is limited three ways only: by what is
   out of sight, by how old the sighting is, and by period precision (a range by eye to the half
   cable, a bearing to half a degree). Error by chance, and reports that are plainly wrong, come
   with the officers' skill in milestone 3. The cost is a second pass over the balance then.
6. **Art direction: procedural, flat-shaded, in the palette of a period print.** The ships, the
   sea and the sky are generated from the class data. No hand-made art, and no attempt at
   realistic water. It can be changed later without touching the simulation.
7. **The chart is not in this build.** The god view gains a layer that draws what the ship
   believes over the truth, for UAT. It is a comparison for the developer. It is not a play
   surface: `captains-chart.md` rejected a live map with a fog filter, and that stands.

## What exists today (2026-12-09)

- **Sight is one fixed range.** `sightRange()` in `src/orders/tracked.ts`: anything 5 m high or
  more is seen within 4 miles, anything lower within 2½. `sightedMarks()` in
  `src/present/view.ts` and `vesselsInSight()` in `tracked.ts` both use it. There is no horizon,
  no fog and no height of eye.
- **`perceive(world)` has no observer.** It hides the ship's true position and nothing else
  (`src/present/view.ts`).
- **The watch keeps a course and speed for every vessel in sight** (`src/crew/watch.ts`,
  `src/crew/estimate.ts`), from a bearing and a range taken every five seconds. Its error is
  rounding and lag, with no chance drawn. When a vessel is lost to sight her reckoning is dropped
  (`dropReckoning`), so the ship remembers nothing of her.
- **Flags are read by a rule of their own** (`legible()` in `src/orders/signals.ts`): the flag's
  height, the angle it streams at, and the gain of a glass. Its reasons a hoist cannot be read
  already name "thick weather", "smoke" and "dark", which cannot yet happen.
- **The god view's page already plays the game.** It sends typed orders to the game and receives
  the officers' words (`command` and `log` in `src/cli/viz-server.ts`).
- **The roll is modelled** (`src/sailing/roll.ts`), as a pure function of time, ship and sea. Pitch
  is the first command's step 7.
- **A class has no rig geometry.** A sail has an area and a centre of effort (`ceX`, `ceZ`). There
  are no mast heights, yards or sail outlines. The hull has a waterline outline (`hullOutline()`).
- **There is no gunsmoke.** A shot has its flight and its fall, and nothing hangs in the air.

## Positions the build rests on

These carry over from `first-person-view.md` unless marked new.

- **Visibility is decided once, in the simulation.** One function says how clearly an observer
  sees a thing, from 0 to 1. The lookouts, the watch, the signal midshipman, the opposing captain
  and the picture all read it. The picture never hides or shows anything by its own judgement.
- **The view is never fed the truth.** It has its own frame, built in `src/present`, and its own
  channel. The god view's `Frame` is not reused.
- **The frame is relative to the ship** (new). It holds no position on the earth, the ship's or
  anyone's. A thing in sight is given as an offset from the ship, because the captain can see
  where it lies from him. That is what lets it be drawn.
- **A remembered vessel is placed by a perfect reckoning, for now** (new). A ghost stands where
  the vessel was last seen. To draw it, the frame needs that place as an offset from where the
  ship is now, which takes a reckoning of the ship's own run since. At the baseline the master's
  reckoning has no error, so the true run is used. When his reckoning gains its error
  (`captains-chart.md`, CR1, milestone 5), the frame reads his reckoning and nothing else here
  changes.
- **The text game and the picture show the same beliefs.** `perceive()` is built from the same
  record of contacts as the frame. A line of `status` and a ship in the picture cannot disagree.
- **The fixed step stays, and the page draws between steps.** The page keeps the last two frames
  and draws between them, one frame behind the simulation, at every rate (the user's answer to
  open question 3: smooth the picture at high rates too). The frames carry poses (where each
  thing lies, its heading, heel and the yards' angles), so drawing between them costs the
  simulation nothing.
- **The deck's motion is read where the simulation has it.** Heel and roll come from the frame.
  Pitch and heave are drawn by the page as a pure function of game time and the sea until the
  simulation has pitch, and read from the frame after.
- **Where the captain stands on the quarterdeck is his own affair** (new). He may cross from the
  weather side to the lee side or walk aft to the taffrail at a keystroke. It costs no game time,
  is not world state and is not in the command log. The simulation asks only what can be seen
  from the quarterdeck. His own sails will hide things in the picture that the simulation counts
  as in sight; he steps across to look, as a captain did. The stations that do cost time (the
  tops, the forecastle) come with `first-person-view.md`'s P3.
  As changed by the user (2026-12-10): the four places are the larboard and starboard sides of the
  quarterdeck, the taffrail and the forecastle, reached by Alt+W, A, S, D (W forward, S aft to the
  taffrail) or the number pad's 8, 4, 6, 5 with the order line empty, as well as Page Up and
  Page Down in turn; he comes on deck on the weather side (`tools/deck/src/stations.ts`).
  As changed by the user (T116, 2026-12-19): crossing the deck with the glass up lowers it first,
  as its own key does (`lowerGlass`), and it stays down at the new place; a study under way ends
  with it. It was levelled again from the new height of eye before.
- **The glass is a magnified picture, and no more** (new). What is known of a vessel is the ship's
  knowledge, worked out in the simulation, with the officers' glasses allowed for. Raising the
  glass magnifies what the frame already holds. Identifying a ship by the player's own eye is the
  captain's eye, P4, later.
- **Attaching the view never changes history.** The frame is built from the world and draws on no
  chance. A game played with the page open and the same game played without it have the same
  frame hashes (`test/cli/record.test.ts`).

## The models

### 1. Sight

One function, `clarity(world, observer, target)`, from 0 (not seen) to 1 (plain). It is the least
of three things.

- **The horizon.** How much of the target stands above the horizon, from the observer's height of
  eye. The distance to the horizon is d ≈ 2.08 √h nautical miles, with h in metres. A target
  shows when the two horizons meet: d ≈ 2.08 (√h₁ + √h₂). A ship beyond the observer's own
  horizon shows her topsails and not her hull.
- **The weather.** How far one can see along the line between them. Clear weather has a visible
  distance; a fog bank has a short one. The line is sampled, so a bank lying between two ships
  hides them from each other though both stand in clear air.
- **Size.** A small thing is lost sooner than a large one. This is today's rule (2½ miles for
  what stands under 5 m), kept.

Two observers stand on each ship: the deck, and the masthead lookout. Their heights of eye come
from the class. The ship knows what either sees. The captain sees what the deck sees.

**Existing levels do not change.** Each is given the weather that reproduces today's rule: a
visible distance of 4 miles. The golden hashes prove it (`./scripts/test.sh golden check`).

The figures (how far off a sail, a rig, a hull, colours and gun ports were made out, by eye and
with a glass) come from a research note written first, `docs/references/sighting.md`, as the
gunnery and signals figures did.

### 2. Fog

`src/weather/visibility.ts`: the visible distance at a place and a time.

- **Fog banks.** Each bank is a patch with an edge, drifting with the wind. Inside it the visible
  distance is short. Between banks it is the day's clear distance.
- **The day.** A level may say when the fog breaks up and when it closes in: the banks shrink to
  nothing between two times, or grow from nothing. Sea fog is thickest at dawn and breaks up in the
  forenoon, and comes in again towards evening (`sighting.md`, section 4). The first command needs
  exactly this.
- **Chance.** Where the banks lie is drawn from the seed on a derived stream, as
  `reckoningSeed()` does it (`src/orders/reckoning.ts`), never on the world's random-number
  generator. A level with no fog draws nothing.

Fog limits every vessel's sight, not only ours. The opposing captain's facts, the convoy's
masters and the boat's officer all read the same clarity.

### 3. Contacts: what the ship knows of each thing

Each ship keeps a record of every vessel and mark her people have seen (`src/orders/known.ts`;
"contacts" in the code already means hulls touching, so the record is "what is known").
It is requirement R5 of `first-person-view.md`.

- **First seen:** when, and by which observer.
- **Last seen:** when, by whom, and where she lay from the ship then, to the precision of the
  observation.
- **Her course and speed** as the watch last had them. The watch's reckoning is no longer thrown
  away when she is lost. It is kept, with its time.
- **How far she is known** (model 4).
- **In sight now,** from the deck, from the masthead, or neither.

What the record drives:

- **The lookout's hail.** A vessel first seen is hailed: "Sail ho! Two points on the larboard
  bow." This is an event, with the officer's words, and it can stop the clock.
- **Lost and found.** "We have lost her in the fog, sir." "The lugger again, sir, broad on the
  starboard beam."
- **`status` and `look`.** They list what is in sight, what the masthead reports that the deck
  cannot see, and what was lost and when.
- **Orders about a vessel.** An order may name only a vessel the ship knows. An order about one
  out of sight is answered by the master with what he has: where she was last seen and how long
  ago.
- **Things in sight at the start of an existing level are known from the start,** so the levels
  built so far gain no new hails.

### 4. Sighting in stages

A vessel is known by stages as she closes. It is the first command's W.

1. **A sail.** Something is there, on a bearing.
2. **Her rig.** A ship, a brig, a lugger; whether she is under sail or lying to.
3. **Her colours.** Read by the rule flags are read by now (`legible()`), so a flag streaming
   end-on is not read.
4. **Her force.** Her ports and her guns; her class if it is one the officers would know.

Each stage has a range, by eye and with a glass, from the research note, cut short by the
clarity. Each stage reached is reported once, in the officer's words. The ship speaks of a
vessel by what is known of her ("the strange sail", "the brig", then her name), and an order
names her the same way.

### 5. The captain's frame

`src/present/captain-frame.ts` builds it, from the world, for one ship. It is what the page
draws, and it is requirement R6.

**In it:**

- **The captain's own ship, as she is.** He stands on her. Her heading by the compass, her heel
  and roll, every sail and how it is set, the yards' angles, the wheel, the guns, the boats,
  what has carried away.
- **The wind as it is felt on deck,** and the sea: its height, its direction, and how far one
  can see.
- **What is in sight from the deck.** Each thing as an offset from the ship, with its clarity,
  and with only the detail its stage allows. At "a sail" there is no class and no colours in
  the frame, so the page cannot draw them.
- **What is known and not in sight from the deck.** The masthead's reports. The vessels lost:
  where each was last seen, how long ago, and the size of the region she may now be in.
- **Shot in flight and where it falls,** when in sight.
- **Signals flying,** on any vessel whose hoists can be made out.
- **What the captain is told:** everything `perceive()` gives today (the orders in force, the
  log's speed, the sails, the trial in hand), and the officers' words as they are spoken.

**Never in it:** the ship's position on the earth, the current, anything out of sight and not
remembered, another captain's mind, the prediction ghost.

**The region a lost vessel may be in** grows by formula, as `first-person-view.md` gives it:
along her course σ = √(σ₀² + (σᵥ t)²), across it σ = √(σ₀² + (v σθ t)²). At the baseline σ₀, σᵥ
and σθ are the precision of the watch's figure. They are the hooks for skill later.

**The test that it holds no truth.** Move, add or remove anything the ship cannot see and has not
seen: the frame must come out the same, byte for byte. Run over many seeded worlds, this is what
keeps every later feature honest.

### 6. Shapes for the picture

The page draws a ship from a shape the game sends it, not from the class data. So a vessel
known only as "a sail" is drawn from a plain shape that gives nothing away.

- **Rig geometry** (`src/ship/shape.ts`, requirement R7): for each mast its height, for
  each yard its height and length, for each sail its outline. It is worked out from what a class
  already has: each sail's area and the height of its centre. The physics reads none of it and
  does not change. A class sheet may give a measured spar where the shipyard has one.
- **The hull:** the waterline outline, raised to her freeboard with a sheer.
- **Every class in `SHIP_CLASSES` must yield a shape,** square rig and lug rig, checked by test.

### 7. The page

`tools/deck`: Vite, TypeScript and Three.js, built and served as the god view's page is. It
imports only the frame's types and pure helpers from `src/core`.

- **The scene.** Sea and sky. The captain's own ship seen from her quarterdeck: deck, bulwarks,
  masts, yards braced as the frame says, sails set, reefed, furled, aback or shivering, the wheel,
  the pennant. Other vessels, boats, buoys, flags, shot and its splashes. Her own guns' flash and
  puff are drawn; they hide nothing (see "Out of scope").
- **The curve of the sea.** The page lowers far things by the same horizon formula the simulation
  uses (one function in `src/core`). A ship beyond the horizon then shows her topsails and hides
  her hull by geometry, and the picture agrees with the lookout.
- **Fog and haze** fade each thing by the clarity the frame gives it.
- **Looking.** Drag, or the arrow keys, to look round. Keys to cross the deck and go to the
  taffrail.
- **The glass.** Held up with a key: a narrow, magnified view that sways with the ship.
- **Ghosts.** A lost vessel is a faint outline where she was last seen, labelled with how long
  ago, with her region shaded on the water. Sighted again, the outline is sharp.
- **The masthead's reports.** A vessel the lookout has and the deck has not is marked by her
  bearing, with who reported her and when.
- **The instruments.** The binnacle compass. The slate: the last speed by the log, the orders in
  force, the sail she carries. The officers' words, scrolling. The command line. The clock and its
  rate.
- **Two assists, each switched with a key, both on to begin with.** A ribbon of bearings across
  the top of the view, and names on the things the ship knows. Typed orders need bearings, and
  pointing is not built. The presets come later.
- **Served by the game.** `npm start -- --viz` serves the god view at `/` as now and the captain's
  view at `/deck/`. The frames go on their own channel, `/pov`.

## Demo script (the acceptance test)

A new level, `thick-weather`, for UAT until the first command exists: the frigate, a short buoy
course with a fog bank drifting across it, and a brig that comes out of the fog.

1. `npm start thick-weather -- --viz`. The captain's view is open in one window and the god view
   in another.
2. The captain stands on the quarterdeck. He looks round. No. 1 buoy is in sight on the larboard
   bow, and the ribbon gives its bearing.
3. He types "steer for number one" in the page. The master answers in the page, the yards are
   braced round in the picture, and she heels.
4. The fog bank drifts across. The buoy fades. "We have lost number one in the fog, sir." Its
   ghost stays where it was, with its age and a region.
5. "Sail ho!" from the masthead: a sail the deck cannot see. Her bearing is marked.
6. She lifts above the horizon: topsails first, then her hull. "A brig, sir." Then her colours.
7. The captain raises the glass on her.
8. ×20 for a while with the deck view running. `next` stops at the next hail.
9. The god view, beside it, draws the truth, the fog, what the ship has seen and what reached the
   picture.
10. Then the sham fight, played start to end from the deck with typed orders.

`test/cli/thick-weather.test.ts` plays steps 2 to 8 through the REPL and checks the words and
the frame. The browser test plays them in the page.

## Work breakdown (test-first, in order)

Each step is red and green, ends with a green suite and is landed with `coord land`. Each brings
its tests, its god-view layer, its help topic and player-guide page where the player meets it,
and its entry in the handoff log. A step that touches the simulation runs
`./scripts/test.sh golden save` before and `golden check` after, and says which hashes moved and
why.

- **CV0. This plan,** the roadmap, the decision log, and the first command's plan.
- **CV1. The research note,** `docs/references/sighting.md`: the horizon; how far off a sail, a
  rig, a hull, colours and ports were made out, by eye and by glass; the glasses of the period;
  Channel fog. It sets the constants of models 1, 2 and 4.
- **CV2. One rule of sight** (model 1). The horizon in `src/core`; `clarity()` with the deck and
  the masthead as observers; `sightRange()` gone, and every caller reading `clarity()`. Tests:
  the horizon figures; a hull hidden and topsails showing; existing levels unchanged (golden).
- **CV3. Fog** (model 2; the first command's V). Banks, their drift, the day's breaking and
  closing; the line of sight sampled; the watch losing a vessel; a hoist unreadable for thick
  weather. The `thick-weather` level. The god view's layer: the banks, and each ship's horizon.
  Tests: a bank between two ships hides each from the other; no draw on the world's generator;
  the same seed gives the same banks.
- **CV4. Contacts** (model 3). The record on every ship; the watch's figure kept when she is
  lost; the hail, lost and found, as events with words and auto-pause; `status` and `look`;
  orders about a vessel out of sight. The god view's belief layer: what the ship has seen, drawn
  over the truth. Help and the player guide.
- **CV5. The captain's frame and its channel** (model 5). Tests: the frame is unchanged by
  anything unseen; it holds no position on the earth; the record hashes are the same with a page
  attached.
- **CV6. Shapes** (model 6). Rig geometry and the hull for every class. Tests: each mast stands
  above its highest sail; each sail's outline has its area; every class yields a shape.
- **CV7. The page: her own deck.** Sea, sky, the ship from the quarterdeck, her sails and yards
  from the frame, heel and roll, drawing between frames, looking round. Unit tests for the pure
  parts (`test/deck`); a browser smoke test, `./scripts/test.sh deck`.
- **CV8. The page: the world round her.** Vessels, boats, marks, flags, shot and splashes; the
  curve of the sea; fog by clarity.
- **CV9. The page: instruments, words and the command line.** The binnacle, the slate, the
  officers' words, typed orders, the clock, the two assists. **From here the levels built so far
  can be played from the deck,** and the user's UAT of the view begins.
- **CV10. Sighting in stages, and colours made out** (model 4; the first command's W, and F's
  perceived half). The stages, their reports, the names the ship uses, the detail the frame
  allows at each. It follows the first command's colours as ship state.
- **CV11. The glass and the ghosts.** The magnified view; lost vessels' outlines, ages and
  regions; the masthead's reports marked.
- **CV12. Acceptance.** The demo script as a test and in the browser; the sham fight played from
  the deck; the play harness (`src/cli/play.ts`) saving a picture from the deck with each move;
  the player guide's page on the deck; `CLAUDE.md`.

What the first command waits for: CV3 gives it fog, CV4 the hail its intro ends on, CV10 sighting
in stages. CV3 and CV4 are placed early for that reason.

## What this asks of the other sessions

- **From CV5, a feature that adds something the captain could see or be told lands with its entry
  in the captain's frame,** as it lands with its god-view layer now. From CV8 it lands with its
  drawing too, or says that it is not seen from the deck.
- **Sight is asked of `clarity()` and nothing else.** No new fixed range, and no reading another
  vessel's position without asking whether she is seen.
- **The first command:** its steps 8 and 15 are built here. Colours as ship state stays there;
  whichever session reaches it first adds the field, and the other builds on it.
- **Gunnery:** gunsmoke as a thing in the simulation (R8) stays with the gun work. When it
  exists, `clarity()` reads it and the page draws it.

## Decisions (taken as recommended unless the user says otherwise)

1. The captain's view is served at `/deck/` by the same `--viz` server as the god view. A player's
   build that serves the deck alone comes when there is a game to ship.
2. The first build has two assists, the bearing ribbon and names, both on.
3. Moving about the quarterdeck is free and is not world state.
4. The glass magnifies and identifies nothing. The ship's officers identify.
5. Existing levels keep a 4-mile visible distance, so nothing in them moves.
6. Three.js is a development dependency, as PixiJS is. The game never imports it.
7. The browser test draws with software rendering in headless Chromium. The frame rate is judged
   on the user's own browser, with 60 frames a second the aim on an ordinary laptop.
8. `thick-weather` is a UAT level. It joins the level menu, and is not part of working up.

## Out of scope

- Everything listed under "Left for later" above.
- Gunsmoke that hides anything. The page draws a puff at the muzzle; it is decoration until the
  simulation has smoke.
- Night, and a model of daylight. The fog's "daybreak" and "evening" are times in a level, not a
  sun.
- Occlusion by the ship's own sails in the simulation's rule of sight.
- Changing par, the smart ways or the opposing captain for a player who sees less. That is the
  balance pass the view exists to make possible, and it follows the user's UAT from the deck.

## Open questions (none blocks the build)

1. **The balance pass.** Once the levels can be played from the deck (CV9), should par and the
   grades be judged again from there, level by level, or left until the first command is played?
Answer: let's leave par alone for now, and let UAT playtesting determine how much harder the game is from the deck view.
2. **The glass's power.** The signals work gives a day glass a useful gain of eight on a moving
   deck (`GLASS` in `src/orders/signals.ts`). The plan is for the player's glass to magnify the
   same, so that what he reads through it is what the midshipman reads. Should it be more?
Answer: Let's start with that mag level, and possibly with prize money the captain can upgrade his glass, or maybe compass or other (charting?) artifacts to improve performance. This could be the RPG aspect for the captain who doesn't gain skill (the player does) but maybe does gain tools?
3. **Above ×5** the picture jumps from frame to frame. Is that acceptable on deck, or should the
   view dim to the slate alone at high rates?
Answer: I'm not sure I understand the question: If I do understand, I wonder if we can't smooth or interpolate frames to fake a smooth picture when viewed at high mag? Maybe three.js can't support that? I would imagine we could interpolate frames on the backend engine and feed three.js smooth frames pretty easily without having to fully calculate those intermediate image position data?

## Range by eye (the user's UAT, 2026-12-10)

The user, seeing "15.7 miles" on a strange sail hull down: "distances given in the glass should
be limited in accuracy ... the game should give range and bearing on items by eye when close
enough in range to realistically offer it (if the master or lookouts know it, the label can display
it). This info may still be inaccurate, but it should be usable or best available info. The master
may also know the range and bearing (if the master has the info) if asked."

As built:

- **One rule** (`judgedRange` in `src/orders/clarity.ts`): the deck judges a thing's range while it
  is seen and some of its hull shows over the deck's horizon. A ship's hull is taken to her rail,
  about the height of her quarterdeck eye (`heightsOf(cls).eye`); a buoy's or a boat's at most 2 m.
  Hull down, there is no range. The glass is in it already: the deck sees with the officer of the
  watch's glass (stages.ts), and the horizon, not the glass, ends the judging.
- **Rounded the coarser the further off** (`byEye` in `src/core/distance.ts`): the half cable inside
  five cables, the cable inside two miles, the half mile inside five, the mile beyond. There is no
  error drawn: rounding is the whole of the inaccuracy, so the figure is usable and never wrong by
  more than half a step. (Presentation may not draw from the world's `Rng`.)
- **Where it is used:** the captain's frame (`SeenThing.range`, null when hull down), the deck's
  labels, `perceive().marks[].rangeCables` (so `marks` and the master), and the master's answer to
  "what do you make of ...", which now takes a buoy as well as a vessel.
- **The master's best information** (`makeOf` in `src/cli/deck.ts`): in sight, as judged; a fixed
  mark out of sight, reckoned from where it was last seen and the ship's own run (the reckoning of
  her own run is perfect for now, as in `known.ts`); a vessel out of sight, where she was last seen
  and how long ago, and where she would be on the watch's last course and speed.
- **Not changed:** a trial's next mark is still given from the chart, to the half cable inside five
  cables and the cable beyond, since a laid mark's place is known.

## Studying a ship through the glass (the user's UAT of the first command, 2026-12-17)

The user: "if a ship is held in the view port for 2 seconds, you get course, speed and trim of
sails information that is fairly accurate ... displayed on the label for a period of maybe 30
seconds before being removed. If the ship changes course or speed in a meaningful way, that info
would be removed sooner." And: "The spyglass should also give some damage information when held on
an enemy ship for maybe 5 seconds." It is a game rule, so the engine decides it and the page only
asks and shows.

- **The page detects the hold.** The glass up, a vessel the ship knows within the middle of the
  glass's field (a fifth of its radius from the centre) for 2 s of real time: the page sends
  `study <vessel id>`. Held on for 5 s in all, it sends `study <vessel id> harm`. Each is sent once
  a hold; she must leave the middle to be studied again. If the left button is held (the glass
  steadied) it adds `steady`. Steadying is not required; it makes the study better.
- **Not through our own ship** (T117, the user's UAT, 2026-12-19). Before she counts as in the
  middle, rays go from the eye to three points on her: her waterline, her side, and halfway up her
  masts (`tools/deck/src/blocked.ts`). If every one strikes a part of our own ship short of her, she
  is hidden: no hold begins, and one line under the glass, once a hold, names the nearest part in the
  way ("(The mizzenmast is in the way.)"). Only these parts block: the hull's sides and bulwarks (the
  bow forward of 0.4 of her length), each mast with its tops, the yards with their furled sails, and
  the bowsprit, whose outer half is the jib-boom. The sails do not (T119: with the glass up they are
  see-through), nor the rigging's lines, the flags, the people, or the small fittings on deck (the
  rail's nettings, the boats on the booms, the capstan), which are left out for simplicity. A part
  carried away or not drawn does not block. The page's alone: the game's own sight (`known.ts`) is
  untouched.
- **A game control, not an order:** `study` is typed-command style, like `erase mark`, kept in the
  command log so a replay reproduces it, and not sent to the parser. It is accepted only for a
  vessel in sight from our deck (`clarity` > 0), not a boat of ours, with the captain on deck.
- **The engine answers** (`src/orders/study.ts`), into the vessel's `Known` (`known.ts`), where the
  ship's knowledge of her is kept: her course to the nearest half point, her speed to the half knot,
  and her sails by the name of the plan she carries (`presetSet`), or "n sails set", with "aback"
  where her yards are backed. The course and speed carry errors drawn once from the world's `Rng`
  when the study is made (one normal draw each), with spreads smaller than the watch's figure by eye:
  a degree and a half plus two degrees a mile, a tenth of a knot plus a fifth a mile, divided by the
  clarity (haze, fog, dusk), half as large again if the glass was not steadied. The sails are named
  within two miles; beyond, "too far to make out her sails".
- **Her harm** (the 5 s stage): what `seen.ts` already gives the first lieutenant's look at her
  (`howSheLooks`: sails shot away and split, masts gone, her fire slackened, low in the water), read
  without his range limit's look-every-five-seconds bookkeeping, within `DETAIL_RANGE`. Only for a
  vessel that has been in action (any ruling against her); any other, "no harm to be seen". Its words
  are the same as his report's.
- **Expiry, in the engine by change:** the study is dropped when she alters course by more than a
  point or her speed by more than a knot, sets or takes in sail, loses a mast or strikes, or after ten
  minutes of game time. **On the page by real time:** the label shows the study for 30 s of real time
  from when it first arrived, fading in its last 5 s, or until the frame drops it. So at ×1 it is the
  user's 30 s, and at ×20 a change in her still clears it at once. (Decided here: real time on the
  page, change and a ten-minute ceiling in the engine; the engine cannot read the wall clock.)
- **The captain's frame** carries it on the `SeenThing`: `study: { course, speedKn, sails, harm?,
  t }`. The label shows it under her name and range: "Vigilante 9 cables / steering NE, 3½ kn /
  topsails and courses / her fore topmast gone, main topsail in rags".
- **No change when nothing is studied:** no draw from the `Rng` until a `study` is given, so the
  golden hashes do not move.

### As built (2026-12-17)

- As planned, with these differences. The middle of the glass is **half** its clear radius, not a
  fifth: the user's words were "held in the view port", and with the glass swaying with the ship a
  fifth lost her every second in the browser check. She may also sway out of the middle for up to
  0.75 s (`GRACE_S`) without the hold beginning again.
- The course is carried in the frame to the nearest point (not the half point), as the label names
  it by the compass point.
- **Close aboard and far off (T129, the user's UAT, 2026-12-19 night).** At a cable the Vigilante gave
  nothing through the glass. Two causes, both proved in the browser: the hold looked for one point of
  her, her middle at 40% of her height, within the middle of the glass (about 1.4 degrees), and at a
  cable she is about 9 degrees long, so the glass on her hull or ends held nothing; and her name stood
  over her truck, far above the glass's field, so it went to the top edge and what was made out with
  it. Now any part of her is held: her hull at the waterline and rail bow to stern, her masts from a
  quarter of her height to her truck over the middle 70% of her length (`herGrid` in `main.ts`,
  `centred` in `study.ts`); of two both covering the centre, the nearer us. T117's rays go to the
  parts of her in the middle of the glass, the nearest nine. Her name stands on the highest part of
  her in the picture when her truck is out of it (`nameAt`). The hold's time goes by her range
  (`holdTimes`, ESTIMATE): 0.5 s and 1 s within two cables, 2 s and 5 s at a mile, 3 s and 8 s at two
  miles, 4 s and 10 s from four, straight lines between. The game's errors by range are unchanged.
- Dimness widens the spreads gently: by up to twice as she fades (`DIM`), not divided by the
  clarity, which made a study in light haze worse than the watch's figure.
- The deck page sends a study as its own message (`{ type: "study", line }`), not as a typed
  command, so a hold does not fill the words panel; the server runs it with `execute` (kept in the
  command log) and sends a fresh frame, the clock running or not. Typed at the terminal or in the
  order line, `study the brig [harm]` answers in words ("Through the glass, the Vigilante:
  steering W by S, 7 knots; plain sail."). The vessel is found by her id or by the name the ship
  knows her by, never by her true name.
- Code: `src/orders/study.ts` (the engine), `herHarm` in `seen.ts`, `harmWords` in
  `present/text.ts`, `studyCommand` in `cli/session.ts`, `tools/deck/src/study.ts` (the hold and the
  lines). Tests: `test/orders/study.test.ts`, `test/deck/study.test.ts`, the server's in
  `test/cli/viz-server.test.ts`, and a browser check in `test/deck/e2e.test.ts`.

### The study's plot (T118, the user's UAT and interview, 2026-12-19)

The user: a quick little diagram of how she and we stand when a study comes in, "like a mini part of
the chart view so you can see visualize interception points", in the spirit of the wind dial.

- **Where and when:** a small dial to the right of the binnacle (the wind dial is to its left), drawn
  once as a study of her comes in and fading with the study's lines (`studyAlpha`, 30 s of real
  time); a later study of her, or of another ship, draws it again. Not drawn for a ship hull down,
  whose range the deck cannot judge.
- **What it shows, bow up as the wind dial:** us at the centre and her where she bears, each with a
  course arrow scaled by speed (the faster the longer; she lying still, a dot); the places each
  will be when nearest on present courses, joined by a red line; a dashed blue line on the course to
  meet her at our present speed, to the meeting, or none if she cannot be met; and a tick for north.
  Under it her name and two lines: "nearest 4 cables in 12 min" (or "opening, 5 cables now") and
  "meet her steering N by E in 25 min" (or "not to be met at 3 kn").
- **From the captain's knowledge only, never the truth:** her course and speed as the glass made
  them out (the study), her bearing as the eye sees her and her range as the deck judges it
  (`SeenThing.range`, rounded), ours by the compass and the log (`CaptainView.heading`, `speedKn`).
  So the plot is as good as the study and the judged range, and no better.
- **The sums** are `closestApproach` and `interceptTime` (`src/core/relative.ts`), looked for up to
  two hours ahead; the scale keeps her and both nearest places inside the dial.
- **Shown again by a hold** (the coordinator, 2026-12-19): a hold completed on her shows her study's lines
  and the plot afresh, fading again 30 s later, even when the study is the same one (the clock stopped, so
  the same game time): "he sees what he made out". `StudyShown` in `tools/deck/src/study.ts` keeps when
  each study was shown, and numbers each showing so the plot is drawn again from the frame of the moment.
- Code: `tools/deck/src/plot.ts` (pure; `test/deck/plot.test.ts`), drawn by `drawStudyPlot` in
  `tools/deck/src/main.ts`; a browser check and picture (`16b-study-plot.png`) in
  `test/deck/e2e.test.ts`. No new order words.

### Seeing past our own sails (T119, the user's UAT and interview, 2026-12-19)

The user: "we can see very little of the sea when under full sail ... maybe in telescope mode the sails become
partially see-through?" A captain stood at the weather rail, leaned out, or went a few ratlines up the weather
shrouds; the page's eye stands still at one of its places. The user chose three:

- **The glass sees through our sails.** With the glass up, our sails inside its round field are drawn 35% opaque
  (`GLASS_SAILS`, `tools/deck/src/sail-fade.ts`). They never block a study (T117, `blocked.ts`: only the hull,
  bulwarks, masts, yards, bowsprit and jib-boom do).
- **The sails fade where the eye rests.** Without the glass, when the gaze has rested `REST_S` (1 s, `dwellStep`'s
  dwell) on our sails at or below the horizon, they fade to 40% (`FADED`) within `GAZE_HALF` (9 degrees) of the line
  of sight, over 0.3 s, and come back over half a second (`BACK_S`) when he looks away. The page casts a ray along
  the gaze against our sails as drawn (`ShipModel.sailHit`); the sails' material draws a soft-edged circle of the
  picture at the given opacity (`ShipModel.seeThrough`, a few lines added to the Lambert shader), blended only while
  there is one. Drawing only: the sails' sound and motion are as they were.
- **A fifth place, the weather shrouds** (`SHROUDS`, `stations.ts`): a metre abaft the mizzen in a ship with a
  mizzen fully rigged, else the main, half a metre outboard of her side, his feet 3 m above her deck and his eye
  1.6 m above them. Alt+E or the number pad's 9, and fifth in the Page Up and Page Down walk. He keeps the side he
  went up on (`shroudsStep`); when the wind is settled on the other side (more than 10 degrees off the bow and the
  stern) after a tack or wear, he comes down to the weather side of the quarterdeck, a raised glass lowered, and is
  told "(You come down to ...)". Not while below (the keys do nothing there).

For the roadmap, not now: leaning out over the rail, a key held to put the eye half a metre outboard of the side.

Tests: `test/deck/stations.test.ts` (the place on every decked class, its keys, the walk, coming down),
`test/deck/sail-fade.test.ts` (the fade's timing and the hole), and the browser's "seeing past our own sails"
(the glass's field changed where our sails hide the sea, the fade after a rest and back within seconds, the shrouds
and the tack). The browser tests find a bearing where our sails hide the sea with the page's `sailsOn(yaw, pitch)`.

