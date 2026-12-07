# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**At Your Peril** is an age-of-sail naval simulator, loosely themed on the Royal Navy of the
Napoleonic Wars as depicted in Patrick O'Brian's Aubrey–Maturin novels. The player commands a
King's ship under Admiralty commission and orders.

The name comes from the closing formula of an Admiralty commission: *"...hereof nor you nor any
of you may fail as you will answer the contrary at your peril."*

**Status:** milestone 1 (a ship that sails) is built: one Apollo-class frigate, a coded crew,
orders, time compression with optional auto-pause, and a text REPL. A browser dev visualizer
(the "god view", `docs/design/dev-visualizer.md`) shows the truth for UAT. Orders are
understood by the command system's layered parser (`docs/design/command-system.md`): an
offline lexicon, then Jev and Claude when the player has keys.
Milestone 1.5, sea trials (`docs/design/milestone-1.5-sea-trials.md`), is under way: Part A,
buoy courses with collisions, judging, penalties and par, is built, and so are officers who
notice: the master's judgement of sail and his warnings of danger on the course, and the first
lieutenant's watch on the trial's objectives. Next is working up (`docs/design/working-up.md`):
all the trials as stations on one board, saved progress, grades and the Port Admiral's letters,
a hoy to board and the ship's cutter sent ahead with flag signals (all built); then gunnery (Part
D); after that, two ships and the gun (`roadmap.md`). The
stack is TypeScript, Vitest, and later the Anthropic TypeScript SDK (LLM game master) and the
TypeSafe SDK (Jev decision model).

### Start here (new machine or new session)

All plans and references live in the repo. There is no outside context. Read in this order:

1. `docs/design/decisions.md`: what has been decided and why (newest first)
2. `docs/design/game-concept.md`: the game design
3. `docs/design/engine-plan.md`: engine architecture and build phases
4. `docs/design/officer-agents.md`: officer and crew agents, the decision stack, fog of war
5. `docs/design/roadmap.md`: **what to build next and in what order** (milestones 2 to 6)
   and, after milestone 6, the first-person view (`first-person-view.md`), the captain's
   chart (`captains-chart.md`) and the ship's company in full (`ships-company.md`: skills,
   rapport, named hands, cutting out and scenes), whose requirements on the engine apply earlier
6. `docs/design/working-up.md`: **what is being built now**: the training board, saved
   progress, letters, the hulk and the boat ahead, with its work breakdown (W, B, C, G steps).
   `docs/design/milestone-1.5-sea-trials.md` is the sea trials plan it reorganises (Part A built)
7. `docs/design/milestone-1-a-ship-that-sails.md`: the milestone 1 plan (built), the model for
   how a milestone plan is written
8. `docs/design/dev-visualizer.md`: the god view (built) and how to use it for UAT
9. `docs/design/officers-who-notice.md`: officers who notice stale sail and speak up (built)
10. `docs/design/first-lieutenant.md`: officers notice threats to the course and the objectives
   (built; the master speaks of dangers on the course, the first lieutenant of the captain's
   aims; a coded rule decides when a matter is raised again)
11. `docs/player/`: the player guide (how to play, every command and rule as the player meets
   them), linked from the main README; the in-game help says the same in `src/cli/help.ts`
12. `docs/references/`: methodology sources, Jev research, sailing-model research, the naval
   glossary and sources

Record new decisions in `docs/design/decisions.md` as they are made.

### Picking up the work (handoff, 2026-12-04)

- **Done and pushed:** milestone 1, the dev visualizer (V0 to V5), and sea trials Part A
  (S0 to S9: six buoy trials, `npm start windward-leeward` and the like), studding sails, and
  officers who notice N0 to N5 (`officers-who-notice.md`: the master's judgement of sail from
  a generated table, findings with grace clocks, inquiries the captain answers, the officers
  panel, and "make all sail she can carry" as a standing order). The first lieutenant, L0 to L4
  (`first-lieutenant.md`): his own reckoning on guessed gusts, the trial's objectives and an
  estimated finish, danger warnings minutes ahead and the officer of the watch's cry, the wrong
  hand, finishing early, overstanding, making no ground, losing the station, and the time
  allowed; the god view's reckoning layer and objectives; the demo in
  `test/cli/lieutenant-demo.test.ts`. L5 offline: `src/cli/lieutenant-corpus.ts` and 171
  situations in `test/fixtures/lieutenant/`. The suite is green.
- **Done 2026-12-04 (second session):** normal and aggressive auto-pause; Jev on the first
  lieutenant's corpus (`./scripts/test.sh live` includes it; the user approved paid Jev runs as
  part of the suite) and the fixes it found; Jev and Claude taught "make all sail she can carry"
  and re-recorded; research notes `docs/references/first-lieutenant-duties.md` and
  `docs/references/period-language.md`.
- **Done 2026-12-04 (after the user's review):** the re-raise rule (`REASK`: cooldowns by nature
  of threat, doubling with each no, escalation by level, a memory per matter that outlives course
  changes); the master speaks of dangers on the course; the officers' lines in the period's words
  the user chose (`docs/review/wording-and-roles.txt`, applied); the corpus regenerated (73
  situations, rules and Jev agree on all) and Jev re-asked.
