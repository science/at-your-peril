# The Coast: Land, the Sea Floor, the Tide's Height, Grounding and the Lead

Phase 1 of mission 2 (`a-particular-service.md`, "Proposed phases"), ticket T74. This plan is in
the milestone format. Its research is `docs/references/the-coast.md`. Nothing here is built yet: it
waits for the user's answers to the questions at the end, by interview.

## Target

The bay of Saint-Brieuc in 1796, as the game's first coast:
- the land drawn from modern public data, with its heights;
- the depth everywhere, and the kind of bottom;
- the tide rising and falling more than ten metres at springs, and its streams.

The game's first coastal mechanics:
- the sloop can touch, run aground, lie stuck as the tide falls, and get off;
- a leadsman heaves the lead and sings out the depth;
- the master pilots by what he knows of the coast and by the lead, and warns of shoal water;
- the captain's chart is a period chart with its errors.

The playable end is a pilotage trial: take the sloop into a bay among rocks on a falling tide.

### Demo script (the acceptance test, written as a scripted scenario)

1. `npm start erquy` (the name awaits question 1). The Albatross brig-sloop lies two miles off Cap
   d'Erquy in the forenoon, an hour after high water, at springs. The wind is moderate from the
   west-south-west.
2. The master: "High water was at ten, sir; she'll fall nine or ten feet by noon. The chart gives
   four fathoms in the entrance at low water, but I'd not trust it within a cable of the rocks."
3. "Bring her in to the anchorage off the town." The master takes her in. A leadsman in the chains
   sings out: "By the mark seven!", "And a half five!", "By the dip four!".
4. The captain goes below. The chart shows the entrance with the period's soundings. The rock the
   master named is drawn a cable from where the god view shows it.
5. Off the point the master warns: "Shoal water on the larboard bow, sir. The lead shows less
   than the chart." He bears away.
6. In a second run the captain overrules him and holds on. She strikes: "She's touched, sir! Sand,
   I think." She is held fast, with the tide falling. The master advises what to do: brace aback,
   sally the ship, run out the stream anchor (T75).
7. Got off within the hour, she anchors in four fathoms (T75), and the trial is judged. Its par is
   the master's own run, and "smartly done" is said as everywhere else.
8. Shown throughout in the god view:
   - the true depth, the tide's height, the kind of bottom;
   - the chart's errors over the truth;
   - the water under her keel.

## What the user settled (2026-12-16)

- **The data (decided 2):** the true coast and depths come from modern public data, simplified and
  cleaned of modern works (harbour walls, breakwaters, dredged channels). The captain's chart is
  drawn from it with deliberate period errors.
- **The place (decided 5):** the bay of Saint-Brieuc: Erquy, Fort-la-Latte, the Pointe du Roselier,
  Bréhat, Saint-Cast, Saint-Quay.
- **Anchoring (decided 9):** it is in this phase, built by T75 beside this one.
- **The size of the data (the ticket):** the processed data kept small in the repository, a few
  megabytes at most. The raw downloads are gitignored, with a script that rebuilds the processed data
  from them.

## What exists today

- **Positions:** the world is a plane in metres (x east, y north) about an origin on the globe
  (`src/core/geo.ts`, plane sailing, good within a few tens of miles). Saint-Brieuc's bay fits.
- **The current:** one uniform current, `world.current` (`src/sea/effects.ts`). About ten callers
  read it through `groundVelocity`.
- **Contact:** the hull is tested against buoys, boats and ships (`src/contact/contact.ts`), but not
  against the bottom. Nothing has a depth.
- **Harm:** water through holes, the carpenter, the well and the pumps (`src/orders/water.ts`), and
  the umpires' and real damage (`real-damage.md`).
- **The chart table (built, CT0 to CT9):** the master's dead reckoning, the chart as paper with its
  pencil and eraser, and the chart frame drawn in the deck page below (`the-chart-table.md`).
- **The captain's view (built, CV0 to CV12):** the sea and ships from the quarterdeck. It draws no
  land.
- **The officers who notice:** they raise findings of a kind (`src/orders/findings.ts`). The master
  already speaks of dangers on the course (`first-lieutenant.md`).
- **The master's pilotage:** routes round marks and across lines (`src/crew/pilot.ts`). He steers
  round objects, not round shoals.
- **The parser:** every new order needs an intent, a lexicon frame, fixtures, Jev's verb, the
  model's kind and a paid re-record (`command-system.md`).

## Agreed with T75 (anchoring, at-your-peril-75, 2026-12-16)

The coast gives, and anchoring reads:
- **`depthAt(world, pt, t = world.t)`:** metres of water, the charted depth below datum plus the tide's
  height. Negative where the ground is dry. Its parts:
  - **`chartedDepth(world, pt)`:** the depth below datum, without the tide;
  - **`tideHeight(world, t, pt)`:** the tide's height above datum.
