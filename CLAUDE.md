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
   and, after milestone 6, the rest of the first-person view (`first-person-view.md`; its first
   build is `the-captains-view.md`), the captain's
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

Before changing an area, read its entry in `docs/design/handoff.md`: what was built there, where
it lives in the code, and what was found. Record new decisions in `docs/design/decisions.md` as
they are made.

### State and next

Short on purpose: every session and subagent loads this file whole. **The detail is in
`docs/design/handoff.md`** (what each piece of work built, where it lives in the code, what was
found): read its entry for the area you are about to change. When work lands, add or update its
entry there, and here change only the line it changes.

- **Built** (each with its plan in `docs/design/`): milestone 1; the god view
  (`dev-visualizer.md`); the command system (`command-system.md`), the parse journal and the help;
  sea trials Part A, six buoy trials (`milestone-1.5-sea-trials.md`); officers who notice and the
  first lieutenant (`officers-who-notice.md`, `first-lieutenant.md`); working up's board, saves
  and letters (`working-up.md`); the hoy (`the-hoy.md`); working the sails
  (`working-the-sails.md`); keeping station (`keeping-station.md`); quarters (`quarters.md`); the
  level menu (`level-menu.md`); out of irons (`out-of-irons.md`); the boat ahead and her signals
  (`the-boat-ahead.md`); alongside by hand (`alongside-by-hand.md`, whose "As built" section says
  how each step came out and what was not met as written); the watch on vessels
  (`the-watch-on-vessels.md`: a course and speed kept for every vessel in sight, said with each
  order about her, and the master's sail work passed from one speed order to the next; its "As
  built" likewise); every order understood
  (`every-order-understood.md`: the orders on deck read by the lexicon, Jev and Claude, the
  model's refusals written in code, the guns loaded at sea and cast loose at quarters, run out in
  seconds, and the first lieutenant offering to run them out); the con (`the-con.md`: the master
  says who has the helm, the sails or the ship each time it changes hands and answers "what are
  your intentions?" (`src/orders/con.ts`); "match her speed" is her speed and holds no distance;
  he keeps a speed by his table's ladders of spilled sails, which leave the helm in balance
  (`src/trials/spill.ts`, `byLadder` in `src/crew/speed-keeper.ts`); every class in
  `SHIP_CLASSES` has a sail table with ladders; laying a vessel aboard he chases from astern. Its
  "As built" says what differs from the plan and what was not met); recovering the boat
  (`recovering-the-boat.md`: recalled with way on the ship the master offers to heave to, or
  heaves to of himself if he was keeping station on her; ordered in with more than a knot and a
  half on, the first lieutenant asks whether to wait for the way to come off); under way
  (`under-way.md`: "get her under way" hands the master the ship until she is under command; a
  course ordered in irons does the same; he offers it when she is stalled under the captain's
  orders, questions a course she cannot lie, asks to brail up the spanker when she gripes, and
  answers "what would you advise?"; its "As built" has what a re-record costs); recalling the boat
  (`recalling-the-boat.md`: the cutter said to wait for our signal, the first lieutenant offering
  the recall after three minutes, a hail within a cable, a line to a boat already under the lee,
  a touch from the recall order no foul, "hoist in", "lay aboard" and "grapple" of our own
  boat answered with the offer, and the first lieutenant asking to heave to for her, naming the
  side she will come to).
- **Being built:** gunnery (`gunnery.md`): D1 to D8, D10 and D11 are
  built (the roll, the guns and quarter bill, loading, laying and firing, the shot in flight,
  Broke's cask at a mark, the *Circe*, the umpires' rulings, the officers at the guns, and the
  sham fight, `npm start sham-fight`, as part 3 of working up), and the fall of shot
  (`fall-of-shot.md`, F1 to F5), and the mark scored (`the-mark-scored.md`, K1 to K6: 22 shot
  close enough to be called effective to pass, par 5 on the cask, the cask no longer bearing told). D9, the opposing captain (`the-opposing-captain.md`): P0 to P9
  and P11 built (commanders, his coded rules, plans and routines, the clock waiting for a live
  answer, the play harness, the god view of his mind, Jev and Claude as his mind with the corpus
  generated, the coded matches, Claude Code's games in `docs/review/claude-code-matches.md` and
  the faults they found mended, the heavy-ruling alarm and his damage weighed); waiting on the
  user: the paid Jev run over the corpus, then the labels (P7's gate), then P10, the paid
  matches. Raking fire (`raking-fire.md`, R1 to R7 built 2026-12-08; its "As built" has the mast measures): where a ball
  enters and whether it glances off, how far it sweeps her deck and the harm by that, guns and
  masts struck along it, masts by their real thickness, the rigging a target, each shot's work, and
  the *Circe* loading grape close and chain at the rigging. D12, the words: built ("and" joins two orders; Jev and the model
  re-recorded 2026-12-08 with lines for the gunnery orders). All of it is approved (2026-12-07). The people aboard (`people-aboard.md`), a refactor in steps that changes nothing in
  the game: M1 (one table of the officers' kinds of finding, `src/orders/findings.ts`) and M2
  (quarters and the guns belong to each ship: the orders take the ship last) are built; M3
  (commanders) comes with D9, M4 (the master's work) with milestone 2 step 5. Other ships have hands and a commander, and no officers
  who notice. Laying the sails aback (`laying-aback.md`, go-ahead 2026-12-08): L1 to L5 built
  (the sources; a mast weaker from ahead, and the master taking in sail and asking before a yard is
  backed; heaving to braking hard, under two knots in about half the time; the helm amidships in
  sternway and the captain told; the orders "lay all aback" and several masts backed at a word,
  read by the lexicon, Jev and the model, `help aback`), its "As built" sections saying what
  differs from the plan; L6 was tried and not landed; L7 is built (sternway under half her speed
  close-hauled, three knots at most), and a yard ordered aback with the wind abaft the beam is
  not braced, the master saying what would serve.
  The normal way and the smart way (`the-smart-way.md`, the user's direction 2026-12-08): par is
  the master's run by the normal way, and `SMART_WAYS` (`src/exercise/ways.ts`) gives every trial
  a smart way that a test proves beats par, or the idea it is owed; five trials have one (at the
  mark it beats par on hits, not time).
  The coded captain by the labels (`captain-by-the-labels.md`, go-ahead 2026-12-08): L1 to L5
  built (the rules read `RuleFacts`; the labels in `labelled.jsonl`, 328 of 364 agreeing, the
  departure the user's "going in to finish her"; the coded Apollo wins 20 of 20 seeds; hauling off
  on the quarter, a broadside turned to her after 30 s unborne, buoys kept clear); V1 to V5 built (a
  seed drawn for each new game; the *Circe*'s character drawn by it, the rules' choice 3 in 4, her
  plan held while nothing changes, and what she learns of the player; the coded Apollo loses about
  one fight in forty, by "unmanageable", which the user keeps as luck: par's fight is then fought
  again with fresh dice, and a lost sham fight offers a rematch).
- **Waiting on the user:** the UAT of the first command (2026-12-11: every session's list landed; the
  paid re-record of Jev and the model run and landed the same day, `docs/review/rerecord-queue.md`'s
  Done). The hoy's intercept is settled (the user,
  2026-12-11): left as it is, with fewer dice in the grapnels, as the hoy is optional training and par
  is hidden (`the-smart-way.md`). Par is hidden everywhere (the user, 2026-12-11): no trial, report,
  letter, status or god view shows it as a number; the master says "smartly done", "a fair time" or
  "slow". The four defaults at the end of
  `keeping-station.md`. The UAT journals under `journal/`
  are read with `npx tsx src/cli/journal.ts` after a session of play.
- **Found and not yet mended** (measured again 2026-12-19; the figures and the smallest mend of each
  are in the handoff log, "Audit of the found-and-not-mended list"): par for following the cutter
  varies from 37 to 50 minutes over eight seeds (55 before T135 kept sail in hand following a boat),
  the master still out of station astern of her up to 5½ minutes where he overruns his station at
  her turns; the master's close work in laying a vessel aboard varies by a minute and a half on
  its own fixed ladder of spilled sails (kept, the user, 2026-12-20: the sail table's ladder was
  slower and no steadier, and its touches of the hoy are gentle, after "Alongside", and no fault);
  under short sail, close-hauled in force 5 to 7, she cannot lie the course ordered and falls off
  5 to 40 degrees with the wheel hard over, in every class, and nobody tells the captain: the cause
  is too little windage on hull and masts (`what-she-can-lie.md`, two choices for the user; the sail
  tables themselves are right there, and in light airs since T172); close-hauled the tables have no
  ladder to speak of (since T222 the master eases every sail alike there, with little helm).
- **Being built: the first command** (`the-first-command.md`, revision 3, 2026-12-09), milestone
  2's target: a commander in an Albatross-class brig-sloop in 1796, closing a scattered French
  convoy under false colours; the intro, the career save, and the shipyard for new classes. Phase 1
  (the shipyard, fog, colours as state, the career save) is approved and needs nothing from the
  UAT; its steps 1 to 6 and 9 are built (the shipyard, the Albatross brig-sloop, the lugger, the
  chasse-marée and the gun-brig, every decked class's hull friction held to the frigates' per
  square metre, and colours as ship state with the orders to hoist them); the overnight record of
  2026-12-10 is `docs/review/first-command-overnight.md`. The career save and intro pages are built
  (`src/exercise/career.ts`, `intro.ts`, shown by the career flow, `src/cli/career-flow.ts`). The career frame (`the-career-frame.md`, T73, built 2026-12-16): the missions in order, the skip, hidden standing, the background, the papers and the scenes between missions, under "Your career" in the menu; mission 2's opening scenes at Jersey, the passengers and the night (T84, `src/exercise/jersey.ts`; the night read by `serviceNight`). A first playable form of the fight, `npm start
  first-command`, was built overnight on the user's direction ahead of phase 2's UAT gate: coded belief
  by colours and range, merchants striking and taken by lying by, the first lieutenant asking before
  firing under false colours, and the letter to the admiral (`src/orders/convoy.ts`,
  `src/exercise/first-command.ts`), the day written into the career, and a demo script to par
  (`test/cli/first-command-demo.test.ts`), with other plans played as tests (`first-command-strategies.test.ts`) and the
  playtest's words held (`player-words.test.ts`); its stand-ins and eight questions are in the overnight record.
  The user's first UAT of it is planned for in `the-convoy-and-the-summons.md` (warning shots, the
  surrender decision, the convoy gathering, possession by boat, holding fire): go-ahead 2026-12-10; its merchants replaced by `the-merchant-masters.md` (a decision model for each master, the alarm signal, ticket T1): MM1 to MM7 built 2026-12-10; the warning shot, possession by boat (the cutter to the struck vessel named, a second prize by signal) and holding fire for a friend in the line built 2026-12-10, as are the escorts covering the convoy, the escort's signals to the convoy, and the private signal with ruses to gain time against it (`the-private-signal.md`). Real damage (`real-damage.md`, approved): built, steps 0 to 7 (3: the killed and the wounded, the surgeon's count, "how many men have we lost?"; 4: water through shot holes, the carpenter's plugs, the well, `src/orders/water.ts`; 4b: the pumps, men taken to them only by order, the carpenter pressing for men through the first lieutenant; 5: the enemy's harm as our officers see it, `src/orders/seen.ts`; 6: the French captains strike by their own decision, `src/orders/strike.ts`; 7: the demo to par in real damage, `test/cli/first-command-real.test.ts`, and the god view's truth beside what was told): the research, `docs/references/damage-reports.md`; `world.damage` and `--damage`; the first command real, each harm told by the officer whose matter it is when he would know it, `src/orders/damage.ts`.
- **Being built: the captain's view** (`the-captains-view.md`, CV0 to CV12; go-ahead 2026-12-09,
  in the `captains-view` worktree): one rule of sight (`clarity()`), fog
  (`src/weather/visibility.ts`, the `thick-weather` level), what each ship knows
  (`src/orders/known.ts`), the captain's frame with no truth in it
  (`src/present/captain-frame.ts`, channel `/pov`), ships' shapes (`src/ship/shape.ts`), and the
  3D view from the quarterdeck (`tools/deck`, `npm run deck:build`, served at `/deck/`;
  `./scripts/test.sh deck`), sighting in stages (`src/orders/stages.ts`), and the
  acceptance test (`test/cli/thick-weather.test.ts`): CV0 to CV12 built, waiting on the user's
  UAT. Questions for the user: `docs/review/captains-view-questions.md`. Its next piece, the
  chart (`the-chart-table.md`, CT0 to CT9: going below, the master's reckoning, the chart as
  paper, the captain's orders and how they stand; go-ahead 2026-12-10) is built, CT0 to CT9,
  waiting on the user's UAT (its "As built" says what differs; acceptance test
  `test/cli/chart-demo.test.ts`): the research note (`docs/references/chart-work.md`), going below and coming on deck
  (`src/orders/cabin.ts`), the master's reckoning of her position
  (`src/orders/dead-reckoning.ts`), which the ship's book and the deck's ghosts now read, and the
  chart's pencil marks with the eraser (`src/orders/chart.ts`; `chart`, `erase ...` below); CT5,
  the captain's orders and how they stand (`src/orders/order-book.ts`, read by `orders`); CT6, the
  chart frame sent on `/pov` when it changes (`src/present/chart-frame.ts`); CT7 and CT8, the chart
  drawn in the deck page below with its rule, eraser and orders panel (`tools/deck/src/chart-view.ts`,
  `chart.ts`). The deck drawn (`the-deck-drawn.md`, DD0 to DD8, the user's overnight go-ahead
  2026-12-10; the page's alone, nothing in the game changes): the sea as waves with sky and sun
  (`tools/deck/src/waves.ts`, `sea.ts`), the ship in full from her shape (guns at their ports,
  rigging, flags), wakes (`wake.ts`), her people at their posts stepping out of the captain's line
  of sight (`crew.ts`, `figures.ts`), the marks (`marks3d.ts`), sound (`sound.ts`, F9), and a click
  naming a thing in the order line; its "As built" and the questions file say what was chosen.
- **Being built 2026-12-19, the ship's company in action** (`the-ships-company-plan.md`, T111, behind `--nerve`): K1
  (the company in groups, `src/crew/company.ts`, "how are the people?") and K2 (our nerve at quarters: flagging,
  breaking at shocks, the first lieutenant's words, `src/orders/nerve.ts`) built; the captain wounded and carried
  below, the first lieutenant fighting her and orders sent up from the cockpit (`the-captain-wounded.md`,
  `src/orders/wounded.ts`), and K3, the remedies (`the-remedies.md`, `src/orders/remedies.ts`: the hatches, a cheer,
  an officer to a group, the colours nailed, his example), built (ce); K4 the enemy's nerve (4b) built: the French
  crews' nerve from their drawn crews, a French captain counting men gone below as men lost (`strike.ts`), her people
  seen leaving the guns, boarders who will not cross.
- **Being built, boarding a ship that still fights** (`boarding-while-fighting.md`, behind `--boarding`, off by default): B3, ships that are solid
  (`src/orders/solids.ts`: every pair by the outlines, shoves, turns, harm, the bowsprit a body), built 2026-12-30; `npx tsx scripts/collide.ts` measures it. B4, what holds them
  (`src/orders/holds.ts`: shrouds that give, grapnels, lashings, fouled gear, cutting; a god-view layer), built the same day; `npx tsx scripts/holds.ts`.
- **A prototype, 2026-12-26, the patrol lugger** (`the-patrol-lugger.md`): `npm start landing-patrol`, by name only: the landing with an armed
  lugger beating along the shore by night, begun at dusk with the captain choosing where she lies. Not in the career; the user decides.
- **A prototype, 2026-12-26, lanterns on the cliff path** (`the-cliff-path.md`): `npm start cliff-path`, by name only: who comes along the cliff while the boat is on the sand, and whether to leave her, call her off or draw them away. Not in the career; the user decides. Its plans: `npx tsx scripts/cliff-plans.ts`.
- **A prototype, 2026-12-26, the pickup on a roused coast** (`the-pickup-watched.md`): `npm start pickup-watched [-- --attention 0.4]`, by name only: Erquy's alarm sets who is about the cove. Measured twice, dull and then (the picket's sentry put right) unfair; not in the career; the user decides. Its plans: `npx tsx scripts/pickup-plans.ts`.
- **A prototype, 2026-12-26, the false lights** (`the-false-lights.md`, T240): `npm start false-lights`, by name only: a French fleet by night whose signals the
  captain learns and counterfeits (mission 3's step 1). Not in the career; the user decides. Its plans: `npx tsx scripts/false-lights.ts`.
- **Being built, 2026-12-26, the pilot's channel** (`the-pilots-channel.md`, T241): `npm start pilots-channel`, by name only: the ship herself taken over the sands by a pilot's marks, the agents landed, and out before the ebb. PC1 to PC8 built (marks measured, `src/orders/marks.ts`; on the page the glass, the sextant and the chart on deck, `src/present/landmarks.ts`; the master's offer to turn her head out; out by night between the jolly boat's light and the friends', `src/orders/channel-lead.ts`; the entry laid off on the chart by the captain, `src/orders/channel-entry.ts`; on the sand, and the tide lost, `src/orders/channel-sand.ts`; the master easing her to three or four knots on the way in, T244; the pilot on the bar, and asking before she anchors short of the pool, T245); the level begun at the chart, from the north and east, a beat to the entry and out under topsails (2026-12-28), with a station pointer, `src/orders/channel-plan.ts`, `tools/deck/src/station.ts`, T248; the royalists brought off by the boats, `src/orders/ferry.ts`, T252, T256: a hundred and twenty by the captain's orders, and in truth a hundred and eighty, a hundred and twenty of them hurt, who go first (`the-wounded-first.md`, 2026-12-30; `src/orders/hurt-first.ts`), once M. de Kergoat has the captain's leave (T307, `src/orders/kergoat-leave.ts`) (`the-royalists.md`: how many come off is what the night is worth, and is felt in the week's raids; `npm start the-week -- --royalists 60`, `npm start raid -- --royalists 60`; not in the career till the user has played it); the shore wooded, `src/coast/pilots-woods.ts`, and a mark named on the page only once found, T255; played whole from the page alone (`test/deck/e2e-pilots.test.ts`, 2026-12-28); the user's play is asked for, then PC9. One night, the 28th, and no other: missed, the soldiers are lost and the service has failed (T263, `oneNight` in `surf-counsel.ts`); from outside the sands the boats bring one load of soldiers (T258); the ferrying ends when the water leaves the beach, about half past seven (T277). Shut in over low water, a field gun is brought down to the beach and fires into her till she is out of its reach, or lost (`src/orders/shut-in.ts`, `field-gun.ts`, 2026-12-29). In the career in place of the old landing for a save made by `npx tsx src/cli/career.ts service --save <new name> --channel-night`, and no other (`the-night-joined.md`). Built 2026-12-30, Jersey between the night and the week (`the-wounded-first.md`): the hurt landed at Gorey on the 29th, and the week begun from there, by the night's result (`ChannelNight.hurt`).
- **Built 2026-12-28, royalist soldiers in Erquy's raid** (`the-royalists.md`, R4; its measure in `batteries.md`): `npm start raid -- --royalists 60` (0 to 120), by the option only; the career has none until R5. `npx tsx scripts/raid-royalists.ts` measures it.
- **Built 2026-12-26, the chart's instruments and waypoints** (`the-chart-instruments.md`, T243, T244): the Tacks tool; the captain's waypoints, marked and named on the chart in every level (`src/orders/waypoints.ts`), a place in any order, called by the master as she passes, and he asks at a mark to go about; "how do we beat up to X?".
- **Built 2026-12-31, the chart book** (`the-chart-book.md`, T314): an index, the close chart as it was, four wide sheets out to the whole Channel (`tools/deck/src/wide-sheets.ts`, coasts from EMODnet by `scripts/coast/sheets.ts`), and passages laid off, timed by the sail tables and set side by side, for our ship or another (`src/present/sailing-frame.ts`, `World.toldOf`). In every level given an origin of its own, and behind the chart of the bay in mission 2's week (`tools/scene/src/week/book.ts`).
- **Built 2026-12-27, orders as aims** (`orders-as-aims.md`, T247): an order that wants an outcome is kept (`World.kept`), and an officer sees it done, tries again (a gun with the recall, unless the order is a quiet one, `src/orders/loudness.ts`) or says what stands in the way; every order in every state is a test (`./scripts/test.sh orders-table`). Jev may judge four of their choices (`--officers-by-jev`, off by default; `docs/review/officers-judged.md` waits on the user's rulings). Left: a short list in the plan.
- **Being built, all on the page** (`all-on-the-page.md`, T242; the user): the game played from the deck page with no terminal. P1 and P2 built 2026-12-27: the written orders laid on paper as a level begins (Alt+R), and help, letters, endings, the menu and the career's pages on the same paper (`tools/deck/src/paper.ts`, `src/cli/between.ts`, `Session.readings`); P3, the pages up with the game before any level, the menu and the career's questions on them. P4 built 2026-12-28: one address, the page following the game to a scene, to the chart of the bay and back (`placeNow` in `src/cli/main.ts`, `src/present/place.ts`); P5 the same day: the letter and the inn on their own pages, opened by the career (`src/cli/rooms.ts`). P7's first half the same day: mission 2 played on the pages alone in the browser (`./scripts/test.sh deck mission2`, `test/deck/page-only.ts`). P6: all six prototypes, the cutter game too, play from the page alone (`./scripts/test.sh deck e2e-cutter`). P7's second half the same day: played by a newcomer from the pages alone (`docs/review/mission-2-newcomer.md`, with its questions for the user). Left: the joining, prototype by prototype, by the user's word. Its P1 to P4 come before any prototype below or above is joined to a mission, and none is joined until it can be played from the page alone.
- **A prototype, 2026-12-26, called on deck** (`called-on-deck.md`): `npm start called-on-deck`, by name only: three French vessels come out to look at the sloop on a day of mission 2's week. Not in the career; the user decides. Its plans: `npx tsx scripts/called-on-deck.ts`.
- **Built 2026-12-22, the new naval view, by request only** (`the-naval-view.md`, T183, T194; the user: "can go to main"): the deck page drawn anew at
  `/deck/?view=new` (`&quality=low` for a weaker card; `tools/deck/src/fine/`): sky, sea, ship, people, smoke, harm and sound. The page's alone, nothing in the game changes;
  today's view is the default until the user says otherwise. `stepMan` in `figures.ts` is shared by both views.
- **Built 2026-12-26, the officers' council** (`the-council.md`, T227; the breakfast held on the chart of the bay since 2027-01-01, "On the chart", T321): on a morning of mission 2's week the officers put forward plans that differ, and one is settled (`src/exercise/council*.ts`), and a vessel is cut out by night by a plan the captain settles, seen from the deck (`cutting-out.ts`), and so is a raid on any battery but Erquy's (`storming.ts`); its 39 pictures are
  cards with words, to be painted. **The Jersey pilot at sea** (T219, `src/orders/pilot-aboard.ts`). What was done that night and every question for the user: `docs/review/overnight-2026-12-25.md`.
- **Prototypes, 2026-12-31, the fight on deck** (`boarding-while-fighting.md`, B1 and B2): `npm start boarders` (you board a brig that still fights) and `npm start boarders -- --repel` (she boards you), by name only, not in the career (`src/orders/deck-fight.ts`, `boarding.ts`, `her-boarders.ts`). The history: `docs/references/boarding-cases.md`. Measures: `npx tsx scripts/boarding.ts`, `scripts/boarders-plans.ts [--repel]`. B5 (marines in the tops, guns that strike with the sides touching, muskets between ships) and the join to B4's ropes (`boarding-ropes.ts`) built the same day; seen from the deck page (`src/present/deck-seen.ts`, `tools/deck/src/melee.ts`), the ropes and the hurt taken below too (`ropes-seen.ts`, `tackle.ts`). B6, `npm start hand-to-hand`: an open-sea fight against a brig of our own size in which either may be laid aboard, by name only. B7, the captains' own judgement of boarding (`src/orders/boarding-mind.ts`: her captain may come, fear us, cut or keep us), built the same day; `npx tsx scripts/hand-to-hand.ts [--without]`. B8, soldiers aboard (`npm start hand-to-hand -- --soldiers 60 --her-soldiers 30`, 0 to 60 of either, `src/orders/soldiers.ts`), the same day: boarding at once with sixty is quicker than the guns, dearer and less sure.
- **Built 2027-01-01, the captain goes aloft** (`the-captain-aloft.md`, T312): "go aloft" or F7 in any level, where there is no fight (`src/orders/captain-aloft.ts`); a harbour looked into from the crosstrees, `npm start look-in` (and `look-in-<harbour>`, by name only) and, in a career, at each harbour looked into in mission 2's week (`src/orders/harbour-look.ts`, `src/cli/look-in-level.ts`).
- **Built 2027-01-01, going home as one order** (handoff log, "Going home, one order"): "head to port" and "head out to sea" end a day's work in any level that has an end to be asked for (`src/orders/going-home.ts`).
- **Built 2027-01-01, the gunnery corrected** (`docs/review/shot-through-the-side.md`): a ball that skips keeps more of its speed, and a brig's side is thinner at her guns; every fight is shorter and dearer than in any figure measured before.
- **A prototype, 2026-12-31, level 3's fight** (`level-3-the-fight.md`): `npm start picket`, by name only: a French corvette that must get past us to her fleet, and a frigate that comes for her. Not in the career; the user decides. Its plans: `npx tsx scripts/picket.ts`.
- **Built 2026-12-30, the public site** (`the-public-site.md`): the whole game in the player's browser at https://science.github.io/at-your-peril/ , published by hand (`gh workflow run site.yml`). No page may use an address that begins with `/`, and a new kind of file goes on the list in `tools/site/gather.ts`. Every browser plays what Node plays: in `src` write `Maths.sin` and the like (`src/core/maths.ts`, T296), never Math's own. The players' edition has the pilot's channel in mission 2; the terminal's careers have it with `--channel-night` until the user has replayed it.
- **Being built by the user's word of 2026-12-31: mission 3** (`mission-3-plan.md`: the picket, the fleet and the news; `npm start level-three`, by name only, not in the career), in place of the shape of `mission-3-sketch.md` (storyboard in `mission-3/`) and `the-fleet-is-out.md`.
- **A prototype, 2027-01-01, the road home with the news** (`level-3-the-news.md`, level 3's second half): `npm start the-news [-- --hurt] [--hermine]`, by name only: from the chart book, any passage laid off and carried out in hours, Jersey and who goes on from there, and what came of it in letters. Not in the career; the user decides. Its roads: `npx tsx scripts/news-roads.ts [--hurt]`. Joined to the fight, `npm start level-three` (`level-3-joined.md`), by name only too: what the fight left goes on to the chart (`src/cli/level-three.ts`).
- **A prototype, 2026-12-25, waiting on the user's play: the cutter game** (`the-cutter-game.md`): the boat taken in through the surf in the first person, a page by itself (`npm run cutter`,
  port 5190; rules in `src/exercise/cutter/`, scripted officers `npx tsx scripts/cutter.ts`). Nothing in the main game knows of it.
- **Built 2026-12-30, learning the ropes** (`learning-the-ropes.md`): the edition for players (`npm start -- --players`, what the public site runs), ten lessons (`npm start learn-talk` and the rest, `src/learn/`; the tenth, boarding a ship that still fights, `src/learn/boarding.ts`, 2027-01-01), and the book that says what is best done now, in the lessons and the trials and never in the career. A test sails each by the book's words alone; a change to what an order does may turn it red.
- **Built 2026-12-18, words aboard** (`words-aboard.md`, T108): an order in a landsman's word ("two points to the
  left", "speed up", "stop") is carried out and answered in the sea's ("Two points to larboard, aye aye, sir."), the
  word of it once a game (`src/command/landsman.ts`, `src/cli/sea-words.ts`); "turn her round" asks tack or wear;
  `help aboard`. "Veer to fire" as the yaw waits on 4b's yaw.
- **Built 2026-12-11, bow and stern chasers** (`chasers.md`): each class's chase guns
  (`ShipClass.chasers`) shifted to the bow or stern ports by "shift guns to the bow ports"
  (`src/orders/chasers.ts`), bearing ahead or astern and laid on the pitch under "fire as they
  bear"; forbidden in the exercises; Jev and the model read the `chasers` intent.
- **Built 2026-12-11, make for and intercept a ship** (`make-for-and-intercept.md`, ticket T3):
  "make for the brig" chases her by her bearing; "intercept the brig" steers for where the two
  would meet by the watch's figure (`src/orders/chase.ts`, `interceptTime` in `core/relative.ts`);
  Jev and the model read the `intercept` intent.
- **Built 2026-12-10, fog for every ship** (`fog-for-every-ship.md`, ticket T2): other ships'
  commanders see only what their own book holds (`sightOf`); the opposing captain searches for a
  ship lost in fog and thinks again when she is sighted.
- **Built: signalling the prizes** (`signalling-prizes.md`, go-ahead 2026-12-11): a prize master in every
  prize (`src/orders/prizes.ts`) with standing orders to keep two miles from the enemy and a pendant; flag
  signals he knows by heart (heave to, close, follow, a course and distance, sail to port, keep distance,
  annul), read and answered with the jack; the deck order `signal-vessel`. Work parties
  (`src/orders/parties.ts`), shared with the balance worktree's sail bending, hold the pumps' men.
- **Built: balance and spare sails** (`balance-and-spares.md`, the
  user's direction 2026-12-10, answers 2026-12-11): the master keeps a damaged ship balanced with the sails
  (`src/crew/balance.ts`, proved on every class by `./scripts/test.sh balance`); sails taken out of
  action in a test (`src/trials/damaged.ts`); spare sails bent from the sail room by the mast's topmen,
  a party off the sail trimmers at quarters, and the sailmaker (`src/crew/bending.ts`,
  `src/orders/spares.ts`; "bend a new fore topsail"). Part 3, built: bending by crew, lockers by
  class, the boatswain's times (`src/orders/rig-work.ts`), what presses a ship (`src/orders/pressing.ts`),
  the spare topsails got up, hauling off to refit, ours and the coded captain's (`src/orders/refit.ts`),
  storm canvas bent in place (`src/ship/storm.ts`), and T13. B4 is not built; T12 may go ahead now that the
  rudder's drag has landed (T50). Choices for the user's review: questions 16 to 21 in `docs/review/balance-and-spares-questions.md`.
- **Built 2026-12-14, the rudder's drag and pitch** (`rudder-and-pitch.md`, ticket T50): helm costs her way
  (`rudderDrag`, a foil's induced drag, stalling past 35 degrees), the helmsman eases small calls for helm
  (`ease`), she pitches at the encounter period and pitching in a head sea costs drive (`pitch.ts`); every sail
  table regenerated. Its "Status" says what moved and the faults found.
- **Built 2026-12-18, sweeps, the first half** (`sweeps.md`): the Albatross, the gun-brig and the lugger row in a
  calm, 1¾ to 2½ knots (`src/orders/sweeps.ts`), the men from the watch or the after guns, tiring after an hour;
  "out sweeps", "man half the sweeps", "in sweeps", "relieve the men at the sweeps"; the master and the first lieutenant
  offer them; sweeps shot away; the French sweep by their routines; in a calm nobody tacks or wears (`closestToWind`);
  the demo is `test/cli/sweeps-demo.test.ts`. The words taught to Jev and the model at the re-record of 2026-12-19.
- **Built 2026-12-18, sailing directions** (`sailing-directions.md`, T104): `directions` below reads the book for the
  coast she is on (`src/coast/directions.ts`): Faden's *Petit Neptune Français* verbatim for Cape Frehel, La Fresnaye
  and Bréhat, the master giving his French fathoms in ours; Erquy road the game's own ("the Jersey pilots"); each set
  sailed safe by `test/coast/directions.test.ts`.
- **Built 2026-12-30, the boats' guns** (`boat-guns.md`, T292): the launch's 12-pounder carronade, shipped in the room of eight men by a raid's plan or "put the carronade in the launch", and swivels in the launch and the cutter; they cover a party at the beach. `npx tsx scripts/boat-guns.ts` measures them.
- **Built 2026-12-11, towing** (`towing.md`): a hawser between two ships as a damped spring
  (`src/orders/tow.ts`, one of `ShipState.pulls`), jerked by the sea, parting past its strength; a hulk
  is the hardest tow, a ship under a little sail the easiest; "take the brig in tow", "cast off the
  tow"; Jev and the model read the `tow` intent.
- **Built 2026-12-12, T16, the engine made quicker from profiles** (`./scripts/test.sh profile`;
  handoff log "T16"): about 1.8 times on the bench's step and 3 on a sail-table ladder, the game
  unchanged. Round two (T173 part 5, 2026-12-21): `stepShip`'s body, the brace search and the spars' stress, the
  bench's step 8 to 14% less and a ladder 27% less, the game unchanged to the last bit; whole fights move 1 to 2%,
  their time now spread thinly over the orders layer (handoff log, "T173 part 5").
- **After that:** the whole game's design, `the-full-game.md` (2026-12-16; the roadmap now goes
  mission by mission, each with a piece of the career frame), and the second mission,
  `a-particular-service.md` (agents landed on the Breton coast, 1796: the coast, depth, tides,
  night, boats ashore and batteries), both in the user's interview. The third, `the-fleet-is-out.md`
  (the Brest fleet for Ireland, December 1796: watching it out and carrying the news), is planned, with its
  research note `docs/references/the-brest-fleet-1796.md`, and held until the UAT of missions 1 and 2 (T146).
  More Pelican missions come before post rank: the proposals are `the-pelican-chapter.md`, for that interview.
- **How the work is done:** a plan in the repo, the user's go-ahead, then built test-first. The
  user does UAT in the god view, so each new system lands with its god-view layer and a REPL demo
  script. Land on `main` after each green phase; keep the decision log and the handoff log
  current.
- **Work is handed out, not done alone** (the user, 2026-12-27): see "Many hands" below. A session with separable work to do
  starts subagents for it without being asked.
- **The user's decisions come by interview** (the user, 2026-12-11): a consultant session asks the
  questions a few at a time and keeps the answers as tickets in `docs/design/tickets.md`, handed
  out between UATs (`docs/design/the-consultant.md`). When questions pile up (three or more
  questions files under `docs/review/` with open questions, or work in several sessions waiting on
  the user), say so to the user in one line and suggest starting one. While a consultant is
  running, send questions to it rather than writing a new questions file.
- **Every order goes through the parser** (decided 2026-12-07): no order is matched by a fixed
  list of phrases. A new order needs an `Intent`, a lexicon frame, lexicon and Jev fixture lines, a
  Jev verb and a Jev re-record (`command-system.md`, "Every order goes through the parser");
  `test/command/coverage.test.ts` checks the first four. No model kind and no model lines: orders
  are read by Jev alone by default, the model tier frozen behind `--model` (T148, the user,
  2026-12-20; `jev-only-orders.md`). The game's own controls (help, status, time, the board) stay
  typed commands.
- **The narrator's voice** (the user, 2026-12-23): every line that sets a scene or tells what happens in it is written by `docs/references/narrator-style-guide.md`; what people say, by `period-language.md`.
- **Help and the player guide:** every player-facing change (a new order, command, rule,
  officer behaviour or option) updates its topic in `src/cli/help.ts` and its page in
  `docs/player/`, then `npx tsx src/cli/help.ts --write` regenerates
  `docs/player/commands.md`. `test/cli/help.test.ts` fails if the help's examples stop working,
  a session command is undocumented, a guide link breaks, or the reference is stale. It cannot
  tell whether the prose is still true, so read the page you are changing.
- **Credentials:** none are needed for milestone 2. The Jev spike and the game master will need
  a TypeSafe key and an Anthropic key. Read them from environment variables; never commit them
  or ask for them in chat.

### Setting up a new machine

- Node 22 or later, then `npm install` and `./scripts/test.sh` (expect it all green).
- The pages: `npm start` builds them if need be and serves both (T112): play on the deck at
  http://localhost:5174/deck/, the god view at http://localhost:5174. `npm run build` builds them all.
- The browser tests and the pictures need Chromium: Playwright is a dev dependency (2026-12-10),
  so `npm install` brings it, and `npx playwright install chromium` fetches the browser once
  (again after Playwright is upgraded). Then `./scripts/test.sh viz` and `./scripts/test.sh deck`.

### Originality

The game is *themed on* the period and the novels' tone. It is not an adaptation. Do not use
O'Brian's characters, ship names, plots or prose. Historical people, ships, places and events
are fair game.

## Commands

- `npm run game [level] [--seed N] [--autopause normal|aggressive|off] [--no-autopause] [--dev] [--viz [port] | --no-viz] [--replay file] [--offline] [--model] [--no-journal] [--station exercise] [--save name] [--no-save] [--damage umpires|real] [--escorts as-now|coordinated] [--calm] [--nerve] [--company q,b] [--skills role=n,...]`:
  the text prototype (`npm start` takes the same). Without `--seed` each game started draws its own
  seed and prints it (`captain-by-the-labels.md`, V1); tests and tools always name theirs. The first command's escorts fight together under the commodore's orders (`the-escorts-together.md`, the default since T72); `--escorts as-now` has each fight alone, as before; kept in the game's header. `--calm` plays any level in a flat calm all day, the level's own breeze put off (to try the sweeps; also kept in the header). `--nerve` turns on the ship's company in action (T111: our nerve, the remedies, the captain struck down), off by default while it is built; kept in the header. `--company q,b` sets our company's quality and belief for UAT (0 ordinary, about -3 to +3; `play.ts new` takes it too; kept in the header). `--skills surgeon=1,second-lieutenant=-1,first-lieutenant=1` sets our officers' skills for UAT (K6; with `--nerve` only; kept in the header). With no level named, the level menu
  (`docs/design/level-menu.md`, `src/cli/levels.ts`): every level, completed ones marked; quit in a
  level returns to it, quit at it ends. The trials played alone are recorded in
  `saves/<name>.levels.json`. `working-up` is every trial on one board;
  `--station <exercise>` starts it at that exercise's start (UAT). Working up saves progress to
  `saves/<name>.json` (gitignored; `--save name`, default `captain`; `--no-save` keeps none). Normal auto-pause (the default) lets routine
  reports run on (sail set, a tack done); aggressive stops for everything. Type `help` in the REPL for the orders; they
  may be given in plain speech ("set a course ESE 9.3 cables", "wear, then steer south"). With
  keys present, lines the lexicon cannot place go to Jev, and to Claude only with `--model` (T148); `--offline` stops both. The
  sea trials are scenarios too (`working-up` holds them all on one sea): `out-and-back`, `out-and-back-tide`, `windward-leeward`,
  `triangle`, `narrows`, `bring-to`, and of working up's second part `hoy` (board the hoy) and `boat`
  (follow the cutter; she opens hove to by its mark boat). `sail-drill` is all plain sail in a wind rising from force 4
  to force 7 within the hour, to try every way of working the sails. Mission 2's pieces, each a level: `landing`
  (the agents put ashore at night, `night-and-boats.md`), `anchorage` (anchoring in a rising gale,
  `anchoring.md`), `raid` and `raid-night` (Erquy's battery taken from the land side, `batteries.md`), and `the-week` (the six days
  between the landing and the pickup, laid off by hours on the chart, `the-weeks-plan-as-built.md`, with the officers called to council over it, `the-council.md`; started by name, not in the menu). And
  `pilotage`, a trial on the same coast: into Erquy roads on a falling tide (`the-coast.md`, CS12).
- `npx tsx src/cli/career.ts show [--save name]`: the career save with its hidden numbers (standing, regard, the
  ledger, the path), for UAT; the player's papers (`papers` at the menu) tell them only in words. `career.ts log [--who carrow]
  [--save name]`: the career's event log (T214): each event, whom it moved, and what one person knows. Last, what waits to come back (T217, `hooks.ts`), which a player is never told. `career.ts service --save <new name>`: a new career standing at mission 2, the first counted as par (UAT).
- `npx tsx scripts/yes-man.ts [level...] [--seeds 1-3] [--turns 150] [--out folder]`: levels played by a captain who does only what his officers say: how each ended, and any two offers that undo each other. Run it after a change to what officers offer.
- `npx tsx src/cli/journal.ts [files...]`: the UAT report on the parse journals that `npm start`
  writes to `journal/` (gitignored): lines not understood and what came next, questions asked
  back, answers to the officers, orders belayed within 30 s, and lines the lexicon could learn.
- `npx tsx src/cli/journal.ts replay <file> [--every 30] [--from 0] [--extra 0]`: play one journal
  again into the game as it is now, at its recorded game times: what the game says to each line,
  the ship's true state between them (orders, the master's tasks, where she lies from each vessel,
  the sails), and what would have stopped the game. It calls no service.
- `npx tsx src/cli/play.ts new <level> [--seed N] [--game file] [--damage umpires|real] [--escorts as-now|coordinated]` (no `--seed` draws one), then `play.ts move <game> "<order>"
  ... [--for minutes] [--no-picture]` and `play.ts look <game>`: play a game a move at a time from the command
  line (for an agent, or UAT before the user plays). The game is its command log (`games/`,
  gitignored), with the damage mode in its header; each move starts from the game kept beside it
  (`<game>.snap`, `src/cli/keep.ts`) when that was kept for exactly this log by exactly this code, else
  replays it, then gives the orders, runs on at most `--for` game minutes (10)
  stopping for whatever the auto-pause stops for, and prints what the player would read and the
  status. Offline, the coded opposing captain; nothing of his mind is printed. With Playwright and
  a built page each move also saves a picture, the god view under the captain's eye
  (`<game>.<time>.png`), and the frames (`<game>.frames.jsonl`, opened by the page's Open); with
  the captain's view built (`npm run deck:build`), the same moment from the quarterdeck
  (`<game>.<time>.deck.png`), or, with the captain below, the chart (`<game>.<time>.chart.png`).
  Replay it in the god view afterwards with `npm start -- --replay <game>`.
- `npx tsx src/cli/play.ts career new <name>`, then `career say <name> "<line>" ... [--seed N]` (the career's
  prompts: birth, name, pages, scenes' choices, the skip and the reload), `career move <name> "<order>" ...` (a day at
  sea, as `move`), `career look|papers|inspect <name>`: the career played a step at a time (`src/cli/play-career.ts`,
  T78), kept under `games/career-<name>/`. For agent UAT of the career.
- The deck's graphics bench (`the-deck-drawn.md`, "The graphics bench"): `npm start -- --replay
  tools/deck/bench/sham-close.jsonl`, then open `/deck/?bench` (or `?bench=quick`,
  `&only=glass,layers`) in the browser to be measured; the report is kept in `bench/`, and
  `npx tsx scripts/deck-bench.ts [file] [file]` prints one or compares two (`--last 2`).
- `npm start` serves both pages (T112; `--no-viz` the terminal alone, `--viz <port>` another
  port): it prints the deck's address first (`Play: http://localhost:5174/deck/`), then the god
  view's (`http://localhost:5174`), and builds a page first that is older than its source or not
  built (`src/cli/page-age.ts`). `npm run build` builds them all; `viz:build`, `deck:build` and `scene:build` one each. A career's scene in paintings is served at `/scene/` when the career comes to it (`the-lightbox.md`), and the chart of the bay on the mornings of mission 2's week (`/scene/week.html`, T227). `record <file>` in the REPL writes a command log that `--replay`
  re-runs exactly.
- `npm run site:build`: the public site in `tools/site/dist`; `npx tsx test/site/serve.ts` serves it as GitHub would; `./scripts/test.sh site` plays it in a browser (`SITE_BROWSER=firefox`, `SITE_URL=<address>`).
- `npx tsx src/cli/help.ts --write`: regenerate `docs/player/commands.md` from the in-game help.
- `./scripts/test.sh loop`: one red or green step: the type check and every test added or changed on this branch, alone.
  `./scripts/test.sh check <test file>...`: the type check and a minute of the test files named (`--whole`: all of them). `./scripts/test.sh`: the type check and every test (coord runs it on staging;
  see Running Tests for which to run when).
- `scripts/gate.sh status`: who holds the machine's memory and cores just now (the gate, T173; Running Tests,
  "Several sessions share the machine"). `scripts/gate.sh --mb N --cores N --label "..." -- <command>` runs a heavy
  command of your own under it.
- `./scripts/test.sh guard`: the type check, then a minute of the tests nearest the change; `coord land` runs it.
  `./scripts/test.sh smoke`: the type check and the old smoke set (`test/smoke.txt`), by hand only.
  `./scripts/test.sh files <file>...`: the named test files that exist in this tree (coord's reruns).
- `./scripts/test.sh golden [save|check] [scenario...] [-v] [--no-names]`: the golden-hash check
  (`scripts/golden.ts`). It plays every scenario through fixed orders at seed 1 and prints one
  hash each, of every frame and printed line. `save` keeps them as this checkout's baseline
  (`.golden/`, gitignored); `check` fails and names the first printed line that differs. For
  changes that must not alter the game.
- `./scripts/test.sh bench [case...]`: what one step of the world costs, in microseconds, and how
  long par takes (`scripts/bench.ts`). Nearly all the suite's time is the world step: run it
  before and after a change to the engine, on a quiet machine. Each case prints a hash of the game
  it played, the same on every run of the same code.
- `./scripts/test.sh profile [case...] [--top 25] [--no-inline] [--callers name] [--time N]`: the
  engine under the V8 profiler (`scripts/profile.ts`, T16): the functions that cost most by their
  own time, by their time with what they call, and what the heaviest call. Cases: the bench's,
  `par`, `first-command` and `first-command-real` (the most ships), `sham-fight`, `ladder` (a sail
  table's). `--no-inline` stops V8 counting small functions as their callers' own time;
  `--callers` says who calls a function; `--time N` times each case N times with no profiler, for a
  before and after. Under `tsx`, `__name` and `(native: set filename)` are its keeping of closures'
  names, which vitest does not do: hoist a closure out of a hot function if they weigh.
- `./scripts/test.sh slow [pattern...]`: run the tests and list the folders, files and tests that
  take longest (`scripts/slow.ts`).
- `./scripts/test.sh near [seconds] [--list]`: the tests nearest to what differs from main, up to so many seconds of
  work (120): those that import the changed files, the rarest first, and any test changed itself
  (`scripts/near.ts`). It says what it left out; `--list` runs nothing.
- `./scripts/test.sh traffic [days] [--before days] [--jams]`: where the time goes (`scripts/traffic.ts`): how long landings take
  to reach `main`, what waits and behind what, how the agents' time divides between writing, testing and waiting and whether there is room for more of them, which runs find the faults, the last day against the week before. Every run of
  `test.sh` and every landing is recorded of itself. The guard prints "Held up in the last day" when something has got worse, at most once in
  twelve hours: pass that on to the user in a line.
- `./scripts/test.sh counts [pattern...]`: how many tests there are, in all and in each folder,
  without running them (`scripts/counts.ts`, two or three seconds).
- `./scripts/test.sh command`: the order parser against the commands fixture, offline from
  recorded answers. `./scripts/test.sh live` calls Jev and re-records it (costs cents; reads keys
  from the gitignored `credentials/env.production`); the model's recordings are left as they are.
  `./scripts/test.sh live-model` re-records the model's half, only before `--model` is to be used.
- `npx tsx src/cli/lieutenant-corpus.ts generate|jev|report|review [--all]|import`: the officers'
  calibration corpus. `jev` asks Jev (paid, very cheap, `LIVE_JEV=1`; approved as part of the
  suite); `review` writes `docs/review/lieutenant-labels.txt` with the close calls only (`--all`
  for every situation); `import` reads the user's labels back.
- `npx tsx src/cli/captain-corpus.ts generate|score|jev|claude [--unsure]|report|review [--all]|import`: the
  opposing captain's corpus (`the-opposing-captain.md`, P7): every decision of nine seeded sham
  fights, coded captain against coded captain, in `test/fixtures/captain/situations.jsonl`, each
  with the facts the coded rules read. It carries no labels and is regenerated whenever the game
  changes. The labelled situations are kept apart, with their facts, in `labelled.jsonl`
  (`captain-by-the-labels.md`, L1); `score` prints how many labels the coded rules agree with and
  each that they do not, and `test/cli/captain-labels.test.ts` holds a floor. `jev`
  (`LIVE_JEV=1`) and `claude` (`LIVE_GM=1`) ask about the labelled situations, are paid and need
  the user's approval; `review` writes `docs/review/captain-labels.txt` from the live corpus, and
  `import` adds its labels to `labelled.jsonl`. `npm start sham-fight -- --live-captain` has Jev and Claude
  command the *Circe* (paid; gated on the labels).
- `npx tsx src/cli/match.ts [--pairing coded|swapped] [--seeds 1-8] [--jobs N] [--write]`: sham fights between
  the captains (`the-opposing-captain.md`, P8), each ship coded or live, reported side by side (coded matches are
  shared among worker processes, as many as the gate has room for, and so are the fight measure's games,
  `./scripts/test.sh escorts`: T173 part 4; `--jobs 1` plays them in turn);
  `--write` keeps them in `docs/review/matches-<pairing>.txt`. `jev-circe` and `jev-both` are paid
  (`LIVE_JEV=1`, the user's approval).
- `npm run trials [-- cutter]`: sea-trials report for the Apollo class (or the cutter) against
  its targets, with a polar.
- `npx tsx src/trials/calibrate.ts [apollo|cutter] [iterations]`: refit a class's hull and rig
  coefficients (slow: about 8 minutes for the cutter).
- `npx tsx src/trials/sail-table.ts [class id...]`: regenerate the sail tables
  (`src/trials/sail-tables/`): each plan's speed and its ladder of spilled sails, for every class
  in `SHIP_CLASSES` or those named. About three and a half minutes for a frigate on seven workers
  (T173 part 3; it asks the gate, and takes the workers there is room for). A
  class whose hull, rig or sail plans change needs it again: `test/trials/sail-table.test.ts`
  fails on a stale or missing table. **A change to how a ship sails (the step, the trials) bumps
  `ENGINE_VERSION` in `src/trials/sail-table.ts` and regenerates every class in the same landing:**
  the version is part of each table's fingerprint. `--calm` makes the flat calm's tables alone
  (`sail-tables/calm.ts`; a whole table makes them too). `--out <folder>` writes a table there and not
  into the game, to compare (`npx tsx scripts/sail-table-diff.ts <a> <b>`).
- `./scripts/test.sh ways [trial...] [--seeds 1-8]`: a trial sailed by the master the normal way
  (par) and by its smart way or a candidate, side by side (`scripts/ways.ts`,
  `docs/design/the-smart-way.md`). Run it on the hoy before and after a change to
  `src/crew/alongside.ts`.
- `./scripts/test.sh stages [--seeds 1-8] [-v]`: the hoy's trial by the normal way and by the
  intercept, stage by stage (`scripts/hoy-stages.ts`): when she is up with the hoy, the close
  work, the grapnels, and whether she touched the hoy before she was fast. Run it before and
  after a change to `src/crew/alongside.ts`; the whole trial's time at a few seeds is mostly the
  grapnels' dice.
- `./scripts/test.sh keeper [course...] [--seeds 1,2] [--turns] [--class id] [--wind kn] [--speeds a,b,c,d,e] [-v]`: how well the master keeps
  a speed (`scripts/keeper-bench.ts`): the time to come within a quarter of a knot, how far she
  runs past, how well she holds it, the changes at the braces and the most helm. Run it before
  and after a change to `src/crew/speed-keeper.ts` or to the tables. In light airs give `--speeds` she can make: the bench says when one asked is above her best tabled plan.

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
4. **Fix and verify.** Run the proving test to confirm it passes, with the tests beside it
   (`./scripts/test.sh loop`). The whole suite is run once, when the work is landed
   (Running Tests), not after each fix.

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

**Which tests to run when** (`./scripts/test.sh` is the one way in; do not call `vitest` or `tsc`
directly when it covers the case):

1. **Each red and each green step:** `./scripts/test.sh loop`. The loop is the classic one (the user, 2026-12-27): write a
   test and run it red; write the code and run it green, with every test that has accumulated in this loop; repeat.
   `loop` finds those tests itself: each test added or changed since this branch left `main`, committed or not, and
   runs them alone and not the files they stand in, with the type check beside them (`--list` says which). It takes
   seconds, so run it at every step. No guard, no folder, no `check` of files beside yours and no suite belongs inside the loop.
   When the piece of work is green, commit and land it: nothing more is to be run by hand. `check <test file>...` is for a file you
   have a reason to doubt. It runs a minute of what is named, says what it leaves to staging, and runs a file named by itself whole;
   `check <file> -t "words"` runs one test by its name.
   Type errors do not stop the tests, so a red step shows both. Other narrow runs: `./scripts/test.sh <pattern>...` (tests only),
   `typecheck`, `trials`, `command`, `viz`.
2. **A change that must not alter the game** (a refactor, a speed-up): `./scripts/test.sh golden
   save` before and `golden check` after.
3. **Before landing:** nothing more by hand once the loop is green. `coord land -m "..."` runs the guard
   (`./scripts/test.sh guard`): the type check, then the tests nearest your change, up to a minute of work. That is the smoke test: it
   answers "did I break something near by?". It is short on
   purpose (the user, 2026-12-27): some faults are found on staging instead, within the hour, and mended in the loop.
   Do not run whole folders or the old smoke set first: that was most of the machine's load. It then puts your branch on the `staging`
   branch and returns at once. coord runs the whole suite on staging in the background, under the machine-wide
   lock, for several landings at a time. It type-checks the batch first (`precheck` in `.coord.json`), and a batch whose types
   are wrong runs no tests. The guard waits behind other guards only, never behind the suite. When the suite is green, `main` moves up to it and your work has landed. Do not
   run the whole suite yourself before landing, and do not wrap `coord land` in `flock`: coord takes the lock for
   the suite it runs. `coord staging` shows what is staged, the suite running and the last green.

   **Staged is done: go on with the next thing** (the user, 2026-12-28: "changing the landing rule so that agents aren't waiting
   around for tests to run or code to be accepted"). Nobody sleeps in a loop on `coord staging` or `git log`, and nobody holds back the next piece of work
   until `main` has the last. Build on your own branch, which has it already. The suite runs seldom on purpose, on six
   landings or half an hour of them (`batch` in `.coord.json`), so `main` may be an hour behind. `coord staging run` starts it at once: only when the user is
   waiting to play what is staged, or another session's work cannot begin without it.

   **If coord ejects your landing,** a message at your next prompt says so and names the test files that failed.
   It means: the whole suite on staging went red; the failing files were still red when run again (so not a
   flake); and running them at each landing of the batch showed yours as the first at which they fail. Your
   commits were taken off staging and are not on `main`. The landings after yours were kept. To mend it: `coord
   sync` (it rebases onto `main`, never onto staging); run the named files with `./scripts/test.sh check --whole
   <files>`, make one of them fail in the loop and mend it there; `coord land` again, with whatever else you have ready by then. If the failure cannot be yours (a
   file your change cannot reach, failing in a way that has nothing to do with it), say so to the coordinating
   session rather than landing again unchanged.

   Sync from `main` only. A landing on staging is not landed until `main` has it, and `coord end` waits for that.

**The whole suite is not a formality.** About one landing in nine broke a test in a file the session had not
touched (2026-12-09 to 18: 58 red suites, 116 of their 119 failing files not the session's own;
`docs/review/smoke-set.md`). Mostly they were the games played through the REPL (`test/cli`, 40 of the 58) and the
officers and orders (`test/orders`, 18). The guard catches few of these before
landing (5 of 27, measured 2026-12-27); the suite on staging catches the rest, and ejects the landing that caused them.

**Staging runs the tests a batch can have broken, and not all of them** (`./scripts/test.sh staged`, 2026-12-25): those whose
imports reach a changed file, and those that read files or start programs; everything, when it cannot tell, and at least once in
twelve hours. The quick ones, of three seconds or less, go first, and if one fails the rest are not run
(`scripts/quick.ts`, 2027-01-01). So a test must import what it depends on, or read it by itself; nothing in `src/` is to be found by a path made up
at run time.

**Read what the script prints as it comes; do not pipe it through `tail`, `grep` or `head`.** It
is already short: no line for a test that passed, every failure in full, the summary, the type
check's result, and on the last line `test.sh: PASSED` or `test.sh: FAILED (exit N)`. Filtered,
it loses the failure or the verdict and the run has to be made again: in past sessions about one
run in five was the same tests run again with nothing changed. `TEST_VERBOSE=1` prints every line.

**Several sessions share the machine, and every heavy job asks the gate before it starts** (`scripts/gate.sh`,
T173). The gate is one count of memory and cores for the whole machine, kept as lock files under `/tmp/ayp-gate`.
Every run of `./scripts/test.sh` goes through it of itself (the type check, `check`, an area's tests, `smoke`,
`golden`, `deck`, `viz`, `profile`, the whole suite), and so do the sail table script, the fight measures
(`scripts/escorts.ts`) and the matches (`src/cli/match.ts`): there is nothing to type. A job that fits beside what is
running starts at once. One that does not fit waits its turn, and prints one line saying what it waits for and who
holds the gate: `gate: check demo.test.ts waits for 1324 MB and 2 cores; held now: sail tables (apollo) (...)`.
A check, the loop and the type check have a lane of their own (`--quick`) and wait only behind one another.
You need not know beforehand whether yours is quick: try it. One that has run for 60 seconds leaves the lane: it goes on in the
ordinary line if there is room, and otherwise is stopped, waits its turn there and begins again. The gate says which.
**That line is not a fault: leave the job to wait.** Do not stop it and start it again, and do not switch the gate
off to get past it. `scripts/gate.sh status` shows who holds what. A run of tests is given as many workers as fit
when it starts, between its fewest and its most: one to four for a `check` or the guard, four to
60% of the cores for the whole suite (7 on dev-1). Run a heavy command of your own under it too:
`scripts/gate.sh --mb <megabytes> --cores <n> --label "<what it is>" -- <command>`.

coord runs the whole suite on staging one suite at a time, under `flock /tmp/ayp-suite.lock` (`.coord.json`'s
`suiteLock`); that suite asks the gate like any other run. Each worker's heap limit is 2,048 MB
(`WORKER_HEAP_MB` in `vitest.config.ts`; T173 part 6, decisions.md, 2026-12-21): under 2,048 MB this Node runs the game
about 12% slower, so do not lower it to save memory; the gate keeps the machine's memory, and a worker asks it for
350 MB. A test file that runs out of heap at 2 GB is a runaway: find what it keeps. A test may take
five minutes before it times out: a guard against a hang, not a measure. A session that wants the whole suite for
itself (a broad refactor) runs it under the same lock: `flock /tmp/ayp-suite.lock ./scripts/test.sh`. Where the memory and
time go, and the tools to measure them (`scripts/memsample.sh`, `scripts/suite-mem.py`,
`./scripts/test.sh heap`): `docs/review/test-throughput.md` and `docs/review/performance-survey.md`. Give a new test its own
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

**The test counts are not kept by hand,** here or anywhere: `./scripts/test.sh counts` prints
them, in all and for each folder, in two or three seconds. Do not write the figures into this
file or into a landing summary: while they were kept here, every landing that added a test
changed the same paragraph, and the next landing's rebase stopped on it (decisions.md,
2026-12-06).

Tests that are slow, costly or that call external services must be **skipped by default** and
gated behind an environment variable.

## DRY Principles

Before writing new code, check whether a centralized service already exists for the concern.
Duplicating cross-cutting logic (randomness, time stepping, unit conversion, geometry and
bearings, wind and point-of-sail calculations) leads to subtle, inconsistent bugs. When a
second caller needs such logic, extract it into a shared module rather than copying it.

## Many hands: delegate without being asked

The user wants the most work done at once that the machine and the design can bear, and wants sessions to look for it
themselves (2026-12-27). This is the user's standing request for subagents in this repository: it takes the place of any general advice to start them
seldom. On the night of 2026-12-25 one session with up to ten workers brought 36 landings to `main` in six hours; alone,
sessions brought 0 to 9 in as long.

**If you lead a session** (you are not a subagent):

- **When to look:** when the user gives you a list or a night's work, when a plan is agreed, after each landing, and when a worker
  finishes. Ask: which of the pieces left do not wait on each other? Start those now, before going on with your own.
- **How many:** up to five at work at once, you included (`workers` in `.coord.json`; coord says when there is room). Fewer, if
  `./scripts/test.sh traffic` shows more waiting than running.
- **What divides well:** separate tickets; the steps of a plan that touch different modules; a level or prototype by name; the page
  (`tools/deck`) beside the engine; help and player guide after a rule is settled; research; an agent's play of a level (UAT); a
  fault with a clear reproduction, such as an ejected landing.
- **What does not:** two pieces in the same few functions; a design not yet settled; work smaller than its briefing; two sail table or
  fight measure runs at once. The engine's step, `CLAUDE.md`'s rules and the scripts have one worker at a time.
- **The briefing:** the task and how to know it is done; the plan and the files to read; what the user has decided, in the user's words where they
  matter; what others are doing and what not to touch. Point at files and do not retell them.
- **What a worker has staged is yours to see through.** It reports when its work is staged, and is done. Then run, as a background command,
  `coord wait <its worktree> --staged && coord end <its worktree>`. It ends by itself when the work reaches `main`, and tidies the worktree away. If the landing is
  ejected it fails (exit 3) and names the failing tests: send that to the same worker (SendMessage; it still knows the work), or to another with a briefing.
- **You keep** the choice of work, the design, the user's questions and the reading of what comes back. Do not sit waiting: go on with your own piece.
- **Do not wait for the user** to approve the handing out. Whatever needed the user's word still does: a new plan's go-ahead, paid runs beyond the budgets, what
  joins the career.

**If you are a subagent:** start none of your own. Work in a coord worktree of your own (`coord start`, or `coord join` in the one you were given), test-first with `./scripts/test.sh loop`;
land your own work, and when `coord land` says it is staged, report and stop. Do not wait for it to reach `main`, and leave the worktree as it is: whoever
started you sees to both, and sends it back to you if it is ejected. Report in a few lines: what is staged and in which worktree, what differs from the briefing, and questions for the user.

## Git Workflow

- Work on `main` unless told otherwise.
- A green full test suite is the gate for pushing.
- Never set up or trigger a deployment or release without an explicit user request.