- **Done 2026-12-04 (third session):** the estimate of the finish made smooth (no more jumps
  while hove to); the captain's reply read beyond yes and no (noted, silence about a matter,
  silence about a kind until "speak freely"), exact phrases offline and Jev for his own words
  (`src/command/replies.ts`, fixture `test/command/fixtures/replies.json`, in the live run); the
  parse journal (`src/cli/journal.ts`): `npm start` writes every typed line to `journal/`, and
  `npx tsx src/cli/journal.ts` reports what was not understood, questions asked back, answers to
  officers, quick belays and candidates for the lexicon. Corpus regenerated: 78 situations, rules
  and Jev agree on all. Then the help system: `help` and `help <topic>` in the game
  (`src/cli/help.ts`, twelve topics) and the player guide in `docs/player/`, linked from the
  README.
- **Done 2026-12-05:** relative orders (`src/ship/plans.ts`, the class's `sailLadder`): "shorten
  sail", "make more sail", "take another reef", "shake out a reef", resolved to a plan when
  compiled; turns in bare degrees ("port 15", "fall off the wind 10") read offline.
- **Done 2026-12-05 (W4):** the day's end in working up. "That will do for today", or arriving at
  the rendezvous under orders (it can be named out of sight; "stand in for the anchorage"), ends
  the day; the Port Admiral's letter, and the Admiralty's when every exercise is done
  (`src/exercise/letters.ts`), saved with the progress; `letters`; the first lieutenant's "every
  exercise performed" and "the next station" (`BOARD_KINDS`, rules outside the corpus); the
  board's exercises as `admiralty` objectives; then "tomorrow" (the next day in the same game)
  or "save and quit". Acceptance test `test/cli/working-up.test.ts`.
- **Done 2026-12-05 (the hoy, replacing the hulk at the user's proposal):** `docs/design/the-hoy.md`
  H1 to H5. `npm start hoy`: she slips her buoy as the ship crosses the start line and stands away
  at four knots, 80 to 150 degrees off the wind. "shiver/fill/back the main topsail"; "lay her
  aboard" (the master, `src/crew/alongside.ts`: chases for her quarter, ranges up on her lee side,
  matches her speed by spilling sails; par is his run); "grapple her", "boarders away", "cast
  off" (`src/orders/grapnels.ts`). Demo `test/cli/hoy-demo.test.ts`. `the-hulk.md` is superseded.
  H6 (the user's decisions, 2026-12-05): the hoy keeps her angle to the wind as it shifts, and
  working up comes in parts (`src/exercise/parts.ts`). Part 1 is the five sailing trials; part 2,
  the user's "day 2 of the shake-down", is the hoy, with gunnery and more to join it. Each day's
  board holds the first part with anything wanting; the Admiralty writes when every part is done.
  `npm start working-up -- --station hoy` lays part 2. Research: `docs/references/boarding-in-action.md`.
- **Done 2026-12-05 (working the sails, R1 to R7):** `docs/design/working-the-sails.md`, R1
  to R7, research `docs/references/sail-handling.md`, full period texts in
  `docs/references/sources/`. R1 built: a new sail order keeps the work in hand. R2 built: a
  sail's `stage` (furled, gear, set, flying) and `split` replace `set` (`isSet()` in
  `src/ship/ship.ts`); canvas in its gear, let fly or split gives drag only; heaving to leaves the
  courses in their gear; `sails` lists canvas out; the god view colours sails by stage. R3 built:
  each sail job is deck and aloft steps (`workInHand()`); every taking-in begins with a 15 s
  spill; deck jobs all go at once, the topmen one sail per mast; `status` names the work; par
  re-measured (decisions.md). R4 built: canvas that splits (`src/sailing/canvas.ts`): flogging
  canvas above its limit, drawing canvas past its spar's rating (usually before the spar), a
  `SailSplit` event that stops the game and goes in the letter, the god view's Canvas panel.
  R5 built: orders for named sails (`src/ship/groups.ts`: one sail or a kind on every mast):
  "clew up the topgallants", "haul up the courses", "furl the royals", "set the courses", "let fly
  the topgallant sheets", "reef the fore topsail" (the order `handle-sail`, a sail target built
  from the plan in hand); "spill the sails" and "fill the sails" (deck orders); "spill the sails
  and set topsails" reads as the plan; Jev's `handle_sail` verb, re-recorded live. R6 built: the
  master warns of canvas shivering or in its gear in a wind that will split it, now or at the top
  of the force (`shaking-canvas`, `flogging-in-gear`; yes fills, through the new order `fill`, or
  furls). R7 built: `npm start sail-drill` and its demo `test/cli/sail-drill.test.ts`; playing
  it fixed a false "taken aback" while sail comes in, raised the in-gear limit to 17 knots over
  let fly, and let the master warn of flogging canvas while the hands are busy. Working the sails
  is done; replacing a split sail is postponed (`roadmap.md`).
- **Done 2026-12-06 (keeping station, K0 to K8):** `docs/design/keeping-station.md`, K0 to K8,
  research `docs/references/station-keeping.md`. Match a vessel's speed, keep station on her,
  close on her or separate from her at a rate and to a distance. K1 built: shivering a square
  sail takes the time to brace its yard to the wind (`liftBrace`); the hoy's par rose (decisions).
  K2 built: `trackedVessel()` (`src/orders/tracked.ts`) and the master's estimate of her
  (`src/crew/estimate.ts`). K3 built: the speed keeper (`src/crew/speed-keeper.ts`). K4 built:
  the station task (`src/crew/station.ts`, `crew.station`); laying aboard uses the keeper.
  K5 built: the order `keep-station` (orders, compile, reports, `meantVessels`). K6 built: the
  words, offline (`readStationWords` in `src/command/slots.ts`, lexicon frames) and Jev's
  `keep_station` and `lay_aboard`, Claude's kinds, re-recorded live. K7 built: `ShipFrame.station`
  and the viz layer. K8 built: `test/cli/station-demo.test.ts`, help topic `station`,
  `docs/player/station-keeping.md`. Waiting on the user: the four defaults at the end of
  `keeping-station.md` (close with no rate or distance, separate with no distance, conned vs
  match, make for a vessel = close).