- **`bottomAt(world, pt)`:** the bottom's kind, one of `"mud" | "sand" | "shell" | "gravel" | "rock" |
  "unknown"`. Holding power by kind is T75's.
- **`streamAt(world, pt, t = world.t)`:** the tide's stream, a `Current` ({east, north} in m/s). Outside
  a coast it is `world.current` unchanged.
- **`ShipState.aground?`:** absent while she floats. When aground: `{ since, at, lacking, bearing,
  bottom }`:
  - `lacking`: metres short of her draught where her keel bears;
  - `bearing`: her weight on the ground, in newtons.
- **The pulls:** T75 changes `ShipState.pulled` into a list of pulls (anchor, tow, kedge). Grounding
  sums them, with her sails and way, against the friction of the ground, in one function here.

## The models

### 1. The coast's data (land, depth, bottom)

- **One grid over the bay:**
  - **Extent:** about 45 km by 35 km, from west of Bréhat to east of Cap Fréhel, and out about ten
    miles.
  - **Cells:** 50 m square, in the world's plane about an origin in the bay.
  - **What each cell holds:** a height in decimetres relative to chart datum (lowest astronomical
    tide). Positive is depth, negative is land or drying ground. Each cell also holds one bottom kind.
  - **Size:** about 900 × 700 cells, 1.3 MB raw for the depths and 0.6 MB for the bottom. Under 2 MB
    compressed (research note, section 7).
- **Sources** (research note, section 1):
  - **Inshore and the intertidal:** Litto3D Bretagne at 5 m.
  - **Offshore:** SHOM's HOMONIM at 111 m (or EMODnet at 115 m).
  - **Land:** IGN's BD ALTI at 25 m.
  - **The shoreline:** SHOM-IGN's Limite terre-mer.
  - **The bottom:** SHOM's natures de fond.
  - **Licences:** all are under the Licence Ouverte 2.0 or CC BY 4.0, so the derived grid may be
    committed with an attribution file. OpenStreetMap is not used (share-alike).
- **Resampling to 50 m:**
  - **Rock:** the cell keeps its shallowest point, so a rock is never lost between two cells.
  - **Sand and mud:** the cell keeps the mean.
  - **Small rocks:** a rock pinnacle smaller than a cell stays as a point in a short list of dangers,
    with its own least depth. The lookup tests those near the ship as well as the grid.
- **Modern works removed:** a hand-written list of polygons (`data/coast/works.json`), each with what
  to put back, from the surrounding seabed or the natural shore. The list includes:
  - Saint-Quay-Portrieux's deep-water port (1990);
  - the jetties at Le Légué, Binic, Dahouët, Erquy and Saint-Cast;
  - the dredged channel into Le Légué;
  - the offshore wind farm's foundations.

  The 1796 harbours were open beaches and small drying quays, kept where the period had them. Each
  entry says what it removes and why, and is checked against an old map where one is at hand.
- **The pipeline:**
  - **`scripts/coast/fetch.ts`** downloads the raw data into `data/coast/raw/` (gitignored).
  - **`scripts/coast/build.ts`** writes `data/coast/saint-brieuc.bin`, its `.json` header (origin,
    cell, extent, sources, the date built) and `ATTRIBUTION.md`.
  - **A rebuild:** fetch and build run again, with the same inputs giving the same bytes.
  - **Accounts:** some SHOM downloads may need a free account (question 10).
- **In the engine:**
  - **A new folder, `src/coast/`, at rank 1** (beside `sea`). It holds the pure lookups (`chartedDepth`,
    `bottomAt`, the dangers list) on a `Coast` value carried by the world (`world.coast`, absent on
    open water).
  - **Loading the file:** the binary is read by the CLI layer and handed to the world at setup, so
    nothing below `cli` touches the file system.
  - **Tests:** they use a small synthetic coast (a fixture, `test/coast/support.ts`): a bay, a rock and
    a sandbank, with no file at all.

### 2. The tide's height and its streams

- **Height:** eight constituents (M2, S2, N2, K2, K1, O1, M4, MS4).
  - **Fitting:** least squares on a year of SHOM's open hourly observations at Saint-Malo
    (`scripts/coast/fit-tide.ts`), committed as some twenty numbers with their attribution.
  - **Over the bay:** the published Saint-Quay differences in time and height apply over the whole bay.
    Differences within the bay are smaller than the lead can tell (research note, section 2).
  - **Real dates:** the game's day is a real date in 1796, so the tide is that day's.
  - **The fallback:** if the fit cannot be had, a twice-daily curve with a spring–neap cycle by the
    moon's age (research note, candidate 1).
- **The coefficient:** SHOM's 20 to 120 is computed for the day. The master speaks of springs and
  neaps, not coefficients.
- **Streams:** a rotary stream by the hour of the tide (from high water at Saint-Malo, as SHOM's atlas
  counts it).
  - **The zones:** a few, each with its direction and rate at mean springs by hour, scaled by the
    coefficient:
    - the open bay, about 1 knot;
    - off Cap Fréhel and Cap d'Erquy, 2 to 3;
    - the Bréhat passages, 3 to 4;
    - the inner bay, weak.
  - **Between zones:** blended across a few cables.
  - **Hand-written:** they come from published figures, since SHOM's atlases are not open. Each figure
    names its source. Where a rate is an estimate, it says so.
  - **In the step:** `streamAt` replaces `world.current` wherever a coast is present. The callers of
    `groundVelocity(…, world.current)` pass `streamAt(world, pos)` instead. That is a broad mechanical
    change, claimed and landed in one go.

### 3. Grounding and getting off

- **The keel against the bottom:**
  - **Where:** each step tests three points along her keel (forefoot, midships, heel), each with its
    draught by her trim, against `depthAt` and the dangers near.
  - **What counts:** whichever point lacks water first is where she touches.
- **Striking (touching):**
  - **When:** she touches with little way into the ground (under about a knot), or lacks under 0.3 m.
  - **What happens:** she checks, loses way, and goes on or stops.
  - **Damage:** none on mud and sand. On rock, a strake started: a small hole by `water.ts`, so a leak
    the carpenter finds.
- **Aground (held):**
  - **When:** her weight on the ground (`bearing`) is more than what her sails and way can drag over
    the ground's friction for its kind.
  - **`bearing`:** the water she lacks times her waterplane area times the sea's weight. It grows as
    the tide falls.
  - **Her heel:** past a share of her weight she heels. Unshored at low water she lies on her bilge,
    her guns unworkable and her boats hard to hoist out.
- **Running on:** with way on, the damage goes by her speed and the bottom's kind. On rock with a sea
  running, she pounds each wave (the sea state is already in the world). Past a limit she is bilged:
  a hole the pumps cannot hold, and the trial is lost.
- **Getting off:**
  - **Backing the sails, sallying and shifting the guns aft:** minutes, and only if she touched
    lightly.
  - **The rising tide:** she floats when `lacking` reaches zero.
  - **Pulls:** T75's kedge and bower anchors and a consort's tow, summed by one function here
    (`heaveOff`) against the friction.
  - **Lightening:** starting the water (the pumps' rate) and guns over the side, buoyed. It lowers her
    draught by the weight removed.
  - **Shoring her up:** as the tide falls she is shored with the spare topmasts (Luce, Brady), so she
    does not lie on her bilge.
- **Who does what:** the drill is the master's and the first lieutenant's to propose, and the
  captain's to order. The research note's order (Luce, chapter XXXVI) is the order in which they
  propose it.

### 4. The lead

- **The leadsman:**
  - **Where:** one in the chains to windward, a second on the other side when ordered.
  - **How often:** a cast about every 45 seconds.
  - **How deep:** to 20 fathoms.
  - **How fast she may go:** doubtful above 6 knots, when he says so ("Can't get bottom at this
    speed, sir").
- **The calls:**
  - **The words:** the period's, to the quarter fathom: "By the mark five!", "By the dip four!", "And a
    half four!", "A quarter less five!", "No bottom with this line!".
  - **What he reads:** he reads the depth at the cast with a small error, the truth plus a few tenths
    of a fathom by the seeded RNG.
- **The arming:** on order, or each cast in pilot water. "Sand and shell on the arming, sir." A clean
  lead is rock.
- **The deep-sea lead:** offshore, with the ship hove to. Wanted for the week (phase 4) and the
  approach from sea, and here only if cheap.
- **Orders through the parser:** "keep the lead going", "get a cast of the lead", "a man in each
  chains", "what water have we?". Each needs an intent, a lexicon frame, fixtures in every tier, Jev's
  verb and the model's kind, queued in `docs/review/rerecord-queue.md` for the paid re-record. No
  verb or kind is added by this session.
- **The master and the lead:** he puts a leadsman in the chains of himself in pilot water. Inside a
  line of soundings, say 10 fathoms, he says so: "I've a man in the chains, sir."

### 5. The master's pilotage

- **What he believes about the depth:** three sources, laid over each other:
  - the chart, with its errors;
  - every sounding heard this game, each good for a cable around it;
  - his local knowledge, a skill (`ships-company.md`). It reveals the truth within some distance of
    the known channels and the rocks he has seen before. Question 3 asks who knows this coast.
- **His warnings:** new findings in `findings.ts`:
  - **"shoal water on the bow":** his belief shows less than her draught plus a margin within a few
    minutes on her course;
  - **"less water than the chart gives":** two casts disagree with the chart by a fathom or more;
  - **"we'll lose the water here before long":** the falling tide will leave her short where she lies
    or where she is bound.
  
  The coded rule that decides when a matter is raised again (`first-lieutenant.md`) applies as for
  every finding.
- **His route:** by his belief, not the truth. `pilot.ts` gains a pass that keeps her course out of
  cells he believes too shoal (draught plus a margin, by the tide at the time she will be there). It
  works as a search on the grid toward her aim (A* on cells, coarse, re-planned at intervals).
- **His answers:**
  - "what water have we?": the last cast and the tide;
  - "when is high water?": his reckoning by the establishment of the port and the moon's age, within
    half an hour, as the period had it (research note, section 2).

### 6. The captain's chart, with the period's errors

- **What it is:** a period chart of the bay drawn from the truth by fixed distortions:
  - **The whole sheet:** off by about half a mile, with a small rotation.
  - **The coastline:** smoothed.
  - **Soundings:**
    - about one a square mile, along the usual tracks, in whole fathoms at low water springs;
    - read from the truth then rounded and jittered.
  - **Rocks:** a set chosen by hand, each one of:
    - drawn where it is;
    - drawn a cable or two out;
    - left off;
    - doubled;
    - marked doubtful.
  - **Where the numbers come from:** these are estimates (research note, section 6). Whether the errors
    are the same in every game is question 2.
- **On the chart table:** the deck page's chart below (`tools/deck/src/chart-view.ts`) draws it as
  paper:
  - the coast;
  - the soundings in figures;
  - the rocks as crosses;
  - the bottom by the period's letters (s, m, sh, g, r);
  - the master's reckoning and pencil marks as today.

  The casts heard this game are pencilled on it in the master's hand, where he believes she was.

### 7. The god view

A coast layer in `tools/viz`:
- the depth as tints (dry, drying, under her draught, under ten fathoms, deep);
- the land shaded by height;
- the bottom's kinds on demand;
- the tide's height and stream now, as figures and arrows;
- the water under her keel;
- `aground` when it is set;
- the chart's errors drawn over the truth: each rock's true place and its charted place, joined;
- the master's believed shoals, apart from the truth.

The frame grows a `coast` part (static data sent once, and the tide's state each frame). The grid
itself is sent once as a compact image, not per frame.

### 8. The captain's view

The quarterdeck page (`tools/deck`) draws the land:
- **The land:** a mesh from the grid's land cells, coarse at distance;
- **The shore:** the water's edge at the tide's height;
- **Rocks:** awash or breaking where they are within a metre of the surface;
- **The sea's colour:** paler over sand in shallow water.

Pilotage by eye needs it: headlands, a church tower or a mill as a leading mark. Whether this is in
phase 1 is question 6.

### 9. The pilotage trial

- **What it is:** a level, played alone and later on the training board:
  - the sloop into a bay among rocks on a falling tide, to anchor at a named place;
  - judged by time, touches, groundings, and whether she is afloat at low water where she anchored.
- **Par:** the master's own run by the normal way (the user's rule, `the-smart-way.md`). Par is
  hidden. Its smart way:
  - the captain who knows the leading marks;
  - or one who goes in on the last of the flood instead.
- **Its demo script:** a test played through the REPL, as for every level.

## Positions the build rests on

- **The truth is the grid, and the chart is drawn from it.** Nothing in the game reads the chart's
  errors except the chart, the master's belief and the god view.
- **The 3-DOF step stays as it is.** Grounding is a force and a state on top, like the tow. Heel on the
  bottom is a separate quantity from the sailing heel, set by the ground.
- **Rank:**
  - **`src/coast`, rank 1:** the grid, the dangers, the tide.
  - **`src/sailing`, rank 2:** the keel against the bottom and the friction.
  - **`src/crew` and `src/orders`:** the leadsman, the master's belief and warnings, and the drill.
- **Determinism:** the leadsman's error and the grounding's dice go through the world's RNG. The
  data file is the same bytes each build.
- **Speed:** a lookup is an array index. Three keel points a step, a few casts a minute and a
  re-planned route every few minutes cost nothing against the step (`./scripts/test.sh bench`
  before and after).

## Work breakdown (test-first, in order)

Each step lands on `main` when green.

- **CS0:** the research note, `docs/references/the-coast.md`. Done with this plan.
- **CS1: the synthetic coast and the lookups.**
  - `src/coast/` with `Coast`, `chartedDepth`, `bottomAt`, the dangers list.
  - The fixture `test/coast/support.ts`.
  - The layer rank.
  - Tests: a point on land, drying, deep; a rock between cells found.
- **CS2: the data pipeline.**
  - `scripts/coast/fetch.ts` and `build.ts`, the works list, `data/coast/` with the attribution.
  - Tests: the header and the attribution present; a few known depths and heights within a margin
    (the Grand Léjon dries, Cap Fréhel stands about 70 m, Erquy's bay shoals to drying); no deep-water
    port at Saint-Quay.
- **CS3: the tide's height.**
  - `scripts/coast/fit-tide.ts`, `tideHeight`, the coefficient.
  - Tests: high and low water at Saint-Quay on a few published dates within 0.3 m and 15 minutes;
    springs and neaps a week apart.
- **CS4: the streams.**
  - `streamAt`, the zones.
  - The callers of `world.current` moved to `streamAt`, claimed exclusively and landed in one go.
  - Tests: the golden check unchanged on open water; the Ferlas at 4 knots at springs.
- **CS5: grounding.**
  - Touch, aground, `bearing`, the heel on the bottom, damage by kind and speed through `water.ts`,
    `heaveOff` reading T75's pulls.
  - Tests: a frigate run on sand at 2 knots is held; she floats as the tide rises; a touch on rock
    starts a leak; backed sails get her off a light touch; a bilged hull loses the trial.
- **CS6: the lead.**
  - The leadsman, the calls, the arming, the speed limit.
  - The orders through the parser, their re-record queued.
  - Tests: the calls' words for given depths; no bottom past 20 fathoms; rock gives a clean lead.
- **CS7: the master's belief and warnings.**
  - The three sources, the findings, the answers on water and high water.
  - Tests: he warns of a charted shoal; he warns again when the lead finds less than the chart; he
    does not warn of a rock the chart leaves off unless he knows the coast.
- **CS8: the master's route among the shoals** (built 2026-12-17, in `shoal-route.ts`: Decided here 13). The grid search. Test: he takes her
  into the synthetic bay and anchors without touching at seeds 1 to 8.
- **CS9: the period chart.** The distortions, the chart frame's coast, the chart page's drawing.
  Test: the charted rock lies where the errors put it; the casts are pencilled. Built 2026-12-17 (Decided here
  14): the distortions and the master reading them; then the chart's coast sent to the deck page, the casts
  pencilled in the chart frame, and the page drawing both, with its picture test.
- **CS10: the god view's coast layer** and its browser test (`./scripts/test.sh viz`). Built 2026-12-17
  (Decided here 10): the frame's coast part, aground on each ship, the chart's errors in the hello, and the
  page's "coast" layer, on top of T77's land.
- **CS11: the land in the captain's view** (if question 6 says phase 1) and its picture test. Built 2026-12-17
  with question 6's recommended answer (Decided here 15): the land as a coarse mesh, the shore at the tide, the
  rocks showing or breaking; the sea's colour over sand is not done.
- **CS12: the pilotage trial level,** its par, its smart way, its demo script, the help and the player
  guide. Built 2026-12-18 (Decided here 16).

## What this asks of the other sessions

- **T75 (anchoring, at-your-peril-75):** the interface above, agreed. T75 owns the list of pulls; this
  plan owns `heaveOff`. Anchoring builds after CS1 (the lookups) and before CS12 (the trial, which
  ends at anchor).
- **The captain's view and the chart table:** CS9 and CS11 change `tools/deck`. Whichever session holds
  them is told first.
- **The re-record:** CS6's orders join the queue. Nothing is recorded by this session.

## Decisions (taken as recommended unless the user says otherwise)

1. **OpenStreetMap is not used;** SHOM-IGN gives the coast without share-alike.
2. **The bottom has six kinds** (agreed with T75).
3. **The tide is fitted from open observations** and runs on real dates in 1796.
4. **The streams are hand-written by zones,** from published figures.
5. **Grounding is a state and a force on top of the step,** not a change to the hull model.

## Decided here (2026-12-16, the user away; each sent to the main session's interview queue)

Taken as recommended so that the work goes on; the user may overrule any.
1. **The tide is fitted at Saint-Quay-Portrieux's own gauge** (in the bay), not Saint-Malo's carried by
   differences. Saint-Malo is kept as a check.
2. **The open bay's bottom is "unknown"** until a source whose licence has been read covers it (anchoring
   takes unknown as sand). Only SHOM's 1:50 000 and Ifremer's Augris 2006 map are used.
3. **Litto3D's 5 m survey only around Erquy** (five blocks, about 5 GB raw, gitignored): the trial's
   harbour first, the rest of the shore when a phase needs it.
4. **The streams (CS4):**
   - **Every zone strongest at half tide** (its lag 0): the bay filling and emptying as one. An estimate
     until a source gives the hours.
   - **The rates:** the open bay 1 knot at mean springs, the capes 2 to 2.5, the Ferlas 4, the Kerpont 3,
     the inner bay half a knot (`data/coast/streams.json`, each with its source or "estimate").
   - **Shoal water:** the stream slackens in proportion below 5 m of water and stops on dry ground.
   - **The world's own current** is added to the tide's stream, so a level may still set a drift.
   - **Strength:** scaled by the day's tide, a coefficient-95 tide giving each zone its springs rate, so the
     equinoctial springs of March 1796 run a fifth harder.
5. **Litto3D sets the depth where it covers a cell** (half its 5 m points or more): their mean, and their
   highest point for a rock. **Ground rising and falling over 2 m within a 50 m cell under the highest
   tide is taken for rock,** over what the coarser maps say: an inference from the survey's roughness.
6. **Aground, the figures (CS5), all estimates until a source is found:** the buoyancy she loses is
   reckoned over a waterplane of three quarters of her length by her beam. Bearing amidships the ground
   takes all of it; bearing at the forefoot or the heel she trims about her middle as she is lifted, and
   the ground takes about a quarter (her waterplane's inertia taken as its area by her length squared over
   16). So the sloop's capstan alone (27 kN, anchoring.md) heaves her off sand from about 15 cm at the
   forefoot; lightening her by some 40 tonnes (her water and a few guns) raises her about 21 cm, and with
   the kedge frees her from about 35 cm (the coordinator's recommendation, 2026-12-16: about 30 cm, met by
   the physics, not tuned). Hard on amidships, or on rock, she waits for the tide. Friction 0.2 on mud, 0.4 on
   sand, shell and unknown ground, 0.5 on gravel, 0.6 on rock; rock struck faster than half a knot makes a
   hole 0.06 m across for each m/s (at most 0.3 m; a shot hole is about 0.15 m) low on her bottom; held on
   rock with more than half her weight on it, she bilges (a 0.4 m hole the carpenter cannot reach).
7. **Getting the sloop off sand at the forefoot: the drill and its figures** (agreed with T75 and the
   coordinator, 2026-12-16; the anchors' holding from anchoring.md, checked there against its sources).
   Her waterline is about 184 m², so 1.9 tonnes taken out raises her 1 cm; at the forefoot each cm she
   lacks is about 1.75 kN of friction on sand.
   - **What each thing does:** the kedge (5 kN) holds against about 3 cm; the stream anchor (11 kN) about
     6 cm; a bower at the capstan's full 27 kN about 15 cm; her water started (about 40 tonnes: 121 men at
     a gallon a day for some 73 days, ESTIMATE) raises her about 21 cm; her sixteen 32-pounder carronades
     over the side (17 cwt each, 13.8 tonnes) about 7 cm.
   - **Together:** the stream anchor and the water started free her from about 27 cm; with the carronades
     too, about 34 cm; the kedge, the water and the carronades about 31 cm; a bower with all of it about
     43 cm. The period's routine works, as the *Endeavour*'s did on the reef in 1770 (some 50 tons thrown
     over, six guns among them, and hove off at high water). Its cost is time while the tide falls.
   - **Guns thrown over** are stores expended of necessity: no charge (the 1731 Regulations' custom, T75),
     named in the letter, replaced at the next refit; kept by T75's `expended.ts`. Water started is the
     purser's and is not accounted.
   - **Lying level** (item 11, mended 2026-12-17): short of water at both the forefoot and the heel, she
     cannot trim about her middle, so the ground takes all her lost buoyancy, by the mean of what her keel
     lacks at its three points. Each cm she lacks is then about 7.4 kN of friction on sand, four times the
     forefoot's. Anchors hardly move her: the kedge holds against about 0.7 cm, the stream anchor about
     1.5 cm, a bower at the capstan about 3.6 cm. Lightening raises her as before (the water about 21 cm,
     the carronades about 7 cm), so lightening now does nearly all the work: the stream anchor and the water
     started free her from about 22 cm; with the carronades too, about 30 cm; a bower with all of it about
     32 cm. The forefoot figures above stand, as a ship driven up a slope bow first still bears there.
8. **The lead (CS6), estimates until a source is found:** a cast every 45 seconds from one leadsman, twice
   as often with one in each chains; no bottom to be had above 6 knots through the water; his reading the
   truth plus an error of 0.15 fathom (one standard deviation) from his own dice, seeded from the world's
   without moving them, so the lead changes no other chance; called to the nearest quarter. The
   arming is named on the first cast and whenever the bottom changes, not at every cast; ground the survey
   has no record of comes up as sand, as anchoring takes it. The master puts a man in the chains inside 10
   fathoms on the chart where she lies (question 7, as recommended) and takes him out past 20; once the
   captain has stopped the lead, the master leaves it so until she has been past 20 fathoms. He sounds
   where the ship lies, not to windward of her: across her beam the depth differs by less than the survey's
   cell can tell. With no way on her (riding, aground, hove to, under half a knot) he casts as before and every
   cast is kept, but he calls only when the water changes by a mark or a deep (the whole fathoms), the bottom
   changes, or five minutes have passed (T91, the agent's UAT fault 21: 160 calls between 13 and 15 fathoms
   hove to for two hours).
9. **The master's pilotage (CS7), estimates until a source is found:** he wants a fathom under her keel. He
   looks five minutes ahead along her heading (never less than three cables), every five seconds, by what
   he believes: the chart and the tide, or the nearest cast within a cable, corrected for the tide since. A
   cast that found no bottom says at least twenty fathoms. With shoal water ahead he warns two minutes
   before she would reach it (at once if nearer) and proposes altering a point, two or four toward the
   deeper bow where that course clears it and she will lie it, else heaving to. Two casts within ten
   minutes, each a fathom or more short of the chart, he remarks on once for each half mile or so. Lying
   under a knot of way, he looks an hour ahead at the tide and warns once if it will leave her short where
   she lies. "What water have we?" gives the tide rising or falling with the last cast. The chart he
   reads is the period chart where the coast has one (CS9, Decided here 14), and the test that he misses a
   rock the chart leaves off is in `test/coast/pilotage.test.ts`. The three findings are about "pilotage", not "course", so the first lieutenant's
   calibration corpus (which covers the course kinds) is unchanged. T91 (fault 22: "Shall we heave to?" three
   times in a minute after a no, and a point at a time out between shoals): each shoal is one matter, kept where he
   first found it (another within three cables is the same); told no, he asks again only once she is within a
   cable of it. He proposes the least of 1, 2, 3, 4, 6 or 8 points, the deeper side first, that she will lie and
   that shows no shoal on her track or half a cable either side of it until two cables past the shoal.
   Setting down (2026-12-17, the coordinator's finding from ce's landing game: left hove to with no orders she
   drifted for twenty hours and took the ground unwarned, as he looked only along her heading): lying hove to
   (her way off, not while still heaving to) or under a knot through the water, and not at anchor, coming to or
   getting under way, he looks an hour along her drift over the ground (`groundVelocity` with `streamAt`, as he
   sees her go by the land), if it is a tenth of a knot or more. Shoal water on it, he warns twenty minutes
   before she would be in it (at once if nearer), again within ten minutes (level 1), one matter for each shoal
   as for shoal water ahead, and proposes `under-way` with the close-hauled heading that lies most away from
   her drift and clears, else that heading all the same: "Shall I fill and stand off?" The finding
   `setting-down`, about "pilotage", reask ONCE. ESTIMATES: the hour, the twenty and ten minutes, the tenth of
   a knot, and three knots as her speed standing off for the look along her new course.
10. **The god view's frame (agreed with T77, at-your-peril-ce, 2026-12-17):** T74 owns one per-frame field,
    `coast?: { tide: { height, rising }, stream?: { dir, kn }, underKeel?, believed? }`, and `aground?: { at,
    bottom, bilged? }` on each ShipFrame; the grid is sent once beside the snapshot channel's first message as
    `coastGrid`, never per frame. T77's `beaches` stays its own top-level field and holds no tide. T77's NB9 adds
    `coast: { tide: { height, rising } }` in this shape (only with a coast) and a line of text for the tide in the
    page's corner; CS10 extends the field and replaces that line if it draws the tide itself.
    As built (CS10, agreed with T77 again on the day): `coast.stream` is the stream at our ship (the way it sets,
    absent under a twentieth of a knot), `coast.underKeel` the true depth at her less her draught, `coast.believed`
    her `Vessel.shoals`; `ShipFrame.aground` is `{ at, bottom, lacking, bilged?: true }`, for boats as well (T77's
    boats now lie aground often and are lost when bilged, so the ring is red then). `chartErrors` (each rock not
    kept, in the world's plane, `src/inspect/coast-grid.ts`) goes in the god view's hello and a recording's header
    beside `coastGrid`. The page's `coast` layer (`tools/viz/src/coast.ts` for the words, `drawCoast` in render.ts)
    adds the stream and her keel's water under T77's tide line, which shows with either the night or the coast
    layer. The golden games on a coast change by these fields only.
11. **A ship lying level bears along her length** (mended 2026-12-17, after NB8): she was taken as bearing at
    her forefoot, the first of her three keel points to lack the most water, so on level ground the ground
    took about a quarter of what it should and she bilged only when far short of water. Now, short of water
    at both ends, she bears amidships by the mean of what the three points lack (`keelOnGround`). Her
    figures are in item 7. The golden games are unchanged, and the grounding, lightening, kedging and
    landing tests pass as before.
12. **"When is high water?" (CS7):** the master's reckoning by the establishment and the moon's age is taken
    as the true turn of the tide plus an error of up to 20 minutes either way (ESTIMATE, inside the period's
    half hour), fixed by the port, the day and the turn so that he gives the same answer each time he is asked
    and in every game. He says the times to the quarter hour, by the part of the day.
13. **The master's way among the shoals (CS8):** in `src/orders/shoal-route.ts`, not `pilot.ts` as the plan
    had it, because it reads his belief of the water (`believedDepth`, orders layer) and `pilot.ts` is the crew
    layer below it; `pilot.ts` only learned a reach leg's `from`, `turning` and `channel`. "Make for" on a coast
    is laid by A* over 50 m squares (larger on a long passage, at most 600 a side), a square shoal where any of
    five points in it, or a danger, gives less than her draught and a fathom at the tide's lowest over the next
    two hours. Going within a cable of shoal water costs up to five times as much (ESTIMATE). The squares are
    straightened into legs: a leg she can lie must keep as much room as the squares did; one in the dead angle
    (within her made-good angle of the wind) wants clear water at least 100 m either side after a 60 m margin,
    and she tacks at that channel's edge on either board (a long board to the lay line put her on the rock at
    seed 8; a check of the whole parallelogram between the lay lines broke the beat into steps she could not
    hit). A turning point is reached within 60 m or once she is past it. While she follows his way he does not
    ask about shoal water ahead. Not done here: laying the way again when the lead or a falling tide finds less
    water on it than he reckoned (he keeps the way he laid; the warnings of less water than the chart still
    come). Tests: round the test bank to a buoy at seeds 1 to 8; into the fixture bay past the east point's reef
    and anchored without touching at seeds 1 to 8. Found laying CS12 (2026-12-17): on the real bay the search ran
    out of memory on a long passage (its costs in 32-bit floats re-queued squares without end; now 64-bit, each
    square expanded once), and where no way kept a fathom under her at the tide's lowest he laid a straight line onto
    the rocks. Now he says "I can find no way there with a fathom under her keel on this tide, sir" (`NoWater`), and
    she goes on as she was.
14. **The period chart (CS9), estimates until a source is found:** in `src/coast/period-chart.ts`. The chart is
    itself a coast on the survey's origin (`Coast.chart`), so the lookups read it as they read the survey:
    `chartSays` is what the chart gives, `chartedDepth` stays the truth. Its errors are the same in every game
    (question 2, as recommended), drawn from each place by a fixed hash, never from the world's dice; a list in
    `data/coast/saint-brieuc.chart.json` chooses fates by hand (empty until CS12 chooses Erquy's rocks).
    - **The grid:** blocks of 5 by 5 survey cells (250 m), each the mean of its cells, or its shallowest
      where any of it dries at datum (what dried was seen from boats at low water and charted). Water is in
      whole fathoms rounded toward the shallow side, then a fathom deeper at one block in four and a fathom
      shallower at another one in four. So a shoal under a quarter of a kilometre across may be smoothed away.
    - **The rocks:** each of the survey's small dangers is kept, moved a cable or two in a direction of its
      own, doubled a cable or two away, marked doubtful (kept, and to be shown so on the page), or left off.
      Of rocks that dry: 60, 20, 5, 10 and 5 in the hundred. Of rocks that never dry: 30, 20, 5, 10 and 35.
      Every one of the bay's 873 dangers dries at datum, so they come out 539 kept, 161 moved, 35 doubled,
      91 doubtful and 47 left off.
    - **The sheet:** off by about half a mile (800 m west, 450 m north) and turned half a degree. This is in
      the graticule only: the master pilots by the land he sees, so the land and the rocks agree with one
      another, and only a latitude and longitude read off the sheet is wrong. The page draws it so: the
      coast and the pencil where they truly lie, the graticule's lines where the sheet prints them.
    - **The chart's coast on the page** (`src/present/chart-coast.ts`): sent once to each deck page on a
      coast (`chart-coast` on `/pov`, at connecting and at a new day or level), never the survey. The shore is
      the chart's contour at half tide and the drying edge its contour at datum, by marching squares over its
      250 m blocks, so the shore comes out square-cornered, as an old survey's might. A sounding about every
      square mile, each moved up to a third of a mile off the lattice by a fixed hash: the chart's depth in
      whole fathoms with the bottom's letter. Rocks as the fates put them: a moved rock at its new place only,
      a doubled one at both, a doubtful one marked "?", a left-off one not at all.
    - **The casts pencilled:** each cast of our own ship keeps where the master reckoned she was
      (`Cast.reckoned`, from `reckonedOf`), and the chart frame carries them (`ChartFrame.casts`) and
      widens its sheet to hold them. The page writes the newest where casts fall within 14 pixels of
      one another.
    - **What reads it:** the master's belief, his look-ahead, the man in the chains inside ten fathoms, the
      cables bent in soundings, and his way among the shoals. Physics (the anchor's scope, the ground, the
      beach) reads the truth. The look-ahead also tests each charted rock on her track, as an 8 m pinnacle
      could lie between its 25 m samples (found writing the test that he misses a rock the chart leaves off).
    - **The golden games:** raid and raid-night changed (the man in the chains a minute earlier, by the
      chart's ten-fathom line); the rest are unchanged.

15. **The land in the captain's view (CS11), question 6 taken as recommended, "yes, simply":** the deck page is sent
    the land once (`src/present/land.ts`, message `land` on `/pov`), in a plane of its own with no place on the
    earth, as the captain's frame carries none: blocks of 200 m, each its highest point (so no headland or rock is
    lost to the blocks), heights in decimetres above datum, and the rocks within a metre of datum apart, each from
    the sheet's corner. Each captain's frame carries `land: { dx, dy, tide }`, the sheet's corner from her and the
    tide's height where she is, blended between frames like the things' offsets. The page (`tools/deck/src/land.ts`,
    `land3d.ts`) stands a vertex at each block's middle at its height above the water, the earth's curve taken off
    as the sea's is, and holds land under the sea four metres down, under the surface; it works the heights again
    when she has run 60 m or the tide has moved 5 cm. Colours by height above datum: sand below 8 m (the foreshore
    of a bay with a twelve-metre range), green from 12 m, darker towards 60 m. A rock shows above the water when its
    top is above the tide, and the sea breaks over it within a metre. Not done: the sea paler over sand in shallow
    water, finer blocks near her, and buildings for leading marks (CS12 places those it needs). On the raid the
    nearest high land is about four miles off and the day's seeing four: the picture test sets her two kilometres
    off it.
16. **The pilotage trial (CS12), questions 1, 3, 5 and 8 taken as recommended, the figures ESTIMATES** (built
    2026-12-18; `npm start pilotage`):
    - **Where and when:** Erquy (question 1), on 7 May 1796, a spring tide. The game opens at eight in the
      morning, about two hours after high water (about 12 m above datum); low water is about a quarter past twelve
      at about 1 m. HMS *Albatross*, the brig-sloop, under topsails, starts seven kilometres north of the post on the
      Cap d'Erquy, with a north-westerly of 12 knots and her cables bent. The rocky plateau north of the cape lies
      between her and the berth: covered at the start, drying as the tide falls. The trial is in the menu, not on the
      working-up board, which is off Plymouth.
    - **Who knows the coast (question 3):** the master knows only the chart; no pilot is shipped in the trial.
    - **The written orders:** from Philippe d'Auvergne, Prince de Bouillon, commanding at Jersey (as in mission 2's
      opening scenes), not the Port Admiral at Plymouth, and with no trial number.
    - **The berth:** a named place in the orders ("Erquy roads", also "the roads", "the berth", "the anchorage"),
      450 m west and 1000 m south of the cape's post, not a buoy: there were none. It is named in an order out of sight
      as working up's rendezvous is ("make for Erquy roads"), and the master lays his way to it among the shoals
      (CS8). The god view's label names it.
    - **Judging (the exercise kind `pilotage`, `judgePilotage` in `src/exercise/exercise.ts`):** the clock runs from
      the start; she finishes when she is brought up to an anchor within two cables of the berth. Each grounding is a
      penalty as a touched mark is (15 minutes), and the time aground counts as it passes (question 5). Bilged, the
      trial is lost. As she is brought up, the umpire works out the least water over the circle she may swing in at
      the next low water (`swingRoom`, T75); less than her draught is one more penalty, "low water".
    - **Par:** the master's own run by the normal way: plain sail, "make for Erquy roads", and "come to" when he hands
      back the helm off the berth. He goes round the plateau's east side: about 51 minutes at seed 1.
    - **The smart way** (`SMART_WAYS.pilotage`, proved at seeds 1 to 3 in `test/exercise/ways.test.ts`): across the
      plateau near its eastern side while the tide is still high, where the old chart rounds it to drying and the
      truth has two fathoms and more, then round the cape's west point close: about 44 minutes, no touch, 4.6 m
      under her at low water where she lies. The straight line across grounds. The master will not take it, because
      he plans by the chart at the lowest tide over the next two hours.
    - **No rock's chart fate is chosen by hand:** the plateau's error is the chart's rounding to the shallow side,
      which every grid does (Decided here 14). The 46 dangers charted near the cape are islets that never cover.
    - **Leading marks (question 8):** not in this step; the trial is played by the chart, the lead and the eye.
17. **The fixture bay gives the lead something to find along the shore** (J6's agent UAT of mission 2, 2026-12-18; the
    coordinator's choice, agreed with ce: keep the landing's coast and give it what a period chart gave a master,
    rather than move the cove to the real bay). Its depths still run parallel to the shore, so the side is told by:
    - the bottom, a different letter on each side at each distance off (`seaBottom` in `src/coast/fixture-bay.ts`):
      west of the west point shell inshore and sand in the offing; the cove's line sand inshore and mud in the
      offing (the anchorage keeps its mud); east of the east point gravel inshore and rocky ground in the offing;
      inshore is within 1500 m of the shore; gravel off the points' ends as before;
    - a rocky ledge running half a mile north from the west point's reef, two fathoms over it at low water
      (`LEDGE`), a sharp mark for the lead;
    - a rock 300 m off the cliffs east of the east point, drying six metres, so it shows from half tide down
      (`EAST_ROCK`), in the chart's dangers. Set there, out of the approaches: 300 m off the east point it narrowed
      the open water, and the master's route into the cove beat up a 140 m channel for 2.2 km instead of 1.6.

    `test/cli/lead-fix.test.ts`: a run of five casts a cable apart, standing in, agrees with COVE_CHART's printed
    soundings (within two fathoms, the old survey's error, and by the letter) on its own side of the cove only, at
    the landing and the pickup. On the old bay the casts west of the west point agreed with the cove's too.

## The bottom on the chart (CB, the user's direction 2026-12-18)

Its plan follows; its builds are marked as they land.

The user, at the 18:00 interview of 2026-12-18 (tickets.md T95), in their words: "The chart should have data on
the sea floor (as was common at the time): 'pale sand 3 cables from shore at a depth of N, rocky sand with shells
beyond that to 1 mile and depth of N', and rocks and seaweed beyond', or whatever is period/accurate for this area."
It settles question 3 below (the "unknown" bottom).

**What it is for.** On the landing, the captain finds the cove at night by his dead reckoning, the lead, and the
bottom the arming brings up, matched against the chart. The master gives only an estimate of where she is. So the
chart must say, at each sounding, both the depth and the bottom, as the charts of the time did, and the lead must
bring up the same kinds.

### What is there now

- The coast's true bottom, a kind per 50 m cell (`BOTTOMS`: mud, sand, shell, gravel, rock, unknown), built by
  `scripts/coast/build.ts` from SHOM's natures de fond at 1:50 000 and Ifremer's map of Paimpol to Saint-Malo
  (Augris 2006). Of the sea in the grid, 47% is "unknown": neither survey covers it. The game reads unknown as sand.
- The build folds the surveys' finer classes into those six: SHOM's fine sand (NFSF) is "sand", its coarse sand
  (NFSG) and stones (NFC, cailloutis) are "gravel".
- The period chart (`periodChart`, CS9) has its own bottom, which may name it wrongly; the master reads it.
- The lead's arming names the true bottom ("Sand and shell on the arming, sir").
- The chart's coast (`chartCoast`, CS9) already prints soundings about a mile apart, in whole fathoms, each with the
  bottom's letter (s, m, sh, g, r), and the deck's chart page draws them in ink. The casts carry the arming's letter
  too (ce, T93, `ChartFrame.casts[].bottom`).

### The sources

- **What the period wrote.** Faden's *Le Petit Neptune Français* (1793; 3rd edition 1805, revised by Dessiou), the
  English pilot of the French coast that a commander of 1796 would carry, gives depths and "the quality of the
  bottoms" in words: "brown sand", "grey sand", "gravel", "bits of shells". To be read in the digitised copy
  (HathiTrust 007702213; Google Books 6C8BAAAAQAAJ) for its Saint-Brieuc and Saint-Malo sheets: what it says of this
  bay's bottom, and how it abbreviates at a sounding.
- **The order of a mixed bottom:** the main constituent first ("fine sand with shells"), as charts still write it
  (Admiralty Chart 5011); the abbreviations the game prints follow that order.
- **The truth where the surveys are silent:** the bay of Saint-Brieuc is known for its fine sands and its scallop
  grounds (sand and shell), its rocky plateaux and the weed on them. The hand-drawn areas are ESTIMATES from the
  period sources and the depths: a rule by depth and the distance from rock, written where it is used.

### Decisions to take as recommended (the user away)

1. **The kinds grow by four, appended so the grid's bytes keep their meaning:** "fine sand", "coarse sand",
   "stones" and "weed". The build maps SHOM's NFSF to fine sand, NFSG to coarse sand, NFC to stones; rock in
   less than 10 m at datum near the shore is weed over rock (the arming comes up clean; the lead "comes up with weed
   on it"). "sand" stays plain sand.
2. **The notation:** lower case, the main kind first, joined by a full stop: s, fs, crs, sh, m, oz, g, st, r, wd
   ("fs.sh": fine sand and shells). A colour from Faden's words where the source gives one ("gy.s", grey sand), as
   the user's "pale sand". The kind codes are agreed with ce (2026-12-18); the colours are added only if Faden
   gives them for this bay.
3. **The unknown drawn by hand:** a rule, not a painting: beyond the surveys, by depth and by distance from charted
   rock (fine sand in the bay's shallows, sand and shell over the scallop grounds, coarse sand and gravel in the
   deeper channels and near the plateaux, rock and weed on them), each threshold an ESTIMATE written in the build.
   The game no longer has "unknown" anywhere in the bay.
4. **The chart's soundings** (`ChartSpec.soundings: { every, closer? }`, agreed with ce): the chart's own spacing
   in metres, and closer in the areas named (a cove, an anchorage), where a surveyor sounded thickly. They are
   `chartCoast`'s soundings, not a new field of the chart frame: the chart's coast is sent once and holds the print.
   The letters are one table, `BOTTOM_LETTERS` in `src/coast/coast.ts`, for the soundings and the casts alike.
5. **The arming:** the new kinds have their words ("Fine sand on the arming, sir", "Coarse sand and stones", "The
   lead comes up with weed on it, sir"). Each cast keeps its bottom (`Cast.bottom`), and the frame's casts carry its
   code, pencilled "9 fs" (ce).

### Work breakdown (test-first)

- **CB0:** the research: Faden's sheets for the bay, read; the notation fixed; the note in
  `docs/references/` (the bottom and its words).
  Read 2026-12-18 from the scan the user downloaded (the research note, section 3, has it by page): plate 7 prints
  almost no soundings in the middle of the bay, and no bottom letter at any; the directions give this bay one sentence
  and no bottom; the nearest bottom in words is the Fresnaye's "coarse gravel". So no colours are printed, and the
  notation stands as decision 2 has it, from the period's general practice and Admiralty Chart 5011's order. Faden's
  soundings are in French fathoms of about 1.62 m (his Advertisement): the game's chart is in English fathoms, a
  question for the user below (T103).
- **CB1:** the kinds: `BOTTOMS` appended; the build's finer mapping and its rule for the unknown; the grid rebuilt;
  the arming's words; `Cast.bottom`. Golden will move where a cast names a bottom.
- **CB1, step A** (built 2026-12-18): "fine sand", "coarse sand", "stones" and "weed" appended to `BOTTOMS`, with
  their letters (fs, crs, st, wd), the arming's words, an anchor's hold and bite and a grounded hull's friction
  (ESTIMATES: fine sand as sand, coarse sand a little less, stones under gravel, weed next to rock). Weed is weed over
  rock: `rocky(b)` in `src/coast/coast.ts` is rock or weed, and the holing, bilging, cable chafe and advice read it.
  No grid holds the new kinds yet: step B, the build's remapping and the rule for the unknown, rebuilds the bay.
- **CB1, step B** (built 2026-12-18): the build (`scripts/coast/build.ts`) keeps SHOM's fine sand (NFSF), coarse sand
  (NFSG) and stones (NFC), and Ifremer's "sable fin", "sable grossier" and "cailloutis"; rock covered at low water
  in less than 10 m is weed over rock (`WEED_DEPTH`); the unknown below the highest tide is filled by
  `UNKNOWN_RULE` (ESTIMATES): coarse sand within 300 m of rock, fine sand under 10 m, sand and shell to 25 m, coarse
  sand deeper. The sea of the grid, by kind: coarse sand 43% (most of it the deep offing, filled by the rule), gravel
  18%, sand 15%, fine sand 10%, shell 5%, rock 5%, weed 2%, stones 2%, mud 1%. A beach is any grain of sand, shell,
  gravel or stones that dries (`BEACH_KINDS`, `src/coast/beach.ts`).
- **CB2:** `ChartSpec.soundings` (`src/coast/period-chart.ts`), read by `chartCoast`; `BOTTOM_LETTERS`. Built
  2026-12-18.
- **CB3:** the deck's chart page prints the casts' letters ("9 s"), and a cast with no bottom as a bare dot, its
  words only on the first after one with bottom (ce's finding, 2026-12-18); mixed bottoms ("fs.sh"). Built
  2026-12-18: the casts by ce's finding; the mixed bottoms by `Coast.also`, the period chart's second kind where it
  covers a quarter of a block (`bottomsAt`, `bottomNotation`, `chartBottoms` in `src/coast/coast.ts`), printed on the
  soundings and said by the master ("Fine sand and shell, by the chart, sir", `chartWords`).
- **CB4:** the god view's coast layer: the chart's notation, and the truth beside it where the chart is wrong. Built
  2026-12-18: each printed sounding whose true bottom is none of the kinds the chart writes there is sent once with
  the god view's hello (`bottomErrors` in `src/inspect/coast-grid.ts`, from the chart's own `soundingPoints`) and
  drawn close in (over about 15 px a cable) as "chart: g, truly s". The period chart takes each block's bottom from
  the survey, so there are few: 12 on the raid's sheet of the bay, where a sounding falls on a cell unlike its block.
- **CB5:** the help (`lead`, `chart`) and the player guide (`lead.md`, `chart.md`): reading the bottom. Built
  2026-12-18: `lead.md` gives the letters and the mixed bottoms ("fs.sh"), `chart.md` the casts pencilled with their
  letter and matched against the chart's, and `help lead` the letters in brief.

## T103: the old chart misleads more, and learns from the captain's casts (the user, 2026-12-18)

The user: "Old chart misleads more. The old chart gets updated from casts that the ship makes if the ship's location
is known (during the day, near a coast, a ship's position is effectively perfect - at night, nonexistent)." Ticket
T103 in `tickets.md`; built 2026-12-18 in the `chart-learns` worktree (session 21).

### As built

1. **The bottoms from fewer casts** (`ChartSpec.armed`, `src/coast/period-chart.ts`): the surveyor armed his lead at
   far fewer casts than he sounded. In each square of `armed` metres a side one block, at a place of its own (a fixed
   draw, the same every game) and in water, is an armed cast; every block in water takes the main and second kind of
   the nearest. Ground that dries keeps its own bottom, seen at low water. The bay of Saint-Brieuc is armed every two
   miles (3704 m, `data/coast/saint-brieuc.chart.json`): about one printed letter in four is wrong (122 of 487
   soundings, from 12). The cove's invented bay (`COVE_CHART`) keeps every block's own bottom: J6's fix by the lead
   along its shore (`test/cli/lead-fix.test.ts`) needs its bottoms to tell one side of the cove from the other, and an
   armed survey there (tried at 1500 m, 45 of 172 letters wrong) made the two sides agree.
   Faden's plate 7 prints no bottom at any sounding in this bay (the research note, section 3), so a chart that names
   a bottom at all is already guessing between few casts. The depths are as they were.
2. **The captain's casts written on the chart** (`src/orders/chart-notes.ts`, `ChartNote` in `src/coast/coast.ts`):
   each cast of the hand or deep-sea lead, while the land is in sight (`landInSight`) and the master's doubt
   (`doubtOf`) is under two cables, is written where
   he reckoned it, in the coast's own plane, the depth brought to low water by the tide and the bottom the arming
   brought up; no bottom is written as at least the line's depth. One note stands within 50 m (`NOTE_APART`), the
   first. `chartSays`, `chartBottom` and `chartBottoms` read the nearest note within 100 m (`NOTE_RADIUS`) before the
   old survey, so the master believes the captain's soundings; a rock the chart marks there still stands. Notes do not
   move when the reckoning is later put right. Golden is unchanged by this part.
3. **On the chart page** (`ChartFrame.notes`, `drawNotes` in `tools/deck/src/chart-view.ts`): upright figures in
   iron-gall brown, apart from the engraver's black italic, in whole fathoms with the bottom's letters; no bottom at a
   depth is the figure with a bar over it. A printed sounding within 100 m of one is struck through
   (`struckSoundings`). Where they crowd, the shoalest is written first (`notesWritten`). A cast written in ink is no
   longer pencilled (`Cast.noted`).
4. **Kept through the mission and the career** (`Career.charts`, by the coast's name; `withChartNotes` in
   `src/exercise/career.ts`): a level from the career takes its coast's notes into the game's header
   (`CommandLogHeader.chartNotes`), so it plays again the same; the end of a night or a day of mission 2 writes back
   the notes it ended with, by `npm start` (`keepService`) and the play harness (`play-career.ts`). The landing and
   the pickup share the cove; the raid and the anchorage the bay.

### Decided here (each an ESTIMATE, sent to the coordinator)

1. **Two cables of doubt** for a cast to be written (the ticket's "a cable or two"). With a fix by cross bearings
   allowing a cable, about a quarter of an hour of each glass under way at five knots qualifies. ce's fixes by day on
   the bay's charted points, each quarter hour (landed 2026-12-18), make it most of the day wherever two points are
   made out. Measured with the lead kept going for two hours at seed 1, hove to where each level opens: the raid by
   night writes none (it opens with his doubt from daylight); the raid by day 10 of 134, as before, for in its haze
   only Cap d'Erquy, at 3.8 miles, is made out at all until she closes the land; the anchorage 25 of 82.
2. **100 m** for the water a note stands for, and **50 m** between notes: about half a chart block, and half of that.
3. **The first note at a spot stands;** a later cast there is pencilled only.
4. **Armed every two miles** in the bay: a quarter of the printed letters wrong, from Faden's silence on the bay's
   bottom. The cove is not armed (item 1 of As built: J6's fix by the lead).
5. **No bottom drawn with a bar over the figure:** the convention of modern charts (Admiralty Chart 5011); the period's
   own mark for it is not in our sources.
6. **The night levels** are left to the reckoning: ce makes a level begun in the dark begin with a real doubt (the last
   fix at the last of daylight).
7. **The land in sight as well as a small doubt.** Out of sight of the land his doubt may be small while a stream he
   cannot see sets her: in T100's lee shore in thick weather (`test/coast/lee-shore.test.ts`), the casts written at his
   reckoned place agreed with the next cast, and hid the set that the lead should have shown him. The user's own
   words were "near a coast"; written only with the land in sight, his notes are where she truly was within his doubt.

### The user's answers (2026-12-18, by the coordinator)

1. **English fathoms stay.** The old chart is in English fathoms. French fathoms appear only in the quoted
   directions (Faden's own words, T104), which the master converts.
2. **After the UAT of mission 2: the chart's places wrong by different amounts across the sheet.** Faden's own errors
   where they are known (Cassini's Saint-Brieuc some 3 km east and half a mile north of its place, his Cap Fréhel
   about right: `docs/references/faden-extracts.md`, item 2), and a smooth distortion between them, in place of the
   one shift of the whole sheet (`SheetError`).
3. **After the UAT of mission 2: fewer soundings in the bay's middle,** as on Faden's plate 7: thin between Binic,
   Erquy and the Léjon, thick off Bréhat, Saint-Quay and Erquy (`ChartSpec.soundings`). What is printed only; what the
   master believes is unchanged.

## Questions for the user (for the interview)

Each has a recommended answer.

1. **Where is the pilotage trial?**
   - Erquy on a falling tide: the raid of March 1796 went in there, with a narrow, intricate
     entrance among rocks.
   - The roads of Saint-Quay among its rocks.
   - The passages of Bréhat, with the strongest streams.

   *Recommended: Erquy.* It is documented and short, and it becomes the raid's harbour in phase 3.
2. **Are the chart's errors the same in every game?**
   - The same: a player learns the bay as a captain learned his chart's faults.
   - Drawn anew from the game's seed, within the same kinds.

   *Recommended: the same,* chosen by hand, so the master's warnings and the lead have something
   real to find.
3. **Who knows this coast?**
   - Nobody: the chart and the lead only.
   - The master a little: the main rocks, from the Jersey trade.
   - A Jersey pilot can be shipped (d'Auvergne's people knew this coast), and with him the truth is
     known along the channels.

   *Recommended: the master knows only the chart. For mission 2 a pilot may be shipped, and the
   trial can be played with and without him.*
4. **The tide on real dates of 1796, or a simpler curve?** *Recommended: real dates,* fitted from open
   observations, since the moon and the tide matter to the landings in phase 2.
5. **How hard is the sea floor on her?**
   - Touching sand costs nothing.
   - Held fast on a falling tide costs hours and the trial's time.
   - Wrecked only on rock with a sea running.

   *Recommended as written.* Should a grounding in the trial fail it, or only cost time?
   *Recommended: it costs time; bilged fails it.*
6. **Is the land drawn in the captain's view in phase 1?** *Recommended: yes, simply* (a coarse mesh,
   the shore at the tide's height), since pilotage by eye and leading marks need it.
7. **Does the leadsman go to the chains by himself?**
   - Only by order.
   - The master puts him there in pilot water and says so.

   *Recommended: the master does,* and the captain may order it at any time.
8. **Leading marks:** marks of 1796 (church towers, mills, headlands in transit), placed by hand from
   the period's maps, for the trial and the master's pilotage? *Recommended: yes, a few,* each with
   its source or marked as inferred.
9. **How much of the bay is built first?** The grid over the whole bay is cheap. Cleaning the modern
   works by hand is not. *Recommended: the whole grid, the works removed first around the trial's
   harbour, the rest before phase 4.*
10. **The downloads:** some SHOM and IGN downloads may need a free account. If one does, may the
    session ask the user to make it, or should the user fetch those files by hand into the gitignored
    folder? *Recommended: the user fetches them once by hand, by the script's instructions.* No
    credentials ever enter the repository.