- **Done 2026-12-06 (which vessel):** when the vessel meant is not plain ("her" with several in
  sight, or a vessel named that none in sight answers to), the master names those in sight:
  "Which vessel, sir, the hoy or the cutter?" (`whichVessel` in `src/command/context.ts`; offline,
  Jev and Claude).
- **Done 2026-12-06 (quarters, Q1 to Q5):** `docs/design/quarters.md`, after the user found
  the officers interrupting a chase of the hoy by hand. The forecasts measure a vessel under way
  where she will be (`reckoning.ts`). "Beat to quarters" / "clear for action" and "beat the
  retreat" (`src/orders/quarters.ts`, deck orders and the `quarters` OrderSpec): ten minutes to
  clear for action, and boarders away waits for it. At quarters the vessel engaged is meant to be
  close (`meantVessels(world)` in `world.ts`, the one list of vessels meant to be close): the
  master warns of her only for a hard blow (`coming-up-hard`, proposing `shiver`), every other
  matter is raised once unless worse, and more sail she could carry not at all. The first
  lieutenant asks to beat to quarters and to beat the retreat (`QUARTERS_KINDS`). Demo
  `test/cli/quarters-demo.test.ts`.
- **Done 2026-12-06 (the level menu, the user's proposal):** `docs/design/level-menu.md`.
  `npm run game` (or `npm start` with no level) shows every level, numbered, with trials marked
  `[x]` once accomplished (best grade and time) and working up once the Admiralty has written;
  `npm run game <level>` starts one at once; quit in a level brings the menu back. The levels and
  the menu's words are `src/cli/levels.ts` (`LEVELS` from `SCENARIOS`, which gained `title` and
  `kind`); a level is started by `startLevel` in `src/cli/game.ts`; trials played alone are
  recorded in `saves/<name>.levels.json` (`levelStore`, `keepLevelRecord`, `readMenu` in
  `saves.ts`). A trial accomplished on the board counts in the menu; a trial played alone never
  changes the board (the user's decision). The viz server follows each level (`use(session)`).
  Acceptance test `test/cli/game.test.ts`.
- **Done 2026-12-06 (the frigate's sheets to leeward, after a false "taken aback" in the hoy):**
  `leeSheets` on the Apollo (decisions.md): her jib, staysails and spanker stay to leeward
  instead of being hauled across on the quarter; about half a knot more there. Sail table and
  the first lieutenant's corpus regenerated (74 situations, Jev agrees on all). Laying her aboard,
  the master now lets fly the headsails' sheets after the topsails and spanker
  (`SPILL_LEE`/`SPILL_WEATHER` in `src/crew/alongside.ts`).
- **Done 2026-12-06 (out of irons, I1 to I5):** `docs/design/out-of-irons.md`, approved with every
  recommendation plus the user's own: the master notices a tack she will not stay through. In
  `src/crew/manoeuvres.ts`: Dana's pay-off (the after yards squared), "fill away" on the old tack,
  one more try at the tack if he judges she will stay, box-hauling after two minutes without
  progress (`box-haul`), and `chanceOfStaying` (five simulated tacks on their own random streams).
  In `src/orders/officers.ts`: `questionOrders` (the master asks to wear instead when the captain
  orders a tack she will not stay through; `Inquiry.orders`, `answerQuestion`, the tack's
  `regardless`), and `in-irons`, his remark ten minutes after she missed stays. The milestone 1
  demo plays it, and its `todo` is gone. At the user's decision the master judges his own tacks
  on a route as well (`goAbout`, called from `pilot.ts`): he wears where he thinks she will not
  stay, and says so (`WearsInstead`). Par is his run, so it never holds a missed tack.
- **Approved 2026-12-06 as amended and being built (alongside by hand, A0 to A11):**
  `docs/design/alongside-by-hand.md`, from replays of the user's four hoy journals; its "As built"
  section says how each step came out. The user's decisions are in it and in `decisions.md`.
  **Built:** A5, "match course with the hoy" (`src/crew/match-course.ts`, `CrewState.herCourse`;
  the helm order `match-course`; "match course and speed with the hoy" is that with `keep-station`
  in mode match; read by the lexicon only). A0, the journal replay (`src/cli/journal-replay.ts`).
  A8, fewer stops alongside a vessel meant to be close (`meantTouches` and `world.rubs` in
  `src/orders/world.ts`: a gentle or firm touch is told once and runs on). A6, grapnels sent only
  with her abreast, thrown again silently, and given up with the reason (`GrapnelsGivenUp`); and
  the belay manager (`src/orders/belay.ts`, `src/cli/belay.ts`: "belay" stops the one thing in
  hand and names it, asks "Belay which, sir?" when there are several, and takes a thing named
  outright). A2, the master's words laying aboard (`alongsideStage` in `src/crew/alongside.ts`,
  the crew event `AlongsidePhase`; `layAboardPlan` and `alongsideWords` in `src/present/view.ts`;
  an order that ends his work on a vessel says "I leave off ...", from `vesselWork` in
  `src/orders/belay.ts`; a sail worked by hand ends a station). A1, match speed by his sail table
  (`KeepLimits.plans` from `planSpeeds` in `src/orders/judgement.ts`; `firstChoice` in
  `src/crew/speed-keeper.ts`; whole sails before reefs; `STATION_LADDER` has seven rungs; the
  routine report `SailForSpeed`). A10, a speed relative to hers ("give us a knot on the hoy":
  `gainKn` on `keep-station` in mode match) and a speed of our own ("make four knots": the sail
  order `keep-speed`, `crew.speed`), read offline by `readGain` and `readOwnSpeed` in
  `src/command/slots.ts`; Jev and the model learn them in A7's re-record. The new lines wait for
  the user's wording in `docs/review/alongside-wording.txt` (not blocking). A9, one reef at a time
  (`reefStep` in `src/ship/plans.ts`: off the ladder with topsails set, "shorten sail" is a reef
  in the topsails and "make more sail" one shaken out, the work `shake-out` of `handle-sail`).
  A4, the sail is the master's while he lays her aboard (`AlongsideTask.limits`; far off he makes
  sail to gain, nearly up with her he chooses it for her speed: `sailForChase`, `nearlyUp` and
  `keepSpeed`'s `planFor` in `src/crew/speed-keeper.ts`, also used closing on a vessel; a sail
  order ends his work, `stopAlongside`; a boarding trial's sail is no rule, `sailTerms`). **Not
  built yet, in this order:** A3 the weather side, A7 the words with one paid re-record, A11 the
  demo.
- **Also waiting on the user:** `docs/review/lieutenant-labels.txt`, now only the 15 close calls,
  nearly all the first lieutenant's "we gain nothing on the mark". `npx tsx
  src/cli/lieutenant-corpus.ts import` reads the labels back. Their UAT journals under
  `journal/`: read them with the report after a session of play.
- **Done 2026-12-06 (the boat ahead, C3 to C5 and G2 to G5):** `docs/design/the-boat-ahead.md`, C3 to
  C5 and G2 to G5, in the worktree `boat-ahead` beside keeping station. The user's decisions are
  at its end; they added that the signal midshipman tells the captain when the cutter's flags
  cannot be read, and why (G3). The golden-hash check is committed (`scripts/golden.ts`,
  `./scripts/test.sh golden save` before a change that must not alter the game, `golden check`
  after). C5c waits for keeping station's engine. C3a built: drags never reverse a light hull's
  motion within a step (`toRest` in `step.ts`). C3c built: the 25 ft cutter
  (`src/ship/classes/cutter.ts`, two standing lugs, calibrated to `CUTTER_TARGETS`; fixtures
  `cutter()` in `test/sailing/support.ts` and `boatCloseHauled()` in `test/crew/support.ts`).
  C3b built: a lug is worked from the boat (`SailSpec.lug`, all deck steps), and a boat is
  tacked and worn by her own rules (`ShipClass.boat`, carried as `crew.boat`; `startTack` and
  `startWear` take it; fixtures in `test/crew/boat-manoeuvres.test.ts`). Her storm plan is the
  double-reefed fore lug alone. C4a built: the boats aboard (`ShipClass.boats`) and the
  evolutions of hoisting one out and in, with the boat stove (`src/crew/boats.ts`, not yet in
  the world). C4b built: "hoist out the cutter" and "hoist in the cutter"
  (`src/orders/boats.ts`, deck orders in `src/cli/deck.ts`); she becomes a vessel under the lee
  on her boat rope (`Vessel.boatRope`) and leaves the world when swayed up (`removeVessel`);
  help topic `boats`, `docs/player/boats.md`; the god view draws every vessel
  (`vesselDrawScale`, `alongsidePose`, `ShipFrame.boats`, the Boats panel). C5b built: the
  boat's officer (`src/orders/boat-officer.ts`, `Vessel.officer`): "away the cutter" (she makes
  sail on the boat rope, casts off, sails four reaches laid from her dice, lies to) and "recall
  the cutter" (she comes to the lee side by a gate chosen from how the ship lies to the wind,
  `alongsideMarks`, slowing by `wayFor`; within 25 m a line is hove to her and she is hauled in,
  `BoatRope.to`, `boatInPlace`; she stands by if the ship has way on); `ShipFrame.officer` and the god view's course and gate. C5c built: following
  the cutter on keeping station's engine. Other ships are in the captain's view (`sightedMarks`),
  so "the cutter" can be named; "keep station two cables astern of the cutter" fills from hove
  to; the master heaves to when she lowers her sails (`TrackedVessel.lyingTo`); lying to, her
  crew hold her with the oars; "follow her motions" gives the helm to the officer of the watch,
  30 s late (`StationOrder.late`, `follow` on the order). Demo
  `test/cli/follow-cutter-demo.test.ts`. G2 built: the signal book and hoists
  (`src/orders/signals.ts`, `Vessel.hoists`: numbered signals in the 1799 numerals, the
  preparative, the answering pendant, bend-on times from each vessel's dice); the cutter's course
  is laid in whole points and sailed leg by leg without tacking (no longer `followRoute`); a
  cable short of each turn her officer signals it, turns at the point if answered, else stands
  on a minute; 70 before he lies to; "recall the cutter" hoists her pendant over the weft, and
  she returns when she sees it and has answered; `answerSignal(world)` exists but nobody aboard
  calls it until G3; `ShipFrame.hoists`, the god view's Signals panel and "signal flags" layer
  (`flagParts`). G3 built: the lookout and the signal midshipman (`src/orders/midshipman.ts`,
  `world.officers.midshipman`): a hoist is hailed, read with the glass, answered and reported
  (`SignalSeen`, `SignalRead`, `SignalExecuted`, `RecallAnswered`); `legible()` in `signals.ts`
  says whether a hoist can be read and why not (`edge-on` within 20 degrees of the line the flag
  streams along, `too-far`); when he cannot read her flags he tells the captain why and proposes
  a station (`signal-unread`, `signals-blind`, `recall-unanswered`, through `signalChecks` and
  the officers' re-raise rule); the cutter reads the recall by the same model from her side;
  signalling chance comes from the boat's dice; `ShipFrame.sight` and `HoistFrame.state`, the
  line of sight on the map; help topic `signals`, `docs/player/signals.md`; demo
  `test/cli/signals-demo.test.ts`. G4 built: "answer it" (`answerOrder`) and "repeat"
  (`askRepeat`: the interrogative pendant; the cutter makes her signal again, once for each
  turn), deck orders in `src/cli/deck.ts`, read offline only. Jev and Claude are not taught any
  of the boat's orders, as the approved plan says (a change to them needs a paid re-record);
  "follow her motions" is read by the lexicon. G5 built: following the cutter as an exercise
  (`kind: "lead"` in `src/exercise/exercise.ts`; the world tells it of the boat through
  `BoatSeen`, `src/orders/boat-seen.ts`). `npm start boat` opens hove to by a mark boat
  (`Layout.hoveTo`, `lieTo`); on the board it is the station `boat` of part 2 ("boarding, and
  working with her boats"), begun by hoisting out within three cables of its mark boat or by
  `begin boat`. The time runs from the order to hoist her out until she is stowed; every second
  out of station while she leads is added (`STATION`: 1.5 to 2.5 cables behind her along her
  wake, within 1.25 of it, counted once she has drawn 1.5 cables ahead); running foul of her
  costs 15 minutes; a stove boat ends it not accomplished. Par is the master's own run
  (`leadingOrders` in `par.ts`). `TaskResult.lead` carries the account (station, turns,
  signals); the god view draws the wake and the station band; help topic `follow`,
  `docs/player/boat-ahead.md`; demo `test/cli/boat-ahead-demo.test.ts`. The plan is built.
  **Found, for keeping station:** the master keeps the station astern of the cutter loosely (0
  to 10 minutes out of it on his own run, over eight seeds), so par varies from 43 to 58
  minutes. **Found after the frigate's lee sheets landed (c9b38be), not yet looked into:** hove to
  astern of the cutter she can keep about 1¼ knots of way, and the recalled cutter then takes
  far longer to come alongside (`npm start boat` at seed 1: 21 minutes from the recall, against
  8 with `APOLLO.rig.leeSheets` off), and hoisting in warns that she may be stove. On the board
  at seed 1 it does not happen.
- **Done 2026-12-06 (the test suite made quick, at the user's request):** the suite took 160 s
  and 1,000 CPU-seconds, nearly all of it the world step (no browser: those tests are skipped by
  default). Now about 28 s and 200 CPU-seconds, the game unchanged (every golden hash the same).
  The trim search is made once a step for each kind of sail and side (`braceSide` in
  `src/sailing/trim.ts`); an object out of the hull's reach is passed over (`detectContacts`); a
  test worker keeps its modules between test files (`isolate: false`), with the rule that makes
  it sound checked in `test/architecture.test.ts` (see Running Tests). `./scripts/test.sh bench`
  and `./scripts/test.sh slow` say where the time goes. Measurements and reasons: decisions.md.
  **Proposed and not built** (no go-ahead yet): a second pass over the engine, about 15 to 25% of
  what is left by estimate (`presetSet` rebuilding every plan at each call, `sectionStress`
  searching the spars inside a double loop each step, the rest of the trim search and `liftBrace`);
  small savings in tests (`test/cli/lieutenant-corpus.test.ts` runs one scenario five times); and
  looking again at the three allowances made for a loaded machine (the five-minute timeout, the
  `onTaskUpdate` rule in `scripts/test.sh`, `test/support/yield.ts`), now the longest test takes
  10 s and not 45.
- **Next:** working up (`docs/design/working-up.md`, approved 2026-12-04), in its order: W1
  results and grades (built: `src/exercise/result.ts`, the master's remarks against par), W2 the
  board (built: `src/exercise/board.ts`, `npm start working-up`, `board`, `begin`, `abandon`,
  `--station`, the god view's board layer and Working up panel), W3 saves (built:
  `src/exercise/progress.ts`, `src/cli/saves.ts`, `saves/<name>.json`, `--save`, `--no-save`,
  the progress in the command log's header), W4 the day's end and the letters (built:
  `src/exercise/letters.ts`, `endDay`, `letters`, `tomorrow`); the hulk (B2 to B5) was replaced by
  the hoy (built); C1 to C5 the boat and G2 to G5 signals (built, see above): C1 built 2026-12-05 (`world.ships[]`, `ours(world)` is the
  player's ship, each other ship with her own crew, orders, RNG and `events`; `addVessel`;
  `issueOrder(world, spec, vessel)`), then C2 the research (`docs/references/ships-boats.md`,
  `docs/references/signals.md`), C3 the cutter class; G2 to G5 signals. Then gunnery in full (Part D), now planned in
  `docs/design/gunnery.md` (approved 2026-12-06 with every recommendation; being built in the worktree
  `gunnery`; D1 built: the roll, `src/sailing/roll.ts`, a pure function of time, ship and sea,
  `ShipFrame.pose.roll`; D2 built: the guns and the quarter bill, `src/ship/guns.ts`,
  `src/crew/quarter-bill.ts`, `src/orders/guns.ts`, "cast loose / run out / secure your guns",
  ports awash, `ShipFrame.guns`, help topic `gunnery`; D3 built: loading, `src/crew/gun-drill.ts`,
  `loadWith`, "load with grape", one loading at a time for each pair's crew, the day's powder
  (`issuePowder`) and the gunner's reports; D4 built: laying and firing, the range table,
  `src/crew/laying.ts`, `src/orders/firing.ts`, "fire as they bear", "fire a broadside", "aim at her
  rigging", "cease firing", the heel's short and over, the roll's window, help topic `firing`;
  D5 built: the shot in flight, a new layer `src/ballistics/` (`flight.ts`: drag and gravity fitted
  to Adye and Douglas, the graze and ricochet; `strike.ts`: hull, sails and masts as boxes heeled
  with her), `src/orders/shot.ts` (`world.gunnery`, `ShotStruck` for D8's rulings),
  `Frame.projectiles` and `Frame.effects`, the "shot in flight" layer; next, waiting on the
  user's approval, `docs/design/fall-of-shot.md` (F1 to F5: the gun captains' table from the
  flight, an estimate of the range that lasts, correcting from the fall of shot), then D6, Broke's
  cask): the roll, the guns and quarter bill, loading, firing, the shot in flight, Broke's
  cask at a mark (`npm start great-guns`), then a sham fight with blank powder against a
  Thames-class 32 with umpires' rulings as the damage model and a coded opposing captain, as part
  3 of working up. Research: `docs/references/gunnery.md`. No firing at derelicts.
- **After that:** milestone 2, "two ships and the gun" (`docs/design/roadmap.md`). These were
  its first steps before sea trials were put ahead of it:
  1. Ask the user to settle the two open decisions in the roadmap: the enemy's class and nation,
     and whether boarding is out of milestone 2 (recommended: out).
  2. Write `docs/design/milestone-2-two-ships-and-the-gun.md` in the milestone 1 format and get
     the user's go-ahead before building. That has been the pattern: plan in the repo, the user
     approves, then build test-first.
  3. Research gunnery and French frigate figures into `docs/references/`, with sources.
  4. Step 2.1, `world.ship` → `world.ships[]`, is done (C1, 2026-12-05).
- **Help and the player guide:** every player-facing change (a new order, command, rule,
  officer behaviour or option) updates its topic in `src/cli/help.ts` and its page in
  `docs/player/`, then `npx tsx src/cli/help.ts --write` regenerates
  `docs/player/commands.md`. `test/cli/help.test.ts` fails if the help's examples stop working,
  a session command is undocumented, a guide link breaks, or the reference is stale. It cannot
  tell whether the prose is still true, so read the page you are changing.
- **How the user works:** they do UAT in the god view. Each new system should land with its
  god-view layer and a REPL demo script. Push to `main` after each green phase, and keep the
  test counts below and the decision log current.
- **Credentials:** none are needed for milestone 2. The Jev spike and the game master will need
  a TypeSafe key and an Anthropic key. Read them from environment variables; never commit them
  or ask for them in chat.

### Setting up a new machine

- Node 22 or later, then `npm install` and `./scripts/test.sh` (expect it all green).
- The god view: `npm run viz:build`, then `npm start -- --viz` and open http://localhost:5174.
- The browser smoke test needs Playwright, which is deliberately not a project dependency:
  `npm install --no-save playwright && npx playwright install chromium`, then
  `./scripts/test.sh viz`.

### Originality

The game is *themed on* the period and the novels' tone. It is not an adaptation. Do not use
O'Brian's characters, ship names, plots or prose. Historical people, ships, places and events
are fair game.

## Commands

- `npm run game [level] [--seed N] [--autopause normal|aggressive|off] [--no-autopause] [--dev] [--viz [port]] [--replay file] [--offline] [--no-journal] [--station exercise] [--save name] [--no-save]`:
  the text prototype (`npm start` takes the same). With no level named, the level menu
  (`docs/design/level-menu.md`, `src/cli/levels.ts`): every level, completed ones marked; quit in a
  level returns to it, quit at it ends. The trials played alone are recorded in
  `saves/<name>.levels.json`. `working-up` is every trial on one board;
  `--station <exercise>` starts it at that exercise's start (UAT). Working up saves progress to
  `saves/<name>.json` (gitignored; `--save name`, default `captain`; `--no-save` keeps none). Normal auto-pause (the default) lets routine
  reports run on (sail set, a tack done); aggressive stops for everything. Type `help` in the REPL for the orders; they
  may be given in plain speech ("set a course ESE 9.3 cables", "wear, then steer south"). With
  keys present, lines the lexicon cannot place go to Jev and Claude; `--offline` stops that. The
  sea trials are scenarios too (`working-up` holds them all on one sea): `out-and-back`, `out-and-back-tide`, `windward-leeward`,
  `triangle`, `narrows`, `bring-to`, and of working up's second part `hoy` (board the hoy) and `boat`
  (follow the cutter; she opens hove to by its mark boat). `sail-drill` is all plain sail in a wind rising from force 4
  to force 7 within the hour, to try every way of working the sails.
- `npx tsx src/cli/journal.ts [files...]`: the UAT report on the parse journals that `npm start`
  writes to `journal/` (gitignored): lines not understood and what came next, questions asked
  back, answers to the officers, orders belayed within 30 s, and lines the lexicon could learn.
- `npx tsx src/cli/journal.ts replay <file> [--every 30] [--from 0] [--extra 0]`: play one journal
  again into the game as it is now, at its recorded game times: what the game says to each line,
  the ship's true state between them (orders, the master's tasks, where she lies from each vessel,
  the sails), and what would have stopped the game. It calls no service.
- `npm run viz:build`, then `npm start -- --viz`: watch the game in the god view at
  `http://localhost:5174`. `record <file>` in the REPL writes a command log that `--replay`
  re-runs exactly.
- `npx tsx src/cli/help.ts --write`: regenerate `docs/player/commands.md` from the in-game help.
- `./scripts/test.sh`: typecheck and all tests (see Running Tests).
- `./scripts/test.sh golden [save|check] [scenario...] [-v]`: the golden-hash check
  (`scripts/golden.ts`). It plays every scenario through fixed orders at seed 1 and prints one
  hash each, of every frame and printed line. `save` keeps them as this checkout's baseline
  (`.golden/`, gitignored); `check` fails and names the first printed line that differs. For
  changes that must not alter the game.
- `./scripts/test.sh bench [case...]`: what one step of the world costs, in microseconds, and how
  long par takes (`scripts/bench.ts`). Nearly all the suite's time is the world step: run it
  before and after a change to the engine, on a quiet machine. Each case prints a hash of the game
  it played, the same on every run of the same code.
- `./scripts/test.sh slow [pattern...]`: run the tests and list the folders, files and tests that
  take longest (`scripts/slow.ts`).
- `./scripts/test.sh command`: the order parser against the commands fixture, offline from
  recorded answers. `./scripts/test.sh live` calls Jev and Claude and re-records them (costs
  money; reads keys from the gitignored `credentials/env.production`).
- `npx tsx src/cli/lieutenant-corpus.ts generate|jev|report|review [--all]|import`: the officers'
  calibration corpus. `jev` asks Jev (paid, very cheap, `LIVE_JEV=1`; approved as part of the
  suite); `review` writes `docs/review/lieutenant-labels.txt` with the close calls only (`--all`
  for every situation); `import` reads the user's labels back.
- `npm run trials [-- cutter]`: sea-trials report for the Apollo class (or the cutter) against
  its targets, with a polar.
- `npx tsx src/trials/calibrate.ts [apollo|cutter] [iterations]`: refit a class's hull and rig
  coefficients (slow: about 8 minutes for the cutter).

## Architecture

`src/` is layered. A module may import only from its own or lower layers, and
`test/architecture.test.ts` enforces this (ranks in `test/support/layers.ts`):

| Rank | Folder | Contents |
|---|---|---|
| 0 | `core` | angles and compass points, units, the seeded RNG, latitude and longitude (`geo.ts`), plane shapes, mark rounding and line crossing (`marks.ts`), relative geometry (`relative.ts`: bearing, range, aspect, closing rate, closest approach, the weather gauge) |
| 1 | `weather`, `sea`, `ship`, `objects` | wind and gusts, Beaufort, sea state; sea effects; ship classes, state, presets, hull outline; buoys and mark boats |
| 2 | `sailing`, `contact`, `ballistics` | the 3-DOF step: sail forces and trim, hull, rudder, apparent wind, rig loads, skill; hull-against-object contact; the shot in flight and what it strikes |
| 3 | `crew` | helmsman, sail handling, manoeuvres (tack, wear, heave-to), the sailing master and his pilotage (`pilot.ts`: routes round marks and across lines) |
| 4 | `orders`, `trials`, `exercise` | the world step, orders and events, the officer of the watch, the officers who notice (`officers.ts`, the first lieutenant in `lieutenant.ts`), his reckoning (`reckoning.ts`) and the objectives (`objectives.ts`); calibration against period figures; the sea-trials mini-game (courses, judging, penalties, par, the trial library) |
| 5 | `time` | the clock: rates, auto-pause (normal, aggressive, off), `runUntil` ("next") |
| 6 | `present`, `inspect` | `perceive()` (the captain's view, no true position) and text; the god-view `snapshot()` frame and the prediction ghost |
| 7 | `cli` | the REPL session, scenarios, the level menu and starting a level (`levels.ts`, `game.ts`), the terminal loop, command logs and replay, the visualizer's server |
| 7 | `command` | understanding free-text orders: normaliser, lexicon, Jev classifier, language model, recorded answers (`docs/design/command-system.md`) |

The visualizer page lives in `tools/viz` (Vite, PixiJS, uPlot, lil-gui), outside `src/`, so the
game never depends on it. It imports only `Frame` types and pure `src/core` helpers from `src`. Its pure modules
(`geometry.ts`, `store.ts`) are unit tested in `test/viz`.

The simulation steps at a fixed 0.5 s. All chance goes through the world's single `Rng`.
Presentation reads the world only through `perceive()` and never draws from the RNG. The
god view (`inspect`) reads the whole truth but likewise never draws from the RNG.

## Testing

- Shared fixtures: `test/sailing/support.ts` (a bare ship), `test/crew/support.ts` (a frigate
  settled close-hauled), `test/orders/support.ts` (a whole world at sea).
- `test/cli/demo.test.ts` plays the milestone 1 demo script through the REPL as a player would
  type it. It is the acceptance test. `test/cli/trial.test.ts` does the same for a sea trial,
  including a mark passed the wrong way round and unwound. `test/cli/working-up.test.ts` plays
  working up's demo script: two days in one game, the letters, and the Admiralty's at the end.
- `test/trials/` checks the calibrated Apollo against the period figures in
  `src/trials/targets.ts`.
- `test/cli/record.test.ts` checks that replaying a command log reproduces every frame hash.
- `test/viz/e2e.test.ts` drives the god-view page in Chromium against a real game. It is skipped
  unless `VIZ_E2E=1`; `./scripts/test.sh viz` builds the page and runs it.

## Development Methodology: TDD Red/Green

**All new functionality MUST follow Test-Driven Development (TDD) using the red/green
methodology.** Work in small, incremental steps. Never write large amounts of implementation
code without corresponding tests.

### The TDD Cycle

1. **RED: Write a failing test first**
   - Write a small, focused test for the next piece of functionality
   - Run the test to **prove it fails** (this confirms the test is valid)
   - If the test passes immediately, the test is wrong or the functionality already exists

2. **GREEN: Write minimal code to pass**
   - Implement just enough code to make the failing test pass
   - Run the test to **prove it passes**
   - Do not add extra functionality beyond what the test requires

3. **REFACTOR: Clean up (optional)**
   - Improve code structure while keeping tests green
   - Run tests again to confirm nothing broke

4. **REPEAT: Move forward incrementally**
   - Add the next small test, repeat the cycle
   - Build functionality piece by piece, always with test coverage

### Debugging Failures (When Things Go Red)

1. **Add diagnostic logging.** Print the values and state around the failure.
2. **Write a "proving" test that isolates the bug.** Make it a minimal reproduction, run it to
   confirm it fails, and keep it as a regression test.
3. **Identify root cause.** Use the failing test plus the diagnostic output to narrow the
   problem down to a specific line or condition.
4. **Fix and verify.** Run the proving test to confirm it passes, then run the full suite.

### Key Principles

- **Never skip the RED step.** Running a test before implementation proves it can fail.
- **Small increments.** Each test covers one small behavior, not an entire feature.
- **Tests are documentation.** They show exactly what the code should do.
- **Failing tests are information.** They tell you precisely what is broken.
- **Console debugging is temporary.** Remove debug logging after fixing the issue.

### Testing a Simulation

These project-specific rules apply on top of the cycle above:

- **Determinism is a requirement.** All randomness goes through a single seedable RNG service
  that is injected, never called globally. A test that depends on chance must fix the seed.
- **Simulation is separate from presentation.** Game rules (wind, sailing, gunnery, damage,
  crew, economy) live in pure modules with no UI or rendering dependency, so they can be unit
  tested directly.
- **Time is injected.** The simulation advances by an explicit tick or step. Nothing reads the
  wall clock directly.
- **No live AI calls in unit tests.** Decisions go through a `DecisionProvider` interface. Unit
  tests use stub or recorded providers. Live Jev and LLM tests are gated behind `LIVE_JEV=1` /
  `LIVE_GM=1` and skipped by default.
- **AI answers are sampled with the seeded RNG.** Do not take the top answer. Draw from the
  returned probabilities so outcomes vary and remain reproducible.
- **Fixtures for scenarios.** Canonical ship, weather and engagement setups live in shared test
  fixtures, not in copies inside each test.

## Running Tests

**Always use the unified test script:** `./scripts/test.sh` (typecheck plus all tests), or
`./scripts/test.sh unit|typecheck|trials|viz`. For a single file, `npx vitest run <path>`. Do not
run test runners by hand when the script covers them.

**Several suites share the machine,** and `coord land` gates on the full suite (`.coord.json`).
So vitest uses half the cores (`maxWorkers` in `vitest.config.ts`), and a test may take five
minutes before it times out: a guard against a hang, not a measure. Give a new test its own
timeout only to allow it more than that. A run whose only fault is vitest's own `Timeout calling
"onTaskUpdate"` (a single test computing for over a minute on a loaded machine) counts as a pass
in `./scripts/test.sh`, provided every test passed; any other unhandled error still fails it.

**A test worker keeps its modules from one test file to the next** (`isolate: false` in
`vitest.config.ts`; decisions.md, 2026-12-06): the engine is loaded once for each worker, not
once for each file, which is a third of the suite's time. So nothing may be carried between
files, and `test/architecture.test.ts` checks it (rules in `test/support/shared.ts`): no
variable or filling container at the top of a module in `src/` or in a shared fixture (a memo of
a pure function is kept by object in a `WeakMap`, never by a class's name); no test mocks a
module, fakes the clock, sets the environment or alters `APOLLO` or `CUTTER` (make a class of
your own: `{ ...APOLLO, ... }`). If a test passes alone and fails in the suite, run the suite
with `npx vitest run --isolate` to see whether something is being carried.

**Test counts** (keep these current when adding tests): 3150 in 174 files, plus 21 browser tests and
1 live Jev test skipped by default: architecture 10, ballistics 15, cli 252, command 1589, contact 17, core 60, crew
182, exercise 123, inspect 42, objects 11, orders 517, present 25, sailing 102, scripts 26, sea 6, ship 51,
time 14, trials 40, viz 56, weather 12.

Tests that are slow, costly or that call external services must be **skipped by default** and
gated behind an environment variable.

## DRY Principles

Before writing new code, check whether a centralized service already exists for the concern.
Duplicating cross-cutting logic (randomness, time stepping, unit conversion, geometry and
bearings, wind and point-of-sail calculations) leads to subtle, inconsistent bugs. When a
second caller needs such logic, extract it into a shared module rather than copying it.

## Git Workflow

- Work on `main` unless told otherwise.
- A green full test suite is the gate for pushing.
- Never set up or trigger a deployment or release without an explicit user request.
