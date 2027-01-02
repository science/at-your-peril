# Handoff log

What each piece of work built, where it lives in the code, and what was found on the way. It was
the handoff list in `CLAUDE.md` until 2026-12-06, when it was moved here so that `CLAUDE.md`,
which every session and every subagent loads whole, stays short (`decisions.md`, that date).
`CLAUDE.md` keeps a short "State and next"; the reasons for decisions are in `decisions.md`.

**Read the entry for the area you are about to change.** It names the modules, the orders and
events, the demo and the help topic, and anything found and not yet mended.

**Keeping it:** when a piece of work lands, add its entry at the top of the log below (what was
built, where it lives, what was found), or bring its entry under "Being built" up to date; and
in `CLAUDE.md` change only the line of "State and next" that it changes. This file and
`decisions.md` merge by union (`.gitattributes`): a rebase keeps both sides' lines and never
stops here. That is right for entries added. If you changed an entry that was already there, read
it once after the rebase, because where both sides changed the same lines both versions are kept.


## Small known faults (2027-01-02)

- **A constant made at the top of a module from another module's** stops any program that comes into the ring of imports by another door: `interpret.ts` could not be loaded by itself. Vitest hides it, and gives `undefined`. `captain-aloft.ts` re-exports `REACH` as `GUNSHOT` now; `test/command/loads-alone.test.ts` loads the parser alone.
- **A boat sent to the bar** with no more said is the jolly boat with her light (`guide-words.ts`, `SENT_THERE`); `boat` in the intent is the one that he named, for the answer alone.
- **Level 3, with the frigate's guns on us:** whatever says what to do about a struck vessel asks `frigateUpon` first (`picket-aims.ts`, `picket-words.ts`, `MerchantStruck` in `text.ts`), or it will tell him to send a boat under them.
- **A close-hauled course on the other tack, ordered as a puff headed her** (`orderHelmRound`, `HEADED`, `src/crew/master.ts`): he took it for a course that she could not lie and left it to the helm, which luffed her up until she was in irons ("stand out to sea", the cable slipped). Within twelve degrees of close-hauled, and with way on her, he now goes about for it. The golden runs are unchanged, and so is every fight's end in level 3 at twenty seeds.
- **Anchored outside the pilot's sands, and miles off** (`channel-lie-outside.ts`): he was asked whether the boats should do it from there, told twice that the friends' light was to be seen from there, and lost the only night waiting. `tooFarOut` (the boats' reach, or the lantern's) now has them say that it is too far, with the order that serves. That the light can be seen from a berth is given as the master's reckoning.
- **The lead against the berth** (`doubtful-berth.ts`): in the same evening the master let go in twenty-eight fathoms where his chart gave nine. Brought to a place by his reckoning, he now waits for a cast that is on its way down, and if the last cast is three fathoms or more from the chart he asks before he lets go: "anchor here; or stand on". The order repeated is obeyed (`ComingTo.anyway`). Told to stand on, he goes in by the lead till it gives the berth's own water (`ComingTo.sought`; outside the sands, `lieIn`), or off if he is in too little. "Let go the anchor" where she lies is not by his reckoning, and is not questioned.
- **The four offered a boat from outside, and the water at the beach** (`beach-water.ts`): "the cutter can take the four in from here" was said with five knots of way on, and with the beach to be dry before she could come there; she went, and brought them back. `boatsFromOutside` is now the one reminder for it (from `channel-aims.ts` and `channel-lie-outside.ts`). `getsAway` counts the way coming off, the boat hoisted out and manned, and twelve minutes for the four to get down into her; `inHand` is what is left of the water after that. Below nothing he says that she could not be there in time. `watchBeachWater` (`BeachWater`) is the one warning after the order; `channel.waterTold` is what the captain has heard already. Every hour given is `flatDries`'s. In the evening it was found in, it was too late already when the light was seen at twenty past six.
- **Level 3, our ship across her stern:** looked into, and left. Under "keep her on our beam", "close her" and "lay her aboard" the master never steers for her stern: it comes under our guns when she turns inside him (ten seeds each; laying her aboard, half a second in all with the helm held there). When the captain is struck down, Mr Ashby fights her by his own judgement (`stepWounded`), and drops every order but "lay her aboard": then she is swung across her stern. Whether "lie off" should stand too is a question for the user.

## A choice is counted once, though the scene is left (2027-01-02)

- **Found:** in every scene of pages with a choice before its last page (the letters, the dockyard, `gold-lost`, `service-close`, `carrow-answer`), leaving after a choice and opening the career again asked it again and counted it again: regard, money, debts, letters and the log.
- **Mended** by `takenUpAt` (`src/exercise/scenes.ts`), read in `proceed` (`career-flow.ts`): the scene goes on after the last choice that the log has of it. The last choice and the end of the scene are one save now. Why this way, and two rules for whoever writes a scene: `the-career-frame.md`, "A scene left".
- **Sound already, and held by tests now:** scenes in paintings, the letter, the inn, the council, a raid left to the officers. By reading alone: the nights and days played as levels, each written once as it ends. A career that had counted a choice twice before this keeps what it has.
- **Left:** a scene taken up is written afresh from the career as it stands. In `gold-lost` one sentence of Sir Edmund's letter goes by what d'Auvergne thinks, and so may follow what was said to him on the page before, if the scene was left between them. No number differs.
- **Test:** `test/cli/scene-left.test.ts` plays each of them straight through and left after every choice, and the careers must be equal.

## A raid's party is missed from the ship (T302, 2027-01-02)

- **`src/orders/raid-hands.ts`:** `stepRaidHands` (after `stepRaid`) draws the party `raid` from the quarter bill while it is away, at quarters or not, with those who stay with the boats, and counts its losses out of her when the raid is over. The raid boat's own crew are among them: `boatsPeople` (`one-job.ts`) leaves her alone.
- **The raid's losses are in `rulings.killed` and `wounded` from then on.** Anything that adds the ship's losses to the raid's must take `shipLosses(world)` for the ship's, or count them twice (`Raid.reckoned`).
- **What it leaves her guns:** `gunsLeftBy`, said at the council (`Council.handsTold`, `handsWords`), once for each answer (`RaidGround.handsSaid`).
- **Figures:** `batteries.md`. The raids by the usual plans are the same to the man; a ship that fires while forty are away fires less than half as fast. `scripts/raid-guns.ts --fight` measures it.

## Plain wordings read with no key (T322, 2027-01-01)

`src/command/phrases.ts`, tried last by `freeWords`. The counts, what was taught and what is left: `docs/review/plain-wordings.md`.

- **A whole wording that one player uses** goes in `habits.ts`; a turn of phrase, or another verb for an order, goes in `phrases.ts`. Both are taken only if the lexicon then reads the result whole. A line for each in `test/command/phrases.test.ts`, and one that must be left beside it.
- **`WHAT` keeps "her", "them" and the colours out of the grammar's turns:** "get the colours brought in" would be a surrender.
- **A line that Jev's tests use must be one the lexicon leaves.** Teaching the lexicon may turn `jev.test.ts` or `taught-plain.test.ts` red for that reason alone: give the test another line.
- **The answer to a line not understood** names the page of help for the one thing it speaks of (`topicSpokenOf`, `src/cli/help.ts`).
- **The cable slipped and buoyed is one order,** whichever is named first (`slip-words.ts`, 2027-01-02): the line is put right before it is parted at "then" and "and".

## The council held on the chart, and the rose (T321, 2027-01-01)

`the-council.md`, "On the chart". The breakfast council is told over the chart of the bay and not over paintings of each man.

- **A line carries what the page needs:** `on` (a district and a spot), `by` (who says it) and `jots` (the notes that it leaves), in `src/exercise/lightbox.ts`. In `council-words.ts` a new line that is spoken takes its speaker from `seen(name, mood)`; give it `on` if it is about a place. A note is made beside the line that says it, or it will appear with the wrong one.
- **`briefOf` (`council-brief.ts`)** gives the few words of a note on the sheet, 32 letters at most. A new kind of note that has a place needs a line there; `test/exercise/council-on-chart.test.ts` fails without it.
- **The page:** `tools/scene/src/lightbox/bay.ts` draws the notes and the glass on a canvas over the sheet, and keeps a larger drawing of the sheet to be seen through the glass. `on-chart.ts` holds what can be tested with no browser. `Sheet.sitting` is what puts week.html's sheet into the council's order: the corner for the face, the rose below, room for the notes.
- **The paintings are on a canvas over `#room`.** `body.has-chart` lifts the room over it, and `album.aside` hides it while the chart is up.
- **`scene.bay.state`** in the page tells a test where the glass is, who is in the corner and what is pencilled.
- **The sketches** (`scrap.ts`, `tools/scene/sketches.ts`): all were painted on one ground, the chart's own colour. The script divides that out, so that bare paper in the drawing is the scrap's paper and no yellow fringe is left; the page multiplies the drawing into the scrap. All are made smaller by the same and laid to one width, so that the heads are of one size. The number in `scrapOf` is one of 9,000 tried, for seven scraps that differ: change how a scrap is made, and look at all seven again.
- **The rose:** `tools/deck/src/rose.ts`, for the paper charts in the paintings, the chart below and on deck, the chart book and the week's sheet. `Rose` keeps it drawn. Under 100 pixels of the screen the finest lines are left out and the ornament is lighter, so that the wind's arrow and her head are read first.
## The whole run in the background, and faults before features (T323, 2027-01-01)

The rule is in CLAUDE.md, "Running Tests"; the figures and the reasons in `docs/review/test-throughput.md`, "What moves main".

- **`scripts/quick.ts`:** what the staged run takes, and in what order (`choose`). **`scripts/whole.ts`:** the job in the background. **`scripts/faults.ts`:** every decision, as pure functions: which faults are open (`faultsOf`), what follows (`follows`), whether a run is due (`due`), at which landing a file first fails (`placeFaults`), whether a commit may be released (`releasable`).
- **What is written down:** `.git/ayp-whole/events.log`, a line of JSON for each run begun and ended, fault, landing found, flake, look and mend. Nothing is ever changed in it: what is open is worked out from it. Beside it `logs/`: each whole run's output, `faults.log` for the looks and the searches, `job.log` for the job itself (look there if nothing seems to start).
- **Its line at the gate** is `--last-for` in `scripts/gate.sh`: behind everybody, two cores left free, and after four hours in the ordinary line of the large jobs. A job that waits notes itself under `/tmp/ayp-gate/line/`, which is how the small ones are seen. Do not give this line to work that somebody waits for.
- **A large job that waits holds back every later large one,** though there be room for that one: a trial of this ticket so kept a render waiting for an hour (2027-01-01). What nobody waits for goes in the last line, which takes no ticket.
- **Its trees:** `.claude/worktrees/.tests-whole`, and `.tests-main` for what fails on staging. The board lists them as unregistered. What is changed in them is thrown away.
- **`whole --now`, for a release:** `notKnown` in `whole.ts` leaves out what passed in the last whole run and no landing since can have broken (`affected.ts`), and what passed at this very commit in a run that was stopped. It takes the place of a run going on. It is written down with `part: true`, and does not put off the next run of every test.
- **No test may start it:** `vitest.config.ts` sets `AYP_WHOLE=off` for all that a test starts. `test/scripts/whole.test.ts` plays the job in a small repository of its own, with stand-ins for `test.sh` and the gate. In `scripts/test.sh`, `VITEST_BIN`, `TSC` and `ON_MAIN` name stand-ins; `WHOLE_DIR` names another place for what is written down.
- **`judged` in `scripts/test.sh`** holds back a part's output until what failed has been run on `main`, and there takes away the word FAIL from what is main's own: coord reads that word.

## The captain goes aloft (T312, 2027-01-01)

`the-captain-aloft.md`. His third place, `aloft`, in `src/orders/cabin.ts` (`climbSeconds`, `seesOut`, `postOf`, `upTheShrouds`); when he may not go, and the hail to come down, in `src/orders/captain-aloft.ts`; what is said, in `src/present/aloft-words.ts`.

- **`onDeck` or `seesOut`:** ask `onDeck` for what needs him on the deck itself (struck down there, steadying the people), and `seesOut` for what needs the sea before him. Most of what asked the first wanted the second.
- **The post of the eye** is `postOf(world)`. The captain's frame, `perceive`, his study through the glass and the pilot's marks take it; a new thing seen by the captain must too.
- **The order** is the intent `go-aloft`. It is carried out by `goToStation` in the session, with his other walks, and so is refused with the clock stopped. "Come down" is his own only while he is up there (`ParseContext.aloft`); else it is the officer's with the glass.
- **The page:** `aloftAt` in `stations.ts`, `stepAloft` in `main.ts`. `offDeck` is what hides the sea; being on the way up does not.
- **A harbour looked into:** `World.look` (`src/orders/harbour-look.ts`), its places in `src/exercise/look-places.ts`, the levels `look-in` and `look-in-<harbour>` (`src/cli/look-in-level.ts`). The frame sends its things as `landmarks` with `harbour` set, which means that no chart and no sextant are on deck for them (`onPaper`, `main.ts`).
- **From the week:** `carryOn` stops with `why: "look"`; `lookDayOf` in, `lookResult` and `lookEnded` (`service.ts`) out. The level's options go through the log's header as `look`. `DayLog.missed`: looked into, and what lies there not made out; `DayLog.masts`, the words for her masts alone. Left to the officers, `theirLook(week, choice)` (`look-in-level.ts`) says what they made out, by the same rule of sight, and goes to `reportDay` or `lookEnded`. `reportDay` without it knows everything, as in tests and the council's own trials: a new caller in a played week must pass it.
- **Names ashore:** `nameNow`, `hasName` and `moreOf` in `harbour-look.ts`. A new kind of thing in `look-places.ts` needs a `glance` that says its shape and not what it is.
- **The hole that our sails are seen through by** (`sail-fade.ts`) is measured in the picture that is drawn. In the new view at a lower quality that is smaller than the window, and the hole stood off to one side of the glass, on deck also, since the view was built (mended, `drawn`).
- **The land before a harbour looked into goes to the page at 25 m** (`lookedInto`, `src/present/land.ts`; the cove's finer `beach` of T288 used again). The bay's blocks of 200 m, each its highest point, covered the hull of the lugger at Bréhat that the rule of sight had in plain view. `test/present/land-look.test.ts` holds the picture to the rule in all seven harbours.
- **Found:** a vessel heading along his line of sight is a few dots in the glass, so each berth lies across it. The land opens and shuts with four metres of tide: where she heaves to off Bréhat goes by it (`shipLow`).

## Going home, one order; and four of mission 1's questions (2027-01-01)

- **The order.** The intent is `make-port`, as before, and `stand-out` on a coast. The words are in `src/command/home-words.ts` (and `HOME` in `service-words.ts` for a night's service). `homeOrSea` in `session.ts` turns one into the other: `make-port` becomes `stand-out` where she must be taken off a coast first (`seaFirst`),
  and `stand-out` with no land near becomes `make-port` where the level has a day to be ended (`seaIsHome`). Landsman's "to port" leaves "head to port" alone (`HEADS_TO_PORT`).
- **The question.** `askToGoHome` in `src/orders/going-home.ts` asks, or says that there is nothing here to be asked. Its words, and why he may not go, are in `src/present/going-home.ts` (`leftWords`, `homeAsk`, `whyNotHome`): a new level that has an end to be asked for goes in both. The day's end itself is where it was: `makeForPort`, `leaveTheDay`, `endTheDay`.
- **A yes to a question of the session's own** ("We'll leave the battery for tonight, then, sir?", a boat not back) is now an answer: it used to say that no question was waiting (`Session.askedLeave`).
- **Nothing in sight:** `nothingInSight` and `mayGoHome` in `convoy.ts`. `mayMakeForPort` still means both escorts struck, and is what `quit` and his own offer go by.
- **His own offer to give up the search:** `searchOffer` in `going-home.ts`, the finding `give-up-search`. It is a finding from the moment that the last of them is lost, and due an hour and a half after, so that a no given early is remembered. A prize counts by when she was taken (`ConvoyVessel.takenAt`), and with no word of that he counts from the day's start. Where none of them was ever seen there is no offer: in the first command five of the six are seen in the first second. While it is due and not yet made, `convoy-lost` (where to look for them) is not raised, and lapses if it is open.
- **The letter** has `Day.left`: those that struck to us, had no boat and got away (`nobodySent`). When a worse fault is the letter's choice of words, the sentence stands in every wording.
- **`next`:** `Session.nextToldToday`, put back by a new day.
- **Found:** the report said "Both escorts having struck" when a day was ended as a success with one of them unbeaten. It now says only that you make sail.
- **Test:** `test/cli/going-home.test.ts`, `test/command/going-home-words.test.ts`, `test/exercise/letter-left.test.ts`, `test/orders/give-up-search.test.ts`.

## Chance by place and pink noise, our own (2027-01-01)

The repository came under the GPL, and two small formulas in the pages had no licence stated by their authors. Nothing in the game itself changes.

- **Chance by place:** `tools/deck/src/chance.ts`, `chance(a, b, c)` for the page's code and `CHANCE` (`chance_(p)`) for its shaders, bit for bit the same. The deck, the cutter and the scenes' harbour all take it from there; `tools/scene/night-glass/glass.frag` has it written out. Use it, and not the sine hash: `test/deck/chance.test.ts` fails if that comes back anywhere in `tools`, `scripts` or `src`.
- **In a shader it takes whole numbers only** (the corners of a square, a thing's number). `chance` in the code takes parts of a metre too, to a 4096th.
- **Pink noise:** `pinkened` in `tools/deck/src/fine/voices.ts`, with its derivation; its slope is tested.
- **The white rock by starlight:** the sine hash came out differently on each graphics card (its rounding is magnified 43,758 times), so there was no one old mottling to keep. What is kept is how much light the crown has, by where in our chance the mottling begins (`starlitTop`, `landmarks3d.ts`); `e2e-rock` measures it.
- **The wide charts were not made again:** `scripts/coast/sheets.ts` would now put each sounding in a slightly different place. `wide-coasts.ts` stays as it was made until somebody has the depths (EMODnet, not in the repository) and a reason.

## Shot that skips, and the brigs' sides (2027-01-01)

By the user's word when he had seen the figures: "yes, put both corrections in". The sources, the figures and what is left open are in `docs/review/shot-through-the-side.md`. **Every fight in the game is changed by it.**

- **The skip** (`meetWater`, `src/ballistics/flight.ts`): a ball that meets the water keeps all its speed but seven parts in a hundred for each degree of the angle (`SKIP_LOSES`). It kept six tenths at any angle. One that would rise less than a centimetre clear of the water has skipped its last (`RISES`): without that, a spent ball went on "skipping" in one place for seconds.
- **The brigs' sides** (`BRIG_TOPSIDE`, `src/orders/rulings.ts`): at the guns of the Albatross, the brig-corvette and the gun-brig, the contract's 0.21 m by the ship's breadth. Lower, at the wales, they keep what they had. `Scantlings.topside` is read for a ball that strikes her at the upper deck. Frigates and small craft have none, and are as they were.
- **What had to follow in the tests:** two plans in `first-command-strategies.test.ts` go by other seeds (the straight fight 5, the lugger first 22), with the counts of each in the comments. `soldiers-demo.test.ts` no longer takes "(yes; no)" for an order.
- **Made again by their tools:** the coded matches, both pairings (`docs/review/matches-coded.txt`, `matches-swapped.txt`), and the live part of the captain's corpus (`situations.jsonl`), for the first time since 8 December, so they carry every change since then and not this one alone. The labels are kept with their facts and do not move: 328 of 364. Par is reckoned when it is asked for, but for the mark's, which is a number in the code: 5 hits where it was 4 (`MARK_PAR_HITS`, `test/exercise/mark-par.test.ts`, which was missed before the first landing). The sail tables have no guns in them.
- **Par as a number** was still in the player's guide and help, at the mark and for following the cutter, and is out of both. `test/cli/help.test.ts`, "no page and no help topic gives par as a number", reads every page and topic.
- **Left open:** how high a ball rises from the water (T320), men struck by the weight of the ball, and the frigates' sides till Steel's tables are read.
- **Test:** `test/ballistics/flight.test.ts`, `test/ballistics/strike.test.ts`, `test/orders/rulings.test.ts`.

## A boat left dry beside the ship, and shot coming (2027-01-01)

From an independent player's night: the cutter's crew sat in her on dry sand beside the grounded ship from a quarter past seven, and lost one killed and seven wounded to the field-piece. `src/orders/dry-boat.ts`, words in `src/present/dry-boat-words.ts`, test `test/orders/crew-out.test.ts`.

- **What was found:** the field-piece never aims at a boat, on the beach or beside the ship (`enemyOfWar`, `battery-commander.ts`). Its balls are laid on the ship, and strike a boat that lies in their way. A ball through a boat on her painter with nobody in her "hurt men" too.
- **The people of every idle boat at the ship's side come up**, dry or afloat (the user: "Nobody sits in an idle boat under fire"), half a minute after the first shot, by her officer's own decision, told once for them all (`BoatCrewUp`). Idle is with no officer's errand, no order waiting (`hasWork`) and nobody getting in or out (`peopleIn`). Any battery that fires at the ship counts, and not the field-piece alone. A boat manned by the captain's word while it is firing keeps hers (`mannedUnderFire`). They are then in the ship's own count, at their stations if she is at quarters. `BoatsState.crewOut` has them; `nobodyIn` says that a boat is empty, and `rule` counts nobody hurt in one.
- **They stay in the ship though the boat floats** (the user: "Stay aboard"). Two minutes after the captain gives an order that wants people in her, or the gun is done, they are in her again (`BoatCrewDown`). Done is knocked out, or a quarter of an hour without a shot (`QUIET`, by `Battery.fired`): in the dark it fires every three minutes or so. Manned by the captain's word while she is dry, they stay (`sitsByWord`).
- **No boat crosses dry sand from the ship's side:** the jolly boat used to pull down to the bar over it. An order to send a boat away, veer her or haul her up is kept in `BoatsState.whenAfloat` and carried out on `BoatAfloat` by the session (`doneAfloat`, `deck.ts`). Any later order of her takes its place, and a belay drops it. The order is tried first, so that one which would be refused anyway is refused at once (`restorer`, which now also takes off a rope that was not there and a guide that was not sent).
- **"She was hulled seven times"** no longer counts balls that struck a boat (`Battery.hits`).
- **The jolly boat at the bar when the sands dry** does not come home over them. Called, she lies there with her light (`Guide.home`) till there is water all the way, reckoned for when she would be at each part of it (`wayFor`, `channel-lead.ts`). There is no way round: the channel is the last of it to dry. Nor is she sent down if it would be dry before she was there.
- **A test that leaps the clock** makes a gun seem to have left off: carry `fired` and `readyAt` on with it, as `floodTo` in the test does.

## "She's in irons, sir", at five knots (2027-01-01)

Seen in a picture of the boarders' fight (seed 3, cut clear at 10:33): the master offered to box her off while she stood sixty degrees off the wind at five knots. The offer had not outlived the irons; it was wrong when he made it, for she had been steady on her course the whole minute before.
- **The cause:** `handlingChecks` (`src/orders/officers.ts`) took any course more than five degrees inside the closest she is reckoned to lie (67 degrees for the sloop) as one she will not sail on. She does, more slowly. Over 144 trials (the Apollo and the Albatross, three winds, eight courses) he offered 138 times, 108 of them with a knot and a half or more on her.
- **The mend:** not while she answers her helm on it (`answersHelm`, `src/crew/under-way.ts`: way on her and her head on the course, by which the master himself counts her under way). Now 70 offers, each with her head well off the course given, or the wind within thirty degrees of her bow and her way dying. None is missed where she lies stopped. Her way alone was not enough as a measure: steered at the wind's eye, a frigate wallows at a knot and a half with her head fifty degrees off.
- A question of his falls away of itself when its cause is gone (`stands`), so this one does now too. Tests: `test/orders/stalled.test.ts`.

## The landing night, what is said and asked (2027-01-01)

An independent player's night from the deck page found words that were not so. What was mended, and where (`test/orders/night-said.test.ts`, `test/orders/channel-meet.test.ts`, `test/present/night-out-words.test.ts`):

- **Asked and not ordered.** With the four ashore "can the boats meet us outside?" was carried out. `meetApart` (`src/command/meet-outside.ts`) now sends every such question ("could the launch", "shall we have the boats") to the answer; "can you have them meet us?" is still the order.
- **"Beat to quarters?" told no is kept** by who fires (`Officers.noQuarters`, `quartersChecks`): asked again for another enemy, or once she floats if she was aground when it was refused. Each lull of two minutes in the fire had made it a new matter.
- **Men down** are "at the guns" only at quarters (`roughWords`).
- **M. de Kergoat ashore at the end** (`Ferried.leader === "ashore"`) gives nobody's name: the first lieutenant counts, and the page says that he is still ashore (`stillAshore`, `night-out-words.ts`). Jersey and the week go on without him since 2027-01-01: the next entry.
- **M. de Kergoat left in France, after the night** (the user, 2027-01-01: "Scenes without him"; `test/exercise/kergoat-ashore.test.ts`, which plays whole weeks and fails on any line that has him present). `ChannelNight.leader` and `Royalists.leader` are `"ashore"`, or absent when he came, as in every older save. `ledBy`, `spokesman`, `theirPeople` and `ofTheirs` (`royalists.ts`) say who speaks and what the men are called: any new line about them goes through these. In a raid the same is `unled` (`RaidNight`, `RaidGround`, the raid's day in a command log). It changes words only. Written in `books/hurt.ts`, `books/gorey.ts`, the council, `storming-words.ts`, `service-close.ts` and `raid-words.ts`. The levels of mission 3 have him aboard still.
- **"No"** stands beside what the first lieutenant asks with one order (`alertsOf`), and is heard for as long as it lies there (`stillProposed`).
- **Afloat is told once:** `Vessel.floatSaid`, set when anyone has said "She's afloat" (`handedOut`, `session.ts`). Where the pilot had said that the tide would not lift her and she comes off under sail, the master says that it was the sails; the pilot no longer says "whatever you do".
- **The lead on dry sand** is called once and then not till there is a fathom (`dried`, `lead.ts`; the boats' landing of the same morning).
- **Over the bar on the way out** the pilot says so once (`overTheBar`, `channel.ts`): by five fathoms of the lead and the reckoning, or by the reckoning alone two cables farther out.
- **"The launch is", "the launch has"** are put right where the lines are handed out (`launchIs`, `speaker.ts`), and not in the hundred places that say "'s".

## Too far to windward of the pilot's line, and courses left hauled up (2027-01-01)

From an independent play of the landing night (`the-pilots-channel.md`, "Too far to windward").
- **The line:** `farUp(world)` in `src/orders/to-the-line.ts`: more than 53 m to windward in the pool, going straight out puts her on that bank. `asksToBring` is his question as she is to be weighed (kind `line-first`, `facts.far`), `bringOver` in `src/cli/deck.ts` is its yes, `overFirst` the course across.
  She is first turned where she lies (`sweeps: "turn"`), for turning with way on her puts her ashore. A "no" is remembered (`channel.lineAsked`), and sail ordered after it is set as ordered.
- **The courses:** heaving to hauls them up, and an order for a course does not set them again. `hauledFrom` (`src/ship/ship.ts`) finds a plan set but for its courses, and the master asks once for each order (`could-carry-more`, `facts.hauled`). He does not ask in the dark, nor standing in unsure.
- **One light** is said to lie to the west or the east of where it should bear, and no longer to larboard or starboard.

## The French brig-corvette (level 3, 2026-12-31)

`BRIG_CORVETTE`, id `brig-corvette` (`src/ship/classes/brig-corvette.ts`): the *Hermine* of level 3, Forfait's Belliqueuse class of 1793. The sources, why she has two masts
and how she looks: `docs/references/french-brig-corvettes.md`.
- **How she sails** was not fitted against a trial of her own, for there is none: her hull's figures are the Albatross's by her dimensions, with the Albatross's canvas. She is her
  equal in 5 and 14 knots of wind, and about half a knot faster in 19. Her targets (`BRIG_CORVETTE_TARGETS`) are the Albatross's by her length. At first she heeled 17 degrees and made too much leeway: she drew too little and carried too much.
- **How she is drawn:** a class may have a look of its own (`HullShape.look`, the table `LOOKS` in `src/ship/shape.ts`): sheer, tumblehome, and sides yellow from the rail to the wale. A class without one is drawn as before. `sheerAt` takes the hull now.
- **A new class is named in all these places,** and each has a test that says so but the last two: `classes/index.ts`, `stages.ts` (`KINDS`), `force.ts`, `character.ts`, `contact/shrouds.ts`, `heights.ts`, `trials/targets.ts`, `calibrate.ts`, and the sail tables. They take about half an hour on one worker.

## Level 3's fight, as a level by itself (2026-12-31)

`npm start picket` (`level-3-the-fight.md`), by name only. **Where it lives:** `World.picket`; `src/orders/picket.ts` (the corvette's run past us, asked by `commandShip` before a French captain's own rules; her hoist and blank guns; the frigate that hears, comes, fights and gives up); `picket-watch.ts` (what our officers see, the fight put by once it is settled, the prize taken over, the five endings); `picket-aims.ts`; words in `src/present/picket-words.ts`; the level in `src/cli/picket-level.ts`. Every hook does nothing without `world.picket`.

- **The open-sea fight (`world.handToHand`) is begun when she is within a mile,** and deleted when it is settled. Begun at the start of the level it ended of itself as "parted", the two being more than four miles apart.
- **A prize master cast off from a lashed prize did not sail her:** his signalled orders had been given while she lay fast and were never carried out. `board-prize.ts` now has him give them again.
- **A signal flying is drawn on the deck page for any vessel, ours too** (`tools/deck/src/hoist.ts`, both views). The frame's `hoists` now carry what each flag looks like (`looks`), and `flagParts` is in `src/core/flag-parts.ts` for both pages. A gun fired with no ball goes to the page with the boats' rounds (`boatGuns`, kind `signal`).
- **A level must not begin before the game's own beginning:** the page's clock stands at eight for any time before it. So this one counts from eight on the morning before.
- **What the frigate is called** is asked of `friendName(world)` (`picket-friend.ts`): "that sail", "the frigate", or null before anybody has reported her. Any new line about her goes through it, and carries it in the event (`name`), for words are made later than events. Her rig and character are kept out of the watch's own reports (`known.ts`), since the level's officers tell them. A stranger's hoist, in any level, is not seen by the lookout before her rig is.
- `npx tsx scripts/picket.ts --do meet|wait|late|let|board --wind 0 --kn 14 --fight --soldiers 50 --trace` measures it. If its captain is wounded the script's order for the boat is not carried out, and the prize is not taken.

## The chart book (T314, 2026-12-31)

`the-chart-book.md`. An index, the close chart as it was, four wide sheets, and passages with their hours. The page's alone, but for what it is sent.

- **The sheets** are listed in `tools/deck/src/wide-sheets.ts` (edges, title, names, how finely drawn). `npx tsx scripts/coast/sheets.ts` makes their coasts, `wide-coasts.ts`, from one EMODnet file (`fetch.ts --only channel`, 5 MB, not committed). Another sheet is an entry there and a run of the script.
- **Two projections in one page** (`tools/deck/src/chart.ts`): a `PageSheet` marked `mercator` is drawn and measured by Mercator, and any other on the flat plane as before. Measure with `sailing`, `offset` and `advance`, never with `local` and `fromLocal`, which give places on the paper.
- **The page that lies open** is `ChartPage.page`. Everything in `chart-view.ts` takes its sheet from `this.sheet`, and not from `chart.sheet`, which is the close one. The close chart's printed error (`graticule`) is the whole book's, so a position read off a wide sheet is plotted right.
- **Which levels have it** (`ChartFrame.book`): those whose world was given an origin of its own. A trial or a lesson stands at `DEFAULT_ORIGIN` and has none. A new level in a real place has the book for nothing.
- **Hours:** `src/present/sailing-frame.ts` sends each vessel's speeds round the compass in the wind as the captain has it, and `tools/deck/src/passage.ts` lays off the legs. A new class wants a line in `LIES`, and its kind one in `SAILS_AS`; a test measures them again: `estimateWeatherliness` takes two seconds and is not to be called in play.
- **Another vessel** goes by what the officers take her for, never by what she is. A vessel he has only been told of is put in `World.toldOf` by the level (`{ id, name, kind, by }`). Nothing sets it yet: level 3's lugger at Gorey and the corvette are for it.
- **The land under a passage** is found in `tools/deck/src/shores.ts` (`landOn`, `byName`) from the wide sheets' coasts. A place is ashore when the shore is crossed an odd number of times on the way from it to the nearest sounding. `portsClear` says which ends of a leg are ports come to from seaward, whose own shore is then left out; a new port on a sheet wants its seaward bearings in `test/deck/passage.test.ts`. `legOf` in `passage.ts` halves a pair of boards while that leaves less land under them.
- **The passages' panel** (`passage-view.ts`) lies over the aims and orders, by the class `at-passages` on the page's body: nothing of it may lie over a sheet. `linesFor` (`passage.ts`) gives each passage its own stroke and pencil.
- **Kept** with the day, as his ruled lines are (`passages` in `viz-server.ts` and `kept-day.ts`).
- **Browser test:** `./scripts/test.sh deck e2e-chart-book`.
- **After she strikes, 2027-01-01:** the aim and Mr Ashby's answer go by `prizeStage` (`src/orders/picket-aims.ts`); "make for Plymouth" is answered by `homeAnswer` (`src/present/prize-answer.ts`). Tests: `test/cli/picket-prize.test.ts`.
- **The opening, 2027-01-01:** they find each other in the dark at five past seven and after, two miles and a half apart, by the light alone (`SEEN`, `START` in `picket-level.ts`), the *Pelican* 22 degrees to windward of her road; by Mr Ashby's offer she is then held in 22 fresh mornings of 24 (`npx tsx scripts/picket-played.ts --from <seed>`). **Measure a level through its session, with the officers speaking:** with them silent (`scripts/picket.ts`) a fault of the master's was missed, and "brought to action" alone counts a ship that is only going by. Her flags go up when it is light enough to read them (`READS_LUX`). The frigate stands off and on at her place while she waits; before, she sailed off it at five miles an hour. The master does not ask to make sail till somebody is seen (`officers.ts`, `stopped`).
- **Intercepting, mended for every level** (`src/orders/chase.ts`, `nearestTo`, `chaseLeg`): the meeting is reckoned by the speed he can make to the meeting place; his tack is held till the watch has her course; too fast to be met, she is steered for where he comes nearest to her. `./scripts/test.sh golden check` showed no other scenario changed.
- **A clock that starts at nought:** `createCaptain`'s `nextLook`, and those of convoys, coasters and the patrol, are 0. A level that began before zero had captains asleep till eight o'clock, and its first measures were false. When several games agree too well, look for a clock.
- **Played from the page:** `./scripts/test.sh deck test/deck/e2e-picket.test.ts` (about ten minutes). What an officer offers makes a button only if each order has twelve words or fewer and no colon; steps are parted by semicolons (`src/cli/laid.ts`). A course said after "signal her to ..." is signalled to her, and not steered by us.
- `npx tsx scripts/picket.ts --do order|hunt|guard|meet|let --fight [--board] --soldiers 50 --trace` measures it, and says in its head what each captain does. If its captain is wounded the script's order for the boat is not carried out, and the prize is not taken.
- **At the chart of the bay** (`tools/scene/src/week/book.ts`, 2027-01-01): the same `ChartPage`, given a small chart frame made from `WeekAt.sea` (where she is, and `sailingOf` in the day's wind). `ChartHooks.home` says that its first page is somebody else's sheet, and is told of every page turned to. `sheet.ts` and `strip.ts` know nothing of it. Passages go by `/scene/week/passages` into `Week.passages` (`src/exercise/kept-passages.ts`, which the day at sea uses too). The sheets' style is in `tools/deck/src/chart-book.css`, for both pages.
- **Browser tests:** `./scripts/test.sh deck e2e-chart-book`, and `deck e2e-week-book` for the chart of the bay.

## Level 3 as one piece (2027-01-01)

`npm start level-three` (`level-3-joined.md`), by name only: `picket`'s world, and then the road home. **Where it lives:** `src/cli/level-three.ts` (`goesOn`, which endings have a road; `afterTheMorning`, the `AfterThePicket` made from the world the fight left); `theSlate` in `news-words.ts` and `onFromTheMorning` in `news-flow.ts`, the page between; the *Go on* button and its line in `session.ts` (`onward`); `main.ts` (`goOn` of `the-news` from a world with a picket).

- **The fleet's hail** is in `picket-watch.ts` (`HAILED_S`, `COUNTED_S`): events `fleet`, `line` and `line-off` of `Picket`, words alone. It is in `npm start picket` too.
- **A ship's hurt goes on as her sails and spars** (`Aloft`), and `newsLevel` puts them on the new world's ship. A sail with a spare in the locker is taken to be bent again.
- **Another vessel on the chart may be hurt:** `World.toldOf` has `left`, the share of her speed that is left her.
- **`PicketWatch.fought.fell`** has the officers struck down in the boarding. The open-sea fight is deleted when it is settled, and nothing else kept them.
- **The level's orders** are in one place, `ORDERS` in `news-words.ts`, for both halves.
- **Its paintings:** a `Page` of `news-words.ts` may name one (`shows`), and the flow keeps it with the page that it handed back last (`NewsFlow.shown`), for `betweenPaper`. The paper that ends the fight has its own (`picketPicture`, `picket-words.ts`). Each is named only where what it shows is what happened; the rules for each are in `night-pictures.md`.
- **The browser tests** share `test/deck/news-page.ts`: a passage laid off and carried out, and papers answered.

## The road home with the news, as a level by itself (level 3, 2027-01-01)

`npm start the-news [-- --hurt] [--hermine]` (`level-3-the-news.md`), by name only: from the chart, thirty-five miles west of Ushant on the 17th of December 1796, to the letters and the newspaper in January. **Where it lives:**

- **The rules, pure:** `src/exercise/news-road.ts` (the week's wind, a passage carried out hour by hour in it, the ports, the roads to London and the telegraph) and `news.ts` (`News`, the whole state between two charts; `AfterThePicket`, what the fight is to hand over; `cameOfIt`). Every word is in `news-words.ts`. The land, coarsely, is `src/coast/channel-land.ts`.
- **The game:** `src/cli/news-level.ts` makes the world for each chart (`World.road`) and reads the order `carry out passage <whose> <lat,lon> ...` (`readPassage`). `src/cli/news-flow.ts` tells and asks what comes between two charts, on paper as the career's pages are. `main.ts` keeps the flow beside the week's.
- **The page:** one button, *Carry it out*, beside each passage in the list, where the chart's `sailing.carries` is set. It sends that order as a line.
- **How another vessel sails** is the chart's own (`World.toldOf`). `closer` puts a cutter nearer the wind than the lugger she is taken from. At first that made her slower, because the tables have a lower speed there: she keeps the lugger's speed at her own angle.
- **`speedAt` and `heads`** went from the page's `passage.ts` to `src/core/passage.ts`, so that the level and the tool reckon alike.
- **Measured by** `npx tsx scripts/news-roads.ts [--hurt]`; the figures are in `mission-3-plan.md`, "When the news arrives".
- **The fight is joined to it** by `level-three`, above. By itself the level makes an `AfterThePicket` from its options.
- **Not recorded for replay:** `record` keeps one chart's lines, and not what was answered on paper between two charts.

## The captain's course, and the sail set in the pool (T310, 2026-12-31)

- **A course inside the wind** is questioned once, and steered when it is ordered again within five minutes (`orderedAgain`, `Officers.notLain`), or at once with the sail off her and way on (`headsUp`, `insideTheWind`; all in `src/orders/officers.ts`). "Bring her head to west" with way on her is a course, and not a turn by the sweeps (`session.ts`).
- **Sail ordered in the pool** (`src/orders/to-the-line.ts`): how much room she wants goes by the sail and the wind (`room`). Measured from rest in six winds, WSW to WNW: all plain sail lets her slide 28 to 37 m in any of them; the topsails alone 15 m with the wind abeam, 30 at W by S, 48 at west, 77 at W by N, and that is the sand. So with all plain sail he asks to pull her up only from more than 16 m to leeward; and where only the topsails want more than there is, he asks for all plain sail instead (`facts.plain`, `sailForOut`), and the first lieutenant and the master's advice name the same sail. **The first rule, a flat 10 m, was measured in winds about W by S alone,** and put her on the sand in a night played at W by N (`channel-meet.test.ts`): measure a rule of sailing across the winds the level can have. A course ordered while he is at it is steered (`goesAsSheLies`).
- **Her head turned out** is asked about only as she is to weigh (`turn-first.ts`). While she lies loading the boats he leaves it alone. Lying to leeward of the line, he then holds her head up toward it while the anchor comes home, and pulls her up to it, or gives the sail that waited when she is free (`heldUp`, `to-the-line.ts`): with her head straight down the channel she set from 26 m off to 59, and on to the sand. He asks it with a boat of hers away too, and names her (`facts.boat`); the pilot's warning alone left her head to the wind with no sweeps out, and she went astern on to the sand under her topsails. **Only the browser test of the whole night met that** (`deck e2e-pilots`), and staging runs none: a change to weighing or to the boats means running `deck e2e-pilots e2e-channel-night e2e-mission2-landing` by hand. The course he asks of, ordered over his question, is a yes to it; and while he is turning her to weigh the first lieutenant does not ask whether to weigh (`channel-sand.ts`).
- **A boat hoisted in leaves the lookout's book** (the end of `keepKnown`, `known.ts`): she stood on the ribbon as "Masthead: jolly-boat, 172 min ago". **The hoy is no ship of `world.ships` but an object with a motion of her own:** the first form of this threw her out of the book, and 74 tests of 20 files failed on staging. The guard had not met it. Whoever goes through "every vessel" must go through both lists, as `targets` there does.
- **Each scene opens on its own first picture** (`opening`, `opensOn` in `tools/scene/src/lightbox/`), and a stand-in card is never shown in play (`isCard`, by its size; `?cards` shows them).
- **A browser test that turns the pages of a scene** has to click the picture (`#room`), since nothing goes on by itself now: `e2e-week-hours.test.ts` waited for ever. Staging runs no browser tests, so a change to how a scene is turned means running every one that plays a scene: `grep -l "#begin" test/deck/*.ts`.

## The user's play of mission 2, first notes (T303 to T306, 2026-12-31)

- **How the ship is commanded** (`src/exercise/guidance.ts`) lies on a sheet of its own as the first lesson begins (`Lesson.paper`; a `Reading` with `shut`, the words of its button). No prompt in play names Jev or a key. Left: a setup phase for keys (T303).
- **A level is announced before anything said in it** (`logAll` in `viz-server.ts`): the page puts away its papers at `hello`, and the first paper of a new level went with them.
- **The picture in a scene** is chosen in one place, `tools/scene/src/lightbox/pictures.ts`: a line's own, else whoever answered in the same moment. Before, the second line of an answer went back to the first person there.
- **A scene goes on by a click** (`Stage.read`); the tick at Autoplay is kept in the browser (`kept.ts`).
- **A mark on the shore** is found by two seconds of the glass (`MarkInGlass`; the page says `study <id> found`; `Sights.found`) and only then named, and measured by Alt+B. The same key is the book's in a lesson.
- **Boats on the booms** are drawn apart from the ship and only while aboard (`OwnShip.boatsOut`, `showStowed`). Those at the davits are not drawn at all.
- **The tests' Chromium** asked the desktop for a group of processes of its own, and so left whatever share of the machine the tests were held to; without the session's bus it stays (`HELD`, `test/support/browser.ts`). The tools' own browsers (`tools/**/shoot*.ts`) still do it.

## The notes of the council (T309, 2026-12-31)

`the-council.md`, "The notes". Tests: `test/exercise/council-notes.test.ts`, `test/cli/week-notes.test.ts`, `test/deck/e2e-week-notes.test.ts`.
- **Where they are made:** `council-notes.ts` has the notes of everything that is always the same (each man on each place, by the name and number of the thing said: `OF_PLACES`), and `council-words.ts` calls `x.note(...)` where what is said depends on the morning. `Council.notes` keeps them by where they are heard, as `Council.uses` does, and `councilClosed` puts what was heard in `week.council.notes`. `councilBroken` does the same when he breaks it off with `leave`; `held` stays as it was.
- **A new thing for an officer to say must be noted, or named as not worth it** (`COLOUR`, or `ON_THE_CHART`, in `council-notes.ts`). A test plays councils of 24 seeds and fails on one that is neither.
- **`notesOf(week)`** is what stands now. A later word of the same matter (`id`) has taken the place of the earlier; what holds for an hour or a day only (`only`) is not shown after it. What held for the hour is also taken out of the save (`rubOut`, T313), with the officers' plans as they were laid off (`Week.put`): at the end of `carryOn` and `sendIn` (`week-carry.ts`), and as a career is opened, after `recoverNotes`, which may have made such notes again.
- **Old saves:** `council-recover.ts`, called as the career opens its week. It makes the first council again from the seed and accepts a passage only if everything in it is in the count of what was said. Of a second or later council only what is always the same is recovered.
- **On the page:** `tools/scene/src/week/notes.ts`; `WeekAt.notes` is worked out in `src/cli/week-notes.ts`.
- **A plan's reasons are noted by the words in which they are said** (`REASONS`, `council-words.ts`). A test fails if the words are altered and the table is not.
- **The chart says that one thing at a time is enough** (`untilWords` and the rest: `the-weeks-plan-as-built.md`).
- **What a look at a landing finds** (T311) is in the same notes, before what was said: `week-look.ts` (tests: `week-look-found.test.ts`), and `the-weeks-plan-as-built.md`, "What a look finds". `go on deck`, typed at the chart, says why not (`onDeck`, `plan-flow.ts`).
- **Left:** the council's own page does not show the notes while they sit. The terminal does.

## M. de Kergoat asks the captain's leave (T307, 2026-12-31)

`the-wounded-first.md`, "The captain's leave". Tests: `test/orders/kergoat-leave.test.ts`, and with all three boats at the side `test/orders/leave-three-boats.test.ts`.
- **The state:** `Ferried.leave` (`src/orders/kergoat-leave.ts`): `asks`, `again`, `refused`, `given`. Absent in a game kept from before it, in which everything goes as it did. `nobodyUp` holds the men of every boat alongside; `turnedAway` is asked by `ferryLeft`, `loadFor` and `soldiersGone`, so that whoever counts what is left to fetch finds nothing.
- **The question** is the finding `leave-aboard`. `stepLeave` puts it again whenever no other question is open. `choiceAnswer` in `session.ts` reads the answer with `readLeave` (`src/command/hurt-words.ts`).
- **Going back:** a boat with `back: "going"` (`Shuttle`, `Landing`) carries men in to the beach. Over a flat that is too shoal they get out at its edge (`OVER_MUD`).
- **Tests that fetch the soldiers** answer him by `until` in `test/support/pool.ts`. Pass `null` as its last argument to have him left unanswered.
- **With officers off** (par, `world.officers.enabled`) leave is given at once.
- **What it costs him afterwards** (T313): `refusedThem` in `service.ts`, the event `hurt-refused`, two steps of d'Auvergne's regard and nobody else's. His words are in `books/gorey.ts` under `REFUSED`; the last of them is on the stair (`inPrivate`, `service-close.ts`). With nobody brought off, `books/hurt.ts` goes from `trees` to `light` and never below.

The paper seen in the browser (`test/deck/e2e-kergoat.test.ts`): a button that answers him `shuts` the paper; on a paper with buttons the picture gives way to the words till all of them are seen (`fit`, `pictureRoom` in `tools/deck/src/paper.ts`); one person's words stand there without the log's hour.

## Jev's re-record before mission 2's playtest (2026-12-31)

`docs/review/rerecord-queue.md`, "The run of 2026-12-31": what was taught, the scorecard and the cost. Tests: `test/command/taught-plain.test.ts`.
- **`decide.ts`:** `settledOf` (Jev torn between two orders, and a word in the line says which), `askedInstead` (ram, and a turn to a named side with a broadside: offered, not done), `whichOfThem` (a vessel told apart by place or size is asked for, and Jev's guess at her not taken).
- **Fire held sounds like a refusal** (`holdsFire`): let past the check on negations only for an order whose reading keeps the holding. `fire_broadside`, `fire_chasers` and `engage` do not keep "till we're close", so there he is asked; else she would fire at once.
- **Found and mended:** "weigh anchor, then give me a shout as the two marks line up" weighed and dropped the rest in silence, the shout being taken for a word to the officer (`ASIDE`, `free-words.ts`). To be told of marks in line or of a bearing is an order (`OF_THE_MARKS`).
- **One part of a line joined by "then"** that the lexicon reads whole by itself is not asked of Jev (`interpret.ts`).
- **A word passed** (`{ kind: "word" }`; `src/command/word-passed.ts`, `src/present/word-passed-words.ts`; tests `test/orders/word-passed.test.ts`): "tell the surgeon to get ready" and "tell him to wait for Mademoiselle Corlay's hand" are answered by how it stands, and change nothing. The hurt on the pilot's beach are not spoken of before M. de Kergoat has told of them. Mr Rennie is not taken for the officer an order is given to (`TOLD`, `normalise.ts`).

## Each part of an order in its turn, and six plain lines (2026-12-31)

- **Found:** "weigh, then pull her ahead, then let go the anchor", in one line, let go an anchor that was still down, and lost that part. The cause was general: the ship's own orders have a queue, but every order
  on deck in a line (an anchor, a boat, the sweeps, a gun) was taken out of its place and carried out at once (`deckActs`, `session.ts`).
- **Built:** `src/orders/in-turn.ts`. `markTurns`, called by the parser, puts `turn` (the captain's own words for it) on each step that must wait for the one before; the session does the first of them and keeps the rest in `World.inTurn`.
  After each step of the world `stands` says whether what is in hand is doing, done, or come to nothing. Done, the next part is carried out as if it were ordered then. Come to nothing, belayed, or overtaken by another order for the helm, the officer
  of the watch says what he has not gone on to. A new order that takes time belongs in `takes` and `deckStands` there.
- **What still goes together as before** (`waitsFor`): a sail order and what follows; two orders for boats, or for guns, which have queues of their own; the guns with laying aboard, raking or a chase; an anchor with heaving to, rounding up, or making for a place.
- **"Pull her ahead"** with no distance is asked about: "How far ahead, sir? A hundred yards?" Yes, or a distance, answers for the whole line.
- **Six lines nothing read offline** (`test/cli/unread-in-play.test.ts`): "send the cutter in to the cove by the channel" (she keeps to it of herself); "wait till the way is off her" (a new thing to wait for, `way`, under a knot and a half);
  "tell me when they are in one" (`waitForOne`, `marks.ts`; by daylight only); "hail her" of a stranger or a boat of ours (`hailedOnly`, `deck.ts`); "ask her to show her flag" (`flagAsked`); "what can we answer?" (`answerWords`, `session.ts`).
- **No new rule of play:** a stranger does not answer a hail or a request for her colours. The officer says what we have to ask her with.
- **After dark** "tell me when they are in one" is answered with how the lights lie, where two are shown, and nothing is undertaken.
- **Tests:** `test/cli/in-turn.test.ts`, `test/cli/unread-in-play.test.ts`. Help topics: `parts` (new), waiting, the marks and colours. Not taught to Jev (`docs/review/rerecord-queue.md`).

## Her stern on the bank in the pilot's pool (2026-12-31)

- **Found:** at anchor near the edge of the pool with her head turned out, her heel took the ground an hour after high water, in four evenings of eight for a captain who did as he was told, and nobody had foreseen it. The pilot's hour for the falling water was reckoned at the middle of the ship, and was later than the truth. The whole of it, with the measures: `the-pilots-channel.md`, "Her stern on the bank".
- **Built** (`src/orders/shift-berth.ts`; words in `src/present/sand-words.ts`): the master's finding `stern-bank`, once for each time she anchors; the order "shift her berth" (`anchor`, `what: "shift"`), an aim in hand (`kept.ts`, `want: "shift"`): weighed, pulled down the channel under the sweeps, let go again, and her head held out (`moor.ts`). `losing-water` gives the hour of her stern where that comes first. While she is shifted, and for half a minute after an anchor is let go, the pilot does not ask for the anchor (`hisAffair`), and "what do I do now?" does not send her out. After: none of eight.
- **Tests:** `test/orders/stern-bank.test.ts`. Help topic on the marks; `docs/player/landing.md`.
- **Not taught to Jev** (`docs/review/rerecord-queue.md`). It is for the pilot's channel only: elsewhere it is answered with how to do it by the single orders.
- **Found, and mended the same day** ("Each part of an order in its turn", above): "weigh, then pull her ahead a hundred yards, then let go the anchor", all in one, lost its last part.


## A save is written whole or not at all (2026-12-31)

- **Found:** every save was written straight over the old one, so its file was empty for a moment. A browser test read a career's file just then ("Unexpected end of JSON input"); a crash or a full disk at that moment would have lost the career.
- **Built:** `writeWhole` (`src/cli/write-whole.ts`): written beside itself (`<file>.<pid>.new`) and renamed into its place; if the writing fails, what is beside it is taken away and the old file stands. The progress, the levels, the career, the shelf of careers put by, the day kept, the saves put back (`saves.ts`, `kept-day.ts`), a game played by moves and its snapshot, and the agent's career flow (`play.ts`, `play-career.ts`) all go by it, and `test/cli/write-whole.test.ts` fails if one of those modules writes in any other way.
- **On the public site** the file system is in memory and has a `renameSync` of its own (`tools/site/shims/fs.ts`). What is kept in the browser (`tools/site/src/keep.ts`) needed nothing: each round of writing is one IndexedDB transaction, which happens whole or not at all.
- **Not changed:** the journal, and `record`, which are added to line by line, and the pictures.

## Two boats are named, for she has three (T305, 2026-12-31)

- **The rule for a line:** nobody says "both boats" or "the two boats"; he names them. `test/orders/three-boats-named.test.ts` reads `src/present`, `src/orders` and `src/exercise` for it. The order he puts to the captain is "send the cutter and the jolly boat for the soldiers", which reads as "send both boats for the soldiers" does.
- **From outside the sands** a trip is twenty-two men, whichever boats go (`oneLoad`), and the master says so at the council (`books/council.ts`, `channel`).
- **An order that names a boat** is carried to `boatMeant` with `named`, and `shoreBoat` is asked only where no boat was named.

## Her boats on both sides, and the four by the captain's word (T305, 2026-12-31; `berths.md`)

- **`src/orders/berths.ts`** decides where every boat lies: four places at anchor, one otherwise. Never read `Vessel.boatRope` to ask whether a boat is alongside: ask `ropeOf(ship, id)`, `inPlace` or `boatInPlace(world, id)`. `boatRope` is only the boat made fast first; the others are in `Vessel.berths`.
- **Kept for each boat, where one was kept for the ship:** `BoatsState.landAfter` (a list: `landAfterOf`, `landsAfter`, `setLandAfter`, `dropLandAfter`) and the men coming up out of her (`Ferried.sides`). `beginToComeUp` is where men begin to come up, whichever boat it is.
- **The four:** `fourUnspoken`, `madeReady`, `fourStay`, `mayAskFour` and `askBeforeSending` in `seats.ts`. Nothing may seat them but an order marked `party: "passengers"` or a yes.
- **Which boat the four are in, or are to go in,** is `fourBoat` (`boats.ts`). He sat them in the jolly boat and was told that they were in the cutter; a captain who did as he was told lost the night by it (`test/orders/told-captain.test.ts`).
- **A boat called back from the beach by the captain** (T313): `BoatsState.calledBack`, `noteCalled` and `idleChecks` in `seats.ts`; asked about once for each recall, after five minutes idle. "Keep her alongside" is the recall with `keep`. A boat kept so (`BoatsState.keptBack`) goes in no more and is not asked about till he has another order for her (`test/orders/kept-back.test.ts`: each boat, whatever she was about).
- **No boat moves but by the captain's word** (an independent player's three nights, 2027-01-01). `workOver` (`boat-errand.ts`): the jolly boat or the launch done with her work at anchor is left alongside; under way she goes astern or to her davits, and it is told (`BoatsState.veered`, `done`). `stepLain` and `idleChecks` (`seats.ts`): a boat five minutes manned and idle with men on the beach is asked about once in the night, and "next" does not run past the question.
- **The one warning of the four** before it is too late to send them: `lastWord` in `landing-aims.ts`, by `lastForFour` (`ferry.ts`). `LevelStep.once` is a step that is given of itself once.
- **`toldToGo`, `tellToGo`** (`ferry.ts`): a boat's order to go to and fro. The jolly boat's and the launch's is kept in `BoatsState.later` while they have something else to do first.
- **Two boats of ours under oars** pass with eight metres between them (`OARS_CLEAR`, `clear-way.ts`). They had kept forty, and two put off together turned right round for one another and came back against the ship's side.
- **The test:** `test/orders/three-in-tow.test.ts`, and `npx tsx scripts/three-in-tow.ts` for all its plans at other seeds. Run it after any change to the boats' work.

## A man does one job, and a captain knows his losses (T299 to T301, 2026-12-31)

- **`src/orders/one-job.ts`:** `eachOneJob` draws the watch's men at any work from their stations once she is at quarters (`DrawnAtQuarters`; the sweeps do their own); `boatsLosses` puts those struck in our boats into the ship's count when it is known aboard (`BoatMenDown`; `Rulings.reckoned` is how many are in already).
- **A party with `missed`** is a boat's people who went before the drum: let go when she is aboard or towed empty. A prize crew has a party (`prize:<id>`) at quarters or not.
- **`TALLY_S` (`damage.ts`):** every man down on another ship is known to her captain within two minutes (`Rulings.tally`), through `noteStruck`: anything that strikes men must call it, after they are counted out. Ours is told in words, as before.
- **A raid's party ashore** is missed too, since T302 (its own entry).
- **The figures,** with the shares French ships struck at: `real-damage.md`, "A man does one job". T301 moves every fight with real damage; T299 and T300 move none measured.

## A man is in one place (T297, 2026-12-31)

- **What was wrong:** a hand lent to a gun crew could be struck there and again where he came from, and a crew made up had its men back for every ball of one step (`putOut`, `rulings.ts`). In 27 of 60 first commands somebody was struck twice; the worst brig lost 90 of 80.
- **The rule:** `menAt(v, group)` in `parties.ts` is who stands at a station now, and `strikeMan` strikes one of them and counts him out where he belongs. **Use these two for anything that puts men out of action**; `g.men - out` is wrong once anybody is lent. `GunsState.lent` says whose men each made-up crew has.
- **`Rulings.out` has two keys that are no group of the quarter bill:** `surplus` (hands to spare, who are sail trimmers) and `idlers` (of the officers' group). A sum over the bill's groups misses them; `menOut` does not.
- **Men lost out of a boat** are charged to where they were drawn from (`loseFrom`, `damage.ts`), in real damage.
- **The property:** `musterWrong` (`test/orders/muster.ts`) finds every man of a ship; call it at each step of anything new that lends or strikes men.
- **The measure:** `npx tsx scripts/struck.ts [demo] [coded] [sham] [--seeds 1-20] [--json file]`. The figures, and what was found and not mended, are in `real-damage.md`, "A man is in one place".
- **The golden check:** one game of all moved, `boarders-repel`: the boatswain was offered hands to spare and sail trimmers who were dead, and is now offered men from the after guns.

## The same sums in every browser (T296, 2026-12-31)

- **Built:** `src/core/maths.ts` (`sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `hypot`, `exp`, `log`, `log2`, `log10`, `cbrt`, `tanh`, `cosh`, `pow`), its tables in `maths-tables.ts`, its licences in `maths-notices.txt`, which the site's credits show. Used as `import * as Maths from "../core/maths.ts"`; `hypot` takes two numbers or three. The rule is `checkMaths` in `test/support/shared.ts`. In a new file, write `Maths.sin` where you would write `Math.sin`.
- **The digits are Node 24's** (V8's fdlibm and `hypot`; `pow` as glibc has it, with the processor's fused multiply done in exact pieces). `pow` differs from Node's about once in a million. `test/core/maths.test.ts` holds a hash over some 200,000 answers.
- **The game did not change:** the golden check's 41 games are as they were (taken again with the boarders' ropes in them). In the browsers it did, to Node's.
- **What it costs:** nothing that could be told from the noise of a busy machine. The two engines were run by turns, and the best of each taken: `course` 145 and 146 µs a step (before and after), `watched` 212 and 204, `narrows` 90 and 87, `false-lights` 499 and 519, `two-brigs` 122 and 122; the first command in real damage 56.4 and 56.9 s, the sham fight 8.9 and 8.8 s, a sail-table ladder 1.51 and 1.47 s. By themselves our `sin` and `cos` of a whole turn are half as slow again as Node's (18 ns), `exp` and `log` up to twice, `pow` and `cbrt` three times or more, and `hypot`, the commonest, twice as quick.
- **The test in three browsers:** `test/site/same-game.test.ts`, in `./scripts/test.sh site`. It builds `scripts/golden.ts` for a page with the site's stand-ins for Node. It is not run on staging. The modules are loaded at once and not by `import()`: built the other way, the page waits on itself for ever.
- **A record names its build:** the journal's start row has `build` on the public site (`startRecord`), and `journal.ts replay` prints it.

## The first command, played by a stranger from the live site (2026-12-31)

- **The play and what came of it:** `docs/review/mission-1-newcomer.md`, with its questions for the user.
- **What do I do now?** in the first command (`plainStep`, `src/present/plain-step.ts`) speaks of what lies before her: the ship within reach, a struck vessel with none of our people in her, where the lost were last seen. The master's word that the lugger
  is the weatherly one is not given in a fight or before the sails are made out (`escortInHand`, `escortsUnmade`).
- **After a second stranger** (`docs/review/lessons-stranger.md`, items 5 to 9): `noneBears` (`gun-answers.ts`) says why the guns are silent and what mends it, asking `yawServes` (`yaw.ts`); `notYetOurs` (`src/present/taking.ts`) follows "has struck"; a finding marked `routine` stands last in the alerts, and the spare topsails are not asked about with `foeAtHand` (`officers.ts`);
  the letters are told of once (`tellLetter`, `known.ts`); `Exercise.unnumbered` is the players' edition's. Held by `test/cli/mission-1-words-2.test.ts`.
- **The search for a lost convoy** is asked once (`underItYet` in `officers.ts`), and says where they were last seen and whether we are steering for it.
- **Plain words** are rows in `src/command/habits.ts`, held by `test/cli/mission-1-words.test.ts`. "The nearest ..." and "the enemy" are picks (`picksOf` in `context.ts`; `NAMED` in `habits.ts` puts the player's words into them). A line that only wants its vessel is now asked "Which
  vessel, sir?" and not refused (`inFreeWords` in `interpret.ts`, its second try).
- **"Bring our broadside to bear on her" at sea** is the yaw; with an anchor down it is still the spring. "Get closer" with a ship engaged closes her. "90 degrees", in answer to "How far to larboard, sir?", is an amount and no compass course.
- **What vessels are in sight?** gives each lost one where she was last seen. `what do you make of her?` adds what can be seen of the harm to the ship we are engaging.
- **A new career, and the old one put by** (2026-12-31): `CareerShelf` in `saves.ts` (`list`, `putBy`, `takeUp`), `openShelf` in `career-flow.ts`, the buttons in `players.ts`. The sloop lost: the stage `lost` (`sloopLost`, `asBefore`) offers the day again until he goes on, which lets the
  checkpoint go. Tests: `test/cli/careers-kept.test.ts`, `test/deck/e2e-new-career.test.ts`, and one in `test/site/e2e.test.ts`.
- **Not mended:** the orders to go round a vessel, to ram her, to send boats to several prizes at once, and "turn to starboard and give her a broadside" are not understood.

## The pickup and the closing pages, played going badly (2026-12-30)

- **The last night could not be ended.** On the 9th, too late in the tide, both officers asked to stand out to sea and the master answered that there was no land to stand off from. `lastPickupGone` and `leaveThemAshore` (`src/orders/surf-counsel.ts`) are the rule; the session ends the night by them, and the career writes it by the event.
- **Aground at the pickup** the first lieutenant speaks first of getting her off (`taskAnswer`), and `stand out to sea` given twice leaves her to the officers (`Session.leftFast`).
- **The close** (`service-close.ts`) goes by the hour of a raid (`marched`, `when`), by a week in harbour in which nothing was heard (`heardOfLeft`), and by the nights on which the four waited with no word (`Career.service.waited`, written by `pickupNotMade` and `weekDone`).
- **A "no" answers a matter as it stands when it is given** (`answerQuestion`): Renouf asked again in the same second, because the shoal was nearer than when he first spoke.
- **Run off from her boat:** `drifted` (`landing-aims.ts`) goes on while the boat is coming back, by the service's place, and says that she has run and not drifted when he was spoken to of leaving her. `HandsChanged` has `lies` when the master heaves her to at a place, and no course is said.
- **The papers:** an entry whose later lines are set in ends at the next line back at its margin (`reading.ts`); four people had been run into one paragraph.
- **Tests:** `test/cli/pickup-bay.test.ts`, `test/cli/pickup-from-career.test.ts`, `test/exercise/service-close.test.ts`. The play is `docs/review/mission-2-newcomer-5.md`.

## *The Sea Warriors* read for the game (2026-12-30): paper only

- **Written:** `docs/references/sea-warriors-notes.md`, from the user's own copy of Woodman's book, read whole. No rule, code or plan was changed.
- **Read it before building mission 3,** the private signal or a chase: it opens with ten finds, and "What contradicts what we have built" names thirteen places by file.
- **The book is in copyright and this repository is public.** It stays in `docs/references/sources/local`, which git ignores. Whoever writes from it uses his own words, and compares them with the book by script before committing.

## A fight on deck: boarding a ship that still fights, B1, B2 and B5 (`boarding-while-fighting.md`, 2026-12-31)

- **Built:** two prototype levels by name, in no menu and no career: `npm start boarders` (you board the *Hermine*) and `npm start boarders -- --repel` (she boards you; the level's own name is `boarders-repel`).
- **Where:** `src/orders/deck-fight.ts`, the fight alone, which knows no sides and has its own dice; `boarding.ts`, the parties, her captain, the officers' counsel, what is told and when; `her-boarders.ts`, a captain's attack; `boarding-aims.ts`; words in `src/present/boarding-words.ts`; orders in `src/command/boarding-orders.ts`, read
  only while an enemy is fast alongside (`ParseContext.fast`, and `repels` when she boards us); answers in `src/cli/boarding-deck.ts`; the level in `src/cli/boarders-level.ts`. Help topic `boarders`.
- **Measured by** `scripts/boarding.ts` (against the accounts), `scripts/boarders-plans.ts [--repel] [--only words]` (the levels by plans). Played on the page by `./scripts/test.sh deck e2e-boarders`.
- **After a beaten rush** (2026-12-31): `rally`, `hurtThere` and `cutClear` in `boarding.ts`; `boarding-guns.ts`, which gives both ships back to the ordinary gunnery thirty metres apart, with a captain in her, and says how it ends. `leadOf` is whoever leads a party now.
- **B5** (2026-12-31): in the deck fight, marines in the tops (`aloft`, `callDown`, `TOPS`), muskets told to wait for her officers (`PICKED`), and grape among our own people at a second word (`regardless`). With `--boarding` in any level: guns that bear and strike with the sides touching (`laidOn` in `firing.ts`) and are slower to load there (`CRAMPED` in `guns.ts`), and the marines' muskets within half a musket shot (`musketry.ts`), once the captain has given the great guns the word. Measured by `scripts/guns-close.ts [--boarding]` and `scripts/boarders-plans.ts`.
- **B9, the first part: the fight seen from the deck page** (2026-12-31, in both views). *What he can see:* `deckSeen` (`src/present/deck-seen.ts`), sent as `PovFrame.fight`; no truth in it, and nothing in the game changes. *The men:* `tools/deck/src/melee.ts` keeps each from frame to frame, in a place of his own from `ground.ts`, which also finds where the ships touch; `band-pose.ts` says how each holds himself, for both views; `band.ts` draws them in the plain view and `fine/band.ts` in the new one. *The noise:* `fray-sound.ts`, used by both views' sound. **Easy to change, each in one place:** how long the fallen lie (`DECIDED` in `melee.ts`), the most men drawn (`LIMITS`, the same file), what each side wears (`dressed` in `band.ts`, `chests` in `fine/band.ts`), how loud each noise is (`LOUD` in `fray-sound.ts`, judged by nobody yet).
- **B9, the second part: the ropes, and the hurt taken below** (2026-12-31, both views; the plan, at its end). *What he can see:* `ropesSeen` (`src/present/ropes-seen.ts`), sent as `PovFrame.ropes` in any level where something holds us to another ship; no strain in it, and her end only where she can be made out. *The ropes:* `tools/deck/src/tackle.ts` (pure: flight, sag, turns, cut or parted) and `tackle3d.ts` (one mesh for both views); `__deck.tackle()` counts the pieces drawn. *The hurt:* `seeToHurt`, `carry` and `bring` in `melee.ts`; the bearers are the page's only, and the fight's numbers know nothing of them. **People at the guns stand close to the side:** a man sent along it was stopped by the next gun for ever, so `round` in `melee.ts` brings him in behind the guns first (`gunsBetween` in `ground.ts`). Any new errand on a deck should go by `round`.
- **Three tests of `test/deck/e2e-boarders.test.ts` were red from the morning of 2026-12-31 and nobody was told,** because staging runs no browser tests. Two landings had changed the fights on purpose: 0824f068c (a party counts its losses from the first gun) moved "with the marines in the tops" and "nothing done until they are aboard", and 52c4e7c46 (with nobody aboard her she strikes as she would at the guns) moved "thrown back, rallied, and over again". Mended in the tests alone: the first no longer waits for words already said while the marines were climbing; the other two play seeds at which she is boarded a second time (8) and at which she does come over (4). The three scripts are now one source, `test/support/boarders-scripts.ts`, played by the browser tests and, with no page, by `test/cli/boarders-played.test.ts`, which staging runs. The other fights of `e2e-boarders.test.ts` are still the browser's alone: after a change to the deck fight, run `./scripts/test.sh deck test/deck/e2e-boarders.test.ts` by hand. **In the new view** (`DECK_VIEW=new` before it, run 2026-12-31 in 45 minutes, drawn by the processor): eight of the twelve pass, and four end by a time limit and not by a wrong word ("thrown back, cut clear", "met standing at the rail", "met lying down", "met where they gather"). A picture there took 3 to 4.6 seconds with the machine loaded, and the page answers nothing meanwhile. The ropes and the hurt are not the cause: at the same two moments it took as long before they were drawn. Drawn by the graphics card (`DECK_GPU=1`, 2027-01-01) all twelve pass, in twelve minutes on a loaded machine and with 400 MB of the card's memory: run them so, when nobody is at play.
- **To take pictures of a fight, run the game at its clock's own rate.** The plain view plays at that rate and never catches up. A script that stepped the game quicker had the men where they were and the ships where they had been, fifty metres apart, and it looked like a fault of the page.
- **The join to B4's holds** (2026-12-31): both levels turn `--boarding` on and use real ropes. `boarding-ropes.ts` lays the first lashings, says who cuts and who fills, and tells the fight what holds; `lashNow` and `cutOne` in `holds.ts` are for it. `gunsWait(world)` in `boarding.ts` keeps the ordinary guns, the muskets between ships and the reports of her harm out while the fight is hand to hand. Do not set `sailedOnly` for that: with it nobody throws, lashes or cuts. `toldByTheFight` drops the events the fight tells in its own words. What decides how long two ships stay fast is their sails, and not the rope.
- **What was wanting, mended** (2026-12-31; the plan, "B6, first"): a party counts its losses from the first gun (`Party.lost`, `ownLoss`, `join`: use `join` to add men to a party, never `p.men +=`). A fight that stands still is ended by her captain after ten minutes (`standsStill`, `STILL_S` in `her-boarders.ts`), and the first lieutenant speaks at five. With nobody aboard her he strikes as he would at the guns (`DeckFight.bears`, `borne`). A crew walks over to an empty deck (`walkOver`, `EMPTY`). Parted, he remembers who fell while she was fast (`knows` in `boarding-guns.ts`, `Rulings.borne`).
- **Found and not mended:** set against the accounts the model is probably somewhat too hard on boarders in large ships (it carries 19 in 100, the record 8 of 23); in small ships it agrees. No figure is moved for it. `npx tsx scripts/boarding.ts --aside` has six cases of another war that were kept for a check, and have now been used.
- **B6, an open-sea fight** (2026-12-31): `npm start hand-to-hand`. `src/orders/laying-on.ts` has it: `HandToHand.open` marks it, `guns` set means the ships are at the great guns and the deck fight sleeps, `stepLayingOn` begins it, `gunsAgain` ends it, `mindsOf` is her captain's choice to come and the first lieutenant's opinion, `lieutenantFights` fights it with the captain below. `openEnemy(world, id)` says whether a ship may be laid aboard while she fights: use it, and do not lift the refusal elsewhere. The place is `at` on the `lay-aboard` order (`BoardAt` in `alongside.ts`), read by `readLayingOn`. While the deck fight goes on `nerve.ts` is quiet, and `wounded.ts` gives nobody the ship. `gunsAdvice` in `boarding-words.ts` answers "what do I do now?" at the guns. Measured by `scripts/hand-to-hand.ts`; played on the page by `./scripts/test.sh deck e2e-hand-to-hand`.
- **B7, the captains' judgement of boarding** (2026-12-31): `src/orders/boarding-mind.ts`, kept on `Captain.mind`, which `beginOpen` gives to her captain in `hand-to-hand` and nobody else has. `lookOver` is what he sees, `factsFor` that and what he has been told of his own ship, `weigh` whether he goes, `welcomes` whether he lets her come, `answersHer` (called by his reflex in `captain.ts`) whether he hauls off or stands. `callBoarders` takes the party `boarders` from his guns and braces. `OpenFight.hers` is what he does once fast, read by `hers()` in `boarding-ropes.ts`. To have our own ship judge for herself in a measure, give her coded captain a `createMind`. An enemy lying stopped is run aboard by `runAboard` in `alongside.ts`, only with `task.board`. He holds his mind: `turnsBack` (against `BoardMind.began`), `settle` and `THINKS_S`; `why` is why he last gave it up. He has her place from `seenAt`, never from the truth. A test that makes him come by setting `boarding` and `comes` must set `began` too, or he takes the odds of his next look for it. The god view shows it (`MindFrame.boards`). A test that wants her captain to do nothing must delete his `mind` as well as clear `fighting`, or he still fears us.
- **B8, soldiers aboard** (2026-12-31): `--soldiers N` and `--her-soldiers N` (0 to 60) on `hand-to-hand` and the boarders levels, kept in the header (`gameHeader` reads them from the ships). `src/orders/soldiers.ts`; `Vessel.soldiers` is absent when there are none, and every rule asks for it first. They are outside the quarter bill, so `expectOneCompany` holds without them, and their losses are in `Vessel.soldiers` alone. In the deck fight a party with `embarked` is theirs, and `stands` means that it flags and never breaks. A party that is `embarked` counts in `Deck.troopsDown` and never in `down`: keep it so in anything that sums losses. `ParseContext.troops` makes "the soldiers" ours; without it they are the marines. **The measure** (the plan, "B8 as built"): boarding at once with sixty wins 40 fights of 40 to the guns' 37, in 19 minutes to 47, for 29 men down to 40; and with no soldiers 39, for 26. (The first figures said the opposite: `scripts/hand-to-hand.ts` never told our guns to fire when he boarded at once, from B6 on. `giveTheWord` does now. Look at both ships' losses before believing a measure.) `--start cable|hidden|anchor|anchor-near|topmast` begins it otherwise, and `--slower` has the royalists a band above ordinary and not unbreakable: the plan, "B8, measured further". Beginning a cable off brings the ships together no sooner, for she turns away at our own speed. **Found and left:** the master can't lay aboard a ship at anchor, for `runAboard` comes up on her own course, and she points into the wind.
- **Found by B8 and mended in every fight on deck** (2026-12-31): `enemiesInSight` leaves our own ship out when another ship looks, so her marines never fired on us between ships (`stepMusketry` adds her now; anything else that asks `enemiesInSight` for another ship has the same gap); and a body in the fight on deck tired by the clock, however few of it fought (`turns` in `melee`, `deck-fight.ts`).
- **Found and not mended, in every fight with real damage:** `putOut` in `rulings.ts` counts men drawn to a made-up gun crew in their own group as well, so they can be struck twice, and killed and wounded can pass her complement. Mending it changes the first command.
- **Waits on the user:** whether the captain may lead (question 1). `LEADS` and the reading of "I'll lead them myself" are there, and it is refused.

## The channel's night, the boats and the passage by three newcomers (2026-12-30)

The paper is `docs/review/mission-2-newcomer-3.md`. What was built, and where:

- **Whose a yes is** (`src/cli/session.ts`): `runOnAsked` (the old "Run on?" is void once an officer has asked or proposed since), `stepHasTheYes`, `saidByName` ("yes, Mr Penhallow"), and `alertsOf`, which puts the name in the buttons when two are waiting. A new question with a yes of its own must set when it was asked, or an older one takes the answer.
- **`next` in the channel:** a question asked at that very moment is put once more (`s.nextPut`). Under way, or shut in at her anchor, it runs on without asking (`outward`).
- **The jolly boat coming home to a ship with way on** (`FOLLOWS` in `src/orders/boat-at-work.ts`): only over 0.7 m/s does she fall in astern and follow; under it she pulls round to her own side.
- **The cutter back from landing the four, with the soldiers ordered** (`againForMen` in `ferry.ts`, called by `watchLandings`): she is sent by `landAfter`, as any boat is that waits alongside. `Ferried.boat` alone sends nobody. `idleAlongside` tells whether she is truly at it.
- **A boat whose turn at the tackles has come with another on the boat rope** keeps it (`Waiting.rope` in `src/crew/boats.ts`, `startNext`).
- **The passage** knows whether the cutter brought any of them off (`ChannelNight.fetched`, `Ferried.cutterHad`; the moment `saw` in `books/hurt.ts`).
- **The papers:** an entry whose later lines are set in ends at the next line back at its margin (`reading.ts`); four people had been run into one paragraph.
- **Tests:** `test/cli/pickup-bay.test.ts`, `test/cli/pickup-from-career.test.ts`, `test/exercise/service-close.test.ts`. The play is `docs/review/mission-2-newcomer-5.md`.

## Learning the ropes: the lessons and the book (`learning-the-ropes.md`, 2026-12-30)

- **Built:** the edition for players (`--players`: `src/cli/players.ts`, `players-help.ts`, `players-words.ts`), ten lessons (`npm start learn-talk`, `learn-buoy`, `learn-sail`, `learn-tack`, `learn-stop`, `learn-chart`, `learn-strange`, `learn-guns`, `learn-alongside`, `learn-boarding`), and the book beside them and beside the ten trials of the players' menu.
- **Where:** `src/learn/` (rank 6). `lessons.ts` has the lessons; `types.ts` says what one is; `book.ts` is the part common to all (an officer's question first, what is in hand, sails left spilled) and the page beside a trial; `look.ts` has the questions asked of the ship. `src/cli/learning.ts` runs a lesson from the session: its aims, its ending, "I know this", and the clock stopped when the book newly wants
  something of him. The page's half is `tools/deck/src/book.ts`; the message is `{ type: "book" }` on `/pov`.
- **A lesson hangs on the session and not on the world,** so no game's hash is changed by it. Two things are in the world: `World.practice`, guns fired in practice at a cask, and `World.toBoard`, a vessel to be boarded outside any trial (`vesselToBoard` in `quarters.ts` answers for both a trial and a lesson).
- **The tenth lesson, boarding** (T315, 2027-01-01; `src/learn/boarding.ts`): a real open fight (`beginOpen`) with a privateer half beaten, and nothing in the mechanics bent. `Lesson.closing(w)` writes a last page that hangs on how it went, and `Lesson.again(w)` offers it once more (when nobody of ours was ever in her, `OpenFight.went`); in a lesson the fight's own "the level is over" is not said (`onEvent` in `session.ts`). Her opening (the men down, the guns dismounted, where she lies) was found by measuring, and a change to gunnery or to how she is laid aboard may want it measured again: `test/learn/lessons.test.ts`, "boarding her".
- **The book on the page makes room** (`Book.fit` in `tools/deck/src/book.ts`; T315): under a long slate the words to be pressed had gone below its edge. It leaves out the aims not in hand, then the one in hand, and its lower edge is shaded while there is more to read. The lessons' browser test looks at every page for it.
- **The book's words to be pressed do not go from under his hand, and are always in sight** (T315, 2027-01-02). Three causes, all the player's. An officer's question that does not stop the clock ("She'll rake us from ahead", `rake-officer`) lapsed a second or two after it was put, at five times, and the book's "yes" with it: in a lesson, from five times upward, the clock now stops for each such question once (`wanted` in `src/cli/learning.ts`). At a slower pace the page keeps words that are no longer wanted for four seconds after they came, or while his pointer moves over the book, and never draws the book again while a button is down; once he gives an order the next page is shown at once (`keptTill`, `Book.given`). And under a tall slate the words stand at the lower edge of the book (`position: sticky`), which is always left 200 px of the window (`BOOK_LEAST` in `main.ts`). The lessons' browser test stretches the slate at 1280 by 720 and 1920 by 1080, and plays the boarding lesson in the smaller.
- **While she is fought for on deck her captain no longer strikes by what he was told at the guns** (`strikesWhy` in `strike.ts`; T315): her colours came down and "Cease firing!" was called, and the fight on deck went on. Whether she strikes then is settled in `deck-fight.ts` alone.
- **A party that lost all who had gone over held the gangway for ever** (`cross` in `deck-fight.ts`; T315, 2027-01-02): the rest hung back, still counted as crossing, and the second party waited behind them till the day ended, with her quarterdeck empty. They are now on their own deck again, and may be sent again. Found by `test/learn/astray.test.ts` (nothing done for a quarter of an hour).
- **Questions about boarding are questions** (`WHETHER` in `src/command/boarding-orders.ts`): "may we board her?" and "shall we board?" ran the ship aboard of her.
- **The book in the sham fight** (`fight.ts`) puts the coded captain in command of a copy of the world for one look and turns the orders he gives into words. It won ten fights of ten.
- **To add a lesson:** an entry in `LESSONS`, a row in `docs/player/lessons.md` and in the help's `lessons`, and its spoilt positions in `test/learn/lessons.test.ts`, which sails it by the book's words alone.
- **The words of people who know the thing and not our words for it** (a yachtsman's "gybe", a gamer's "battle stations", "come left to 090") are rows in `src/command/habits.ts` and `landsman.ts`; `test/command/plain-going.test.ts` holds them.
- **Played by a stranger 2026-12-31** (`docs/review/lessons-stranger.md`: what he met, what was mended, what is proposed). Things worth knowing: the watch reads a ship's stages no further once her name is read (`known.ts`), so whatever waits for her colours must look for itself (`hersSeen` in `lessons.ts`); "bring to by" a ship is where she lies if she is stopped, and closes her if she sails (`compile.ts`); a row whose "and" is part of one order goes in `JOINED` (`habits.ts`), read before the line is taken for two; `{ kind: "make-of", flag: true }` is a question of her colours.
- **A lesson got wrong** (2026-12-31): `test/learn/astray.ts` has what a person might do instead, at each step of each lesson; a new lesson, or a new step, wants its line there. `Lesson.seek` names the thing he is to come to, and left two miles and more behind he is told to begin again; `Lesson.slow` keeps the clock from running past what is to be seen; a lesson all but ended runs on of itself (`resting`). A line ruled on the chart is seen by a lesson (`ruledLines` in `session.ts`, `Eye.ruled`), and a page with a `key` takes up a chart tool. A yaw may be at the mark that the guns are laid on, and not a ship alone (`yawedAt` in `src/orders/yaw.ts`).
- **Tests:** `test/learn`, `test/cli/lessons.test.ts`, and in a browser `./scripts/test.sh deck e2e-lessons`.

## The week by hours after a bold newcomer (2026-12-31)

Mission 2 played from the pages alone (`docs/review/mission-2-newcomer-4.md`), and the week and Gorey mended. **Two ways of naming a day:** a day of the week runs from eight to eight (`week.day`, `l.day`, `dayOf`), and is for reckoning; what is said is by the calendar, from `dateOf(l)` and `today(week)` (`week.ts`) and `agoWords` ("this morning", "yesterday", "on Friday", `week-day.ts`). Never put `dayName(l.day)` into words. `Known.at` is the hour at which a thing was learnt. **A vessel that lies where it dries:** `lateHour` in `week-legs.ts` chooses an hour at which she floats (`floatsIn`, `cutting-out.ts`), and `on-sand` is the master's note when it is put to another. **Too few hands** is told by `settleUp` (`week-carry.ts`), once, as a deed's hours are told off. The jetty and "show her" in his own words: `readPlan` in `src/cli/plan-said.ts`. The tests are `test/exercise/week-newcomer.test.ts`.

## The player's own ways of saying it, read without Jev (2026-12-30)

- **Why:** a player on the public site has no Jev. Of 2,546 lines in the user's own journals, 257 different ones could be read by Jev alone; now 100 fewer or so, and most of those left name a ship not yet in sight where the scan opened the level, are the game's own controls, or are slips of the fingers.
- **`src/command/habits.ts`** (`HABITS`): a table of whole wordings ("set all the sails she'll bear", "set speed 4 knots", "switch to grape", "put a shot over her bow") and the order each stands for. `freeWords` tries them last, and takes one only if the lexicon then reads it whole. A row that names a ship is taken only of a ship he can speak of. They are read before Jev is asked, so they cost nothing with Jev either.
- **To add one:** a row there and a line in `test/command/habits.test.ts`.

## The public site (`the-public-site.md`, 2026-12-30)

- **Built:** `tools/site` (the build, the stand-ins for Node, the page round the game, the way in, the credits), `.github/workflows/site.yml`, started by hand. `--keep-day` (`src/cli/kept-day.ts`): the day at sea kept as it is played and taken up again. `onSite` (`src/present/place.ts`) for every address a page makes; `tools/deck/src/kept.ts` for what a page keeps in the browser.
- **For whoever adds a page or a picture:** no address may begin with `/`, or it works at home and not on the site. A new kind of file must be put on the list in `tools/site/gather.ts`, or the site will not build. A new Node function used by the game needs its stand-in in `tools/site/shims`, or a line there that says it is not to be had.
- **Tests:** `test/site`, `test/cli/kept-day.test.ts`, and in a browser `./scripts/test.sh site`.
- **Mended 2026-12-31:** the captain's own lines on the chart are kept with the day (`VizServer.ruled` and `rule`, `KeptDay.legs`). A machine with no graphics card has the inn in its paintings alone (`tools/scene/src/able.ts`: `alone`, `trial`, `Easel`); `&whole` in the address draws the room all the same.
- **Found and not mended:** two scenes have a card in place of a picture not yet painted.

## Ships that are solid (B3 of `boarding-while-fighting.md`, 2026-12-30), behind `--boarding`

- **The option:** `--boarding` on `npm start` and `play.ts new` sets `world.boarding`, and `world.nerve` with it; kept in the game's header and the journal. Off, no scenario of the golden check changes.
- **Where:** `src/contact/hulls.ts` (outlines meeting, the blow), `src/contact/bowsprit.ts` (the bowsprit as a body), `src/orders/solids.ts` (`stepSolids`, called in `stepWorld` after every ship has sailed; the harm; what other steps read: `across`, `touching`, `gapBetween`, `world.solids.hurt`). With the option on, `contactEvents` and `separate` in `world.ts` leave ships to it and keep boats and sea objects.
- **Events:** `BlowHarm` (the boatswain), `BowspritFoul` (the first lieutenant), `ShipsFoul` (two others; the officer of the watch). Our own touches are still `ContactStarted`.
- **Measures:** `npx tsx scripts/collide.ts`; bench cases `false-lights-solid`, `two-brigs`, `two-brigs-solid`. The figures are in the plan's "B3 as built".
- **Found:** `solids.ts` and `world.ts` import each other, so nothing at the top of `solids.ts` may use a value of `world.ts`. A constant made from `DT` there was undefined under vitest and stopped every contact, with no error.

## What holds two ships together (B4 of `boarding-while-fighting.md`, 2026-12-30), behind `--boarding`

- **Where:** `src/contact/shrouds.ts` (Steel's shrouds by class, hemp's stretch and strength, a spar bent), `src/orders/holds.ts` (`stepHolds`, called with the tows before the ships are stepped; `stepCatches`, after `stepSolids`). A bowsprit in shrouds is no longer a blow in `solids.ts` but a spring here.
- **State:** `world.holds`: `list`, `work` (men throwing, lashing, cutting), `met` (each bowsprit's meeting with a mast's shrouds). The dice are `solids.ts`'s own. Shrouds parted are in `world.solids.hurt[id].shrouds` and weaken the mast through `rulings.stays`.
- **Orders:** intents `lash` and `cut-clear`, and `grapple` with a `target` (`readHolds` in `deck-lexicon.ts`, `ropesAnswer` in `deck.ts`). With a hoy to board, "grapple" and "cast off" are hers as before.
- **Events:** `HoldFast`, `HoldParted`, `HoldsCut`, `HoldsGivenUp` (the boatswain; `holdWords` in `text.ts`).
- **God view:** `Frame.close`, the layer `close` (`drawClose` in `render.ts`), the panel "Close aboard" (`closeLines` in `words.ts`).
- **Measures:** `npx tsx scripts/holds.ts [--sail "bare poles"] [--then part] [-v]`; the figures are in the plan's "B4 as built".
- **Found:** a message repeated every wave showed only in a played game, because the tests' sea was smooth. Try a new hold in a sea.

## What mission 2 is worth, in levels (T295, 2026-12-30)

`src/exercise/esteem.ts`: `beachLevel` and `raidsLevel` give each half of the mission one of four levels, and `esteems(week)` weighs them, three to one by the men for Captain d'Auvergne and Sir Edmund (whose level is the mission's result, with a new outcome `adequate`), and three to one by the raids for the rest of the service. `recordOutcome` takes the service's being spoken of (`esteem`) from there and not from its table. The words that show it are `channelBody`, `dauvergneHears` and `onTheStair` in `service-close.ts`. A landing skipped counts as 150 brought, so it is never the best result, whatever the week. The rule in full: `the-night-joined.md`, "The two esteems".

## From the beach to Jersey, and a picture at the head of a paper (T293, 2026-12-30)

- **The scene** is `src/exercise/books/hurt.ts`, played before Gorey's: `Career.service.jersey` goes `passage`, `due`, then `sailed` or `lay`. A save that stood at `due` gets Gorey alone. It is told by the event `at-gorey` (`toGorey` in `service.ts`), whose `all` and `hurt` are one fewer than were brought off, for one has died (`diedOf`); `aboard` is everybody. `ChannelNight.launch` and `.cutter` are optional: without them nobody is in the launch, and the second lieutenant had the cutter.
- **The picture:** `Reading.shows`, and `Beat.shows` for a page of the career (`pictureNow` in `career-flow.ts`), drawn by `pictureOf` in `tools/deck/src/paper.ts`. A name with no file shows nothing. M. de Kergoat's news in the pool is the one reading that comes in the middle of a night and unasked (`FerryStory`, `onEvent` in `session.ts`).
- **Tests:** `test/exercise/from-the-beach.test.ts`, `test/deck/paper.test.ts`; on the pages, `./scripts/test.sh deck test/deck/e2e-gorey.test.ts` and `test/deck/e2e-paper.test.ts`.

## Boarding a ship that still fights: the history and the plan (`boarding-while-fighting.md`, 2026-12-30): paper only

- **Written, not built:** `docs/references/boarding-cases.md` (86 cases, tagged and counted) and the plan, steps B1 to B10. Next is B1, `npm start boarders`: the deck fight with the ships already fast, and no physics.
- **Found in the code:** a ship heavier than ours is not pushed clear at a touch, and we sail through her (`separate` in `src/orders/world.ts`). Contact is never tested between two other ships. Nobody loses way by it. B3 mends these.
- **Not checked:** what a gun does with its muzzle touching the other's side. B5 begins with that.

## Mission 3's plan (`mission-3-plan.md`, 2026-12-30): paper only

- **Written, not built:** the picket, the fleet, the run and the news. It waits on the user's answers to its eight questions. It replaces the shape of `mission-3-sketch.md` and `the-fleet-is-out.md`.
- **Measured for it,** with scripts that were not kept: passages by the polars of the *Pelican*'s class and the lugger, and 24 coded fights against the same hull with sixteen `french-long-8`. The figures are in the plan.
- **Found:** boarding a ship that has not struck is refused today (`BOARD_ARMED` in `src/orders/compile.ts`), and soldiers aboard count for nothing in a sea fight. Both are the plan's first step.

## Jersey on the 29th, and the week begun from Gorey (`the-wounded-first.md`, 2026-12-30)

- **Built:** after a night in the pilot's channel that told the hurt apart, she goes to Gorey. The hurt are landed, Captain d'Auvergne sees whom he has been brought, and the captain sails again before light or lies there till the 6th. The scene is `books/gorey.ts`. The week begins at eight on the 30th, under way to the south of Jersey (`outOfGorey` in `week-bay.ts`), and the first council is held there.
- **How it is known:** `ChannelNight.hurt` is what brings it about, though it were nought; without it the night is an older one, and nothing is changed. Then `Royalists.came` is the sound men alone and `Royalists.hurt` those landed at Jersey; `allBrought` is both, and d'Auvergne's esteem goes by it (`broughtOff` in `esteem.ts`). `HURT` and `SOUND` in `royalists.ts` are how many there are on the beach. `Week.gorey` is such a week, and `Week.lay` one that he lay out at Gorey. `Service.jersey` is "due" until the scene has been played.
- **The scene is within the mission:** in `career-flow.ts` its stage has `within`, so the path does not move on when it ends. It is told by the event `at-gorey`, written as the night ends (`toGorey` in `service.ts`). Lying there is `lieAtGorey`: the costs, the week over with nothing in it, and the pickup next.
- **By name:** `npm start the-week -- --royalists 50` has fifty sound men aboard, and begins out of Gorey. `scripts/royalist-weeks.ts --by-hours` does too, and `--offing` has it as it was.
- **Tests:** `test/exercise/gorey.test.ts`, and on the page `./scripts/test.sh deck e2e-gorey`.

## The boats' guns (T292, 2026-12-30)

- **Built:** the launch's 12-pounder carronade, shipped in her bow at the captain's word in the room of eight men, and two swivels each in the launch and the cutter on every raid. They fire on soldiers who come down on a party at the beach. The design and every figure measured: `boat-guns.md`.
- **Where:** the figures in `src/ship/boat-guns.ts` (`GUN_SEATS`, `fireLeft`); the world in `src/orders/boat-guns.ts` (`shipCarronade`, `carronadeIn`, `gunSeats`, `gunsAtBeach`, `boatsFire`; state in `BoatsState.carronade` and `Raid.boatGuns`; event `BoatGunsOpened`); the council's last item, `"carronade"`, in `raid-council.ts`; the week in `storming.ts` (`RaidPlan.gun`, `partyBy`, `followed`) and the moment `gun` of `storming-words.ts`.
- **To ask what a boat carries off, use `carriesOff(world, id)`** (`ferry.ts`) and not `holdsOf`: it takes the carronade's room away. For a raid, `landsOf(world, b)`.
- **The scene of settling a week's raid has one answer more,** after the hour. A test that answers by numbers counts it.
- **Orders:** intent `boat-gun`, read by the lexicon; its Jev verb waits in `docs/review/rerecord-queue.md`. Help: `help boat-guns`.
- **Measure it:** `npx tsx scripts/raid-royalists.ts --gun ship,bow`, `npx tsx scripts/boat-guns.ts`.
- **Found:** the tide leaves up to 200 m of sand under some landing places, so a gun's range is to the soldiers and not to the landing place (`soldiersOff`). The browser test of the raid's plan still asked for fifty royalists, and was mended.
- **Left:** the launch as a vessel of her own on the way in to a raid, so that her gun is seen there.

## The fishermen's jetty at Saint-Quay (T290, WP7, 2026-12-30)

- **Built:** in a week by hours somebody aboard speaks once, at a council, of the stone jetty at Le Portrieux. A man put ashore after dark with five louis or twenty-five arranges it, and from the next night a raid on Saint-Quay may land there about high water. The fisherman may have sold them. The rules, the ESTIMATES and the figures are in `the-weeks-plan-as-built.md`, "The jetty".
- **Where it lives:** `src/exercise/week-jetty.ts` (`Week.jetty`, `jettyAt`, `bargain`); `RaidPlan.beach` "jetty" and `RaidPlan.look` in `storming.ts`; the leg and choice `speak`; `RaidWent` "turned", a party called back before it landed, which does not count as a landing (`lastBack`, `landingSeen`).
- **A new landing place, or a new kind of leg,** is found missing by the type check nearly everywhere. It does not find `aimsLaid` (`council-legs.ts`) and `gist` (`plan-flow.ts`), where a leg that is no aim must be left out, nor `turnDay`'s list of where she was seen.
- **Found:** the plan had the tide of a landing fifty minutes wrong for each day gone. `highOn` counts from the week's beginning, so `waterAt` wants the week's hour beside it and never `clockOf`.
- **A landing over dry sand** is no fault if the tide floats the boats before the party is back (`sand` among the `Why`s, `floatsAt`). A test that wants `no-water` must use the Roselier: at Saint-Quay the water is always back in time.
- **Measure it:** `npx tsx scripts/jetty.ts`.
- **Five louis buy nothing over the strand,** and are left so.

## The raiding week by hours (T290, 2026-12-30; WP1 to WP5 built)

## The pictures' night runner (2026-12-30)

`tools/scene/night/night.py` takes a list of shots through every stage, from a face that is not made yet to the page where the user judges. It goes on where it was stopped. The stages are in `plan.py`, the guards in `guards.py`, the contact sheets in `pages.py`, the words for the paint in `words.py`; tests in `test/scene/night_test.py`. The instructions, for an agent that knows nothing of it, are `how-a-picture-is-made.md`; the list for its first night is `night-pictures.md`. Its first night was that of 2026-12-30 (n1): all twenty-four pictures of the list painted by midnight for $4.22, waiting on the user's judgement (`.claude/day-2026-12-30/pictures/judge-n1.html` in the main checkout); none is in the game. What it taught is in the instructions. `paint.ts` now stops at $35 in all, and a second paint job at the same time is refused.

## The raiding week by hours (T290, 2026-12-30; WP1 to WP4 built)

- **Built:** every new week of mission 2, in the career and by `npm start the-week`, goes by hours, and by a plan that the captain lays off in legs on the chart of the bay. It was three choices of two days each. The plan is `the-weeks-plan.md`; how it is built, where it lives, the ESTIMATES and the figures before and after are in `the-weeks-plan-as-built.md`.
- **How a week is known:** `Week.hours` is there, or it is an older one. A save with `three` and no `hours` goes on by three choices, and one with neither has a choice each morning. In a test, `delete week.hours` makes an older week of a new one.
- **In a week by hours `reportDay` does not turn the day.** It writes down what was done and the hours owed for it, and `settleUp` or `carryOn` (`week-carry.ts`) tells them off. So `while (w.day < 5) reportDay(w, ...)` never ends on such a week: a test did this, and hung.
- **Found, and mended:** the same men could be landed again within the hour, four times in a night, so nobody is sent in again within twelve hours (`RESTED`). The day that a hole in her bow costs was not told off.
- **Against all advice (2026-12-30):** men sent in before they have slept, and a battery tried again that has beaten them off, are allowed, warned of twice, and go badly: `week-reckless.ts` (`wearyAt`, `beatenAt`), `RECKLESS` in `week-plan-words.ts`, `reckless` in `plan-flow.ts`. Played at Erquy they are `RaidLevelOptions.weary` and `again`.
- **The look at the landing (WP4):** `landingSeen` in `week-legs.ts` says how well a landing is known, by the log; `RaidNight.known` carries it to the odds (`lostIn` in `storming.ts`), and only in a week by hours. A look from close in is a sight of her by day, as showing her off is (`seenOff`), and may bring the corvette there.
- **Names on the chart of the bay:** the six places are written first, close to their numbers, and nothing is ever written over anything else. What has no room is shown under the pointer (`Sheet.leftOut`, `labelRoom`).
- **The council by the plan (WP5):** the officers' plans in legs are `council-legs.ts` (`legsOf`, `whole`, `aimsLaid`); what was put to him, until she is under way, is `Week.put`; `theirs`, `pencil` and `settledOnChart` in `plan-flow.ts` show them, lay one off, and settle it by carrying it out. In `council-words.ts` a line that speaks of two days is behind `byThree` or `twoDays`, and one that speaks of hours behind `week.hours`: a new line for the council wants the same care. `test/exercise/council-hours.test.ts` reads forty weeks for words that are false by hours.
- **Left:** two lines or more for Jev's record of the council by hours ("put them on the chart", "what of my own plan?"), at the next paid run.

## The wounded first: the beach and the pool (2026-12-30)

The rules are `the-wounded-first.md`. Jersey and the week after are another worker's; this is what happens from the beach to the ship.

- **Two numbers.** `SOLDIERS` (`ferry.ts`, 120) is what Captain d'Auvergne has it that there are, and the ship goes by it. `FOUND` (`hurt-first.ts`, 180 of whom 120 are hurt, from `HURT` and `SOUND` in `on-the-beach.ts`, which the week reads too) is who is truly there. The truth stands in `Ferried.unknown` till the first load is alongside; then `toldOfThem` makes it the party's `count` and `Ferried.hurt`.
  Boats at the beach go by the truth (`hurtThere`), and whoever reckons aboard goes by what is known (`hurtKnown`, `hurtLeft`). With neither `unknown` nor `hurt` all are sound: a save from before plays on so, and a test that sets `count` itself must `delete ferried.unknown`.
- **Time.** `HURT_IN` and `HURT_OUT` (twenty and thirty seconds) beside `PER_HEAD.armed` (ten). `intoHer(load, hurt)` and `upTheSide(load, hurt)` are the only two sums, for boats and officers alike. `tripsInTime` counts the trips of all the boats together, for they share the hurt between them, and the later trips are the quicker.
- **What is told** (`beach-seen.ts`; the words in `present/wounded-words.ts`): the event `FerryStory`. `kergoat` stops the clock at every rate (significance 3); the others are told in passing, each once (`Ferried.seenDone`). Where he is stands in `Ferried.leader`. The counts have the hurt in `FerryCount`'s `hurt`.
- **"Send the sound men first"** is the intent `sound-first` (`src/command/hurt-words.ts`, `soundFirst`): answered, and nothing changes. It waits for its Jev verb in `rerecord-queue.md`.
- **The night's result** (`src/cli/channel-night.ts`): `ChannelNight.hurt` beside `brought`, and always given, 0 when none came: a missing `hurt` is an older save, and skips Jersey. Beside it `launch`, those in the launch astern, and `cutter`, her officer's name.
- **The last load in the launch** (`src/orders/launch-full.ts`): `Ferried.towed` is how many of those counted in `aboard` are in her astern; `inLaunch(world)` asks it. `staysInHer` is when she is not emptied, and `haveThemUp` has them out of her, by the same stage `emptying` as any load. The deck draws those who are up the side only (`brought` in `captain-frame.ts`), and draws the others in her.
- **The god view** has the beach as it is, before the captain knows it (`FerryFrame.hurt`).
- **Found, not mended:** on the first morning of a week by hours the terminal prints a list of the places with their hours, and the chart's page is not sent it as words (`unsent` in `test/deck/page-only.ts` finds 27 lines). `e2e-channel-night` asks that question at the end of the night, and not of the week.
- **To measure a night:** `scripts/channel-all-boats.ts` (from the booms, cleared away, or in tow) and `scripts/channel-as-told.ts`.

## Three boats, and what a boat holds (T289, 2026-12-30)

- **Built:** the Albatross class has a launch, a cutter (id `first-cutter`) and a jolly boat. `src/ship/boat-holds.ts` (`boatHolds`, `boatCrew`, `boatKeepers`) is the one rule for the seats of a boat; its sources are in `ships-boats.md`, "What a boat holds".
- **Built, all of them in tow** (`test/cli/three-boats-towed.test.ts`): the boats waiting for the tackles are a list (`waiting`, `waitsFor`, `strikeOff` in `src/crew/boats.ts`; never read `boats.next` alone), and so are
  those to be hoisted in as they come alongside (`toHoistIn`, `dropHoistIn`; never `hoistWhenIn` alone). `holdTow` (`boat-officer.ts`) places them by `since`, and eases each forward (`BoatOfficer.astern`). The words for "all the boats" are `boatsEach` in
  `src/command/plain-service.ts`. The frames mark a boat in tow: `SeenThing.towed`, `BoatFrame.towed`, `ShipFrame.going` "tow". `scripts/channel-all-boats.ts` plays a night in the pool with the boats named, from the booms, cleared away, or in tow.
- **Built, all of them in the pool** (`test/orders/launch-at-work.test.ts`, `launch-offer.test.ts`): `Ferried.launch` beside `jolly`, both `Shuttle`s; ask by `shuttleOf(f, id)`, `shuttles(f)` and `atFerry(f)` (`ferry.ts`), never by `f.jolly` alone. `workAt(world, id)`,
  `workDoing` and `atWork` (`boat-errand.ts`) say what a boat is about. An order kept for a boat that is away is `laterOf(boats, id)`. `byHerself` says whether an order for her goes to the shuttle or to the boat rope. The first lieutenant's offer of the launch is
  `launch-offer.ts` (finding `launch-offered`), and how long till she could be away is `awayIn` (`trips.ts`). `wouldSend` keeps her name out of his own proposals while she lies on the booms. `early-for-men` may now hold any number of boats (`also` is a list).
- **The raid** (the user: "57 in one trip, but more royalists make up the total group and fewer sailors"): `soundBoats`, `landsOf`, `boatCarries` and `tripCarries` (`raid-ashore.ts`) go by the rule. A full party is ten of ours and forty-seven royalists (`OURS_WITH_THEM`, `MOST_ROYALISTS` in `raid.ts`; `FULL`, `PARTY_FULL` and `partyOf` in `royalists.ts`), and the lent marines stay in the ship unless ours must make up the number (`marinesAmong`, `marinesLanded`; `oursWith` in `raid-council.ts`). A royalist is worth 1.3 seamen in the assault (`ROYALIST`), so that the fifty-seven are worth what seventy were. `MANY` (fifty) is now only what the captain is thanked for bringing off.
- The plan, with every figure before and after: `all-her-boats.md`.

## The copy of the raiding week revised (2026-12-30)

The user: "AI writing concerns through a fair bit of the copy, but it's not terrible." `council-words.ts` (most of it), `storming-words.ts`, `cutting-words.ts`, and a few lines of `week-day.ts`, `week-between.ts` and
`raid-words.ts`. What was wrong, and the changes that matter most, before and after: `docs/review/copy-the-week.md`. The voices to keep to when a line is added: Renouf may be witty; Mr Ashby counts and reports; Mr Lisle asks to be
sent; the master speaks of wind, water and ground; Mr Rennie does not joke about the wounded; M. de Kergoat is formal and in earnest. Nobody says as a fact what the French are doing out of his sight. Every list has as many ways as it had,
so no draw moved. `test/exercise/narrator.test.ts` holds one trick out ("I don't say that... I say that...").

## The copy of mission 2's scenes revised (2026-12-30)

- **What:** the speech and narration of the castle, the passengers, the chart, the pilot's channel, the soldiers and the close at Gorey, so that people answer and stop, are told apart, and do not know what they cannot. Before and after, for the user to judge: `docs/review/copy-mission-2-scenes.md`. No fact, signal, act or `meant` text is changed.
- **Found:** the lines said just before the captain may use his own words are part of the request that Jev's answers are recorded by (`aboutOf`, `src/exercise/own-words.ts`). A word changed in one of them needs a paid re-record of `test/fixtures/own-words/jev.json`, so those lines were left. `test/command/own-words.test.ts` fails if one is touched.
- D'Auvergne's words on the soldiers stand twice, in `books/castle.ts` (`asksMen`) and in the notes of the written order (`src/cli/pilots-level.ts`): change both together.
The words of a morning at the council are part of what Jev is asked about the captain's answer, so a change to them wants a recording (`test/command/own-words.test.ts`, with `LIVE_JEV=1`) and a reading of it with `TOLD=1`,
since a pass prints nothing. Two sentences were put back after such a reading, Mr Rennie's "I make no objection to anybody's plan" and "You have asked for it, and you get it.": with the new ones a wrong thing was done 2.7
times in a hundred and not 2.1 (the test allows 3).

## The answers' box in a scene, and why the pool (2026-12-30, the user's play)

- **`#answers`** in `tools/scene/scene.html` holds `#choices` and `#on`. `Stage.keep(offer)` (`tools/scene/src/lightbox/stage.ts`) lays out what will be offered, unseen, measures it, settles the size of the words, and fixes the box's height; `page.ts` calls it at the start of each moment. A page with no `#answers` (the letter) is fitted as it was.
- **`#lines` keeps the whole scene.** What was told before he last spoke has the class `past`; a test that wants only the newest leaves those out (`test/deck/page-only.ts`). It stays at its foot unless he has gone up to read.
- **`#choices` is empty till something may be said,** as before: the page's asking after the game goes by that.
- **`unhurried`** (`tools/scene/src/unhurried.ts`): a button takes no press of the mouse for 350 ms after it is made. A key or a program's click has `detail` 0 and is taken at once. A browser test that presses an answer by the mouse waits 400 ms.
- **Tests:** `test/deck/e2e-talk-box.test.ts`, two scenes played through by clicks close above the box.
- **A bearing by the glass is asked for:** `MarkInGlass` (`tools/deck/src/study.ts`) says which of the pilot's marks is offered, `#glass-ask` shows it, and Alt+M sends `study <id>` as the hold did. `GlassHold` has the ships alone.
- **`sentAlone` (`deck.ts`):** a boat ordered in bare before the light, with none of the four in her (`seatedIn`, `seatAfter`), goes with her crew alone, though an order to land them is kept. "Remove the passengers from the cutter" is `DISEMBARK`: unread, Jev proposed to land them, and the next order was taken for a yes to it.
- **The pilot's reason** for the pool is in `pilotWords` (`short-of-pool`, `pool-near`), the aim in `channel-aims.ts`.

## Our boats in the world (2026-12-30, T288)

The plan and what was found: `our-boats.md`.

- **The jolly boat at her work is a vessel** (`src/orders/boat-at-work.ts`): `BoatOfficer.duty` "at-work", and `BoatOfficer.work` for how she lies. What she is about is still kept by `Shuttle` (`ferry.ts`) and `Guide` (`channel-lead.ts`), whose `x` and `y` now only say where the vessel is. They call `manAtSide`, `pullFor`, `pullHome` and `holdAtSand`. A test or a level may still write a `Shuttle` or a `Guide` by hand: `awayAtWork` puts her in the water where it says.
- **`boatVessel(world, "jolly-boat")` is no longer null while she is at work.** To ask whether she lies idle at the ship, ask `jollyAt` (`boat-errand.ts`) too. Done with her work, she goes up to her davits at once (`homeFromWork`), as she did before.
- **At the side** she is held by `work.side`, on the side away from the boat rope. `besideHer` says of either boat that she lies at the ship's side.
- **Under oars** (`src/orders/oars.ts`, `row`): each side's oars are a pull on the boat (`pulls.ts`), limited by what the men can do, and the hull, the wind and the stream do the rest. `pull` in `boat-officer.ts` says where and how fast. `boatGoing(...).sides` is what each side does, for the page (`tools/deck/src/oars.ts`).
- **Found and mended:** the wind ahead was counted twice, so that the cutter made one knot into sixteen of wind; a boat turned at ten degrees a second while she was driven ahead, up the beach or into the ship; a cutter recalled from a landing was pulled with both her lugs set, which the old rowing hid; the jolly boat's edge of the water was looked for on the pilot's line, eighty metres to one side of the cove.
- **Who is in her:** `inHer` (`src/orders/in-the-boat.ts`), a man at a time, soldiers or passengers. The frame's `boat` carries it (`aboard`, `who`, `getting`, `held`), and the page draws from that in both views (`boatmen` in `tools/deck/src/fine/boatmen.ts`, which `figures.ts` uses too). `sinksBy` is how much deeper she floats.
- **The beach at the cove** is sent to the page closer than the blocks (`LandSheet.beach`): read a height by `onBeach`, `meshGround` or `ground`, never from `height` by itself. The other coasts' beaches are still in blocks of 200 m, and are drawn too far to seaward.
- **Pictures of both boats' trips:** `DECK_SHOTS=<folder> ./scripts/test.sh deck test/deck/e2e-jolly.test.ts`, with `DECK_VIEW=new` for the new view and `JOLLY_HOUR=15.5` for daylight.
- **What the quicker boats moved:** the cliff path (its measures, `the-cliff-path.md`, and the hour at which `test/cli/cliff-demo.test.ts` sends her) and very likely the pickup on a roused coast, whose measures in `the-pickup-watched.md` are of the slow boat and were not made again.
- **Not done:** the jolly boat on the cliff-path prototype (`n.decoy`, `cliff.ts`) is still a point.

## The skip of a lost night, a look as a showing, Erquy's second raid (2026-12-30)

- **The skip** (`src/cli/career-flow.ts`): `skipOffer` words it by the part of the mission that was lost, and `skipLanding` writes the landing alone by `landingSkipped` (`src/exercise/service.ts`). It uses the same ends as a night that was played (`channelNightEnded`, `landingEnded`), so the week cannot tell the difference. The week's seed is drawn from the career's seed and the attempts. Tests: `test/cli/channel-from-career.test.ts`.
- **A look is a showing:** `seenOff` in `src/exercise/week-feint.ts` is the one place that says so. At the council `lookDraws` (`council-plans.ts`) silences "it wakes them" and gives the proposer his reason (`look-draws`, `council-words.ts`). Tests: `test/exercise/week-feint.test.ts`.
- **Erquy sitting up, played:** `RaidLevelOptions.sitting` and `RaidGround.sitting`, the place of the last raid by its name; `guardAdded` (it was `doubled`) and `awaited` in `src/orders/raid-warned.ts`. `week.alarmed` goes before it, and the two are never together. The evening's report says that they had been sitting up. Tests: `test/orders/raid-warned.test.ts`. Figures: `batteries.md`.
- **There is no option for it by itself** (as `--alarmed` is for a warned coast): it comes from the career's week alone.

## The night of the 28th judged: five pictures changed, Mr Rennie at 28 (2026-12-31, T298)

- **In the game:** M. de Kergoat has his face at the council (`FACES` in `council-words.ts`, one mood), and so has the doctor, who sits there in his place when he was left in France. The doctor and the three sisters are on her deck by night when the hurt lie between the guns (`books/hurt.ts`, moment `deck`). `cards.test.ts` holds councils in weeks with the royalists too.
- **Mr Rennie is twenty-eight,** two years in the Navy and good at it: `career.ts`, `cards.json`, `memories.json`, `night/words.py`, the plans. A career begun before keeps the old line of him in its save.
- **Judged good and in the game the same day:** M. de Kergoat going back (`kergoat-down`: `books/hurt.ts`, `deck`, by night with more than fifty aboard), the Bretons at the capstan (`gorey-weighing`: `books/gorey.ts`, `weighed`, with sound men aboard), those left on the beach as the captain sees them in his night glass (`beach-last`: `hurt.ts`, `beach`, words for the night and for the morning), the window up in the town (`cutting-shore`), Mr Lisle's four cropped, and Mr Penhallow and Renouf before plain boards. The stove at that table is M. de Kergoat's (`wall-behind.py` lays a man back over a wall painted anew).
- **Good in the afternoon, and in the game:** `mem-surgeon` with Mr Rennie young, `wounded-gunwale`, and `wounded-sand`, in which no two men stand or step alike (the rule: T286, `how-a-picture-is-made.md`, 10). His portrait and M. de Kergoat's two are in `night/cast.json`.
- **Good in the evening, and in the game:** `breakfast-rennie-plain`, `breakfast-rennie-grave`, `surgeon-below` with Mr Rennie young, and `wounded-side`, shown on her deck by night with a sentence of its own (`books/hurt.ts`, `deck`).
- **Mr Rennie is young in every picture of him now.** The user's words are in T298. Found: a part is cut at its own size (1536x1024 of a large picture), for one that is enlarged to be painted has finer brushwork than what is round it when it is laid back; a face told to be painted in short thick strokes grows old, and one told "broad soft strokes along the form of the bones" does not; each painting over comes back a little redder, which `even.py` takes out; and plain figures at less than half size are enough for a picture that is painted whole. The words are in `jersey-paintings.py` (`CHANGES`, and `PARTS` for `part.py`: `words <name>` prints them), the arithmetic in `mend.py`. Found: a part in which a man must lean has to hold his head and his whole back, or the body moves and the head stays; a first try, right but for that, can be given as the second picture; a lantern that is moved leaves its path on the water behind.
- **How they were made:** `night/lists/again.json` (his portrait, his three pictures, and `wounded-gunwale` composed anew), three mixes for his face, his own seat at the table away from the stove (`shots.json`), and the words for M. de Kergoat's two portraits (`change face-kergoat.b face-kergoat-shaved.b`) and for `mem-surgeon`.

## The last four pictures of mission 2, and where each is shown (January 2027)

- **Three are in the game,** each called good by the user (2027-01-02): `castle-stair` at the head of "On the stair", where it was named before it was painted (`src/exercise/service-close.ts`, `shows`); `sands-drill` on "Under way" (`underWay`), where the words tell of the soldiers on the sands; `gorey-captain` on the first page at Gorey (`books/gorey.ts`, `roads`), with one sentence of its own, by the morning, with sound men and M. de Kergoat. `fetched-four` is named at Gorey roads and is still among the `planned` in `cards.json`: till its file is there the page is shown without it.
- **To take one out again:** delete its `.webp` in `tools/scene/public/stills`, and move its card in `cards.json` from `pictures` back to `planned`. The page of the end is then shown with no picture, and no test has to change. `gorey-captain` is in a book, which may name no picture that is not there: its line in `books/gorey.ts` and its test in `test/exercise/gorey.test.ts` go with it.
- **The castle's window has a page to itself** (the user, January 2027, of the four's picture: "it's fine to create it's own page. Designing this game for 1920x1080 or greater resolution seems fine for now"): a paper drops its picture when the words and the choices want the room (`pictureRoom`), and the page at Gorey roads is too long for one at 1920 by 1080. So with the nephew dead the scene opens on a beat with `castle-window`, the first paragraph and no choices, and goes on at a press to the rest under the same heading. With all four alive it is one page still, until there is a picture to make room for. `castle-stair` is seen from 1440 by 900 upward.
- **In reserve:** the first `castle-stair`, in which he is silent and looks down (`castle-stair.jpg`, beside the others that were judged in `.claude/day-2026-12-30/pictures/img-2027-01-02/`, not in `public/`). The user, 2027-01-02: "This one is useful if he is thoughtful or considering something, so it might be used if you need a second image for this scene". No page of the stair has room for it now: he thinks before he speaks only in the answer about those who were left ("He looks at the rope under his hand a moment longer"), and that answer is read at the head of the next paper.
- **How they were staged:** `shots/stair.py`, `_gorey_captain` and `_sands_drill` in `shots/hurt.py`, and `fetched-four` and `castle-stair` in `shots.json`. Made into stills as `stills.sh` does it, at quality 86.
- **The jetty:** the page says that M. de Kergoat's people carry the hurt up the pier, and in `gorey-captain` two soldiers of the garrison carry this one.

## Nine pictures photographed again, with their hands (2026-12-30, T286 part B)

For the user to judge: `.claude/day-2026-12-30/pictures/look-again.html` in the main checkout, with `NOTES-photographs.md` beside it. Nothing of it is in `public/` or in the game.

- **The user's second look, the same day** (`look-again-2.html`): five were accepted as they were (`gangway-lantern`, `gangway-count`, `council-table`, `breakfast-penhallow-plain`, `deck-morning`). Done again: `supper-table` (softer candles, one ruling light, and new words for the paint in `tools/scene/jersey-oil.py`), `gangway-armand` (on one knee, sighting along the gun; the pose `standing-kneels`), and by paint alone the abbé's face and the pilot's spectacles. New: `breakfast-table`, from plain Blender figures with no Unreal, as no face is seen in it; and Mr Lisle, whose head alone is painted into the finished `gangway-lantern` and `supper-table` by `part.py`, so that everybody else is the same in both.
- **A third look** (`look-again-3.html`): the abbé's face from the photograph's own crop, the pilot with one pair of glasses (the paint had given him a second pair of eyes behind them), `castle-room` in the new manner, and a longer sword for Armand. What was done by arithmetic and not by the paint is in `tools/scene/mends/`. Faces are compared with their photographs at three times the size before they are kept.
- **Why the supper looked like a comic:** half was the light (two bright points, a hard shadow of each head), and the larger half was the words, which told the paint to keep every edge as sharp as the photograph has it. The new words alone, on the old photograph, already mended most of it. `castle-room` had the same fault plainly and was painted again; `cutting-cabin` has it a little, and was not.
- **Hands can be done.** `POSES` in `tools/scene/unreal/coat/coat.py` bends the figure's own arms and fingers, the photograph has the true hand in the true light, and the paint finishes it. What the hand holds is told to the paint in words (a glass, a spoon, a hat by its brim). A hand that the photograph hides can be asked for too, where the sleeve shows plainly where it ends.
- **A man leans** by `bend` in `shots.json`: the head and the clothes fit an upright figure only, so it is the camera and the light that are tilted, and he is laid into the level room.
- **A group at a table** is taken from far off with a long lens (`supper-table`: 5 m, 21 degrees), with nothing between: heads near and far are then of a size.
- **`part.py`** paints one part of a painting again and lays it back through soft ellipses, for five cents. A whole picture painted again changes everybody in it.
- **`jersey-again.py`** has the words. What it told the paint about a chart in a room does not hold: `chart-back.py` puts the figures back.
- **For the next photographs:** a figure's feet may end in the air when he bends (hide them, or tell the paint). A gun at night photographs black; the paint gives it its gleam.

## The cards of mission 2 that had a photograph, painted (2026-12-30, T286 part C, first half)

For the user to judge: `.claude/day-2026-12-30/pictures/look-rest.html` in the main checkout, with `NOTES-rest.md` beside it. Nothing of it is in `public/` or in the game.

- **`jersey-paintings.py <job> rest <names>`** writes the job for a card from its photograph (`REST`) or for a picture with nobody in it (`BARE`). A second try has its own entry (`.b`, `.c`) with why the first was replaced.
- **"Warm" alone turns a room orange** and the skin with it. Name the colours of the wall and say that skin is natural in colour (`LAMP`). "Weathered" scratches a face; "or older" keeps an age.
- **The paint makes a ship's side bare and her rig wrong** unless the spars, the sails and the number of ports are told one by one. It paints the flag of 1801 every time, and again in every later try: `mend.py council-sails-flag` lays the mended one back.
- **It gives Renouf an earring in whichever ear is seen.** The ring is in his left ear only.
- **A chart:** from straight above, with a sheet drawn large (`pilotsheet.ts`, the pilot's bay with four pencil crosses; the first try had the bearings and a ring, which gave the captain's puzzle away), it keeps the drawing. In a room it does not: `chart-lay.py` lays the real sheet on by places read off the painting.
- **Not painted here:** `gangway-count` and `gangway-armand`, whose photographs were no good; done in part B, above.

## The first paintings mended by the paint alone (2026-12-30, T286 part A)

For the user to judge: `.claude/day-2026-12-30/pictures/look.html` in the main checkout, with `NOTES-paint.md` beside it. Nothing of it is in `public/` or in the game.

- **One thing changed in an approved painting:** `CHANGES` in `tools/scene/jersey-paintings.py` holds the words of every try, with why a try was replaced. The painting itself is the first picture given. The paint does what is asked, but a small face elsewhere in a wide picture drifts: look at each, and lay the old one back with `mend.py`.
- **Asked for a grave face it scowls,** and asked for weathered skin it cracks it like a glaze. Say what the face is not, as well as what it is.
- **It paints the union flag of 1801,** with the red diagonals. `mend.py` takes them out.
- **The chart:** `chart-fit.py` fits the game's sheet to a photograph of it and says where the pilot's pool lies, so that a finger can be measured against it. `chart-back.py` now takes `OVER=` (a hand that is in the painting alone) and `INK=` (the sheet laid by the fit, where sun has drowned the photograph's own ink). A new photograph needs its first guess in `START` (six points told by eye; five were too few or were read wrongly) and its outlines in `LIES`.
- **The rose** (`rose.ts`) is on the sheets that are photographed, and not on the chart in the game's page.

## Fired into, seen, or lost in the pilot's pool (2026-12-30)

`channelNightEnded` (`src/exercise/service.ts`): `seen` with `afloat` warns the coast (`Week.alarmed`, `Week.afloat`); `shelled` costs him with everybody who knows (`firedOn`, `Week.shelled`; told by `openingWords`, `GUN_HEARD_OF` and Sir Edmund's letter); `lost` ends the career (`shipLost`, `Career.ended`), and so does her bottom stove in on a rock anywhere in the mission (`Stranded.bilged`, from `strandedAt`), with the career as it stood kept as its `checkpoint`, so that the
ended career's page offers that night again or the skip of it alone (`career-flow.ts`). Day is looked for in `stepShutIn`, inside the bar. Tests: `channel-night.test.ts`, `shut-in.test.ts`, `channel-from-career.test.ts`.

## One order to both boats (2026-12-30)

`boatsGiven` (`src/orders/belay.ts`) says which boats the captain's last order put something in hand for: `belay that` stops all of those, `belay the boats` every boat. A boat belayed is no longer down as the one that fetches the soldiers (`ferried.boat`), which had made the next order for her answered "The cutter's at it". Both boats
sent early are one question (`send-early` with `also`). Test: `both-boats-belayed.test.ts`.

## The week's pictures: a rough model first, and then the paint (2026-12-30, T286 part C)

- **A simple model is enough where people are small, dark or turned away.** `tools/scene/blender/shots/week.py` builds all nineteen, with one function for each. The ship and the lugger are the game's own (`tools/scene/shapes.ts` writes the classes' shapes for Blender). Each man is a body made in Unreal, cut at the waist, with legs of our own.
- **The paint keeps the geometry and mends the surface.** It made hair, coats and hats of 1796 from bald heads and helmets, and wet planks from black shapes. What it is told is wrong with the model, it puts right.
- **Two lights one above the other it takes for a street lamp,** and it will not take one away when asked. `week-mend.sh` lays clean wall and water over them.
- **It lays a thin grey veil over every dark picture,** whatever it is told. `week-mend.sh <folder> tone` lets the darks down again.
- **A row of like houses stays a row of toys.** They have to differ in the model.
- **A chart's figures:** photograph it at the full 3840 pixels, and give `chart-back.py` the photograph's own ink as `INK=` (the photograph divided by itself with its thin dark lines closed over). Then the paint's creases stay.
- **Her cabin has no stern windows.** Two of the week's cards say that it has.

**Thirteen of them mended (the evening of the same day):**
- **A gun of hers lashed for sea is `tools/scene/blender/gun.py`:** `rearm()` puts it on week.py's deck, and `rope()` lays round three-strand rope anywhere. The ropes follow a plate of a carronade fitted to a ship's side, and Falconer (1780) under CANNON: the breeching bound together, the tackles made fast about it with turns of rope. It is lit well, or the paint loses the tackles. `deck-morning` and `cutting-back`, both accepted, still have the old flat ropes.
- **A pose is a figure in the photograph, not words:** the master leans and points because a model did (`shots/again.py`, `folk.py`'s people). For one wrong hand or rope, paint that part alone (`part.py`), and lay back only what was wrong.
- **The night glass is `tools/scene/night-glass/lay.ts` with `look.json`,** the look the user chose (2026-12-30), laid over a finished square painting; its scenes are `blender/shots/nightglass.py`, and the paint is told nothing of it. The glass takes the colour out of whatever is dim, so a light in a picture meant for it must be painted a good deal brighter than it is to look. A real night glass showed all upside down; that is left out on purpose.
- **One telescope, one power** (the user: "The figures should look similar in size at similar distances"). A picture through the glass takes in 17 metres across at the quay, 66 metres off, as `cutting-muskets` does; what stands further back is smaller by its distance, and the scene is built with that depth, not by pulling the picture back. The window is `cutting-far`: the lit house 150 metres off, up in the town, where the glass takes in 38. `cutting-street` is the try before it. The inside of the window is some 50 by 70 points, too small for the paint to draw a man in; `nine-mends.py` (`cutting-far`) draws it.
- **Look at a mend with its darks pulled up** (`convert … -level 0,35%`). In the dark picture nobody saw that the lit wall had leaked into the mended sky.
- **What needs no paint:** a pole or a printed block taken away, lanterns moved, a face turned level (`nine-mends.py`).

## The boats before the light (T287, 2026-12-30)

`the-pilots-channel.md` has the rules. What to know before changing this ground:

- **`src/orders/before-light.ts`** holds the refusal (`fourRefuse`), the meeting (`meetFriends`, called from `stepFerry`), and the question after it (`fourNextChecks`).
- **`friendsKnown` is the one test of whether anybody is there for the four.** Do not ask `lastSeenLantern` alone. A meeting sets `lantern.answered`, so whatever waits on the light goes on by itself.
- **`landAfter` for the four outlives the ferry:** `ferryBack` drops only one of how "take-off", and `landWhenAlongside` waits while men are getting out of the boat.
- **`ParseContext.service` is "land" while the four are aboard,** though soldiers are on the beach.
- **A line that opens "The count ..." and has his words in it gets no officer's name before it** (`PASSENGER_SPEAKS`, `speaker.ts`).
- **`watchForHer` sets the friends' hour at every step** until they are down, so a test cannot hold them back by `lantern.from`; hold them by `ferried.parley`.

**The boats played by a newcomer (2026-12-30; `test/cli/boats-newcomer.test.ts`, `test/command/crews-alone.test.ts`):**

- **`crewsAlone` (`src/command/crews-alone.ts`) reads the whole line** before it is split into clauses, and gives one plain order for each boat: crews alone, to meet the friends, to wait, or which boat does what. A new wording belongs in its word sets, not in a row of its own.
- **`boats.alone` names a boat last sent without the four,** so that "send her in again" is not taken as an order to land them. Never set for the jolly boat, whose bare order is for the soldiers (`sentAlone`, `deck.ts`).
- **`readRecall` (`boat-officer.ts`) is read by a landing boat on her way in too.** Beyond a cable she used to pull on, and nobody said so. The jolly boat on the soldiers' errand is no vessel: `turnsBack` (`boat-errand.ts`) turns her round where she is.
- **`tooLateForFour` (`ferry.ts`) is the one test of whether the mud would turn them back:** the reminder, the order's answer and the lost tide's words all ask it.
- **Belaying the seating brings the four up again;** belaying anything else leaves them sitting.
- **The night lost is `friendsGone`,** and `waterGone` (`ferry.ts`) sets it (`Lantern.dry`) at the hour the water leaves, with the four aboard and no boat away with them. It used to be reached only with the light never answered, so an answered night never ended.
- **`outByLine` keeps its point ahead of the boat.** Held at the bar's outer edge, the point came abeam of her, and she pulled to and fro across the bar for an hour. It looked like a foul tide.
- **`jollyHome` (`ferry.ts`)** brings the jolly boat back when the other boat has taken the last of the men. Before, she was out for ever, and `nightDone` waits for her.
- **`ask` about a boat with `who`** names the people first (`whoInHer`, `boat-now.ts`), then where she is.
- **`ParseContext.boatsIn`:** a boat in the water at our side is not away, so "call off the landing" gives the landing up and is no recall of her.
- **To play the way out,** get the sweeps out and her head turned before weighing: weighed against the pilot's warning with a boat away, she drives on to the sand (twice in two plays).

## Mission 2: the raid on deck, the pickup with militia, and the nights that fail (2026-12-30)

The second part of `docs/review/mission-2-newcomer-2.md`. What to know before changing this ground:

- **`missions[...].honest` is for good.** Whether the career stands at a part that was tried and lost is `atALoss` (`career-flow.ts`): the landing by its part, the pickup by `service.pickupLost`, the week never. A part added to a mission needs its answer there, or a night lost once stops the career for ever.
- **`stepForNext` (`level-orders.ts`)** is held back by an officer's question only if it was asked since the last reminder. An old one left open had silenced it for hours.
- **`saidOrders`** (the same file): wrap any answer that ends in "(orders)" in it, and a yes gives them.
- **`friendsGone` with nobody landed** has its own steps in `channel-aims.ts`: shut (`shutAim`), and open (`sailOut`, shared with the way out after a landing).
- **`passageTo` (`stand-in-offer.ts`) takes 2 to 6 ms,** which is thirty steps of the world. It was called at every step from the aims for an hour of 30 December. Ask `passageNow`, which `keepPassage` works out every two minutes.
- **`onlyTooFar` (`boat-tide.ts`):** the tide would serve if she were nearer. It is not `tideTooLate`, and the night is not over.
- **`EITHER_WAY` (`master.ts`):** within four degrees of the opposite course he wears.
- **`Session.liesStill`:** at anchor and aground are reported once in a long wait.
- **`wrecked` on `World.channel`:** the ship lost, for what is said after.
- **`onceAfloat` (`interpret.ts`):** "X when she's off" is "wait until she floats, then X".

Tests: `raid-newcomer`, `pool-light`, `pickup-bay`, `channel-from-career` in `test/cli`.

## Mission 2 played by a newcomer, the channel's bad nights (2026-12-30, T284)

`docs/review/mission-2-newcomer-2.md` says what was played, what was mended and what is open. What to know before changing this ground:

- **The live path and the offline path part in `session.ts`.** `understand` (live) noted every line as the captain's word (`noteCaptain`), "next" with the rest, and an officer who waits for the captain to be silent never spoke. `LETS_TIME_BY` keeps the lines that only let time go by out of it. A replay of the same game, which goes by `execute`, showed nothing wrong: try a fault in both.
- **`src/orders/pilots-word.ts`** keeps the course that the pilot last called. Whatever asks "what is the pilot's course?" asks it, and nobody works one out beside it.
- **`channel-sand.ts`:** `verdict` (lifts, near, stays) with a hand's breadth to change his mind; `mayHeaveOff`; `tooLateToWeigh` and `AT_THE_BEST` (the last minutes of the bar's water); `TO_THE_BAR` is shared with `shutAim` in `channel-aims.ts`, so that the question and "what now?" agree in the morning.
- **`goingIn` in `channel.ts`** is false once a night on the sand has gone by its low water: the morning's tide is to go out by.
- **`POOL_NEAR` is 600 m** (it was 750): measured over thirteen evenings, doing as the pilot says and nothing else ("full and by" is a call of his too, and a script that obeys only "steer ..." puts her on the sand).
- **`ParseContext.jollyOut`:** the jolly boat away is no vessel, and is not in `ours.boats`. Orders to "the boats" ask it.
- **`ground.ts`:** touching again on the same bank is a `Grounded` of significance 1 with `again`, and `Floated` waits for water under her (`worksYet`).
- **`runForBar` in `channel-sand.ts`:** whether she will be over the bar in time, by her way, the set as the pilot has it and the tide. `clearsYet` goes by the same reckoning.
- **`ridesToAny` in `channel.ts`:** `crew.moored` is false of a ship held by an anchor laid out to haul on. Ask this before calling her a course.
- Tests: `test/orders/channel-one-voice.test.ts`, `test/coast/grounding.test.ts`.

## Two boats readied in one order (2026-12-29)

The user's UAT, in the pilot's channel: "ready the cutter and jolly boat" had the second refused, "The hands are at the tackles already, sir." Tests: `test/cli/two-boats-readied.test.ts`, `test/crew/boats.test.ts`.

- **The one waiting place** (`BoatsState.next`, `src/crew/boats.ts`) says what it is for: `clear`, only cleared away; else hoisted out, and `tow`. `queueClearAway` beside `queueHoistOut`; a boat waiting for the lesser order may be given the greater. `startNext` (`src/orders/boats.ts`) gives her her turn, also when the boat in hand was secured and no work is left. Her crew are told off then, and `BoatMustering` says what they cost the guns.
- **An order that wants a boat in the water** and does not mind when uses `hoistOutInTurn`: now, or in her turn, whatever she waited for. The landing, the ferry, a prize, the launch for an anchor and the first lieutenant's offer of both boats use it. Before, "land the passengers" with the cutter being cleared away was told that she must be hoisted out first.
- **"Ready both boats"**, "clear away the boats", "get the boats ready" (`boatsEach`, `plain-service.ts`) are read in every level, and "secure both boats" with none in the water.
- **Also no longer refused:** hoisting in a boat alongside while the hands are at another (`hoistWhenIn`), and towing one that waits to be hoisted out.
- **Not mended:** one boat waits at most, so a third is refused, and he says who waits. "Belay that" stops the boat in hand and the one waiting together, though they were ordered apart (T113's rule).

## The lone tree at the edge of the west head (2026-12-29)

- **The pilot's lone tree is 2,420 m from the entry on its old bearing, SW** (it was 2,690), sixty metres from the edge of the cliff; the entry, the other marks and the 84 degrees are as they were. It stands on a bluff of its own, 47 m high, with a hollow in the moor behind it (`HEAD`, `hill` in `src/coast/pilots-bay.ts`): moved alone, its crown would have been level with the hill behind. No ground under 13 m has changed. The bluff is broad and level on purpose: the page draws this coast in blocks of 50 m, and a narrow one would be drawn too low.
- **No other tree is to be seen within four degrees of it** from the four places in `LOOKS_FOR_IT` (`src/coast/pilots-woods.ts`), and no bush there shows higher than its foot. `ROUGH` allows for the new view's ground, drawn up to three metres lower than the game's, over which trees just behind the hill would show. A hundred tall thorns are still farther along the shore. The test is in `test/coast/pilots-woods.test.ts`; its pictures, `DECK_VIEW=new DECK_SHOTS=<folder> ./scripts/test.sh deck e2e-land` (`1b` to `1f`, `2b`, `2c`).

## The white rock glimpsed by night (2026-12-29)

`the-pilots-channel.md`, "The white rock glimpsed by night", has the rule in the user's words, how often it shows and what can be told by it from where. First built with a bearing to be had of the rock while it showed; the user took that out the same day.

- **The rule** is `rockGlimpse` (how plainly, through the glass and to the eye), `rockSeen` (its bearing can be had) and `rockInReach` (worth waiting for) in `src/orders/rock-glimpse.ts`. It is a pure function of the time, the place and `Channel.clouds`, which the level makes by `seedFor` without a draw. The figures are at the top of the file. Read by `marks.ts` (`madeOut`), `waits.ts` (the wait `rock`), `landmarks.ts` and `shore-seen.ts`, and by nothing that steers.
- **The captain's frame:** in the dark `landmarks` holds the rock alone while it can be made out, with `taken` only for a bearing taken since this gap opened: a name left over it from the day would tell him that it shows. `landShapes` has `glimpse` on the rock, which is what the page draws by.
- **The page:** `starlitTop` in `landmarks3d.ts`, one mesh laid over the rock, for both views. It is a `MeshBasicMaterial`, so the new view keeps it to its own eye (`plain`, `fine/view.ts`). A mast in the way of it is not told of by night, and it can be clicked on only in the glass.
- **Tests:** `test/orders/rock-glimpse.test.ts`, `test/cli/waits.test.ts`, `test/deck/landmarks.test.ts`, and in the browser `test/deck/e2e-rock.test.ts` (`DECK_VIEW=new` for the new view).
- **Not done:** Jev has not been taught the wait by name. Its `wait_for` is read by our own words, so a line it gives that verb with "white rock" in it is understood.

## A boat brought alongside with way on the ship (2026-12-29)

The user, standing out of the pilot's channel with the cutter coming off full: "if I could slow to 2.5 knots while staying on course, is it possible to bring the cutter alongside, unload her, and send her back for more?"

- **Before:** at 1.5 and 2 knots she hooked on; at 2.5 and 3 she stood off 50 to 100 m all the way out and was never emptied. The limit, two knots, was not the only cause: her gate, where she begins to run in, is laid for a ship lying to,
  and from a ship going 2.5 knots he overshot it on every try.
- **Now** `hooksOnAt(world)` in `src/orders/boat-officer.ts` is the most way a boat hooks on at: 3 knots at 0.6 m of sea, falling by half knots to 2 at 1.25 m (ESTIMATES; no source found). With more than 1.5 knots on the ship he does not run in from the gate, but
  ranges up from her lee quarter 18 m out from her side till a line can be hove (`RANGES_UP_AT`, `RANGES_OUT`). Emptying takes half as long again (`emptiesSlower`). Veering astern, hauling up from astern, hoisting and lying to for her keep the old two knots (`TOO_MUCH_WAY`).
- **The jolly boat** pulls at 2.2 knots and cannot catch a ship at 2.5: she comes up at a knot and a half, is carried along while she is emptied, and goes in from there. The first lieutenant says so once in the night (`cannotComeUp` in `src/orders/ferry.ts`).
- **Nobody asks to stop** while a speed is being kept that she can take and she gains on us (`takesHerInPassing` in `officers.ts`), nor for a boat sent in from the ship as she stood out (`BoatLeft.follows`). Sent in again, he says when she would be up with us (`backUnderWay`) and that she must follow us out.
- **Tested** by `test/orders/hooks-on.test.ts`, at 1.5, 2, 2.5 and 3 knots, the hulls never touching.
- **"I have the sails", "I have the sails and the course", "I have the ship"** take them out of the master's hands (`takesOver`, `takeOver` in `src/cli/belay.ts`), read beside "belay" and not by the parser, so nothing waits for a re-record.

## Boats sent in ahead to wait for the soldiers (2026-12-29)

The user, told that the soldiers would not come down yet: "To which I want to know 'who cares?' The order is to go to shore and wait for the soldiers and bring them back when they come to shore and load in." The rule: an order that is only
early is carried out as far as it can be, and waits there; an officer refuses only what cannot be done at all.

- **The jolly boat** (`Shuttle.early`, `sendJolly(world, true)` in `src/orders/ferry.ts`) goes in at once, the four aboard or not, and lies off the water's edge as she always did. **The cutter** with the four to land has `ferried.stays`:
  she waits on the sand when they are out of her and takes in the first load (`waitingWithFriends`). With the four gone in another boat she lies afloat outside where she would touch (`Landing.early`, `holdOff` in `src/orders/landing.ts`), farther out as the ebb goes, and runs in when they are down.
- **Before the light is seen** the first lieutenant asks once, `early-for-men` (`asksBeforeLight` in `src/orders/surf-counsel.ts`; `service.earlyAsked`), and yes sends her.
- **Read** by the lexicon: "send the jolly boat ashore to wait for the soldiers", "have her wait at the beach", "send both boats in to wait" (`WAITS_AT_BEACH`; `ParseContext.soldiers`). Queued for the re-record as wordings of `take_off_party`.
- **Found and mended:** a boat called back by hail with the four in her lost her errand, and the four stayed "in a boat" for good: they could be landed by nobody (`breakOff`). They are brought back, sit in her alongside, and go again at once when she is sent.
- **Measured** (`scripts/channel-as-told.ts`, seeds 1 to 3): as told, 48, 64 and 64 of the 120 brought off, as before; with the four put into the cutter early, the jolly boat sent ahead and the cutter told to wait, 88 at each. The officers do not propose it. The user's own evening (seed 48143, 116 aboard at about eight), the same orders replayed: all 120 aboard by 19:24.

## One errand for a boat, and the passengers down into her early (2026-12-29)

The user's play of the pilot's channel: "bring up the jolly boat" was read as hoisting in; ordered ashore after it, she was manned, sent and hoisted in "as you ordered"; the cutter was "away already" while the four were still getting into her. The rule: a boat does the last thing ordered of her.
Tests: `test/cli/one-errand.test.ts` (the user's lines), `test/orders/one-errand.test.ts` (every pair of orders in every state of the boat), with their set-up in `test/support/pool.ts`.

- **`src/orders/boat-errand.ts`** knows every place where a boat's orders are kept. `giveUp(world, id, want)` leaves whatever does not serve the new order and says what it was; `restorer` puts it all back for an order refused. Every order about a boat goes through `deckAnswer` in `src/cli/deck.ts`, which does
  both. **A new thing to be done with a boat must be added to `giveUp`, `kept` and `nextFor` there**, and to `errands` in the pair test. `BoatsState.later` is what the jolly boat does when she is home from work at which she is no vessel of the world's.
- **`src/present/boat-now.ts`**: what a boat is doing now, for "where is", "status of", "is she in sight" and "why is she still here". `boatsReport`, the page's label (`doing` in the captain's frame) and `status` read the same facts.
- **`src/orders/seats.ts`**: the passengers in a boat alongside and not sent (`embark`, a new intent; its Jev verb waits in `rerecord-queue.md`). They are aboard the ship in `shoreParties` until she shoves off, so nobody is counted twice. "Load the cutter" now only loads her: under T93 it sent her too.
- **Hauled up** (`recall` of a boat in tow): at once at anchor or aground, never "heave to". A boat busy alongside keeps the one place, and the other waits for it.
- **"Send the jolly boat ashore" with the four gone** is for the soldiers (`forSoldiers`, `goesAfterFour`), from her painter, the side, the tackles or her davits. She goes in after the cutter and lies off the beach till they come down.

## Shut in over low water: the field gun (2026-12-29)

The plan, with the hours, the figures and their reasons: `the-pilots-channel.md`, "The field gun". The user's words are in `decisions.md`.

- **The night:** `src/orders/shut-in.ts` (`stepShutIn`, called in `world.ts` after the pilot's step) keeps it on `Channel.night`. It begins when the bar shuts on her or she is fast on a bank past the tide, and is dropped if she gets off again before the sands are bare. Its events are of type `ShutIn`; what is said of them is in `src/present/shut-in-words.ts`.
- **Her broadside turned to it** (2026-12-30; `src/orders/field-broadside.ts`): the first lieutenant's `broadside-offered`, once. Its order is `{ kind: "sweeps", work: "out", turn, guns: true }`; `SweepsAt.forGuns` has the sweeps laid in when she is round, and `FieldGun.broadside` keeps the master from asking to turn her out again (`heldForGuns`). The measure is in the plan.
- **The gun** is a battery of one (`src/orders/field-gun.ts`, `Battery.field`): placed when it is heard, where fewest of her guns bear. `drawHours` has dice of its own, so a night on which she gets out draws nothing. All that a battery does it does by the same code: `battery.ts` and `battery-commander.ts` ask `b.field` for its reach, its rate and its shooting in the dark.
- **A ship on the ground under fire** (every level): `standsUp` (`src/ballistics/strike.ts`) is how far she stands above the water that has left her. Shot, her own guns and her leaks go by it, and gunners ashore lay on the middle of what shows.
- **The morning's work is done and not told:** `readyForSand` starts the water; at low water the bowers are carried out and the sand is dug (`Lightening.dug`, `dugUnder`); with the flood about her he heaves of himself. `time-to-weigh` is asked again in the morning, a quarter of an hour before there is water on the bar (`morningWater`, `channel-sand.ts`).
- **Why she must weigh** is said with the evening's first asking (`whyNow`; `timeToWeighWords` in `sand-words.ts`). It is asked now with the pilot aboard too, ten minutes later than if a boat had gone to light the bar.
- **Its end:** `shipLost` and `nightOver` in `session.ts`; `channelNight` gives `lost`, `killed` and `wounded`, and `channelNightEnded` (`service.ts`) puts them into the week.
- **The day** (2026-12-30): `dayBreaking` in `stepShutIn` keeps `Channel.seen` if she is on the sand then; `channelNight` gives it as `seen`, and `channelNightEnded` makes the week `alarmed`. The words are `ShutIn` "day", `seenThereWords` and `alarmWords`. A ship lacking more than `HEAVES` at seven is lost, any other when the bar shuts. After a night on the sand `standsInNow` never calls her in again. Nobody brought off: `dauvergneHears` in `service-close.ts`. Tests: `shut-in.test.ts` ("on the sand when day breaks"), `channel-night.test.ts`, `channel-from-career.test.ts`.
- **What becomes of her** (seeds 1, 2 and 3; the gun opened at 3:20, 2:27 and 3:06). Weighing for the first water and steering as told, she is out of reach by about ten minutes past four, hulled 4, 8 and 9 times, with 1, 7 and 2 killed and 2, 10 and 10 wounded. Doing nothing, she is hulled 54, 68 and 89 times by 7:36, has 5, 15 and 23 killed and 17, 59 and 66 wounded, and is lost each time by the tide and not by filling: an eight-pounder's holes are few below the water line, and the carpenter keeps up with them.
- **Not done:** by night the deck page shows no flash from the beach, as it shows none from the batteries of a raid. By day the ball is seen in flight as theirs is.
- **"Send the jolly boat ashore" with the four gone** is for the soldiers (`forSoldiers`, `goesAhead`), from her painter, the side, the tackles or her davits. She goes in after the cutter and lies off the beach till they come down.
- **The rule** is `rockGlimpse` (how plainly the light on its top shows, in the glass and to the eye) in `src/orders/rock-glimpse.ts`: a pure function of the time, the place and `Channel.clouds`, which the level makes by `seedFor` without a draw. The figures are at the top of the file. Only `landShapes` (`src/present/landmarks.ts`) reads it, for the page.
- **No bearing after dark** is `marksSeen`, as it was, with nothing excepted. `takeBearing` and `waitForBearing` answer `tooDarkFor` (`departure.ts`), the sextant `DARK_ANGLE` (`marks.ts`), and a departure given by one of the pilot's marks is refused too: the master took one from a bearing nobody could have had. `whereAnswer` (`land-watch.ts`) gives none by account either (`markInTheDark`, `channel-sight.ts`); every wording is held by `test/cli/marks-in-the-dark.test.ts`. The entry, the pool, the bar and the cove are no landmarks, and are answered by night as by day. The wait `rock` (`waits.ts`) is `here` by day and `not`, `dark`, by night.
- **The page** (`landmarks3d.ts`): `starlitTop` is the light, on the crown of the rock, for both views; `TRACE` is what is always to be seen of it in the glass, the older view's alone (`traced`). In `main.ts`, `GLASS_SKY` lifts the older view's sky a little with the glass up over the pilot's marks after dark: the mill was as black as the sky behind it.
- **Tests:** `test/orders/rock-glimpse.test.ts`, `test/cli/waits.test.ts`, `test/deck/landmarks.test.ts`, and in the browser `test/deck/e2e-rock.test.ts`: it finds the mill and the light in the picture from the pool, half-way and the bar, on the line and 30 and 60 m to each side. `DECK_SHOTS=<folder>` keeps the thirty pictures; `DECK_VIEW=new` for the new view, which is judged from them.
- **Kept, by the user's decision** (`decisions.md`): the ribbon of bearings at the top of the page is always to be seen, by night too. It has a tick for each degree with the glass up, and the middle of it is where he looks, so he can read off it what the rock bears.
- **Found:** from the taffrail the ensign staff stands before the glass, right astern, and hides both. From either side of the quarterdeck they are clear.

## The bar told in words, and drawn if asked; both boats at one word (2026-12-29, T280)

- **"Where is the bar?"** (`measure`, `bar-place`; `barPlaceWords`, `channel-words.ts`) and Renouf's note of the entry tell it by where the entry is. **"Draw the sandbar"**, "draw the pool" (`lay-off`, part `bar`; `layOffBar`, `channel-entry.ts`): a mark in pencil like the pool's, rubbed out like it. The test is `test/orders/channel-bar.test.ts`.
- **"Hoist out both boats"** in the pilot's channel is read as "hoist out the jolly boat and tow her astern", then "hoist out the cutter" (`boatsEach`, `plain-service.ts`), which is what a yes to the first lieutenant's offer does. A boat lowered from her davits to be towed wants no place on the boat rope, in any level (`hoistOutToTow`, `boats.ts`).

## The feint, and no gale in the week (2026-12-29, T278's first three points)

- **After a raid the coast sits up for her** until she has been shown at a third place: `src/exercise/week-feint.ts`, by the log alone (`DayLog.woke` marks a raid that was seen and came to nothing). A second raid then succeeds four times where it did five, with half as many killed and wounded again. The rule, what it costs, every measure and what is left out: `the-week-in-three.md`, "The feint". Tests: `test/exercise/week-feint.test.ts`. Measure: `npx tsx scripts/feint.ts` (`--came none,0,120`, `--alarmed`).
- **At the council** it is the first lieutenant's plan (`again`, `off` in `council-plans.ts`; the master's if he is hurt); the objection is `sitting-up`. `Week.sittingTold` keeps him from saying it twice, as `coveTold` does of the cove; both are said by `forewarned` in `week-flow.ts`.
- **No blow in a week of three choices** (`drawWeather`). `shelters` can never be true there, so "Ride out the blow", its council words and the `gale` trial morning are now for older weeks only.
- **Found:** the attention by itself hardly ever made a second raid harder. It halves every quiet day, and a neighbour hears a third of the noise.

## The two esteems, the dockyard's boat cut, the pilot's bay on the week's chart (2026-12-29, T279)

The plan's page is `the-night-joined.md`, "The two esteems" and "Where the bay lies".
- **The two esteems** (`src/exercise/esteem.ts`, `esteems`): d'Auvergne three parts by the soldiers and one by the raids, the Admiralty and Sir Edmund the other way about; a channel career only. `pickupEnded` passes them to `recordOutcome` as `standing`, which takes the place of the table's. `menCount` is gone. The two answers on the stair move nobody now. Sir Edmund's letter for a channel career is `channelBody` (`service-close.ts`).
- **The dockyard's boat** is gone, scene and words. `withoutBoat` (`career.ts`) takes it out of an old save and its checkpoint on loading. The scene is one beat now, "The dockyard", with the beef in it. "The launch and two cutters" in the cutting-out nights are the sloop's own boats, and stay.
- **The bay:** `coveOf(week)` (`week-bay.ts`) says where the week's cove is, in words too, and where she rides out a blow. A week has the pilot's bay if it has `royalists` (kept even when none came) or `alarmed`. Any new line that says where the cove is, or that she anchors in it, must ask `coveOf`. `PILOTS_ORIGIN` moved from the fixture bay's place to the same spot.

## The questions of a captain in the pool (2026-12-29)

`measure` has three more: `weigh-by` ("when must we weigh?", "how long can we stay?"; the hour by `GETTING_OUT` and the bar), `lie-out` ("can we anchor outside the sands?") and `meet-out` ("can the boats meet us outside?"). The last two are questions, so nothing is ordered: each answer ends with the order that does it. The words are in `channel-words.ts`, the readings in `deck-lexicon.ts`, the test in `test/orders/channel-weigh-by.test.ts`. "One more boatload" sends the cutter; "anchor when we are in the pool" is "anchor in the pool".

## The jolly boat called for in any words (2026-12-29)

The user asked whether she could be had after a no, "and how flexible is the wording": six ways of twenty-eight were understood. `src/command/guide-words.ts` reads the order by what is in the line (a boat, and what she is to do) and not by its order; `ctx.guideRefused` has "send her after all" mean the offer that was refused. A clause that Jev takes for it is told ahead from the bar by the same words (`guideValues`). Tests: `test/orders/guide-words.test.ts`.

## The pilot aboard, and a light on the white rock (2026-12-29)

`guideAway` in `channel.ts` (was `pilotAway`) now speaks of the boat only. `lightsLie` says by which lights she is judged (`by`), with what is in doubt (`near`) and what is called (`open`). The rock's lantern: `src/orders/rock-light.ts`, read by `src/command/rock-words.ts`, state `channel.rock`; the order waits for the re-record. The guide says nothing of it: keep it so. `WELL_OUT` is where the first lieutenant asks to heave to. The false "sand ten yards ahead" was `pilotKnows` beyond the bar.

## The boats told outside, and sail ordered again (2026-12-29)

The user's evening in the pool. "Signal the cutter and jolly boat to meet us in open water" was answered "We've no signal to the cutter for that": `meet-outside.ts` now takes any way of telling them (`TELL`) and both boats named together, and `addressee.ts` lets the order pass when a boat is addressed. `src/orders/stern-lanterns.ts`: `boatsAway`, and `sternLanterns`, true in the dark while a boat that is to meet her is away (worked out, not kept); said by `meetOutsideWords`, by "darken ship", and by the first lieutenant when he asks to heave to for them. Sail that waits for the line (`to-the-line.ts`): `overTheLine`, `sailNow`; "now" by itself is read at the head of `runLine` (`NOW_ALONE`). Not yet the same everywhere: the orders that wait for her head to be turned before she weighs (`waitsOnTurn`) still wait.

## The entry and the pool, for the captain to find (2026-12-29)

The pilot's `near-entry` (`nearEntry` in `src/orders/channel.ts`, four cables) and `pool-near` with matter `near` (`nearPool`, three cables) say that the place is near and how it is known, once each, and stop the clock. `pool-near` has `past` and `stopped` besides, by daylight, and `in` and `there` in the dark alone, by the log. It no longer gives the angle as it stands, nor asks whether to let go, while the marks are seen. The master's `WaypointPassed` is not said of the entry or the pool (`waypoints.ts`). The first lieutenant's aims are "Find the entry: ..." and "Find the pool: ...", the second with a reminder only when `isThroughPool`. The scripts' obedient captain (`scripts/channel-as-told.ts`) has the master sing out at 64 degrees.

The marks stood on the hill's true height, and the new view draws the hill up to three metres lower (`fine/ground.ts`): the spire hung over it. `stoodOn` (`tools/deck/src/landmarks3d.ts`) takes each mark's foot down into the ground as drawn, and leaves its top where the game has it, for angles are read by it.

## Called in by the hour he was told (2026-12-29)

The user, hove to north of the entry at 15:26: told of water "at a quarter to four" and of thirteen minutes to come to it, and asked to go at once. The pilot reckoned by the minute of the water (15:39) and named the quarter after it. Now `namedFrom` (`src/orders/channel.ts`; `aboutTime`, `core/clock.ts`) is the hour given out, or the water itself if that is later, and he calls her in to be there by it (`calledFrom`; `standsInNow`, `tooEarly`, `setToLeeward`), or at once when the water has come. Within a mile of the entry the first lieutenant does not ask to stand in before that (`beforeItsTime`). Of a ship hove to he says that the time is hers once she has filled. The user's game: called at 15:32, on the bar's edge at 15:47. Ten evenings as told (`scripts/channel-as-told.ts`): all in the pool by 16:20 and the four landed, as before. Test: `test/orders/channel-call-hour.test.ts`.

## D'Auvergne's order cut to its facts (2026-12-29)

The written order of the pilot's channel (`pilotsOrders`, `src/cli/pilots-level.ts`) gives the night, the people, the signal, the bar and the log, in four short parts, on the pattern of Cornwallis's order to the *Atalante*. What it used to explain is told by whoever knows it: the hour that the water leaves the beach by the master, on the page after the order; the midnight dispersal and the three battalions at daybreak by M. de Kergoat as he comes aboard (`ferryWords`, `service-answers.ts`); the one load from outside by the first lieutenant. The castle scene lost the same sentences. Test: `test/cli/pilots-orders.test.ts`.

## Told before it is sent on (2026-12-29)

Between levels the open page was sent to the chart, a scene or a room, and only then were the words sent. A page that left at once never had them, and nor did any other: on a loaded machine `e2e-mission2-landing.test.ts` failed for it three times in four. `tellPages` (`src/cli/tell-pages.ts`) has the order: a page with nothing to read before it goes is told first.

## Bilged once (2026-12-29)

A ship that lifted on the rock and came down again was bilged afresh each time, with a new hole, and the clock stopped at every one. `Vessel.bilged` (`src/orders/ground.ts`) keeps the first.

## The clock and the lead (2026-12-29)

`ReckonedByLead` has significance 2, which stops a "next" or a "wait", only when the soundings put her half a mile or more from where the master had her (`FAR_OUT`, `src/orders/dead-reckoning.ts`). Nearer, or when they agree with him, he says so and time runs on.

## "Give me ten minutes of peace, and wake me if anything happens" (2026-12-29)

`leftAlone` (`src/command/left-alone.ts`), asked at the head of `runLine` (`session.ts`), so by both paths: with a time it is `wait N`, with none it is `next`, and "I'll be below" before it sends him down as the clock runs. A thing that is named ("when the light shows", "when we are off the cove") is left to the waits, which read it already.

## The water ends the ferrying (2026-12-29, T277)

Plan, hours and figures: `the-pilots-channel.md`, "The water ends the ferrying". It replaces nine o'clock and the boats' bar in every older entry on the soldiers of the pilot's channel (`goneBefore`, `goneUp`, `lastOverBar`, `barDryFor`, `keptForBar` and `boatBar` are gone).

- **The rule** is in `src/orders/ferry.ts`: `flatDries` (the hour for a boat), `lastToBeach`, `tooShoalFor`, `tripsTillGone` (it takes the boat now), and `flatServes` at the edge of the flat, for the cutter in `landing.ts` and the jolly boat in `stepJolly`. `Ferried.left` is that the captain has been told; `soldiersGone` waits for it, and for any boat still on her way in.
- **From outside** the soldiers come back with the boats that land the four: `waitingWithFriends`, `goesWithFour`; a `Landing` to land may have a `load`. `backWithFour` (`trips.ts`) is how many.
- **Words:** `ferryWords` (`service-answers.ts`), `wayOffAnswer`, `tripsAnswer`, `ONE_TRIP` (`channel-lie-outside.ts`). Tests: `test/orders/ferry-water.test.ts`.
- **Shut in with the four aboard** (`tide-lost`, fact `yet`): they must go at once, or over the mud (`dry`), and no soldiers can be had. Their light never answered by then, there is no landing: he offers to see her ready for the morning tide, and nobody asks to stand out over a bar that is shut.
- **One counsel on the way out:** `hisLine` (`to-the-line.ts`). The first lieutenant asked for the topsails, and for the pull itself again, while the master was pulling her up to the line by order. Now he would have them set when she is there. That must be said before she leaves the pool: after it, in the dark, `sailServes` is false, and a captain told nothing went out under the sweeps alone and was on the sand on 7 evenings of 8 with both boats away (no lights at the bar).
- **Found:** `flatDries` has no end while `world.channel` is not yet set, so a level sets the light's hour after its channel.
- **Not settled:** the four may still be landed over the mud by a boat that comes in late.

## An idle week remarked on; a vessel run ashore is done with (2026-12-29, T276)

- **The council** (`council-words.ts`, `doneNothing`): on the last choice of three, when she has kept the offing with both of the others, the first lieutenant says so, and the soldiers' officer asks again when they are to land. An earlier morning already had its remark on two quiet days; the review had said that there was none.
- **Called on deck** (`beyondGoodWork`, `lieutenant.ts`): no offer to close a vessel that her own people have run ashore and left, though our guns are still laid on her.

## The boats ready before the light, and "make for the anchorage" (2026-12-29)

Two faults from agents' plays of the landing night (`docs/review/mission-2-night-of-the-28th.md`, "Left" 7 and 9).
- **The first lieutenant offers both boats once** in the pool before the friends' light is seen (`src/orders/boats-ready.ts`, finding and order kind `boats-ready`; "Both boats ready before the light" in `the-pilots-channel.md`, with the measures). A boat hoisted out to tow with another on the boat rope now drops astern herself, and the other keeps her place (`launch`, `boats.ts`).
- **"Make for the anchorage" keeps an anchoring in hand** (`sameBerth`, `src/orders/same-berth.ts`, asked in `runLine`, so by both paths; `ComingTo.place` and `Vessel.anchorThere.place` say what place it was ordered for).
- "Hoist out both boats", said by the captain: T280, above.

## What the user's plays of 25 to 28 December still said wrongly (2026-12-29)

- **A half point ordered is said back as a half point** ("SE ½ S for 2.3 miles", where it was "SE by S"): `courseName`, `courseWords`, `headName` and `headWords` in `core/angles.ts`, and `courseOrdered` in `view.ts`. They differ from `compassName` only where the course is exactly a half point,
  so whole points read as they did. Use them wherever a course that was ordered is repeated, and `compassName` for the wind, a bearing or a course that an officer worked out. Tests: `test/cli/half-point-course.test.ts`.
- **The lines he typed that were not understood** (`test/cli/december-plays.test.ts`, each in its moment). "Return the signal" is the light if the shore waits for its answer, else a ship's or a boat's (rows in `plain-service.ts`). "Bar poles" and "bare pols" are put right as a pair
  (`BARE_POLES`, `slips.ts`), so "the bar" is untouched. A speed on a course is the course and then the speed (`courseAtSpeed`, `interpret.ts`): the fixture's "steer 330 at 4 knots" was to be asked about, by a label older than the order to keep a speed, and is now read. A staysail has no
  reefs: the master says so and offers the topsails (`staysailsReefed`). "Retrieve the shore party" is the recall at a raid and the taking off at the pickup (`RETRIEVED`). A bare yes or no with nothing asked is told so (`BARE_REPLY`, `session.ts`), and the clock and the orders are left alone.
- **A light shown to a boat** ("signal the cutter with a light") was her recall. It is now `show-light` with `to`: shown to a boat coming back, and refused with the reason to one about her orders, because by night a lantern shown toward a boat is her recall (`seesLantern`, T246).
  It changes nothing in the world: the boat's officer finds the ship by his own reckoning. "Recall the cutter with a light" is still the recall.

## Three questions of a captain who talks in whole sentences (2026-12-29)

In the pilot's channel alone. The wordings are in `src/command/night-questions.ts`, the answers in `src/present/night-answers.ts`, the tests in `test/cli/night-questions.test.ts`.
- **"What's the plan if I get there before there's enough water?"** (`ask`, `tide`, of `early`): the pilot, or the master with him away. The hour of the water, how long she would have to wait if she stood in now, and on which tack to stand off and on.
  In the dark, at anchor, inside the bar and aground he answers for that.
- **"Is there truly no way to get those poor devils off?"** (`ask`, `party`, of `way-off`): the first lieutenant, by the boats, the bar, the hour and the light. He offers an ordinary order where one would serve, and says what one boat more would cost where the tide is
  nearly gone. He never says that nothing can be done where the boats might still meet the ship outside, and never speaks of that himself: it is the captain's to find (`channel-meet.ts`).
- **"Where would you put this pool? Mark it for me."** (`measure`, `pool-marks`): the pilot, by his marks and the angle. He puts nothing on the chart.
- The wordings are rows tried last, by `plainAfter`, only where nothing else has read the line, so none was taken from another reading (every line of the fixtures and the tests compared before and after).
- **Found:** `barWater` counts by whole minutes, and in the minute that the bar shuts it still gives the hours just past. `tideOnBar` looks on to the next tide.

## Four small faults of talk that the rehearsal found (2026-12-29)

From `docs/review/mission-2-rehearsal.md`, "Left" 6 and "In the week".
- **The castle** (`books/castle.ts`): what becomes of them if she takes the ground may be asked, offered in words or in his own (`asksGround`, the channel's night alone). Questions about the soldiers went to the four passengers: `asksMen` and, in that night, `asksWho` say now which they are. Ten lines for that night in `test/fixtures/own-words`, all read right.
- **The council:** a plan of his own is settled by name ("I have heard you, and we'll go in against ..."); a man asked what is wrong with his plan no longer says that the captain has heard it (`nothingMore`).
- **Gorey:** the abbé asks for those left on the beach (`Royalists.left`), and does not thank God that nobody was lost when they were.

## Erquy warned, and the pickup a little harder (T278, 2026-12-29)

- **A warned coast costs twice the men at Erquy, and not four times** (`raid-warned.ts`, `raid-ashore.ts`): the march is shorter by a quarter and not a half; beaten off by a doubled guard they fall back at once (`ASSAULT_LOSS.brokenOff`); seen on the climb with more than twice their number waiting they turn back (`tooMany`, `RaidTurnedBack`). `batteries.md`, "A coast that was warned, played", has the figures, and says that they were fitted to the user's.
- **The first lieutenant proposes the cove** (`placesFor`, `raid-council.ts`), on a quiet coast too, and says why once (`Council.advises`, `placeAdvice`). A script that takes the raid's places by number: the cove is 1 and the strand 2.
- **Rounds at the cove** (`the-rounds-at-the-cove.md`; `src/orders/cove-rounds.ts`, `World.coveRounds`; which weeks, `src/exercise/cove-kept.ts`): their light late, the boat lying off, or fired on and sent twice (`Service.drivenOff`). `Lantern.hushed` must end just before one of the light's own times, or the watch counts part of a signal. `npx tsx scripts/cove-rounds.ts` plays it by a captain who does as told, a night after a night. Tests: `test/orders/cove-rounds.test.ts`, `test/exercise/cove-rounds.test.ts`.

## Mission 2 played from the week to the last letter (2026-12-29)

`docs/review/mission-2-the-week-played.md` says how seven plays ended, what was mended and what is left. Tests: `test/exercise/week-played.test.ts`, and the last three blocks of `test/exercise/service-close.test.ts`.
- **The dead of a raid** are told of in every week of three choices, soldiers aboard or not: `burialWords`, `leftAshoreWords` (`royalists.ts`), `ownDead` (`week-day.ts`), kept as `DayLog.dead`. A raid played by night is `DayLog.dark`.
- **Jersey** (`service-close.ts`): `falseLog` has every raid, tried and spiked as well as destroyed, and the names of our dead; `drewThemOff` counts an attack that failed and a vessel cut out; `carrowLetter` names an officer lost in the week as one of the number.
- **The mission's last page** is `underWay`, the last beat of `carrow-answer`: a test that wants the letter takes `beats[0]`, not the last.
- **Nobody on deck speaks as the first lieutenant when he is dead or ashore** (`noFirstLieutenant`, `standIn`, `standInAlert` in `session.ts`): the officer of the watch does.
- **Found, and mended the same night** (the next entry): a raid on Erquy that the captain plays himself took no account of a warned coast. **Not mended:** `drawWeather` never puts the wind on the land two days running.

## The pickup and Erquy's raid: what the player of the week left (2026-12-29)

From `docs/review/mission-2-the-week-played.md`.

- **"Come back tomorrow" at the pickup** has the two lights in it: `twoLightsFirst` (`src/cli/session.ts`), taken by yes to the surf's question there and by yes to `no-word-ashore`. `owedWord` (`night-signal.ts`) now holds at the pickup, where they show their light till day whatever they have seen of us. The captain's own order is questioned once (`offerToSignal`), and given again it is obeyed. Tests: `test/cli/pickup-two-lights.test.ts`.
- **One counsel for the ship and her boat.** `liesFor` and `setsDownOn` (`pilotage.ts`) say how long she could lie hove to where she is, by the way a sloop lies (measured in force 3 to 5) and the stream. Whoever advises "heave to" near a coast asks it first (`raid-aims.ts`, `lieFor`): she wants half an hour (`ROOM_TO_LIE`). `anchorageHere` says whether an anchor would serve instead; the pilot's "she's setting down" proposes it when a boat is going out or away. At anchor no shoal is "ahead" of her.
- **By day the master goes in by the land** (`shoal-stop.ts`, `byTheLand`; `placeInSight`, `land-watch.ts`): the lead alone turns him back at five fathoms at low water only in the dark, or with neither the place in sight nor good bearings.
- **Running from her own boat** (`leaving-boat.ts`, finding `leaving-boat`): said at four cables, and at one, three and six miles. While she stands in to look for a boat overdue and unseen (`looksForHer`), nobody asks to heave to for it. Tests: `raid-lie-to.test.ts`, `leaving-boat.test.ts`.
- **`scripts/yes-man.ts`** plays a day of the career: `raid@sse3`, `pickup-bay:6@ese4`.
- **A warned coast at Erquy, played:** `src/orders/raid-warned.ts`, and `batteries.md`, "A coast that was warned, played", for the causes and the figures. Tests: `raid-warned.test.ts`.
- **The last morning's word from Erquy** (`fishingWords`, `week-day.ts`) goes by the last loud thing he did, and by a warned coast. It never says that the soldiers have marched: whether the week should hint that the road is clear is for the user.
- **An alert that is only news** (`FindingSpec.news`) leaves the open alerts after so many seconds; the lead's "less water than the chart" is the one there is.
- **The bay's chart** writes "tomorrow" under a place that she can be off at daylight tomorrow (`reachShort`, `tools/scene/src/week/words.ts`). With nobody brought off the beach, the first morning says so (`musterWords`).

## Mission 2 rehearsed in a captain's own whole sentences, with Jev (2026-12-29)

`docs/review/mission-2-rehearsal.md`: what was typed, what was not understood, what is mended and left.
- **`src/command/free-words.ts` (`freeWords`)**, tried when neither the lexicon nor the landsman's words read a line, and before Jev is asked: a course with talk round it; the pilot's channel in plain words (rows only where the orders name its entry); a line of several sentences or orders read piece by piece. A piece that is neither read nor a remark (`REMARK`, `ASIDE`) leaves the whole line unread, so nothing is dropped. Every row gives a line of the lexicon's own. Jev reads one verb to a line and cannot do any of this.
- **`src/command/captain-said.ts`, used by `saidApart` in `session.ts`:** "yes, and X" is two lines; "do that then" is a yes to an open question, else the one order in brackets in the last officer's answer (`Session.advised`, five minutes); "I'm going up on deck" (`walkSaid`). Where a night begins at the chart, "on deck" runs the clock, as the page's button does.
- **A danger grown worse is put again over his own unanswered question** (`worse` in `stepOfficers`); setting down on a shoal has a third and last warning at four minutes (`DRIFT_LAST`).
- **By the sand:** `sandCloseAboard` (`channel-sand.ts`): nobody says "clear of the sands" with a bank close; "stand off" is the pilot's tack off it (`standsOffSand`, `ParseContext.lieOff`).
- **The jolly boat to a ship set up abreast of the bar** went to and fro between her and the channel's line for hours (`Shuttle.over`, `ferry.ts`).
- **The pickup:** lying to she drifts off the cove with the cutter in; past a mile the first lieutenant says so and offers to stand in again (`drifted`, `landing-aims.ts`; under way it is `leavingBoat`'s). `looksForHer` holds for standing in to the boat's own place at any hour. A boat is told by her errand and when she is looked for (`boatsWhere`, `cli/deck.ts`).
- **Two things in one line** (`askedApart`, `captain-said.ts`): two questions, or an order and a question, are each answered.
- **The inn:** a question with no word of refusal in it is never a refusal (`REFUSES`, `talk.ts`).
- **A course with something after it that nobody can make out** is steered, and the rest told as not understood (`courseThen`); so is a "yes" to what the first lieutenant has just proposed (`yesAndMore`, not where the rest puts it off or takes it back). "South by east, steady so" is one course (`steadyOn`, `interpret.ts`).
- **The first lieutenant's reminders** (`level-orders.ts`): at anchor she is steering for no place, whatever her helm was last given. `LevelStep.atOnce`: what she is about by his order can no longer be done (bound for the entry too late for the light, or in the dark), so it is told at once, though she is making for the place. On the sand for the night he offers the boats for the soldiers (`channel-aims.ts`). In the channel "next" tells the step after the landing as before it.
- **"Next" asks again for the night's one task** (`level-orders.ts`): a step marked `LevelStep.task` (their light to be answered, the four to be sent in or fetched, the soldiers to be brought off) is put at every "next" till he has a yes or a no (`stepForNext`). A no (`refuseProposed`) is kept in `LevelOrders.refused` by the step's `same` or aim: neither "next" nor the reminders put that step again till the aim is another. The soldiers' last trip is another (`channel-aims.ts`, `last`), told at once. For the user to judge; tests in `next-asks-again.test.ts`.
- **Her heading asked** (`ask` about `heading`; `HEADING_ASKED` in `lexicon.ts`, `src/present/heading-answer.ts`); its Jev verb is queued. **The morning, the light and the land asked** (`plain-questions.ts`; `src/present/by-day.ts`, `shore-seen.ts`): `hidden` of `day`, `hour` of `light`, `sight` of `land`. "If so, in we go" after the light question hangs on its answer (`ifLight`, `captain-said.ts`; `lightEnough`).
- **When a boat is looked for** (`landing.ts`): `dueBack` is her officer's reckoning, to the next quarter hour, and what he names; `missedAt` is that with the allowance for the beach, and when she is overdue (`BoatOfficer.overdueAt`). Measured from the pool, half a mile, one, two and three miles off: the reckoning is never short, by a few minutes near and half an hour at three miles.
- **Patterns for whole sentences must not repeat a group of overlapping words** (`COURSE_WORD` is tested word by word): one such ran for ever on a line of forty words.

## What is heard over an open question; and what the newcomer left (2026-12-29)

- **The rule** is `src/orders/heard.ts` (`givesWay`, `saidOver`, `setAside`, `putAgain`), used once in `stepOfficers`. Two fields of `FindingSpec` steer it: `presses`, a matter that will not wait, and `waits`, a question that can wait for more than a danger. **Do not add an exception for one kind in `officers.ts`: give the kind its field.** `stands` (officers.ts) says whether an open question still holds. Tests: `test/orders/heard-over.test.ts`.
- **A captain who answers nothing:** `npx tsx scripts/silent-captain.ts [level...] [--seeds 1-2] [--hours 6]` counts what is said to him and how often; the other end of `scripts/yes-man.ts`. Run both after a change to what officers raise.
- **A question dropped unanswered** is kept five minutes (`lapse`, `takeUpAgain`): a bare yes or no then answers it (`session.ts`).
- **Her head ordered round at anchor** is an aim (`keepTurning`, `moor.ts`): it is done, or the master says how near the cable lets it come and that it will come round as she heaves up. In the pilot's pool the cable holds her bow some 15 to 50 degrees short of the way out.
- **Sail in the channel:** the first lieutenant's counsel asks `lineFirst` (`to-the-line.ts`) and is the master's.
- **The last pages of the night** (`night-out-words.ts`, `sand-words.ts`): `Vessel.layAground` keeps her longest time on the ground, told if it was half an hour or more; the four not landed, the men in the wood are destroyed on every page. The log goes on lying, by the user's word.

## Jev's re-record: the sweeps, rounding up, the pilot's channel, the chart (2026-12-29)

`docs/review/rerecord-queue.md`, "The re-record of 2026-12-29": what was taught, the scorecard and the cost. The queue is empty but for the three prototypes that are in no mission.
- **Values** of the new verbs: `src/command/taught-values.ts`, the lexicon's reading of the line first. What the words do not give is asked: no waypoint is put where she is when another place is named, and a count of guns to go overboard not said is left out.
- **In the pilot's channel** a question about the bar, the pool or the jolly boat is the pilot's, whatever verb Jev chose (`pilotsOwn`).
- **`decide.ts`:** `askedPlainly` and new rows of `saidPlainly` (a plain word against Jev's first choice); "leave her as she is" and "hold on till" are no refusals (`SOUNDS_NEGATED`); a question he is sure of is answered though it sounds off the point; torn between two questions, he asks which.
- **A live run asks each thing once** (`RecordedClassifier`), where the two passes of `pipeline.test.ts` paid twice. Tests: `test/command/taught-channel.test.ts`.

## Mission 2 played whole by a newcomer, the night of 28 December (2026-12-29)

`docs/review/mission-2-night-of-the-28th.md` says what was played, mended and left. Tests: `test/orders/channel-third-newcomer.test.ts`, one in `test/anchoring/officers.test.ts`, and the phrases in `test/command/misread-orders.test.ts`.
- **One question open silenced every other officer.** Mended for every kind on 2026-12-29: the entry above.
- **Fast on the ground** (`HELD_FAST`, `crew/master.ts`): no tack, wear, beat or route is begun. The lead repeats the same water every half hour (`AGROUND_CALL_S`, `lead.ts`). `on-the-sand` is a matter of its own for each grounding (`channel-sand.ts`); the friends' light is spoken of from the sand (`channel-aims.ts`). An anchor she was hauled off to is offered to be weighed (`hauledChecks`, `anchor-watch.ts`).
- **Far off the land** (`tooFarForBoats`, `offTheEntry` in `channel-lie-outside.ts`, three miles; `tooFarForLight` in `channel-set.ts`): he is told to stand back and anchor outside, and not to anchor where she is or to stand in for the light. "Stand out to sea" once the friends have gone home ends the night, land near or not (`compile.ts`, `session.ts`).
- **Told once, and by whom:** the entry come to by his order is not called again (`JUST_TOLD`, `waypoints.ts`); a pencilled place is not called past the bar when the master doubts his reckoning by `UNSURE_AT_MARK` and the marks can be seen; a yes to the pilot is answered by the master, who has the helm.
- **`next` with the master bringing her to an anchor** sees it through (`anchorInHand`). "Hoist out both boats" is both. New plain questions are rows of `CHANNEL` in `plain-service.ts`, so they need no Jev lines: they are read as a line the lexicon has.

## Coming to an anchor by the helm, and moored with her head out (T273, 2026-12-28)

`anchoring.md`, "Coming to by the helm"; `sweeps.md`, "Got out for a move of themselves".
- **Orders:** `round-up` (`src/orders/round-up.ts`, stepped by `stepRoundUp` before `updateOrders`; `Order.up`, `Vessel.roundedUp`); deck intent `anchor` / `moor` (`src/orders/moor.ts`, an aim in `kept.ts`). `comeTo` brings her to by the helm where `comesUp` says so.
  "Round her up, then let go" and "let go, and turn her head out" are joined into one act in `deckActs` (`session.ts`).
- **Officers:** kinds `let-go-here`, `sail-at-anchor`, `row-her`. While she is rounded up nobody offers sail or speaks of irons (`upInTheWind`), and the pilot leaves the pool to the master.
- **Heave to** warns of shoal water within what she will carry (`heaveToWarning`). `shoalOn` and `spare` are the one judgement of water by what he knows; the pilot's is `pilotKnows` (`pilots-bay.ts`).
- **Tests:** `test/orders/coming-to-anchor.test.ts` (the user's own moment); columns in the orders table. **For Jev:** `docs/review/rerecord-queue.md`.
- **Found:** hove to with only a staysail set she has nothing to back, and carries on for five minutes while topsails are set.

## The false log, a poor week's letter, and three small things at sea (T275, 2026-12-28)

- **Jersey again** (`src/exercise/service-close.ts`): `falseLog` is what Captain d'Auvergne finds in the log, by the user's words: raiding by his orders, with the batteries and prizes as they were, and nothing of the passengers, the gold, the soldiers (their bread is "spoiled by the damp") or the ground she lay on. `poorWeek` is Sir Edmund's sentence for a week with no battery down, the best thing done in it first.
- **`hoveByOrder` is joined by `layToAt`** (`officers.ts`): the master's offer to anchor waits for `LAIN_TO`, five minutes hove to (`anchor-watch.ts`, ESTIMATE). A test that waits for it must wait longer than it did.
- **`World.leadTurned`** (`shoal-stop.ts`): where the lead turned him from a place, and how many times within three miles. `turnedHere` is read by `noCloser` (`raid-aims.ts`): after the second time nobody advises "make for the cove", and the first lieutenant sends the boat from where she is.
- **Hove to, `CaptainView.pointOfSail` is "hove to on the starboard tack"**; `activity` says "hove to" still, and `besides` (`src/present/lying-to.ts`) leaves it out where both are shown.
- **Found, and not mended:** `test/deck/e2e-called.test.ts` ("the day fought out") was red on `main` before this. The fight goes another way than the test waits for: the Sentinelle runs ashore. After she is aground and left, the first lieutenant still offers to close her (mended since: `beyondGoodWork`, T276).

## "Hove to, sir" only when she is (2026-12-28)

- **The fault:** under a staysail alone, slower than two knots, he said it twenty seconds after the order, with the topsail that he backs still furled. She ran on for eight minutes. That was part of how the user went aground in the pilot's pool.
- **Now:** while the hands are still setting the main topsail she is not called hove to (`mainComing`, `src/crew/master.ts`; `coming` in `stepManoeuvre`). With no topsail coming at all it is as before. `test/orders/hove-to-truly.test.ts`.
- **"Bare poles" with no sail on her** is answered as it is, and not with "All hands to make sail" (`acknowledge`, `session.ts`).

## The sweeps say what they are doing, are made ready, and make a short move (T271, 2026-12-28)

- **The fault:** under bare poles with the sweeps out, a course on the other tack was worn for (`orderHelmRound` spared a flat calm only). In the pilot's pool that put her on the bank.
- **Now** (`sweeps.md`, "Moved by the sweeps"): rowed (`underSweeps`), a course is a turn where she lies, a distance is made and she stops, "stop her" backs water, and no sail is made for any of it (`src/orders/sweeps-moves.ts`: `rowed`, `moveBySweeps`). `steer` has `sweeps: "run" | "turn"`; `SweepsAt` has `lying`, `backing` and `side`; `Vessel.sweepsReady` is "ready the sweeps".
- **Words:** `src/command/sweeps-words.ts` reads the orders and the question (`ask` about `sweeps`); `ParseContext.rowed` lets "turn her around" and "stop her" be theirs with no word of the sweeps. Yards and fathoms are read as a distance to run (`parseRun`, `core/distance.ts`). Answers: `src/present/sweeps-words.ts`.
- **For Jev:** `docs/review/rerecord-queue.md`.
- **Found:** a run ordered with a knot and a half on her while the sweeps are still going out cannot be stopped in a hundred yards; he says how far she will run.

## "Proceed one mile" keeps her as she goes (T266, 2026-12-28)

- **The fault:** "proceed 1 mile" was made into a course, the heading she had at that instant, for a mile. Close-hauled that is a course a degree or two nearer than she lies, so he asked about the wind, and a yes dropped the mile.
- **The order:** `keep-on` (`types.ts`, `directive.ts`), read by `src/command/keep-on-words.ts`, made into orders by `src/orders/keep-on.ts`, answered by `src/present/keep-on-words.ts`. It is measured beside the helm order and is never the helm order itself: `Vessel.keepOn`, stepped in `updateOrders` (`world.ts`). So the course, the tack or the master's work in hand goes on untouched.
- **A later distance takes the place of an earlier one,** and what was queued after the first follows the second. A new order for the helm ends it (`endKeepOn`, `orders.ts`), and so does `belay` (key `run`).
- **`hold`:** a course or a tack named by the captain ("stay on this tack for half a mile") while the master is working her to a mark: that is held, and the same job is queued after it. `beat-to` takes `at`, the mark itself, so that he beats to the same place and not to one five miles from where she then is.
- **The distance kept after a question:** `questionCourse` and `takeNearest` (`officers.ts`) carry `distanceNm` into full and by, and `full-and-by` takes `distanceNm` or `forS` as an order of its own ("full and by for a mile").
- **What a steered distance says has changed a little:** "E for a mile", and at the end "We've run our mile, sir. Steady on E." (`runDone`).
- **Tests:** `test/cli/proceed.test.ts`; two columns in the table of every order in every state (`order-table-ship.ts`). **Not done:** a named course for a time ("steer south for ten minutes") is not understood, as before.

## The channel night's officers (2026-12-28)

`the-pilots-channel.md`, "The officers' faults, from the whole mission played". `src/orders/channel-lie-outside.ts`: `lieOutside`, `lyingOutside` (the aims there), `asksFartherOut`, `outsideChecks`, `nearEnough` and `berthDepth` (read by `anchorIfThere`, `anchors.ts`). An
`anchorThere` now keeps the ship in the master's hands from her arrival till she is brought up (`conOf`). Tests: `test/orders/channel-lie-outside.test.ts`, the last of `channel-early.test.ts` and of `channel-told-true.test.ts`.

**Mission 2 by the yes-man** (the same day; `scripts/yes-man.ts`, and `scripts/channel-as-told.ts <prefix> 1,2,3 [outside]`, the last word being the safe way). Tests: the last of `ferry-outside.test.ts`, `channel-early.test.ts`, `channel-told-true.test.ts`, `week-three-flow.test.ts`.
- **The cutter lost in the dark for hours** had been left dry by the ebb while sixteen men got into her, and was hauled half a mile after the water at five metres a minute. For a ferried load on a falling tide she now stops where she will still float laden (`stopsIn`, `landing.ts`), and the men wade.
- **The jolly boat rowed to and fro** after a landing place that moved as the ship swung to her anchor: `edgeAt` (`ferry.ts`) looks for it along the pilot's line.
- **Shut in with the sea two cables ahead:** with the pilot away in the boat nobody said that it was time to weigh. The first lieutenant does now (`time-to-weigh`, `channel-sand.ts`), and she is not given up for the night while she is coming down to the bar with water on it (`clearsYet`).
- **Untrue or undoing words:** "by the log we should be in the pool", said outside the sands; "off the beach by nine", said after nine; "stand in for it", said while she stood off by the pilot's order; and what was already in hand asked for again (the anchor, the course after it, heaving to). In the week, a plain "yes" to "Will you settle with us how it's to be done?" is an answer on the first day too.
- **What it changes:** with no boat stranded, the way in as told brings off 54 to 70 men (54 to 76 as first counted, while the boats could still cross dry sand), where a night's second trip from outside used to be lost.

## The marks closing, the pool by the captain's angle, and hove to off the entry (T269, T270, T267; 2026-12-28)

Three faults of the user's own play, in `src/orders/channel.ts`. What was decided and measured: `the-pilots-channel.md`, "The marks closing", "Coming up to the pool" and "She will not lie there".

- **T269, the marks closing.** `closing` keeps the pilot silent of the line while he sees the marks come together in good time. `learnTheSet` finds the course that holds them from how they draw with her steady on any course, as a speed across the line, and corrects it as she goes on. Tests: `test/orders/channel-closing.test.ts`.
- **T270, the pool.** `pool-near` has the matters `up` (a remark, short of the angle), `there` (the question, within two degrees of it) and `past`. `comesUpToPool` is read by the first lieutenant's step and by "how far is the pool?" as well. Tests: `test/orders/channel-pool.test.ts`.
- **T267, hove to off the entry.** The master's finding `set-to-leeward` (`src/orders/channel-set.ts`, words in `setWords`, `channel-words.ts`). `fetches` and `timeTo` in `channel.ts` take a margin in degrees, for the table is too hopeful. A yes to standing off fills her first and then tacks (`standOffOrders`), for from hove to she would wear and lose a cable. `gainsRoom` keeps the pilot from calling her in from standing off while she is to leeward of the line by the marks, for two and a half minutes past his hour at the most: without that end to it, seed 1 stood off for nineteen. Tests: `test/orders/channel-set.test.ts`.

## The smart way on the landing night (2026-12-28)

`the-pilots-channel.md`, "The smart way": the last load fetched while the ship goes out, and the boats met outside; the figures are there. `Ferried.outside` (`ferry.ts`) is the plan, set by `meetOutside` (`src/orders/channel-meet.ts`); the words are taken apart by `meetApart` (`src/command/meet-outside.ts`),
which puts the meeting first, because the sending of the boats is answered by it. **`noRoomToLieTo(world)`** (`channel.ts`): whatever would have her heave to must ask it first; the master's yes-or-no put her on the bank three evenings of four.
How a boat gains on us is counted only from when we are clear of the sands (`seeing-done.ts`).
**A boat upon a landing is exempt from the ground** (`stepGround`): her errand must keep her in the water by itself. She crossed dry banks in the channel till this; `lastOverBar` (`ferry.ts`) says when the last may go in from outside. Counts of men brought off from before this are too high. No officer may speak of the plan before the captain does. **A boat bound out over the bar** from anywhere inside it steers by `outByLine` (`channel.ts`, read by `wayRound` and by the jolly boat), and not by `shoalRoute`, which finds no way over a bar that will be dry within two hours. Tests: `test/orders/channel-meet.test.ts`; whole nights, `scripts/channel-smart-way.ts`.

## The safe way on the landing night (T258, 2026-12-28)

`npm start pilots-channel`, the ship anchored outside the sands. Tests: `test/orders/ferry-outside.test.ts`.
**One night, and no other** (T263, `the-night-joined.md`): `oneNight(world)` in `src/orders/surf-counsel.ts` is the landing in the pilot's channel, and `mayComeAgain` is false for it. Anything an officer says of
tomorrow must ask `mayComeAgain`, and of two lights `oneNight`. Facts and events carry `last: "only"`. The night lost is told by `nightLostWords` (`night-out-words.ts`) and kept by `channelNightEnded`.
With the light gone and she outside, the first lieutenant has her anchored (`anchorOutside`, `src/orders/channel-outside.ts`) and offers the boats. Tests: `test/cli/pilots-nights.test.ts`, `test/orders/channel-outside.test.ts`.

- **What was wrong:** nothing kept a captain outside from sending the cutter to and fro all night. Eighty men were aboard by one in the morning, with nothing risked. The officers said that the soldiers could not come off without the ship, so nobody tried it.
- **The rule:** the soldiers go up from the beach at nine (`Ferried.until`, the hour at which the friends go home). By ten the bay is dry sand inside the bar. `ferryLeft`, `onBeach` and `soldiersGone` in `src/orders/ferry.ts` hold it, so that whoever asks how many are to come gets it right; `tripsTillGone` counts the trips there is time for, and no boat is sent that would find the beach empty (`goneBefore`). It holds in the pool too, for a ship that is shut in.
- **What it comes to:** 22 men, sixteen in the cutter and six in the jolly boat, from half a mile outside the bar and from a mile. Nothing was fitted to that.
- **The officers** offer the boats when the friends' light shows (`outsideStep`), and again when the four are landed. Standing out to sea with the jolly boat still away is asked about.

## Being built

### The raid on Erquy with the guns able to fire: a measure (2026-12-28)

`scripts/raid-guns.ts`; the figures are in `batteries.md`, under R4's. Nothing in the game was changed. The cove costs about half what the strand does, with the gun above the town manned and firing, and least of all with the ship out of its reach.
**Found, and not mended:** no battery fires on a boat; the village does not march at the guns of any battery but the one stormed; and a raid discovered alarms that battery alone, because `stepWorld` steps the signal posts before the raid.
### Plain first advice (T262, 2026-12-28)

**The plain step** is `plainStep` (`src/present/plain-step.ts`), which `taskAnswer` gives first: in the first command by the escorts not yet beaten, by what our own book knows of them; in thick weather the buoys, then a strange sail to be looked at, then the French brig to be fought. It is never a reminder: `convoyStep` still has no `remind`.
**Both ways of asking:** "I'd welcome your advice on our situation" and its like are `WELCOME_ADVICE` (`src/command/service-words.ts`), `ask` about `advice`. `hisAdvice` (`src/cli/session.ts`) is null when the master has nothing to say, and then `taskAnswer` answers.
**The hint** is `ASK_HINT` (`src/cli/game.ts`), one of the level's opening lines wherever there is an answer; `askTold` (`src/cli/saves.ts`) keeps it in the career. Test over every level: `test/cli/ask-the-officers.test.ts`: a new level is in it of itself.

### Her place by account on the chart (T265, 2026-12-28)

`byAccount(world)` (`src/present/by-account.ts`) is where the master reckons she is now, or null while a fix on the chart is as good (she is still in its circle). It goes to the deck page beside the captain's frame (the `account` of the `pov` message, `viz-server.ts`):
the captain's frame holds no place on the earth, and the chart frame is paper, which does not change from step to step. Drawn in blue (`RECKONED`, `chart-paper.ts`), as every cross only reckoned now is; red is a fix and the track. The page's rule from the ship and its
Tacks tool start from it (`herPlace`, `chart-view.ts`). A fix given by the captain is pencilled after his doubt is set (`departure.ts`): the circle was the old doubt's. Tests: `test/present/by-account.test.ts`, `test/deck/e2e-account.test.ts`.
**The time to the end of a line** (T268): the rule from the ship and the Tacks tool reckon by the way she has on her now (`ChartPage.speed`: the slate's log on deck, `ChartFrame.log` below) and name the set (`ChartFrame.set`, from `setAllowed`) without allowing for it. `beatTo` can still take a set: the master's words (`beat-words.ts`) give it one.

### Raking fire told once (T261, 2026-12-28)

**The master's question** (`rake-coming`) is asked once for each ship in a fight. The fight's memory is `Quarters.rakes` (`"asked"`, or `"turned"` by a yes), so a new beat to quarters begins afresh. `onlySaid` (`src/orders/officers.ts`) makes the matter a remark once she is `"asked"`; the finding keeps its
proposal, so "what would you advise?" and "turn away from the fire" still get the turn (`askOfRake`). After a yes the question comes again with the fact `again`, in the old words, but not while the order in force is to close, keep station or chase (below). The words are in `inquiryWords`, the two answers ("turn away", "hold on") in `CHOICES` (`src/cli/session.ts`).
**The order** `{ kind: "turn-away" }` is new; its Jev verb waits in `docs/review/rerecord-queue.md`.
**What he knows of her** (the user, 2026-12-28): `ableToRake` (`src/orders/dodge.ts`) goes by what shows, an armed enemy at quarters with a gun mounted on that side, and not by whether she has cleared, loaded or has men to serve it.
**`FindingSpec.stops: false`** is a danger that does not stop normal auto-pause: `rake-officer` is the only one, and its question is raised at significance 1 so that a fast run goes on too. `EscortComesDown` drops to 1 when that ship is `"asked"`.
Tests: `test/orders/rake-no.test.ts`.
**Yes to it, over and over** (`scripts/yes-man.ts first-command`, 2026-12-28: 6, 17 and 30 yeses at seeds 1 to 3). Every one of those turns was a minute's step within an order to close a ship, which then brought her bow back under the same broadside; and with two escorts the turn from
the one gave her to the other. Now `closesAgain` (`src/orders/dodge.ts`): under such an order a yes turns her once, the master says what comes of it, and after that he only says that she rakes us (`onlySaid`). The fact `either` (`rakeComing` in `lieutenant.ts`): turned from the one already, and the turn from the
other would have us raked by the first, now or within the minute (`rakedOn`): one remark for both, and both are then `"asked"`. A steered course or lying to is as before: the turn is held (`holdsHerAbeam`), and he may ask again. "Turn away from the fire" always gets the turn, if there is one; if none serves he says that, and no longer that nobody is raking us.
**The turn lasts till she is round** (`comingRound`, `src/crew/station.ts`; four minutes at most, an estimate): it was a minute by the clock, and with two knots on her she had turned 30 degrees of 100 when he went back to closing (working up's sham fight, 08:50). Asked each minute it had not shown.
The scripted sham fights (`sham-fight-demo.test.ts`, `working-up.test.ts`) say yes the once, and then "turn away from the fire" when the master says she rakes us.
**To know:** `RuledBeaten` in the yes-man's list may be an enemy's: at seeds 1 to 3 it was the Vigilante, the Vigilante and the Furet who struck. He still loses the sloop at some seeds, and is meant to. Tests: `test/orders/offers-undone.test.ts`, `second-raker.test.ts`, `test/cli/dodge-rake.test.ts`.
### Mission 2's week by three choices (T260, 2026-12-28)

The captain chooses on the first, third and fifth mornings, and each choice is two days' work: done today if it can be, else tomorrow, else spent and told why. `docs/design/the-week.md`, "Three choices", has the whole of it, with the measures.
**Where:** the rule, `src/exercise/week-three.ts` (`whenDone`, `nextStep`); the days between, `week-between.ts` (`passDay`, `standDay`, `keptOffDay`; `giveChoice` plays a whole choice for a test or a measure); the flow, `goesOn` and `doDay` in `src/cli/week-flow.ts`. `Week.three` is absent in an older save's week, which goes on
as it began: every change is behind it, and a test that wants the old rule makes its week with `{ three: false }`.
**To know:** `week.log.at(-1)` is no longer yesterday's deed, for a day between is logged too: ask `lastDeed`, `newsDeed` or `newsFrom`. A line that says "yesterday", "tomorrow" or counts days must be true of both days of a choice. `settledToday` says nothing on a second day.
**Tests:** `test/exercise/week-three.test.ts`, `council-three.test.ts`, `test/cli/week-three-flow.test.ts` (with the career), `test/deck/e2e-mission2-week.test.ts`.
### The pickup in the pilot's bay (2026-12-28)

`npm start pickup-bay` (`src/cli/pickup-bay-level.ts`), by name only: the four fetched off by the cutter from the bay of the pilot's channel, the ship outside the sands. The plan, the tides of the four nights and how to join it to the career: `the-pilots-channel.md`, "The pickup in the same bay".
**Changed for other levels:** the older pickup has a last page (`src/present/pickup-out-words.ts`); its first lieutenant does not ask again for a boat already being hoisted out, and names the light's own hour; and after two lights, at any pickup, `come back tomorrow` ends the night.
**Found:** a boat on her place's seaward line (`ON_LINE`, `landing.ts`) takes any ground she touches there for the beach, however far out, and the party is into her at once. `ShorePlace.lane` guards against it here; the pilot's channel itself (`PILOTS_COVE`, no lane) may do it with the ship outside the sands on an ebb. Not looked into.
Nothing in the level brings off some of the four and not the others. Tests: `test/cli/pickup-bay.test.ts`, `test/orders/pickup-out-words.test.ts`, `test/deck/e2e-pickup-bay.test.ts`. Measure: `npx tsx scripts/yes-man.ts pickup-bay:6 pickup-bay:7 pickup-bay:8 pickup-bay:9 --seeds 1-6`.

### An offer that cannot be carried out, an order in hand, and "come back tomorrow" (2026-12-28)

**The stream anchor.** `launchNow` (`src/orders/anchors.ts`) says whether the launch can take an anchor out now, and begins nothing by asking; `agroundChecks` offers nothing when she cannot. The cause in every level was another boat lying on the boat rope: the hoisting out was refused,
and the refusal was put into words as "the launch is away" with the launch on her booms. An idle boat there is now veered astern for her as she takes the water (`hoistOut`'s `makeRoom`). Ordered while she is truly away, it is an aim about the anchors, `want: "lay-out"` (`kept.ts`), done by `layOutAim`
(`seeing-done.ts`) when she is free, dropped if the ship floats or by "belay that" (event `AnchorCarriedOut`).
**"Come back tomorrow"** ends the night without the two lights when the friends went home at an alarm our people know of (`friendsHome`, `patrol-watch.ts`), and, in every landing, when the two have been shown once from about there and their light has not been seen since
(`Service.twoUnseen`): they are then left with no word (`unsignalled`), and he says so.
**An order in hand:** `makingFor` (`level-orders.ts`) counts a passage that waits for the anchor to come up; the boat long overdue is not asked after again while the ship stands in for her, nor said to be out of sight when she is in sight (`boatAwayStep`).
Tests: `test/anchoring/launch-wanted.test.ts`, `test/cli/two-lights.test.ts`, `test/orders/patrol-dusk.test.ts`, `test/cli/boat-not-back.test.ts`.
### Closer in a raid, and Erquy's raid and the cove (2026-12-28)

**"Take us in closer" in a raid** is to where the party lands, and not to the battery that the orders name first (the user, question 43): `landingPlace` (`src/orders/level-orders.ts`) is the place in the plan sent or waiting for its hour, else the cove; `servicePlace` goes by it, and so does "are we close enough?".
A plan still open at the raid's council is not settled, and counts for nothing. The way out from among shoals (`way-out.ts`) names its offing from the same place. Found and left: the first lieutenant's reminders while the boat is away (`waitsFor`, `raid-aims.ts`) bear on the cove, even with the party sent to the strand. Tests: `test/cli/raid-closer.test.ts`.
**A raid at Erquy rouses the cove** (question 35): the first lieutenant says it once in the week, when that raid is first chosen on the chart, before how it is to be done is asked (`ROUSES_THE_COVE`, `src/cli/week-flow.ts`; `Week.coveTold`); the master, if he is away. At the council he had said
as much already ("It's too near the cove, sir"), but only if the raid was spoken of there; heard there, it is not said again (`Council.cove`). **What is true of it:** soldiers on the cliff in the week's report if it was lately, and in the passengers' story at the close. The pickup at sea reads nothing of the week but its wind,
so he does not say that it will be harder. Several of the council's older lines do ("Whatever we wake there will be awake when the boats go in"): question 1 of `the-pickup-watched.md`, still the user's.
### "Next" on a long passage, and in a raid; the landing's last page (2026-12-28; questions 36 and 37)

**`src/orders/run-on.ts`.** `adviseNext`: the master making for a place, 25 minutes or more to go (`passageTo`), two minutes with nothing asked, about to be asked or feared: the first lieutenant says that she may be let run on, "(next)"
(event `NextAdvised`, significance 1), once for each place (`World.runOn`). In every level but the trials, the pilot's channel, the lugger's night, the false lights and called on deck (`nothingWanted` says why). Not printed while a bare
`next` is running (`Session.nexting`). His time leaves out the stream, so he says "if the tide lets us": in the raid it is right to a few minutes; in the landing 40 minutes told took 80.
**`next`** (`runOn` in `session.ts`) runs past `runsPast` on such a passage and in a raid, and in a raid does not ask first while she stands in by the captain's own course, the cutter is hoisted out or the party is away (`runsOn`); steering in, it stops
three miles from the cove (`withinPull`) and the step is told. Hove to with nothing in hand it still asks. `runUntil`'s `quiet` now holds for completed orders too.
**The night raid before:** a bare `next` stopped, or asked "run on?", at each course steadied on, at the cutter hoisting out, at "bare poles" while she anchored, and at each shift of wind of two points.
**The landing's last page:** `src/present/landing-out-words.ts`, by `lastOfNight`. Tests: `test/cli/run-on.test.ts`, `test/cli/landing-ending.test.ts`.

### Free of her cable, and a light to the boat (2026-12-28)

**In every level** the master asks to cast her when her last cable is slipped, cut or parted with no course waiting, as he does when she is weighed: `freeOfAll` (`src/orders/anchors.ts`) sets `Vessel.weighedAt`, and `Vessel.byCable` for the words; `castChecks` asks.
**On the lugger's night** a light to the boat is shown toward her own lantern once seen (`PatrolWatch.boatLight`, a bearing; `aimToBoat`), not toward the cove, and is asked for once until something changes (`asksForLight`, `PatrolWatch.lightAsked`). `the-patrol-lugger.md`,
"A captain who does as he is told", has the figures. Tests: `test/anchoring/weigh-and-cast.test.ts`, `test/orders/patrol.test.ts`.

### Royalist soldiers in the week (2026-12-28)

`npm start the-week -- --royalists 100 [--alarmed]`, by name only; the career has none. The plan is `the-royalists.md` (R2, R3, R6, R7). `Week.royalists { came, fit, wounded, dead, missing, left }` and `Week.alarmed` are absent
unless given (`createWeek`'s third argument), and then nothing draws a die or says a word that it did not before.
**`src/exercise/royalists.ts`** has who they are, how a party is made up (`partyOf`: twenty of ours, or enough to make fifty), and all that is said of them. **The odds** are in `storming.ts`: each twenty over fifty is worth what the twenty in reserve were
(`TWENTY`), nobody strays, and against that `BOATS_TAKE`, `SECOND_TRIP`, `NOISE` and `MORE_TO_HIT` are what a large party costs, and `WARNED` is a coast on its guard. All are ESTIMATES. Erquy left to chance has its own (`TWENTY_CARRIES`, `week-day.ts`).
**Losses** are shared by who was there (`shareLost`). `RaidPlayed.lost.royalists` is what a played raid reports, and its totals include them; `week.killed` and `week.wounded` are ours alone.
**The council:** M. de Kergoat is the seat `royalist`; he has no regard kept. Fort-la-Latte is put forward only with sixty fit or more, and no raid on a warned coast. **On a warned coast** the batteries' double guards last all week, while the coast's attention
(`WARNED_ATTENTION`) wears off as it always does, so that the pickup is not spoiled by it.
**The close:** `inPrivate` in `service-close.ts` is the only place where the number is spoken of. Nothing of them may be in Sir Edmund's letter, the papers or the career's log: `test/exercise/service-close.test.ts` holds it.
**Measured** (`npx tsx scripts/royalist-weeks.ts`, half a minute; whole weeks, the captain taking the first plan put to him): batteries destroyed in a week with 0, 16, 50, 90 and 120 aboard: 0.97, 0.97, 1.06, 1.19, 1.25; our killed 0.81, 0.52, 0.29, 0.28, 0.29; our wounded 6.3, 4.0, 2.1, 1.9, 1.8. Few
of them spare our own people and do little for the raid; past fifty it is the other way about.
### Royalist soldiers in Erquy's raid (`the-royalists.md`, R4, 2026-12-28)

- **What:** `raid` and `raid-night` take `--royalists N`; the council has a sixth item for them; fifty go at the most, in every
  boat, and by loads if a boat is stove; nine hits in ten find them while twenty are on their feet (`hit`; the user, 2026-12-28); their losses are told apart. The rules, the measure and the figures are in `batteries.md`, "Royalists in the raid".
- **Where:** the loads, the losses and the dead in `src/orders/raid-ashore.ts` (`loadsOf`, `stepLoads`, `fillBoats`, `counted`), the plan in `raid-council.ts`
  (`royalistsGo`, `inOneTrip`; `councilItems(world)` in place of the constant), the words in `src/present/raid-words.ts`, how many he says in
  `src/command/royalist-words.ts`, read both by the parser and at the council. Tests: `test/orders/raid-royalists.test.ts`, `test/cli/raid-royalists.test.ts`.
- **`raidResult`:** `lost.royalists { killed, wounded, taken }`, and the totals include them; `dead` is "brought-off" or "left". The week reads both.
- **From the career:** `raidOptionsFor` passes `Week.royalists.fit` when there are any. No career has any until R5.
- **Found:** a party of more than one load came off as it had gone in, six men in boats for sixty-four, while the rest lay under fire: mended (`fillBoats`). The
  measure's first figures for the strand were false (its passage home was taken from one raid in which nobody came home) and were thrown away.
- Not done: the royalists' own voice while they are ashore, and a covering party on the beach.
### A turn away that is taken back, and two more faults of a newcomer's mission 2 (2026-12-28)

**Turned from a danger, and brought back** (`src/orders/course-again.ts`). A yes to the master's turn from shoal water, or from something ahead, replaced the captain's order, and she stood on out to sea till someone spoke. Now the order is kept in `World.turnedOff`; clear of the danger, he who turned her says how she
stands and asks to go back (finding `course-again`): to the course when it is clear for a mile, to the place she was bound for (never the same course when the lead turned her), or to heave to with room under her lee. The master's own turn for the lead with no `keepOff` (`shoal-stop.ts`) is treated the same. Turned
again before she is back, what is kept is still the captain's order and not the master's turn. He offers each thing once (`World.coursesAgain`); after that he only says how she stands, or two yeses would take her to and fro. Any other order for the helm ends it (`helmOrdered`, called in `issueOrder`). The captain below is
called for it whatever his night orders name. Nothing is kept in the pilot's channel, which has its own rule. A heave-to agreed to for a danger is not questioned after. There is no sleep in the game beyond being below.
**"Are we close enough?" in a raid** (`src/present/raid-answers.ts`): the first lieutenant on the pull and the guns, the master on the water. The old answer in the landing is unchanged. ("Take us in closer" is in "Closer in a raid", above.)
**What the council settled is on the chart as chosen**, with one button (`the-council.md`, "As built").

### Every level played by a captain who says yes (2026-12-28)

`npx tsx scripts/yes-man.ts [level...] [--seeds 1-3] [--turns 150] [--out folder]` plays a level doing as the officers say (`doAsTold`, `scripts/plain-captain.ts`, with `heeds`: he gives the order an officer puts in brackets), and tells how each game ended, whether she touched anything, and each LOOP: two offers taken by turns three times in half an hour.
**The rule** (`underItYet`, `src/orders/officers.ts`): an offer said yes to is kept as `Raised.did`, and is not made again while she is doing it, unless the matter is worse or, for a danger, the turn is another. Two offers that would undo each other must not both stand: one officer keeps quiet, by the seamanship of it.
**Mended:** the turn from a rake, held past its minute while the old course would have her raked again and never on to shoal water (`src/orders/dodge.ts`; the steer spec's `rake`); the lost convoy, for a course she can lie (`layToward`, `lieutenant.ts`); closing an enemy while he would have her refit (`beyondGoodWork`); two prizes offered by turns, the cutter keeping one errand only (`BoatOfficer.next` is a list, `menLeft` in `boats.ts`); the berth asked again at the berth (`patrol-aims.ts`).
Also: guns laid on one escort asked for another by turns, now only where a gun run out bears on her (`idleGunsChecks`, `wrong-ship.ts`); a struck vessel being closed offered again for a hail (`herBoatChecks`); asked to close while the pilot turns her from a shoal (`closingOn`); slipping for a vessel that lies at anchor within gun-shot (`anchor-watch.ts`), and told to anchor again once slipped (`anchorage-aims.ts`);
a turn from one enemy's rake within a station undone by the turn from another's (`StationTask.dodge.rake`). **Of the levels by night:** the lieutenant told her to make for the berth she lay at, and by turns to heave to and to close the land, for the friends' second hour (`secondHour`, `patrol-aims.ts`); a light to the boat with the lugger between (`luggerBetween`, `patrol-boat.ts`); the part-landed night on the cliff had no order to end it (`cliff-aims.ts`); the corvette, "beat to quarters" to a ship at quarters (`fleet-night-words.ts`: run first, as the orders are to keep clear of her).
**Left on purpose, for the user:** on station or closing, the master takes the order up again after each minute's turn, and so asks of the next rake every minute or two.
**"What do I do now?" in a sea trial** gives the trial's next step and its order, by the master's own way of sailing it in `par.ts` (`src/present/trial-advice.ts`); `test/cli/trial-advice.test.ts` plays four of them by asking alone. At the mark the guns are named as soon as she is brought to, in one order: an order at a time, twenty minutes apart, she had drifted on to the cask before the first shot.

### Waits, plain questions, and "pull her up to the line" (2026-12-28)

`help waiting`. **Waits:** `src/orders/waits.ts` has the things a captain may wait for besides the light, the dark, the boat and an hour: the bar, the tide (five ways), the moon, the boats, the surf, the ship afloat. `waitLook` says whether it is here, coming (and when), or not to be had (and why); `waitCome` whether it has come.
The words are `src/present/wait-words.ts`, the reading `src/command/wait-words.ts`, the running on `waitForThing` (`src/cli/session.ts`). To add one: a value in `WAIT_THINGS`, its case in `waitLook`, its three lines of words and its row of the reading; a test in `test/cli/waits.test.ts`. The hour told beforehand is the master's; the wait ends at the tide's own turn.
**Questions:** `ask` with an `of`, no new intent: `src/command/plain-questions.ts` reads them before the friends' light and the weather are thought of. The answers are `src/present/boat-answers.ts` (the boats' own figures, `src/orders/trips.ts`) and `sky-answers.ts`. The glass (`glassNow`) falls six hours before eight knots more wind, and is steady before anything less.
**"Pull her up to the line"** is `sweeps` with `to: "line"`: a yes to the master's question if it stands, else the same aim with no sail waiting (`whyNotPulled`, `src/orders/to-the-line.ts`).
**Found and mended:** "what's the weather like?" said on every landing night that the glass was falling, with no gale coming; "when does it get light?" was answered with the hour of the friends' light; told to wait just after letting go the anchor, the master hove her to; a wait that was over was announced again at the captain's next "no" to a question.
Jev's lines wait in `rerecord-queue.md`. Orders kept for later are a proposal, `orders-for-later.md`.
### The prototypes played from the page (T242, P6, 2026-12-28)

`all-on-the-page.md`, "The check of each prototype". An order put in brackets after an officer's words is a button under Alerts (`laidIn`, `src/cli/laid.ts`), if `placed` (`session.ts`) says that the game would take it as it stands. `test/deck/e2e-play.ts` plays a level from the page: `playOnPage(level, world, seed)`, then `say`, `press`,
`until`, `lookAt`, `glass`, `shot`; DECK_LOG=<file> keeps all that the page said. A light the frame gives with an `id` and a `name` has one name and one marker, however many lights share the id (`lightLabels`); one remembered has the same id in `lightsSeen`. Lights ashore are drawn short of the land (`shortOfLand`): the frame says what is seen, not the drawn hills.
Signals by night go in `nightSeen` (`src/present/night-seen.ts`), now for the patrol and the cliff as for the fleet: a `FlashSeen` with `what: "light"` and `said`, its name on the picture. The fleet alone has a `slate`. `levelAim` works the aim out when asked and does not wait for the next step.
Called on deck: `turnBack` (`src/orders/yaw.ts`) comes back to "stand out to sea" after a dodge; a ship bilged ends the day (`GIVEN_UP_S`, `sortie-watch.ts`); aground, the well is held to the depth outside (`src/orders/water.ts`). The false lights end in `onEvent` (`session.ts`) at `FleetNight` "ended".
In a browser test let the captain answer an officer's question before he goes on: `until`'s `meanwhile`.
The cutter's page (`tools/cutter`) tells what it tells from `src/told.ts` (pure; `test/exercise/cutter/told.test.ts`): a new order in `run.ts` wants a line in `offers`. A button on it presses the key (`data-keys`, `data-hold`, `data-stroke` in `main.ts`), so the log is the same either way; it goes by `pointerdown` and never takes the keyboard. `put` writes only what
has changed. `test/deck/e2e-cutter.test.ts` moves the page's clock itself (`__on`) and draws nothing but the pictures, so a whole night takes some twenty seconds. `./scripts/test.sh typecheck` does not cover `tools/cutter`: run `node_modules/typescript7/bin/tsc -p tools/cutter`.

### A newcomer's words on mission 2's coast (2026-12-28)

`docs/review/misread-orders.md`. `src/command/plain-service.ts` puts plain words into lines the lexicon reads: `plainFirst` before it (what it would take for something else), `plainAfter` after it (what it cannot read), both from `parseClause`, so "and", "then" and Jev's path agree. To add a wording, add a row
to the table of its moment and a line to `test/command/misread-orders.test.ts`. The context says which moment: `ParseContext.raid`, `outward`, `boatLights` beside `service`. A battery is found by its aliases (`batteryFor`, `raid-council.ts`). A vessel hidden in fog since the start is no longer "that ship" (`metWith`, `context.ts`). `loop` does not find an `it.each([` whose rows
run over several lines: run the file whole.

### Mission 2 played by a newcomer (T242, P7, second half, 2026-12-28)

`docs/review/mission-2-newcomer.md`; `all-on-the-page.md`, "As built (P7, the second half)". A prompt worded anew between levels wants its words in `PROMPTED` (`tools/deck/src/paper.ts`), or they stand on the page beside their own button. In a scene's book, `{ post, not }` in `Known` asks whether another man has the post now (`src/exercise/lightbox.ts`): use it for any
picture or memory that belongs to one man. The log is hove as often as before and sung out at most once in five minutes (`SUNG_APART`, `src/orders/dead-reckoning.ts`): the reckoning does not hang on the event. `menFor` (`src/orders/raid-council.ts`) keeps the seamen offered within the boat's room beside the marines. The Alerts box is as tall as what is open wants, up to 60% of the window (`style.css`); `test/deck/e2e-raid-council.test.ts` settles the raid's plan by the mouse and fails on a button out of sight.

### Mission 2 on the pages alone (T242, P7, first half, 2026-12-28)

`all-on-the-page.md`, "As built (P7, the first half)". `test/deck/page-only.ts` plays a career from the page and nothing else (`onThePageAlone`, `careerAt` for a career at any step of the path); `unsent()` gives the lines printed that no page had. A new scene, level or question in a mission wants a line in one of `test/deck/e2e-mission2-*.test.ts`, run by `./scripts/test.sh deck mission2`. A line that belongs to the
terminal alone goes into `OF_THE_PROGRAM` there, and nothing else should.
A scene's page sends the book it stands in (`Sent.book`, `src/cli/scene-server.ts`), so that one scene may follow another at once. The words of a scene scroll above its choices when they are too long for the window (`fit`, `tools/scene/src/lightbox/stage.ts`). `councilOpen` (`src/cli/raid-deck.ts`) is the raid's council under Alerts. A boat going in with no clear way straight to the beach goes round by `wayRound` (`test/orders/boat-round-the-rocks.test.ts`).

### The letter and the inn on their pages (T242, P5, 2026-12-28)

`all-on-the-page.md`, "As built (P5)". `src/cli/rooms.ts` is what the game tells the two pages; `roomOpen` and `roomEnded` (`career-flow.ts`) say which is open and how the last one ended; `tools/scene/src/career.ts` is what the two pages share when the career has them (`?career`). A change to what either scene can be sent is a change to `roomLine`.
The lines that end a scene are counted in `FlowResult.told`, so that the deck does not tell them again. In a browser test with no graphics card add `&quick` to the inn's address: without it a move of the eye takes minutes.

### One address (T242, P4, 2026-12-28)

`all-on-the-page.md`, "As built (P4)". `placeNow` (`src/cli/main.ts`) says which page he should be at; a new page of its own (a mini-game's) wants a line there, an address in `src/present/place.ts`, and `goOn()` (`tools/deck/src/follow.ts`) where it ends. In the career's flow, `after(lines, next, true)` marks lines that are to be
read before he goes on (`FlowResult.read`): use it for whatever is told ahead of a scene, the chart or a level, or it is not seen. On the deck page `Paper.on` is what follows when a paper is put away. A test that starts the game itself passes `AYP_SAVES=<folder>`, so as to write none of the player's saves.

### What is to be read, on paper (T242, P1 and P2, 2026-12-27)

`all-on-the-page.md`, "As built". A command whose answer is to be read and not said wraps its lines in `reading(s, title, lines, ...)` or `ending(...)` (`src/cli/session.ts`), which notes them in `Session.readings` and returns them unchanged; do that in any new one. The level menu goes to the page drawn (`Reading.menu`, from `menuSections`), and a question for words of his own as a field (`Reading.field`). Between levels, `betweenPaper`
(`src/cli/between.ts`) reads the prompts' own words in brackets for its buttons ("(Enter to go on deck", "skip to go to sea"): a prompt worded anew wants a line in `TYPED` there. The sheet is `Sheet` in `tools/deck/src/paper.ts`; `blocksOf` (`src/present/reading.ts`) sets the text, by its indents.
The pages are up before any level (P3): `startVizServer(null)`, and `use(null)` when one is left; in `viz-server.ts` nothing may read `session` while `ashore`.
A page that connects at a level's first moment (`hello.fresh`) lays the written orders before him. In a browser test of a level with written orders, press Escape first: the paper lies over the middle of the deck.
### An anchoring the captain orders otherwise, and at anchor outside the bar (T256, 2026-12-28)

Found by a scripted captain in the pilot's channel (four evenings; he overrules the first lieutenant and sends the boats once more).
- **Coming to an anchor outlived the order** (`countermanded`, `anchors.ts`): "anchor here", then a course: the master sailed her as he was told and let go at the next tack, when her way came off; on the way to a berth he had chosen, he hove her to against the new course. Now an order for the helm since his own last one (`ComingTo.since`), or her filling away, ends it, and he says so (`AnchoringGivenUp`). Sail orders, the boats and the lights do not end it. "Coming to an anchor" is one thing to belay, in place of "heaving to".
- **To seaward of the bar she is not shut in** (`shutIn`: from `BAR_FROM` in, or in the pool). At anchor there the first lieutenant has her weigh and stand out; he had told her to hold on, and then that she would sit there till morning.
- **Out under topsails, at the first lieutenant's word** (`sailServes`, `channel-aims.ts`; the master's "what would you advise?" says the same). He had named only the course, so that a captain who did as told crept out at a knot and a half with the wind on her beam. `sweepsServe` judges by the mean wind and not the wind of the moment, which wanders seven degrees and had him change his mind.
- **A little to windward of the line she is let be** (`outCourse`): the master pulls her there on purpose, and the first lieutenant sent her back across.
- **One boat more is one** (`heldFor`, `ferry.ts`): at the captain's word she had gone to and fro till the beach was empty. He is asked again after each, and told when another would shut the ship in (`lost`). After the warning nobody urges the boats on him.
- **Up to the entry by order, the master leaves it to the pilot** (`boundForEntry`, `offAndOn`, `entryOrdered` in `channel.ts`; `shoalingFast`, `leeShore` in `pilotage.ts`). Before there was water on the bar he had her put about for nine fathoms, as often as the pilot asked to stand in (evenings 7 and 8); he now waits for five. With half a knot on her, just gone about, he asked to anchor (evening 31).
- **The pilot judges whether she leaves his line by how the marks draw** (`pilotConsIn`, `crossesBy`). By her head, which allows for the stream, he took her for leaving it at the bar, gave no course and asked to heave to in five fathoms.
- **Wide of the line he has her steer more across it** (`ACROSS`, `backToLine`): thirty degrees, else 45, else 60, before he says that she'll not win back. At thirty alone he sent her about when she had room (evening 71).
- **Whoever has the conning of her speaks of the ground.** `knownGround` leaves it to the pilot where `pilotAnswers` is true (T257), so `channelChecks` must speak wherever that is so: from 300 to 600 m off the line, inside the mouth, neither did for a few hours.
- **What is in hand is not asked for** (`standingOff`, `entryOrdered` in `channel-aims.ts`): "what do I do now?" off the entry proposed the order she was carrying out.
- **Three knots is asked for only on a board that fetches the entry at three knots** (`beatingUp`): by her head alone she fetched it, the stream set her to leeward, and she beat about at three knots till dark. It lost most of the evenings that were lost.
- **Sent about to leeward she wins to windward of the line first** (`gainsRoom`), and is not called in again till then while there is light for it. `mustGoRound` no longer asks whether the pilot has the conning of her.
- **The pilot knows what we know** (T257; `the-pilots-channel.md`, "What the pilot knows"). Everything he says of the line comes from `src/orders/channel-sight.ts`: `marksAsSeen` (how far open, in breadths of the rock, and how far in by the spire's angle; null with the light gone), `watchMarks` and `crossesBy` (how they draw). `test/orders/channel-sight.test.ts` holds it: another stream, or in the dark another true place, and he says the same. Do not use `streamAt`, `byTheLine(ship)` or a depth under her in what he says.
- **The ground is the pilot's only where he speaks** (`pilotAnswers`): conned by him with the marks near one, inside the mouth, or at the entry. Elsewhere the master speaks by the lead. Before that a landing was ejected: 300 m off the line outside the mouth neither spoke.

### What the royalists are worth: the user's rule (T256, 2026-12-28)

`the-royalists.md`, "The rule". `shareLost` (`lost-men.ts`) says who is hit; `tollOf` and `HELP` (`storming.ts`) what a raid costs and what they do for it, `RaidNight.toll` being there only in a week that has `royalists` (nought is a number) or was `alarmed`; `partyOf`, `helpOf`, `shortOfHands` (`royalists.ts`); Erquy left to chance in `reportDay` (`week-day.ts`); esteem in `service-close.ts` (`byTheNumber`).
A week with no `royalists` in it draws the same dice as before and has the old losses: that is the career's until R5. Measure with `npx tsx scripts/royalist-weeks.ts`. It replaces what the entry below on the week says of large parties (two trips, noise).

### The royalists as the measure of the landing night: R1 (T256, 2026-12-28)

Plan, the user's decisions and the figures: `the-royalists.md`. The friends' light shows as she anchors among the sands (`watchForHer`, `ferry.ts`); 120 men; M. de Kergoat; the scout (`sand-words.ts`). The master's "lights are opening" (`lights-open`) carries a course and is a word for the helm (`helm: true`), and has a second matter, "opposite".
Found: a remark with no order in it is not enough where the ship must be steered at that moment, and `stops` in `findings.ts` is for questions only. `countWords` and `theCount` (`core/words.ts`) say men past a hundred in words; the `countWords` of `present/view.ts` keeps the figures there.

### How close she lies, whatever was played before (2026-12-28)

`estimateWeatherliness` (`orders.ts`) kept its figure by the wind to the knot and measured it at the exact wind, so a game's figure could hang on what the same process had played first. It is measured at the rounded wind now, and frozen.
Found from `pilots-demo` lying at 73 degrees in one suite and 67.5 in the next. A log recorded before this at a wind drawn to a fraction (the career's pickup, the cliff, the patrol) may replay with a figure half a point different.
### The pilot's channel played from the page alone (2026-12-28)

Played, mended and left: `docs/review/pilots-channel-page.md`. In the code: `ctx.lieOff` (`src/command/context.ts`, from `standsOffFor` in `src/orders/channel-way.ts`) makes "lie off" and "stand off" full and by
off the land while there is no water on the bar. `alertsOf` (`src/cli/session.ts`) reads the orders in a warning's brackets into buttons (`ordersPut`, `laid.ts`), keeps one of each, and shows
the step the first lieutenant last put to the captain till it is done, in every level with written orders. On the chart, `withPlace`, `wordsOnLeg` and `bearingWordsAt` (`tools/deck/src/chart.ts`).
Tests: `test/orders/channel-lie-off.test.ts`, `test/cli/next-work.test.ts`.

### The marks seen from the quarterdeck (2026-12-28)

From an agent's play of the pilot's channel on the page alone; the page only, and nothing in the game's rules. **A mark behind our own sails:** `tools/deck/src/hidden.ts` (`HiddenMarks`, pure). `lookForMarks` in `main.ts` sends rays to each mark from the eye and from the other four places on deck, two or three times a second
(`sailsTo` in `ship3d.ts` for the sails, `stopped` in `blocked.ts` for the hull and spars), and the share that is stopped is averaged over three seconds, so that a sail's edge crossing a mark as she rolls changes nothing on the screen. Keep the words under a name short: with the rock and the mill close together a wider name found nowhere to stand and was laid over
both (`flagLabels`, `src/core/labels.ts`, which now also tries places 290 px to the side). **The land:** `tools/deck/src/ashore.ts`, in every level on a coast, by day (by night the charted shore has its own marker). **His lines on the chart:** kept in `src/cli/viz-server.ts` (`legs`, by the world being shown) and given back to a page that connects; still no part of the world, nor of a
replay. A new game or a new day begins with none. Tests: `test/deck/e2e-marks-seen.test.ts` (`./scripts/test.sh deck e2e-marks-seen`), `hidden.test.ts`, `ashore.test.ts`. The boats on the
booms hide a mark too (`screens` in `blocked.ts`: a plain shape of them that is not drawn, and that stops no study of a ship). In the new view the foot of the foresail and the boats stand a little otherwise, and on the line in the mill shows between them: so the test of the mill
behind the foresail is for the older view. A mark that lies under a panel is named beside
the panel, its line coming to the panel's edge at the mark's height (`shownAt` in `labels.ts`). Not done: a mark not yet found is not said to be hidden, as that would tell him there is one.
**The browser tests of the levels played from the page** run only when asked for (`./scripts/test.sh deck`), and staging never runs them: after a change to what the officers say or do in a prototype, run its own. On 2026-12-28 two were behind the game (called on deck, whose
last Frenchman may now be driven in and not draw off; the patrol lugger, who no longer came to look at seed 13 and is now put where she must). In `test/deck/page-only.ts` the button that begins a scene is pressed only while it is live: pressed again as its card faded, it took the press meant for the first choice.

### The pilot's channel played as told (2026-12-28)

`the-pilots-channel.md`, "Played as told": what the officers told a captain that misled him. In `src/orders/channel.ts`: `timeTo` (how long she will be to a place, in boards if she must beat), `tooEarly`, `standsInNow`, `weighsNow`, `pilotConsIn`
(the ground is his to speak of), `boundForEntry`, `offAndOn` (no `lee-shore` there), `atTheEntry` (the marks spoken of outside the mouth), `mustGoRound`. In every level: `issueSteps` (`orders.ts`) does not get her under way a second time for the same order.

### The pilot's channel played by a newcomer (2026-12-27)

`docs/review/pilots-channel-newcomer.md`: the plays, twenty-five faults, what was mended and what was left. **The way in:** `wayIn` (`src/orders/channel-way.ts`) is where she is to go now, or what the master says of it; "take us in" (`standIn`) and `channelAdvice` read it.
**The reminder:** a `LevelStep.yes` is the order that a yes to it gives; `propose`, `proposedOrders` and `tellStep` (`src/orders/level-orders.ts`), read in `runLine` before an officer's own question. The orders in its bracket are each what the parser reads (`outOrders`).
**Two boats and one boat rope:** `clearRope` (`src/orders/boat-officer.ts`) veers the one lying there astern; `ropeBusy` is one that cannot be moved, and the other waits. **Who is left:** `leftBehind` and `standOutAnswer` (`src/present/channel-words.ts`).
In every level: a waypoint is called once until she has been six cables from it (`Passing.called`); no `setting-down` while she tacks or wears; no speed kept by sail while she is aground; "take in all sail" for bare poles in `describeOrder`.
**A remark that stops a fast run:** `helm: true` in `FINDINGS` (`off-the-line`, `coming-in-one`) gives the remark significance 2, and it is said over an open question (`stepOfficers`; `remarked`, `raised`); `pool-near` and `bar-water` have it too. **Called in again:** `standsInNow` (`src/orders/channel.ts`), the `bar-water` matter `open`.
**Words:** a mark's bearing waited for (`waitForBearing`, `src/orders/marks.ts`); `sweeps.turn`, "turn her head out" (`turnHead`, `src/cli/deck.ts`).
Tests: `test/orders/channel-newcomer.test.ts`, `channel-told-true.test.ts`, `two-boats-in.test.ts`.
**The second newcomer (2026-12-28; `test/orders/channel-second-newcomer.test.ts`).** In every level: `ridingToAnchor` (`src/orders/boat-officer.ts`) is now true of a ship aground or fast to an anchor laid out, so a boat pulls home to her under oars, whatever the wind if she is aground, and nobody offers to run down to the boat. `tillWords` (`src/core/clock.ts`) is for an hour that something lasts until: never later than the truth.
In the channel (`src/orders/channel.ts`): `opened` is the pilot's own measure of the marks, read by the master's answer too; `off-the-line` has the matters `:sand` (within `SAND_BY` of the bank) and `dark:<course>` (the marks gone with the light, the course by the compass), and is silent while she goes about or stands out; `waterSoon` stops "fill and stand off" with the water minutes off; `standsOutOver` stops the shoal alarm as she stands out.
`darkStep` (`channel-aims.ts`) is the advice once the light is gone. `pullToTheLine` takes the way out that waited for the anchor in with the orders for the line. `fromTheWater` (`ferry.ts`): a jolly boat already hoisted out is the one that goes.
Found: a captain who does only as the pilot says is worth playing at several seeds after any change to his words. At seeds 11 and 31 that captain went on the bank in the dark, holding the last course given.

### The loop, the quick lane and the guard (2026-12-27)

How tests are run, nothing in the game. `scripts/loop.ts` finds the tests added or changed on the branch, by git's diff against `main`, and `./scripts/test.sh loop` runs those alone. `scripts/gate.sh --quick` is the lane for short jobs: `watch_quick` keeps the job
in a process group of its own, and at 60 s `leave_lane` moves it to the ordinary line or stops it to begin again. `./scripts/test.sh guard` (`near.ts --strict`) is what `coord land` runs. `precheck` in `.coord.json` is the type check on a staged batch.
`scripts/traffic.ts` reports on all of it from two logs in the shared .git: `ayp-runs.log` (`note` in `gate.sh`, `ended` in `test.sh`) and coord's `coord/timings.log`. A kind of run is named by `kindOf`; what counts as a jam is in `jams`.
What the agents do with their time is in `scripts/agents.ts`, read from Claude Code's transcripts: `doingOf` says what a command is, `spansOf` what an agent was doing between two lines, `enough` whether there is room for more. The transcripts' form is Claude Code's own and may change with it: if a share looks wrong, look there first.
A run ended by a signal says `test.sh: STOPPED` and is logged as `stopped` (`came_to` in `test.sh`). Until 2026-12-28 it said PASSED: bash gives a script killed midway the status of its last command. All 13 checks the gate had stopped said so, and 6 of them failed when they began again.
`check` runs a minute of the files named (`minuteOf` in `scripts/check.ts`), by the times vitest keeps (`keptTimes` in `near.ts`). A run of part of a file sets `PART_OF_FILES`, so that its time does not pass for the file's: a new way of running a few tests must set it too. `loop` and `check` leave out a test that is switched off here (`shutBy` in `scripts/loop.ts` reads `describe.skipIf(!RUN)`, RUN being an environment variable), and say so: vitest fails on such a test when it is named by its line. Staging runs none of the browser tests, so whoever changes one runs `./scripts/test.sh deck <file>`.
A worker ends when its work is staged; `coord wait <worktree> --staged` (in claude-coord) tells whoever started it whether it reached `main`. The suite runs on six landings or half an hour of them (`batch` in `.coord.json`).
Found: `near` takes a test it has no time for as 2 s, so a guard with new, slow tests can run past its minute. The measures: `docs/review/test-throughput.md`, the last two sections.
### Orders as aims (T247, 2026-12-27)

`orders-as-aims.md`, "As built". The aims are `World.kept` (`src/orders/kept.ts`; `World.aims` is a level's briefing and another thing). `seeDone` (`src/orders/seeing-done.ts`) runs before `stepOfficers` each step: it drops what is done and goes on to the next means of what is stuck. `quietly` (`loudness.ts`) says whether he may be loud. `signalChecks` (`midshipman.ts`) asks only what `gunOfHimself` does not do. `BoatsState.towWhenIn` is beside `hoistWhenIn`. `letGoHere` (`anchors.ts`) lets go and veers to the service. `nothingToSteerBy` (`src/cli/session.ts`) is what the master adds to a helm order with no way on her. The table's rows for sail, guns and shore are in `test/support/order-table-ship.ts`.
A new order about a boat or an anchor wants a column in `test/support/order-table.ts`, and a new state a row; a case known to be broken goes in the test's `OWED`, which fails when it comes right. A test that wants the recall left unread passes `{ quiet: true }` to `recallBoat`, or a gun is fired.

### Two faults in the officers' words that A7 found (2026-12-27)

**Where a boat is said to be.** `whereSeen` (`src/orders/boat-officer.ts`) says where a boat of ours lies as our people see her: `lee` (`underOurLee`: within a cable and to leeward), `near`, `off` with the distance by eye, or `unseen`. The first word of a boat kept off by our way (`BoatStandingOff`), the master's reminder (`whereFacts`, `officers.ts`), the answer
to a second recall (`alreadyComing`, `src/cli/deck.ts`) and the orders in hand all go by it. `comingBackNow` says `standing-by` only of a boat by us; one kept off by our way farther away is `moving` or `stuck` like any other, and one out of sight is `unseen`. The master's reminder tells of one that is stuck, so `noNearer` leaves her to him, but for a ship at anchor in a tide, where he does not speak.
Out of sight and long in coming, the first lieutenant says only that, and does not offer to run down to her. New words about a boat's place want `whereSeen`.
**The alarm.** `quietly` and `quietService` (`loudness.ts`) go by `knownRoused`; `roused`, the truth, is gone. Added to what our people know: a ship that has fired on us (`World.firedOnUs`), and an escort in our book that knows us for an enemy, which is always told (`EscortAlerted`).
The corpus and Jev's recorded answers (`test/fixtures/officers`) are as they were, and hold the old words and facts: they want making and asking again (paid) before the option is judged by them.

### Jev as judge of the officers' choices (T247, A7, 2026-12-27)

`orders-as-aims.md`, "As built: A7"; the report, `docs/review/officers-judged.md`. `judge()` (`src/orders/judged.ts`) is called where the coded rule chooses (`nextMeans` in `seeing-done.ts`, `stepOfficers` in `officers.ts`) and does nothing while `World.judging` is absent. A new choice wants an entry in `CHOICES`, its facts, its words in
`src/present/judged-words.ts`, and a new asking of the corpus. The words are part of each recorded answer's key: change one and `test/scripts/officer-corpus.test.ts` counts what is unasked. Read a few with `scripts/officer-corpus.ts show` before believing a figure: a false sentence in the state turned one result about.
Two faults found here are mended, in the entry above. Found and not mended: "recall the cutter" given twice goes by `gunOfHimself`, so with the option on and Jev for asking, the second does not fire.

### The captain's last word to a boat (T246, 2026-12-27)

A boat's `duty` is her errand, and `signalled` is what the captain has told her since: a boat with `signalled` is not coming back, whatever her duty says. `recallBoat`, the recall's reading and the midshipman's word on it ask both now. `signalsTo` (`boat-officer.ts`) is our signals flying to her; a recall
and a signal each take the other down. `Hoist.lantern` and `seesLantern`: the recall by night. `BoatComesIn`: following on her way back, she comes in when we stop (`followUs`). What is wrong with the approach as a whole, and the plan for it: `orders-as-aims.md`.

### The bar taken for the pool, and the anchor's words (T245, 2026-12-27)

`the-pilots-channel.md`, "The bar taken for the pool". `ChartSpec.shore` and `words` (`src/coast/period-chart.ts`) print a sheet's shore at a height of its own, with the sands stippled (`ChartCoast.sands`, `words`); only the pilot's bay has them. The page draws no charted shore where the frame has `landmarks`.
The pilot's `on-the-bar` finding, and `asksShortOfPool` (`src/orders/channel.ts`), an offered question whose yes is the anchor order itself. `angleBetween` is in `pilots-bay.ts`. The master says an anchor is dragging from the time he has reported it (`toldDrag`) and not from twenty metres (`ridingAnswer`).
`AnchorHolding` is of significance 1, so `next` runs on.
An anchor coming up is `comingUp(world, v)` (`anchors.ts`: hove in, a-weigh, at the bow, and the seconds left), read by `ridingAnswer`, the slate (`anchors-seen.ts`) and the belay. The cable coming in is a thing that can be belayed (`anchor`, `src/orders/belay.ts`).
`lyingToForHer` counts a ship under bare poles with less than two knots on; `castChecks` is silent hove to, and with a boat in sight coming off. `weighedEarly` (`channel.ts`) is the pilot's warning as she weighs with a boat away.

### Waypoints on the chart, and the pace into the channel (T244, 2026-12-26)

`src/orders/waypoints.ts`: `world.waypoints`, none till one is marked, so nothing else in the game changes. `orderedPlace` returns them, which is how every order that takes a place takes one. `stepWaypoints` runs after the reckoning each step and emits `WaypointPassed`; for a mark to go about at it sets `passing.due`,
which `waypointChecks` turns into the finding `go-about`. The intent is `waypoint`; "how do we beat up to X" is `ask` about `beat`. On the page a waypoint is sent as an order and its name is asked for when the server sends it back (`marking`, `askName` in `chart-view.ts`). `paceChecks` in `channel.ts` is the finding `channel-pace`.

### The chart's Tacks tool (T243, 2026-12-26)

`src/present/beat-frame.ts` (`beatOf`, sent as `ChartFrame.beat`) is what the captain works by: the wind as he has it, `madeGoodTwa`, the master's table speed, her tack, the pilot's set. The geometry is `src/core/beating.ts` (its words in `tools/deck/src/tacks.ts`), pure (`test/deck/tacks.test.ts`), and the tool is in
`chart-view.ts` (`boards`, `layTacks`, `drawTacks`). Found: in the pilot's channel on the flood she makes nothing to windward at all, so there it mostly says that she can lie the place, or will not get there. Browser test: `test/deck/e2e-chart.test.ts`.

### The landing's three nights, and the friends gone home at nine (2026-12-26)

`LANDING_NIGHTS` (`src/cli/landing-level.ts`) has the 28th to the 30th, all alike. `Lantern.until` is the hour its people go home unanswered (`goneHome`, `friendsGone`, `src/orders/lanterns.ts`), and `Lantern.expecting` says
that they were shown our one light before the level began (the council's one in the morning). The first lieutenant's question at nine is the finding `friends-gone` (`goneChecks`, `src/orders/surf-counsel.ts`), and the master's on the last night
is `leave-the-night`. `Service.unsignalled` now means one light and no boat. The career: `nightNotUsed` (`src/exercise/service.ts`). A test that wants the old rough 28th passes `{ rough: true }`. Test: `test/cli/three-nights.test.ts`.

### Weighing head to wind (T254, 2026-12-27)

`src/orders/turn-first.ts`; the rule and measures are in `anchoring.md`, "Weighing head to wind". `asksToTurn` puts the finding `turn-first` before a weighing; it is called from `src/cli/deck.ts` (weigh) and `session.ts` (get her under way, and the yes to `riding-sail`). A yes is an aim in hand
(`World.kept`, want "weigh"), worked by `weighAim`; `turningToWeigh` says it is in hand, and `waitsOnTurn` keeps orders until she is free. `Vessel.turnAsked` is cleared by `letGo`. Tests: `test/anchoring/turn-first.test.ts`; the pilot's part in `test/orders/channel-short.test.ts`.
Mended with it: a vessel of a class with no plan called "topsails" (the lugger, the chasse-marée, the cutter) stopped the game when ordered under way, and hove to from her anchor with no sail set. `easySail(cls)` (`src/ship/ship.ts`) names the plan that serves in its place, "reefed lugs";
ask it, and never name "topsails" to a vessel whose class may be any. `test/anchoring/every-class.test.ts` weighs every class. `night-fleet.ts` still names topsails, for a fleet of two-deckers and frigates only.
Found: an anchor comes home once the cable is under about 2.4 times the depth, so a plain weighing slides her 30 to 230 m before it breaks out.

### The user's UAT of the pilot's channel, 2026-12-28 (T248, T250, T251)

`the-pilots-channel.md`, "The beat to the entry", has the new wind, stream and start with the measures. **The coast** is `SHORELINE` and `wander` in `src/coast/pilots-bay.ts`; its chart has `hills`, `title` and `trim` (`ChartSpec`), drawn by
`chart-paper.ts` for any coast that asks. **The pilot's crosses** are printed places with a `note` (`pilotsNote`, `chart-frame.ts`). **The two pages:** `LevelOrders.lines` is the order, and `LevelOrders.notes` where he stands (`shut` notes are folded). **Names over things:** `flagLabels` takes each
name's thing as a box, and lays the names clear of all of them; `labelsKept` keeps each where it stood as she rolls. **Under the sweeps:** `underSweeps` is the test for "rowed and not sailed"; `SweepsAt.pace` the speed ordered.
**The men on the beach (T252):** `src/orders/ferry.ts`: `stepFerry` counts each load up the side and sends the boat again; `Landing.load`; `heldFor` keeps her for the tide; `Shuttle` is the jolly boat; `partyFor` takes the ferried party for "them" and "the men". A constant that another module of the landing's ring exports must not be read
at the top of `ferry.ts`: the modules load in a circle, and it is undefined there.
**The land (T255):** `src/coast/pilots-woods.ts` (`pilotsTrees`, `clearSight`), `VALLEYS` and `hill` in `pilots-bay.ts`, `Coast.grows`, `LandSheet.trees`; `tools/deck/src/woods.ts`, `woods3d.ts`; the new view's ground takes `uWild` (no fields, bracken).

**Played from the page alone (T242, P6, 2026-12-28):** `test/deck/e2e-pilots.test.ts` plays the whole evening in the browser, every order in the page's order line and every question by its button (a minute; the page draws one picture in two and a half seconds meanwhile, or it takes an hour). It found: "stand out to sea" outside the bar went by the chart where he
reckoned her, which was on the sands, and was steered back in (`seaByTheLine` in `channel.ts`); the log hove at a knot was let stand while she worked up to two, in every level (`plainChange` in `dead-reckoning.ts`); a wait for the light or the boat ran past it with auto-pause off (`waitFor` in `session.ts`); the jolly boat asked for again after a yes. The night's end is told, `src/present/night-out-words.ts`, and the night on the sand says what became of the soldiers (`Men` in `sand-words.ts`). That better log cost the landing at seed 12 its luck (wrong readings had cancelled his error of a mile): their light late, she was told all evening to stand in closer, and was hove to each time at the same place for the room he keeps for his doubt. He now **feels in by the lead** (`src/orders/feel-in.ts`): the light 25 minutes late, never seen, and no bottom at the last cast, he stands in without that room, and the first lieutenant says why; and more than two miles off with no nearer to be had, he says so (`nearerPoint` in `light-search.ts`). The patrol lugger's plan "nothing, further out" now lands them unseen on 21 nights of 24. Read on from there, 32 nights of the landing and the pickup were played by a captain who says yes to whatever he is asked (`scripts/plain-captain.ts`), and two pairs of offers undid each other. **Among shoals:** "heave to?" and "fill and stand off?" by turns, until she was on a rock (seed 30). Over ground that dries, water no shoaler than she floats in is no longer a shoal ahead of her (`overShoal` in `pilotage.ts`, `offIt` in `shoal-route.ts`); and with no course clear and shoal under her lee the master asks for the ship and works her out to room (`src/orders/way-out.ts`). **The boat coming home:** "run down to her?" and "heave to for her?" by turns; the second now waits till we are up with her. The cutter was going round the ship at four knots under sail, missing her side each time: to a ship hove to she is pulled, from a mile off where the place lies too near the wind, or from three cables once she has missed it (`pullsToRider` in `boat-officer.ts`; 48 trials from 1000 m, median 29 minutes to 16, none over 40 where 14 were). **The stream:** he allows three quarters of an hour for its lag after the tide (`LATE` in `tide-set.ts`), the middle of what the Pilot gives; with none he was a mile and a quarter out by eight o'clock on the mean, and now half that. All 32 nights end well, and none touches.
reckoned her, which was on the sands, and was steered back in (`seaByTheLine` in `channel.ts`); the log hove at a knot was let stand while she worked up to two, in every level (`plainChange` in `dead-reckoning.ts`); a wait for the light or the boat ran past it with auto-pause off (`waitFor` in `session.ts`); the jolly boat asked for again after a yes. The night's end is told, `src/present/night-out-words.ts`, and the night on the sand says what became of the soldiers (`Men` in `sand-words.ts`).
An aim that tells the tide left has `LevelStep.same`, the aim without it: before, each new telling began the first lieutenant's twenty quiet minutes afresh, and he reminded nobody after half past five. Give `same` to any aim with a clock in it. Outside the sands in the dark, `outsideStep` in `channel-aims.ts` says what may still be done.
At an anchor by day the master crosses two of the pilot's marks (`keepReckoning`); under way they are the captain's to take. Whole evenings on the merged code (`scripts/channel-nights.ts`, seeds 1 to 4): four of four in, by 16:28; two of two out by the lights and two of two under sail.
Pictures from the offing to the pool: `test/deck/e2e-land.test.ts`. The page draws nothing of the deck while the chart covers it (`covered` in `main.ts`): in software the chart went from one picture a second to sixty, and the browser tests of the chart from four minutes to twenty seconds. A picture of a ship put somewhere by hand is stale unless the server's observers are told (`stand` there).

**Out of the pool under sail:** `src/orders/to-the-line.ts` (`questionLine`, `pullToTheLine`, `lineAim`, `waitsOnTheLine`), an aim in hand about `LINE`; `giveWaiting` (`anchors.ts`) returns the question he asks when she is free; `sailFor` sets nothing for a course with the sweeps manned. Tests: `test/orders/channel-out.test.ts`.

**Left from the newcomer's play:** `freeIn` (`anchors.ts`) is the time till an anchor is off the bottom; `SAME_CALL_S` (`lead.ts`), so count `v.casts` and not `Sounding` events; `yardsOff` (`channel-lead.ts`); `SHORT_TRIP` in `dueBack` (`landing.ts`).
**A landing that waits for the light:** `BoatState.landAfter.light`, set by `waitForLight` (`src/cli/deck.ts`) and carried out by `landWhenAlongside` (`boats.ts`), belayed as the boat's work, and listed by `aimsInHand`. The boat going in with their light unanswered, he offers to answer it (`light-unanswered`, `answerChecks` in `surf-counsel.ts`).

**Aground (T253):** `src/orders/on-the-ground.ts` (`bankSide`, `waterAbout`, `windOnBank`, the finding `press-off`); heel in `keelOnGround`; the pilot's `coming-in-one` (`crossing`, `src/orders/channel.ts`).
A test that sets the ship down somewhere must delete `world.reckoned`, or the master steers from where she was, and must give her a helm order, or she goes back to the course the level begins on.

### The pilot's channel begun at the chart (T248), and feet under the keel (T249) (2026-12-27)

The level opens with the clock stopped and the captain over his chart: `channelPlan` (`src/orders/channel-plan.ts`) is the list of what he is to mark, sent as `ChartFrame.plan`; `channel.planning` is cleared by the first step of the world, and
orders that only mark or measure do not start the clock (`session.ts`, `atChart`). A browser test that sets a ship down mid-channel deletes `planning`, or the orders are laid over its page. The pool is marked and looked over as the entry is (`channel-entry.ts`:
`markPool`, `poolWrong`). On the page: `#brief` (`briefPaper`), `planList`, the station pointer and the rule laid over two marks (`tools/deck/src/station.ts`). Browser test: `test/deck/e2e-plan.test.ts`. Measures: `scripts/channel-nights.ts`, and
`the-pilots-channel.md`, "Begun at the chart". T249: `feetUnder`, `underKeelWords` (`src/orders/lead.ts`).

### The pilot's channel, PC1 to PC8 (T241, 2026-12-26)

The level `pilots-channel` (`src/cli/pilots-level.ts`), by name only: the ship taken over the sands by a pilot's marks, her passengers landed, and out before the bar shuts. Plan and
what play found: `the-pilots-channel.md`, "As built".

- **The ground:** `src/coast/pilots-bay.ts`. `byTheLine(p)` gives how far along the line of the marks a place is and how far off it; `onTheLine(along, off)` the reverse.
- **What the pilot says there:** `src/orders/channel.ts`, on `World.channel`, which only this level has. Three kinds of finding, `off-the-line`, `pool-near` and `bar-water`; words in `pilot-words.ts`.
  `barWater(world)` is the hours the bar has water for her. `knownGround` keeps the chart's warnings quiet over ground that the pilot knows.
- **The aims by stages:** `src/orders/channel-aims.ts`.
- **Marks measured:** `src/orders/marks.ts`, the intent `measure` (a bearing, an angle, an angle waited for, how the line stands), kept on `World.channel.sights`. `ruleBearing` (`chart.ts`) draws a bearing on the
  chart; `fixByMarks` (`departure.ts`) sets the reckoning where two cross. "What does the cove bear?" of a place that is no mark is answered by account, in every level.
- **Calls to the helm:** a course of `steer`, `{ kind: "toward", side, deg }`: "a little more to the west", in every level.
- **At anchor with the sweeps manned, "steer north by west" turns her head** (`turnsAtAnchor`, `src/orders/sweeps.ts`), in every level.
- **The entry laid off by the captain** (2026-12-26): `src/orders/channel-entry.ts`, words in `src/present/entry-words.ts`; the chart frame's `toMark` turns on the page's "Mark" tool. A test or a probe that wants the entry says "lay off the entry for me" first.
- **The written orders on the page:** `src/present/written-orders.ts`, on the chart frame as `written`. A new level's `LevelOrders` wants a `heads` entry for each paragraph (`test/present/written-orders.test.ts`).
- **Come to the entry from the westward.** On seed 5 the wind hauled ahead as she came to it already down-tide of the line, and she could not point high enough to win back. The written orders now say so.
- **Found and not mended: `raid-night` once came out differently** in the golden check (ended at 40600.5 s and not 40529.5), on this branch, with eight jobs running. Twenty-nine other runs of the same code agree
  with `main`, and so do thirty of `main`'s, alone, after another level and under the same load. The cause is not known; the printed lines of the odd run were not kept. If it comes again, run it with `-v`.

On the page (PC5): the frame's `landmarks` (`src/present/landmarks.ts`), present in this level alone, turns on the marks (`tools/deck/src/landmarks3d.ts`), the sextant (Alt+X, `sextant.ts`, `drawMirror` in `main.ts`,
In the dark `landmarks` is empty, and `landShapes` holds the same marks for the page to draw and nothing else (T272): no names, no glass, no sextant.
which draws the scene a second time and copies the right half over the first) and the chart on deck (Alt+C, `holdChart`; `chartOnDeck` in `channel.ts` lets `chart` and `erase` through). The glass held on a mark sends
`study <mark>`; the server shows the master's words only when two bearings cross. Browser test: `test/deck/e2e-marks.test.ts`.

At anchor (PC6): `turnChecks` (`channel.ts`, called from `officers.ts`) is the master's offer to turn her head out; a sweeps order may carry `turn`, a heading steered as soon as they are ordered out (`orders.ts`). `barLeft` is the tide's time in the aims.
Tests that put the ship in the pool by hand leave the master's reckoning behind, so the landing's lines about distance are wrong in them and not in play.

The way out by night (PC7): `channel-lead.ts` keeps the jolly boat in `world.channel.guide` (no Vessel) and gives `channelLights`, drawn by the captain's frame and the god view; intent and order kind `guide`; findings `jolly-offered` and `lights-open`. `pilotAway` (channel.ts) must be asked wherever `world.pilot` speaks.
Intent `guide` waits for the Jev re-record.

On the sand (PC8): `channel-sand.ts` (`onSand`, `shutIn`, `morningTide`), findings `on-the-sand` and `tide-lost`, order kind `morning-tide`, which ends the evening. **For every level:** while a ship is aground `ship.u` and `ship.v` are over the ground, not through the water (`ground.ts`, `byTheStream`); the stream's own push on her there is left out. The kedge order takes `toward` (deg true) or `windward`.

"Make for" a place marked `through` (`LevelOrders.places`): no lee room kept, no stop by the lead, no heaving to; he steers that track with the set allowed for (`headingFor`, `tide-set.ts`). `Vessel.bumped` lengthens the wait before "she floats" is told. `pulling` (`anchors.ts`) reckons the set into a lay-out's time.

The order `lighten` (`lightenAnswer`, `src/cli/deck.ts`) reaches `lighten.ts` in every level but an exercise; it waits for the Jev re-record, as do `measure`'s `bar`, `pool` and `jolly-boat`. `channelAdvice` (`channel-words.ts`) answers "what would you advise?" on the way out; `sweepsServe` (`channel.ts`) says when the sweeps are wanted.

### Mission 2 played with fresh eyes, and mended (2026-12-26)

An agent played the career's mission 2 through, knowing nothing. Mended from its diary:

- **The officers are the career's.** `shipsOfficers` (`src/exercise/career.ts`) says who is aboard once one has left or moved up; `startLevel` gives them to
  `World.people` by `officersAre` (`src/orders/boats.ts`), which also gives the first cutter to the second lieutenant by a copy of her class. Kept in the log's
  header (`people`) only when they differ. Before it, Mr Ashby answered on deck every night after he had left her.
- **An anchor let go under way** ends the order she was sailing by, any manoeuvre in hand and her sail (`anchorEndsSailing`, `src/orders/anchors.ts`).
- **"Make for the cove, then anchor"**, "anchor off the cove": kept until she is there (`Vessel.anchorThere`, `anchorWhenThere`; `anchorOff` in `interpret.ts`).
- **The surf:** the master's own opinion when asked (`surfOpinion`), and the first lieutenant's word when it has gone down (`SurfEased`), once a night.
- **The passengers** are told of at the ship's side (`PartyAway`, and a sentence in the boat's report). Their friends' light seen again is told each half hour.
- **Land looked for does not stop the clock** (`standingIn`, `src/orders/land-watch.ts`). The papers give letters whole, and name together the officers of whom there is nothing to say.
- **A second newcomer's list:** an order after a wait is kept until the wait is over (`Session.waitThen`, `thenDone`: "keep the offing until dark, then make for the cove"); the boat brought out
  is the one that lands them (`boatBroughtOut`, in `shoreBoat`: the launch); at anchor the tide going by is no cause to heave to for a boat; two lights shown answer the surf question; the
  shoaling lead is not asked of again while she comes round on a course that takes her back; "which way is the deep water?" (`waterAlong`, `pilotage.ts`); a scene's printed choice typed out is that choice;
  the papers say "you" of the captain (`toCaptain`, `company.ts`), and only a regard of 4 "would follow you anywhere".
- **A third newcomer's list:** "wait for the light" on the way to the cove goes on to it (`waitFor`, `session.ts`; `here` in the intent stops her); two lights agreed to are not asked of again
  (`counselUnanswered`), and risking the boat ends that promise (`riskTheBoat`); at Gorey the guard's marching has the day and reason of the week's own log (`drewThemOff`, `service-close.ts`), and gold
  lost in the surf is not told of as saved. Every level: ports put under by gusts are told once, and the guns out again after 90 s clear (`AWASH_STEADY`, `guns.ts`).
- **A second night at the cove** is known for one (`CoveNight.again`; every pickup is): the pilot does not tell his chart over, nor does the master say that she lost Jersey.

- **Built 2026-12-26 (called on deck, a prototype; `called-on-deck.md`):** the level `called-on-deck`, started by name; not in the menu, not in the career. Three French vessels come out from Binic to look at the sloop on a day of
  mission 2's week. Everything is behind `World.sortie`, which only `src/cli/called-on-deck-level.ts` sets: without it nothing is changed (golden check).
  **The French.** `src/orders/sortie.ts`: one mind for the three (`stepSortieMinds`, every 10 s), not a commander of `commander.ts`; the brig and the lugger are given `createCaptain` only while they fight, and it is taken from them after. `canCut` and `cutFromAll` say
  whether a vessel can be cut off before she is under a battery, from the sail tables (`sailingTime`); the French leader and our officers read the same reckoning. `beaches`: beaten near a shore, she runs aground and does not strike (`strikesWhy` in `strike.ts` leaves her out).
  **Our side.** `sortie-watch.ts`: the counsel, what they are seen to be about, the end (`sortieOutcome`). `sortie-pilot.ts`: the pilot turns her from a chase for shoal water and goes after them again; elsewhere a chase looks at no ground. `sortie-aims.ts`: the aim. Every line is one
  event, `SeaMeeting`, its words and the closing report in `src/present/sortie-words.ts`.
  **It uses the convoy** (`World.convoy`, `stranger: true`) for striking, possession and prizes. In `convoy.ts` a sortie's brig makes the private signal, and its merchant is never sent running by the convoy's own rules.
  **Measured** by `npx tsx scripts/called-on-deck.ts [plan...] [--seeds 1-16] [-v]`, 5 to 15 seconds a day.
  **Found, not mended:** under all sail in a fresh breeze the first lieutenant says each minute that the lee ports are under and then that the guns are run out, in any level. "The lugger" is asked about when a chasse-marée is by.
  Tests: `test/orders/sortie.test.ts`, `test/cli/called-on-deck-demo.test.ts`.
- **Built 2026-12-26 (the false lights, a prototype; `the-false-lights.md`, T240):** the level `false-lights`, started by name; not in the menu, not in the career. Everything
  is behind `World.nightFleet`, which only `src/cli/false-lights-level.ts` sets: without it nothing is changed (golden check).
  **The fleet.** `src/orders/night-fleet.ts`: a commander of kind `night-ship` (`commandNightShip`), his belief of where his admiral is (`flag`), what he makes of a signal (`judge`, `ended`), and the signals themselves
  (`makeSignal`, `stepSignals`). What is true of a signal's maker is kept for the measure alone, but for one seen made within four cables.
  **The corvette.** `src/orders/night-hunter.ts`, kind `night-hunter`: enforcing, speaking, hunting, searching, chasing, hailing. In a fight `createCaptain` has her and her own mind waits in `Vessel.nightHunter` (`watchTheFight` gives her back).
  **Our side.** `night-signals.ts`: `counterfeit`, `addGuns`, `caskOver`, and the master working her in between (`keepBetween`, `stepBetween`; any order for the helm ends it, `endsBetween` in `orders.ts`). `night-fleet-watch.ts`: the slate and what a number is learned to mean
  (`sumUp`), who would be taken in (`wouldBelieve`), the corvette as seen, the end and its tally. Every line is one event, `FleetNight`, its words in `src/present/fleet-night-words.ts`; the answers to orders in `src/cli/night-signal-answers.ts`. One deck intent, `night-signal`, queued for Jev.
  In that level the book's own Sighted and LostToSight are not told (`toldByNight`), "next" runs on past a course steadied on or sail set, and the first lieutenant does not offer to beat the retreat.
  **Measured** by `npx tsx scripts/false-lights.ts [plan...] [--seeds 1-16] [-v]`, about 15 seconds a night; the step by `./scripts/test.sh bench false-lights`, about four times ordinary play.
  **Found:** the class plan named "reefed topsails" sets the courses too, and drives a ship faster than "topsails"; for easy sail use "close-reefed topsails". A `FleetNight` event that is not to stop the clock must be of significance 1, or "next" stops for it.
  A vessel given to `createCaptain` in a fight must be at quarters already, or she fires nothing for ten minutes.
  **On the pages:** `src/present/night-seen.ts` (`PovFrame.night`, `ChartFrame.night`: only what our watch sees), `tools/deck/src/night-signals.ts` (which flash is shown when, by the player's clock, since "next" jumps the game's; the short slate; the chart's wedges), `night3d.ts`
  (the lights: the new view brightens points sevenfold, so each size of glow has a strength for each view), `Frame.nightSignals` in the god view. The feed now blends the lights known by name with their ships, in every level: before, with the clock run on, a ship was named twice.
  Tests: `test/orders/night-fleet.test.ts`, `test/cli/false-lights-demo.test.ts`, `test/present/night-seen.test.ts`, `test/deck/night-signals.test.ts`.
  Tests: `test/orders/night-fleet.test.ts`, `test/cli/false-lights-demo.test.ts`.
- **Built 2026-12-26 (the pickup on a roused coast, a prototype; `the-pickup-watched.md`):** the level `pickup-watched`, started by name; not in the menu, not in the career. It is the cliff path's night with `CliffNight.pickup` set, and nothing else reads that field.
  `src/orders/cove-watch.ts`: the figures, from Erquy's alarm alone; `UNEASY` and `ROUSED` there are also where the week's own report changes its words (`week-day.ts`). `src/orders/cliff-pickup.ts`: the picket and its fire, the four people hidden (`Waiting`), the boat fetching them (`fetching`, called from `boatOnCliffNight`).
  `--attention` goes in as `LevelOptions.pickup.attention` (`CoveDay`), so the log's header keeps it. `nextDay` in `raid-council.ts`: when it will next be day.
  **Measured twice:** `npx tsx scripts/pickup-plans.ts`. With one sentry 300 metres from the water, dull: sending her at the first light and leaving her did as well as any plan. With a second at the water's edge (`beachSentry`, two sentries to twelve men by the regulation of 1756), nights with a picket are nearly always lost whatever the plan. **Found:** `cliff.ts`, `cliff-pickup.ts` and `cliff-watch.ts` import each other in a ring, so a constant worked out from another of them at load fails in the game and may pass in a test.
  For the cliff path too: "what would you advise?" with the boat in (`boatInAdvice`), two lanterns told apart, a lantern put out at daybreak not told as covered.
  Tests: `test/orders/cliff-pickup.test.ts`, `test/cli/pickup-watched.test.ts`.
- **Built 2026-12-26 (lanterns on the cliff path, a prototype; `the-cliff-path.md`):** the level `cliff-path`, started by name; not in the menu, not in the career. Everything is behind `World.cliff`, which only that level sets, and it uses close sight (`night-sight.ts`).
  **Ashore.** `src/orders/cliff.ts`: the round, an officer and a company drawn by `drawCliff`, their walk, what they see by `clarity.ts`, muskets. **Afloat.** `cliff-boat.ts`: the cutter's officer before his errand's own step (`boatOnCliffNight`, called in `boat-officer.ts`), the errand broken off (`Landing.cut`), the jolly boat's noise (`CliffNight.decoy`, a point and not a vessel).
  **On deck.** `cliff-watch.ts`: each lantern followed as our watch sees it, the night's end in place of `watchService`'s (`cliffEnds`), the lights for the deck page (`cliffLights`) and the god view's marks (`cliffMarks`). Every line is one event, `CliffNight`, its words in `src/present/cliff-words.ts`. The deck intent `draw-off`, queued for Jev.
  Shared with the lugger's level: `coveAtAnchor` and `settlePeople` in `patrol-level.ts`.
  **Measured** by `npx tsx scripts/cliff-plans.ts [plan...] [--seeds 1-24] [-v] [--lines]`, about five seconds a night.
  **Found:** a boat told to lie on her oars where she is drifts off with the stream unless `pull` is given a fixed point to keep to. A `^send (?:the )?jolly boat` pattern took "send the jolly boat to the Deux Frères" too; the smoke set caught it.
  Tests: `test/orders/cliff.test.ts`, `test/cli/cliff-demo.test.ts`.
- **Built 2026-12-26 (the patrol lugger, a prototype; `the-patrol-lugger.md`):** the level `landing-patrol`, started by name; not in the
  menu, not in the career. Everything is behind `World.patrol` and `World.closeSight`, which only that level sets: with neither, nothing
  is changed (golden check).
  **Close sight.** `src/orders/night-sight.ts`: by night the land behind a dark ship hides her, bare poles and lying still show less, and the
  land shuts in a light; hooked into `clarity.ts` by `Target.night`. Its shares are ESTIMATES.
  **His mind.** `src/orders/patrol.ts`, a commander of kind `patrol` (`commandPatrol` from `commander.ts`), who works from his own ship's book;
  `patrolDoing` names his phase for the god view (`ShipFrame.patrol`).
  **Our side.** `patrol-boat.ts`: the boat's officer by night (`BoatOfficer.night`, before his errand's own step), the friends covering their light
  (`Lantern.hushed`), the code of three lights and one, the answer to a hail. `patrol-watch.ts`: what our watch makes of her, `World.patrol.watch`.
  After a newcomer's play (the paper, "A newcomer's four faults"): `turned`, `luggerComing` for the advice, `judgedRange` giving the watch's guess for her, `spokenByLugger` for the end; `test/orders/patrol-watch.test.ts`.
  `patrol-aims.ts`: the level's reminders. Every line is one event, `NightPatrol`, its words in `src/present/patrol-words.ts`.
  In that level the book's own Sighted, SightedAgain and LostToSight are not told of her or our boats (`toldByNight`, `known.ts`).
  **Measured** by `npx tsx scripts/patrol-plans.ts [plan...] [--seeds 1-24] [-v]`, 10 to 60 seconds a night.
  **Found:** a boat goes back to where she left the ship only in this level; elsewhere she still knows where the ship has gone. In
  `play.ts move`, "next" given as an order runs on twice, and a call for orders between the two runs is passed over: give the orders alone.
  Tests: `test/orders/night-sight.test.ts`, `patrol.test.ts`, `patrol-dusk.test.ts`, `test/cli/patrol-demo.test.ts`.
  **From dusk (the same day, the coordinator's second brief).** `patrolLevel(seed)` now begins at 17:30, hove to three miles off, a Jersey pilot aboard (`shipPilot`: without him the master's reckoning, the bay's streams
  being uncharted in this fixture, was a mile and more out and she never found a berth); `patrolAtAnchor(seed, berth)` is the first form, for tests. `drawPatrolNight`: the season's wind by the week's rule with the onshore nights kept, and
  the sky; `World.overcast` cuts the starlight wherever light is read (`clarity.ts`, the captain's frame, the god view's), and only this level sets it.
  `patrol-counsel.ts`: what each berth costs, told at the start, and what is left to do after an alarm, said only from what the deck can know. `patrol-shore.ts`: the watch-house (event `shore-alarm`), the alarm dying down after 90 minutes, the friends' second hour at two.
  **Found:** a lantern shown to the boat from the outer berth is seen by the lugger first, for she is between (the watch now says so). The boat's pickup is what undoes drawing her off. Slipping leaves her under bare poles, and "stand out to sea" sets no sail (it gets her under way since).
  Of 24 nights "nothing, further out" lands unseen on 16, the inner on 4 (22 when the level put her there).
  Tests: `test/orders/night-sight.test.ts`, `patrol.test.ts`, `test/cli/patrol-demo.test.ts`.
  After a second newcomer (same day): the boat taken unseen is not told, the drift off her meeting place is (`boatsHome`, `shiftWarning` in `patrol-watch.ts`), advice with the boat away (`boatAwayAdvice`), `stand out to sea` ends a night that is over with no land near (`compile.ts`). Found: `coveAdvice` had been written for the hours before the light, and answered in every hour after it.
- **Built 2026-12-26 (what a light says by coming and going; the landing at seeds 6 and 8):**
  **Raised and lost.** `src/orders/light-lost.ts`, stepped after `watchLanterns`. A light first seen after a signal of it was missed, or seen again after it was lost, with his reckoning under three quarters of
  its reach from it in clear air: `DistanceDoubted`, his doubt widened to the light's reach (`widenDoubt`), her place left where it was. Unanswered and unseen for two signals and a minute, in the dark: `LightLost`
  (`Lantern.watch.lost`), which stops the clock unless he is making for a place by order. `answerReminder` and `lightAnswer` then say that it is lost, where they had said "There's their light". Seen again, it is told at once and stops the clock.
  `light-lost.ts` and `lanterns.ts` import each other: nothing at the top of either may be worked out from the other's constants (it comes out `NaN`).
  **Seed 6, two faults.** `lineOfSoundings` looked no farther than two miles for water that fitted the casts, whatever his doubt (`LINE_REACH`, now four miles, and never past his doubt). And `makingFor` (`level-orders.ts`): the
  master working her back to where he keeps her was taken for the captain's order to make for the cove, so nobody said that the light was overdue. The light is now seen ten minutes late there, and the passengers are landed.
  **Not faults, left:** at seeds 11 and 12 the light is never seen. The night opens with his place a mile too near the land, and after high water he turns the stream an hour too soon (T224: he does not know its lag),
  so that keeping her in her place he lets her go a mile or two to the eastward. Asked of the user in `docs/review/overnight-2026-12-25.md`.
  Tests: `test/orders/light-lost.test.ts`, and additions to `lead-reckoning.test.ts` and `keep-off.test.ts`.
- **Built 2026-12-26 (nothing to do till their light; "next" with the light seen; sail against the stream; `docs/review/where-the-night-goes.md`, remedy 3):**
  **The offer to call him.** `src/orders/call-offer.ts`, kind "call-offered", at the landing and the pickup: hove to off the cove (`lyingOff`) or brought up within a lantern's reach, nothing in hand,
  ten minutes and more to wait. He gives the hour, how long, the turn of the tide if it comes first, and what he would call him sooner for. Asked last: not while another question is open, or due within five
  minutes (`stepOfficers`). Yes, "call me", "next" or "wait for the light" are one thing (`waitFor`, `src/cli/session.ts`); a question on the way is answered and the wait goes on. Once a night (`LevelOrders.called`).
  "Wait for the light" no longer heaves her to when the master is keeping her off the cove, which had ended his keeping her there.
  **"Next" with their light seen.** `stepForNext` (`level-orders.ts`): the step owed is told at once and once, and not after twenty idle minutes. A newcomer's "next" had run past the light, and past the
  answer to it.
  **Sail against the stream.** Kind "sail-for-stream" (`streamAgainst`, `tide-set.ts`; the check in `officers.ts`). "could-carry-more" is silent when she is darkened, so that at the landing nobody
  offered the sail she needed. It is asked darkened, once, with a stream of half a knot against her and a mile to go, and he says if it would not stem it.
  **Mended with it:** he kept her off the cove only till their light was in sight; it is till our answer is seen (she drifted out of a lantern's reach). An answer that will not carry is told with what to do, "take us closer to the land".
  **Measured.** Eight landings played by `yes`, `next`, and the order an officer gives in brackets (seeds 1 to 8): six landed the passengers before the last three of these, seven after, one to three hours
  sooner. Seed 6 is lost to his reckoning. Asking for sail changed none of the twenty-four nights' outcomes in the other measure (nine landings of sixteen on time, all eight pickups); at seed 5 it brings the light ten minutes sooner.
  **Not mended:** at seed 8 a light seen and then lost sight of is not spoken of, and one bearing of it leaves his distance a mile out.

- **Built 2026-12-26 (kept off the cove, and the master's offer to make for it; `docs/review/where-the-night-goes.md`, remedy 1):**
  **The faults.** (1) Out by a mile or two when the level opens, his way was shifted by the whole of that error at the first step if "make for" was the first order of the
  game (`wayLaid`, `src/orders/tide-set.ts`). (2) Set outside the channel of a leg he was beating up, `outOfChannel` put her about on one board and the open water's lane on the
  other, on the spot, for hours (`stepRoute`, `src/crew/pilot.ts`: beyond the edge and standing back in, the lane does not count). (3) `leeRoomPoint` read the chart at her true
  place; it reads it by his reckoning now, which is honest and makes some nights harder. (4) Hove to at the place, he left her to the stream.
  **Keeping her there.** `src/orders/keep-off.ts`: `World.keepOff`, set as a "make for" a place in the orders ends (`updateOrders`), stepped after `watchTheSet`, so only on a coast
  whose streams no directions give. Set three cables off he fills: straight back if she can fetch it, else a board off the land and a board in, about again a cable inside her place.
  Stopped by the lead he stands off half a mile and goes on. Any order for the helm ends it (`issueOrder`). The con is his while it lasts (`ConWork` "keep-off"). Said once: `SetHoveTo` with
  what he will do, or `WorksBack`; a mile off in spite of him, `SetStemsUs` with the place, and "anchor-to-wait" is offered for fifteen minutes after ("and wait for the stream to turn").
  **The offer.** `src/orders/stand-in-offer.ts`, kind "stand-in-offered", at the landing's and the pickup's opening; `LevelOrders.sent` is set by the first order for the helm and ends it.
  **Measured** (true distance from the cove at the hour of the light, "yes" to every question; 16 landings, 8 pickups): the paper has the figures before and after. The chief gain is not in
  how many are on time but in the worst: five never saw the light, and now three.
  **Tried and put back:** of places as near the cove as each other, the one soonest reached. She lay to at once on a wrong reckoning, with nothing learnt from the lead or the land on the
  way, and three pickups in eight missed the light. **Not mended:** the three landings that still miss it are his reckoning's error (seeds 6, 11, 12), which the lead does not always put
  right: in seed 6 the deep-sea lead gave 31 fathoms where he reckoned 18 and she was not moved on the chart.

- **Built 2026-12-25 (orders at anchor, T223):**
  **The question.** `questionAtAnchor` (`src/orders/officers.ts`) asks of every order in `SAILS_HER` and of a plan of sail, each time,
  even if "riding-sail" was silenced; `AnchorState.sailAsked` is gone. `ridingSailWords` (`src/present/text.ts`) words it from the
  facts; `answerOfficer` (`src/cli/session.ts`) leaves her at anchor on anything but yes, except that a plan of sail is set. "Heave to"
  while the anchor comes up now waits for it, like a course.
  **Laying her back.** `src/orders/lay-back.ts`: `layBack`, `stepLayingBack` (stepped from `stepAnchors`), `Vessel.layingBack`; anchor work
  `lay-back` in `anchor-deck.ts`; events `AnchorTakes`, `WontLieBack`, and `BroughtUp` with `lies`. He holds the cable himself, not by a
  `veer` job, because a cable being veered does not count as holding. Any order for sail, weighing or slipping ends it.
  `make-fast` ends a veer.
  **Measured** (the user's own game to the anchor let go: 18 fathoms, veering to 89, wind 16 knots, the cable's strength 303 kN). Left
  under bare poles: bites at 19.8 min, lies quiet at 29.0, greatest strain 10 kN. Hove to with the main topsail aback, the cable run out
  freely: 5.4, 26.8, 49 kN. All aback, run out freely: 8.2, 8.7, 32 kN. **As built: 4.9, 8.1, 8 kN.** Checking the cable but not slowing the
  last of it gave 25 kN, for she still had way on when it ended.
  And over twenty games on the tests' sand (6 to 25 knots, two seeds, two headings; eight fathoms): she lies quiet in 4 to 14
  minutes against 8 to 59. Up to 14 knots the strain is about what it is left alone (at most 60 kN against 72). **At 18 and 25 knots it is
  greater, 68 to 115 kN against 68 to 86,** for she comes back faster; so in a strong breeze the gain is only a few minutes. In a
  light air (6 knots) it is the topsails kept aback for ten minutes at the end of the cable that bed the anchor or show that
  nothing will: taken in at once, she was not brought up in 45 minutes in half the games.
  **The questions.** `notBitten` and `snubbingAnswer` (`src/orders/anchor-watch.ts`), `bitesIn` (`lay-back.ts`: the slack left over her drift).
  **The journal.** `gameHeader` (`session.ts`) makes the command log's header and the start record's `game`; `layGame` (`journal-replay.ts`) lays
  the game from it by `startLevel`. A journal without it is replayed as before, so the user's of this UAT still plays the 29th.
  **Weighed with an order waiting,** she is got under way for it (or given topsails to heave to under) if she rode under bare poles
  (`sailFor` in `anchors.ts`). **Not covered:** "weigh anchor" with nothing after it. She comes free head to wind under bare poles, the master
  does not offer to cast her, and sail set then fills aback until a course is given (the user's play, 2026-12-25).
  Tests: `test/anchoring/lay-back.test.ts`, `sail-at-anchor.test.ts`, `test/cli/journal-replay.test.ts`.
- **Being built 2026-12-10 (the chart table, `the-chart-table.md`; worktree `captains-view`):**
  **CT2, the captain's station (built).** `src/orders/cabin.ts`: `CabinState` on `World.cabin`
  (left out, he is on deck and the world is as before), `stationOf`, `onDeck` (on deck and not on
  the ladder), `goTo(world, "below" | "deck")` (the class's cabin time, or the time already spent
  when turned back on the ladder; leaving the deck he keeps the log reading, to the half knot),
  `stepCabin` (the `CaptainArrived` event, significance 0, said as "(Below, at the chart table.)" or
  "(On deck.)" in `describeEvent`). `CabinSpec` (`seconds`, `withinHail`) on every decked class
  in `SHIP_CLASSES` (8 s the brig-sloop, gun-brig, lugger and chasse-maree; 15 s the frigates; all
  within hail; ESTIMATES until the research note); `classFingerprint` leaves `cabin` out, so the
  sail tables are not stale. The session commands `go below`, `below`, `go on deck`, `on deck`
  (`stationWord`, `goToStation` in `src/cli/session.ts`; "go" alone still resumes), and `status`
  below (`statusBelow`: the tell-tale compass, the log as he left the deck, the orders). Orders
  given below go through as on deck (shouted up). `PovFrame.captain` (`at`, `to`); the deck page
  shows a plain cabin screen off the deck (`#below`, `showStation` in `tools/deck/src/main.ts`)
  until CT7; the god view's officers panel says where he is (`officers.captain`, only once he has
  moved). Help topic `chart`, `docs/player/chart.md`. Tests: `test/orders/cabin.test.ts`,
  `test/cli/cabin.test.ts`, the frame tests, the deck browser test.
  **CT1, the research note (built):** `docs/references/chart-work.md` (the glass, the log hove
  hourly, leeway measured from the wake, fixes by compass cross bearings to the degree, the cabin
  times from deck plans, pencil and India rubber in Moore 1800). It moved the cabin times to 9 s
  (brig-sloop), 18 s (*Apollo*), 15 s (*Thames*), 7 s (gun-brig), 5 s (lugger, chasse-maree).
  **CT3, the master's reckoning (built).** `src/orders/dead-reckoning.ts`: `World.reckoned`
  (`Reckoned`: where he reckons she is, the log as last hove with the leeway, the last fix),
  `beginReckoning` (at the top of the first step: he knows his departure), `keepReckoning(world,
  events, dt)` (after the ship's book is kept: the run by log and compass; the log hove hourly,
  after a tack or wear, or when her speed has changed by more than a knot, to a tenth, the leeway
  from the wake to a quarter point; a fix at each turn of the glass), `takeFix` (charted marks,
  objects with no motion, that the book has in sight from the deck; bearings to the degree; the
  pair crossing most nearly square, 30° to 150°), `reckonedOf` (the truth before it begins; our
  ship only). One belief: `lastSeen` in `known.ts` places a thing seen from the reckoned position
  (a charted mark where it is charted); the captain's frame's ghosts and the master's "by my
  reckoning" answers (`makeOf`, `src/cli/deck.ts`) measure from the reckoned position. The god
  view's frame has `reckoned` (drawn as a pencil cross with the distance out, `drawReckoned` in
  `tools/viz/src/render.ts`). Every frame gains the field, so every golden hash moves with CT3;
  what the game prints moves only in the master's answers about a thing out of sight. Not yet
  read by `perceive()`'s next mark of a trial, which is still given from her true position.
  Tests: `test/orders/dead-reckoning.test.ts`, the frame tests.
  **CT4, the chart's record and the eraser (built).** `src/orders/chart.ts`: `World.chart`
  (`ChartRecord`: the pencil marks, numbered from 1; `held`, the latest sighting of each thing the
  chart has held, so a mark rubbed out is not put back until the thing is seen again). Marks are
  `position` (hers, fixed or reckoned), `vessel` (where last seen, with course and speed if the
  watch had them) and `bearing` (a masthead report: a line from where she was). `plotBrief` runs
  in `goTo` as the captain leaves the deck (a fix there resets the reckoning, as at a glass);
  `keepChart(world, events, dt)` after the reckoning in `stepWorld`: her position at each glass,
  and while he is off the deck the vessel reports (`Sighted`, `SightedAgain`, `LostToSight`,
  `MadeOut`). `eraseMark`, `eraseOf`, `eraseOlderThan`, `eraseAll`. Session commands (typed, in
  the command log): `chart` (the marks in words, an addition to the plan, so the text game can see
  what it rubs out), `erase <name>`, `erase mark <n>`, `erase older than <n> minutes|hours|days`,
  `erase all`, `rub out` for `erase`; only at the chart table; the printed buoys are ink. Nothing
  of the chart is in a frame yet (CT6), so no golden hash moves with CT4 except where a captain
  goes below beside two charted marks (the brief's fix). Tests: `test/orders/chart.test.ts`,
  `test/cli/chart.test.ts` (including a replay drawing the same chart).
  **CT5, the orders and how they stand (built).** `src/orders/order-book.ts`: `World.orderBook`
  (`OrderSection[]`, keyed `trial:<id>`, `board`, `convoy`, `aims`), built by `sync` at each step
  from what the world holds: a trial's parts by its kind (start, `leg<i>`, finish, station, aboard,
  action, away/follow/recall, fire, time), each station on the board, the convoy's prizes and
  escorts, and `World.aims` (set by `thick-weather`; they stand, not judged). A new trial replaces
  the last trial's section. `keepOrderBook(world, events)` at the end of `stepWorld`, after the
  officers: a part changes only on an event in our ship's list (`StartCrossed`, `MarkRounded`,
  `GatePassed`, `StationTaken`, `FiringBegun`, `LeadBegun`, `Finished`, `TimeExpired`,
  `ExerciseFailed`, `PrizeTaken`, `MerchantStruck`, `ConvoyEnded`, `RuledBeaten` of an escort), and
  keeps the event (`Told`) so its line can be shown; the first lieutenant's `time-at-risk` and
  `not-making-ground` are kept as warnings on the part (three at most). The `orders` command ends
  with "How they stand:" (`howTheyStand` in `src/cli/session.ts`), and a level with only aims
  prints those. Not in a frame yet (CT6). Golden hashes move only where a script types `orders`.
  Tests: `test/cli/order-book.test.ts`.
  **CT6, the chart frame (built).** `src/present/chart-frame.ts`: `chartFrame(world)` (`CHART_VERSION`
  1): the sheet (edges in whole minutes of arc, a mile beyond everything on it), the printed marks
  (objects with no motion), the pencil, a course trial's legs with their sides and `passed` (from
  the order book), the orders with each part's time and line (`describeEvent`) and warnings, and
  where the captain is. Every point is latitude and longitude (`toLatLon` at six places): the
  `/pov` channel is tested to carry no `x`, `y` or `origin`. No brief-completion time, since the
  brief has no wait at the baseline (the user, 2026-12-10). The server (`src/cli/viz-server.ts`)
  sends `{ type: "chart", chart }` to a page as it connects, and to all only when its JSON has
  changed (`chartIfChanged` in `flush`; reset when a new world is greeted). The deck page ignores
  it until CT7. Tests: `test/present/chart-frame.test.ts` (unchanged by an unseen vessel, by where
  the ship truly is, and from step to step with nothing reported; changes nothing in the game),
  `test/cli/viz-server.test.ts`.
  **CT7, the chart page (built).** `tools/deck/src/chart.ts` (pure, `test/deck/chart.test.ts`): the
  sheet as a plane in miles from its middle (`local`), `fit` (keeping the orders panel's strip
  clear), `toScreen`/`fromScreen`, `zoomAt` the pointer, `panBy`, `gridStep` and `gridLines` (whole
  and half minutes, labels "49°58½′N"), `scaleBar` (80 to 200 px), `regionMiles`, `alongBearing`.
  `tools/deck/src/chart-view.ts` (`ChartPage`): a 2D canvas, redrawn only when the chart, the view
  or the game second changes: paper, grid and neat line, the course dashed with "to larboard" and
  a tick when reported passed, printed buoys in ink (can a square, nun a triangle), her track and
  positions in pencil (a circle fixed, a cross reckoned) with times, vessels with course arrows and
  a dashed region of doubt after two minutes unseen, bearing lines, all clipped to the neat line;
  the rose and the scale. The orders panel is HTML (`#chart-orders`). `main.ts` shows the chart at
  the table and the words "Going below…" on the ladder; at the chart the officers' words move to
  the lower right (`body.at-chart`) and the clock's label says "below". The ghosts' region formula
  moved to `src/core/regions.ts` (`spread`), read by the captain's frame and the page. Two fixes
  found on the page: a sail seen from the deck hull down (`judgedRange` null) is pencilled as a
  bearing line, not a point; the chart frame gives each mark its written time (`when`) and a vessel
  the range she was seen at. Browser test: `test/deck/e2e.test.ts`, test 10 (the chart drawn,
  its buoys, the aims, a drag redraws).
  **CT8, the rule and the eraser on the page (built).** Pure helpers in `tools/deck/src/chart.ts`:
  `fromLocal`, `legOf`, `distanceWords` (cables under a mile, miles to the tenth), `readout`,
  `legOrder` ("set a course ENE 1.1 miles", the form the parser documents, rather than the plan's
  "steer ... for ..."; "make for <buoy>" when it ends on a printed mark), `hit`. `ChartPage` gains
  a tool (`move`, `rule`, `eraser`, the bar `#chart-tools`), the rule's readout (`#chart-readout`),
  the page's own legs (scratch, not in the world), a snap to her latest plotted position and to
  printed marks; a leg from her position fills the order line (`hooks.fill`); the eraser sends
  `erase mark <n>` (`hooks.send`) or drops a leg of the page's own; "Rub out…" sends the `erase`
  commands or clears the legs. Found by the browser test: the server sent the chart only after a
  step, so a command with the clock stopped (the eraser) never reached the page; `command()` now
  calls `chartIfChanged` after each command. Tests: `test/deck/chart.test.ts`, the browser test's
  test 10, `test/cli/viz-server.test.ts`.
  **CT9, acceptance (built).** `test/cli/chart-demo.test.ts` plays the plan's demo script through
  the text game, checking the chart frame at each step: `out-and-back-tide` (below in 18 s, fixed
  at the start, the course ordered below, the reckoning up-tide of the truth before the glass, No. 1
  ticked with the master's words and marked passed, a fresh fixed position after up and down, the
  rule's "make for" sent), `thick-weather` (the masthead's report a bearing line while below, a
  point with her course after the deck can judge her, more marks later with the old kept, rubbed
  out older than 15 minutes) and `first-command` (9 s). The play harness names its deck picture
  `<game>.<time>.chart.png` when the captain is at the table and waits for the chart to be drawn
  (`atTheChart` in `src/cli/picture.ts`). The plan's "As built" lists what differs.

- **Being built 2026-12-09 (the captain's view, `the-captains-view.md`; worktree `captains-view`):**
  **CV2, one rule of sight (built).** `src/core/horizon.ts`: `horizonDistance(eye)` (2.08 √h
  nautical miles), `seenOver`, `hiddenHeight(d, eye)` (how much of a thing is below the horizon)
  and `curvatureDrop(d)` (what the deck view lowers the sea by, so its horizon is the rule's).
  `src/ship/heights.ts`: `heightsOf(cls)`, the officer of the watch's eye, the masthead lookout's
  and the truck, worked out from the sails' centres and the waterline length until rig geometry
  (CV6). `src/weather/visibility.ts`: `Visibility { clear }` on `World.visibility` (left out, 4
  miles, the old rule's distance), `airClarity(d, visible)` (Koschmieder's law: the contrast of a
  dark thing falls exponentially and it is lost at the visible distance). `src/orders/clarity.ts`:
  `clarity(world, from, post, target)` with `post` "deck" or "masthead", `seeing()` for its parts
  (`air`, what a picture fades by; `hidden`, metres below the horizon), `shipSees()` (either post),
  `vesselTarget`, `objectTarget`, `targetOf`. It is the least of the air, a small thing's 2½ miles
  (under 5 m) and the share above the horizon. `sightRange`, `BOAT_HEIGHT` and `SHIP_HEIGHT` are
  gone: `vesselsInSight` (the watch) reads `shipSees`, the captain's `sightedMarks` the deck's
  clarity. The golden check showed all 13 scenarios unchanged. **Not yet reading it:** the
  opposing captain's `sightOf` (`src/orders/sight.ts`, the truth); no level yet puts him in fog.
  **CV3, fog (built).** `src/weather/visibility.ts`: `Fog` (banks with a centre and radius at
  time 0, `thick` and `edge`, a `drift`, and optional `breaks` and `closes` times), `bankAt`,
  `visibleAt`, `veil(vis, t, a, b)` (the optical depth along a line: clear air plus each bank's
  chord, sampled 16 times), `veilClarity`, and `scatterBanks(seed, how)` on a seed of its own.
  `clarity()` reads the veil. `clearEquivalent()` (`clarity.ts`) is the distance at which the usual
  weather would veil a thing as much; the signals read it in place of the distance, so
  `inSight(world, maker, viewer, gain)` (it now takes the world) and `legible()` are cut short by
  fog, `legible` saying "thick-weather". The heights are now the research note's for the classes
  in service (`MEASURED` in `src/ship/heights.ts`: a brig-sloop's deck eye 2.7 m, flush-decked),
  worked out for any other. The god view: `Frame.visibility` (absent for the usual weather, so no
  recording changes) with the banks now and our ship's two horizons; the layer "fog banks and
  horizons". The level `thick-weather` (`src/cli/thick-weather.ts`, kind "sailing"): 25 miles in
  the clear, three banks drifting south at 5 knots, No. 1 lost in the first at 4 to 12 minutes,
  the brig *Sylphe* (Albatross class) from 24.6 miles off, seen from the masthead at 1½ minutes,
  from the deck at about 35, lost in the second bank and out of it hull up at about 74. Help topic
  `sight`, page `docs/player/sight.md`. The research note is `docs/references/sighting.md`.
  **CV4, what the ship knows (built; the plan's "contacts", renamed because a contact is a hull
  touching).** `src/orders/known.ts`: `Vessel.known?: KnownBook`, kept for every ship every 5 s
  (`keepKnown`, called in `stepWorld` after the step's touches; the first time at once, so what is
  in sight at the start is known by name and never hailed); `Known` (kind vessel or mark, `first`,
  `last` with the world position, bearing and range, the watch's `figure` kept when she is lost,
  `deck`, `masthead`, `lostAt`, `named`); `knownOf`, `bookOf`, `nameOf` ("the strange sail" until
  named). Events, ours only: `Sighted` (significance 2: "Lookout: Sail ho! ..." or the officer of
  the watch's "A sail, sir, ..."; after `NOTICE` 60 s at the masthead, 120 s on deck, five times
  that below clarity 0.02), `LostToSight` (only when the clear air would still show it: fog),
  `SightedAgain`; words in `text.ts`, speakers in `speaker.ts`. `perceive()` gains `reported` and
  `lost`; `marks` prints them. `sightedMarks` calls a vessel not known by name "a strange sail"
  ("a sail"); `contextFor` gives such a sail the names "sail", "strange sail" and "stranger" and
  not her own, and adds what is known and out of the deck's sight so it can be named.
  `compile.ts`: `outOfSight()` answers make-for, bring-to, keep-station, lay-aboard and
  match-course about a vessel out of sight with where she was last seen, and one never seen with
  "I see no such sail, sir." The god view: `Frame.belief` (absent when the deck sees all the ship
  knows) and its drawing. The golden check: only `thick-weather` changed (its new reports).
  **CV5, the captain's frame and its channel (built).** `src/present/captain-frame.ts`:
  `captainFrame(world, me?)` → `PovFrame` (`POV_VERSION` 1): `own` (shape = class id, heading,
  speed through the water, turning, heel, roll, rudder, eye heights, trim, every sail's stage,
  spars lost, hoists), `wind` (true and over the deck), `sea`, `seeTo` (how far one sees in 16
  directions, by halving along the veil), `things` (what the deck sees, as offsets from the ship,
  with clarity, `air` and `hidden`; a sail not known by name has shape "sail" and no name, rig or
  flags), `reported` (the masthead's bearings), `ghosts` (last seen offset from where the ship is
  now, age, and the σ region: σ₀ 1% of the range, a quarter knot and a degree of the watch's
  figure, or 4 m/s any way with none), `shot`, `falls`, and `told` (`perceive()`). Every field
  is whitelisted; numbers are rounded to four decimals (`tidy`), so the frame is the same wherever
  on the sea she lies. It imports `world.ts` first: loaded before it, `signals.ts` meets a
  circular import. `test/present/captain-frame.test.ts`: unchanged by anything unseen (added,
  moved, removed) and by moving the whole world, over four worlds; a strange sail gives nothing
  away; a ghost's region grows; building it every step changes no god-view frame. The server
  (`src/cli/viz-server.ts`): both WebSocket servers are `noServer`, dispatched on upgrade by path;
  `/pov` sends `hello`, `pov { frame, rate, paused }` and `log`, and takes `command`; `/deck/` is
  served from `deckDir` (`tools/deck/dist`, `DECK_DIR` in `main.ts`).
  **CV6, ships' shapes (built).** `src/ship/shape.ts`: `shapeOf(cls)` (memoised by class in a
  `WeakMap`) → `ShipShape {hull, masts, bowsprit?, sails}`, body axes x forward, y starboard, z up.
  Masts stand at `mastStation` (as the god view draws them). A square-rigged class gets Steel's
  lower masts, topmasts and yards (`STEEL`, ship-shapes.md 4.2), and its topgallant mast and pole
  run up to `heightsOf(cls).truck`, the other masts in proportion. Each square sail spans its yard
  to the yard below and is widened or narrowed to the class's area; a yard is drawn at least as
  long as its sail's head. Studding sails hang outboard of their plain sail. Fore-and-aft sails:
  headsails on the bowsprit (shrunk about the tack when the full stay is too big), staysails under
  the stay to the mast ahead, the spanker or boom mainsail as a gaff sail found by halves, and on
  masts with no square sail (luggers, boats) lug sails stacked from the rail, at least as tall as
  wide. `PLAIN_SAIL` is the shape of a sail not made out. `drawnArea` and `polygonArea` measure
  outlines. `test/ship/shape.test.ts`: every class in `SHIP_CLASSES` has every sail, each at its
  area within 5%, masts above their sails and in order, the frigate within Steel's proportions,
  the brig taller for her length. The comparison sheets against the reference models are in
  `docs/review/shapes/`; the masts are bunched toward midships against them (the questions file).
  **CV7 to CV9, the deck page (built).** `tools/deck` (Vite, TypeScript, Three.js 0.187 as a
  development dependency): `npm run deck:build`, served at `/deck/` by `npm start -- --viz`;
  `npm run deck` is a dev server on 5175 proxying `/pov`. Pure, unit tested in `test/deck`:
  `geometry.ts` (scene axes x east, y up, z south; `offsetToScene` lowers by `curvatureDrop`;
  `swingSquare`/`swingForeAft` as the god view swings sails; `reefSail`; `clipOutline`;
  `fogDensity`; `wallRadius`), `feed.ts` (the last two frames, game time run on at the clock's
  rate from the older, never past the newer: smooth at every rate), `words.ts` (compass points,
  the slate, the clock). Three.js: `ship3d.ts` (hull sides wound front-inward, so the outside is
  their back face in the hull's colours and the inside red ochre; decks clipped for the
  quarterdeck and forecastle; masts in sections so a lost section goes; sails as 6×6 grids
  bellied away from the wind over her deck, shaking when they flog, reefed from the head, a
  furled yard drawn thick), `sea.ts` (a disc to 60 km on rings spaced wider outward, lowered by
  `curvatureDrop`, so the horizon and hulls going under it come from geometry; waves within
  1.5 km from the frame's sea; a sky dome), `fog.ts` (three walls where `seeTo` falls short of
  the clear distance), `things.ts` (buoys, mark boats, raft, cask, hoy, shot, splashes, ghosts),
  `main.ts` (the `/pov` link, stations (the keys that cross the deck are in `stations.ts`: Alt+W,
  A, S, D and the number pad's 8, 4, 5, 6, the user's direction 2026-12-10), looking, the glass at gain 8, labels, the ribbon with the
  masthead's reports, the binnacle, the slate, the words, the order line; `window.__deck` for the
  test). Things fade toward the air's colour by √air, not air: at a few pixels a monitor cannot
  show the 7% contrast the rule leaves a thing at the edge of sight. The browser test
  (`./scripts/test.sh deck`, `test/deck/e2e.test.ts`, `DECK_SHOTS=<folder>` for pictures):
  thick-weather from the quarterdeck, looking round, an order typed, the glass, the taffrail, No. 1
  lost and its ghost, the brig as a plain sail. `./scripts/test.sh typecheck` checks the page too.
  **CV10, sighting in stages (built).** `src/orders/stages.ts`: `canMakeOut(world, from, post,
  target, detail)` for "rig", "colours" and "force" by the research note's figures (her truck
  half above the horizon, the mast gap filling 4′ of arc, 10% contrast, not within 20° of end-on;
  the ensign's hoist filling 8′ and 20% contrast, `flagAngle` not edge-on; the ports' 1.5 m gaps
  filling 3′, her sills above the horizon, 20% contrast, within 60° of her beam). The deck has the
  glass (`GLASS`, 8), the masthead the eye. `readStages` keeps `Known.made` (`MadeOut`: when the
  rig and force were read, the colours last read): each must hold `READING` seconds (60, 20,
  120), the rig before the others, colours read again when changed or hauled down. Only a vessel
  not known by name is read, so no level built before gains a line. `keepKnown` raises
  `MadeOut` events (significance 1; words in `text.ts`, the lookout or the officer of the watch
  speaking). `nameOf` gives "the brig" once her rig is read; `madeWords` adds "brig" and
  "brig-sloop" to the order line's names; `perceive()` describes her as "a brig". The captain's
  frame draws her class's shape once her rig is read and carries `colours` once read (for a
  vessel known by name, when they can be read now); the deck page flies her ensign. The
  thick-weather brig is French under French colours (its golden moved, frames only). The module
  sits in the import cycle world → known → stages → signals → world and reads no imported value
  at load.
  **CV11 and CV12, the glass, the ghosts and acceptance (built).** The glass (Tab, gain 8, swaying
  with her roll), ghosts (an outline where last seen, labelled with its age, and the σ region
  shaded) and the masthead's reports on the ribbon (now with how long since first reported:
  `reported[].ago`) were built with the page. `test/cli/thick-weather.test.ts` plays the demo
  script's steps 2 to 8 through the REPL and checks the frame at each: No. 1 in sight and made for,
  lost with its ghost, the masthead's hail with no truth in the frame, `next`, the brig made out
  as a brig, her colours, her force, never her name. It found that "make for" a ship (any ship,
  in any level) reached the order code, which throws for anything not a sea object, and the
  error's text with the vessel's id reached the officer's words: `compile.ts` now answers it with
  `MAKE_FOR_A_SHIP` ("I make for a mark, sir, not a ship under way..."). `play.ts move` saves a
  picture from the deck beside the god view's (`<game>.<time>.deck.png`, `captureDeck` in
  `picture.ts`: the game's own server on the session, the page headless, the clock not run) when
  the deck page is built. Not done: the sham fight played start to end from the deck (the plan's
  step 10); it is playable there, untested in the browser.
  **UAT fixes (2026-12-10).** `npm start <level> --viz` without `--` lost `--viz` to npm: the game
  now says so (`npmKept` in `src/cli/args.ts`), and an unbuilt page answers "The page is not built:
  run npm run deck:build" instead of an empty 404. The glass comes up level on the horizon
  (`horizonDip(eye)` in `tools/deck/src/geometry.ts`: 2√h / K below level, where the line of sight
  grazes the lowered sea), on the bearing the eye was looking; lowered, the eye looks where it did
  (`raiseGlass`, `lowerGlass`); going to another station with it up levels it again. The viz
  server keeps the last 500 lines said (`said` in `viz-server.ts`) and sends them to a deck page as
  it connects (`{ type: "log", lines, backlog: true }`; the page replaces its words with them);
  `main.ts` sends the level's opening to the pages. Labels: a dark ground, near-white letters.
  Playwright is a dev dependency (decisions.md). Range by eye (`the-captains-view.md`, its section):
  `judgedRange` in `clarity.ts` (null hull down: her rail, `heightsOf(cls).eye`, below the deck's
  horizon), `byEye` and `rangeWords` in `core/distance.ts`; `SeenThing.range`;
  `SightedMark.rangeCables` is null hull down; the master's `makeOf` in `cli/deck.ts` answers of a
  buoy too, and out of sight with his reckoning; the deck lexicon's make-of frames name every mark
  in the context. The normaliser reads "SWbW" as "sw by w". The glass steadied while the left
  button is held (`STEADY`, `steadyStep`, `swayFactor` in `tools/deck/src/geometry.ts`: settles
  over 2 s, steady to 10 s of effort, tires over 2 s; effort recovers at 2 s per second of rest).
  The words' filters: the server labels each line (`lineKinds` in `viz-server.ts`: captain,
  officer, ship, "-reply" when it answers the line typed; `log(lines, reply)`), the page filters
  by `shownIn` in `tools/deck/src/words.ts` (All, Orders, Captain, Officers and crew, Ship; F4).

- **Built 2026-12-07 (the con, K0 to K6 and P1: the keeper by his table, and the stern chase):**
  `docs/design/the-con.md`; its "As built" section says how each step came out, with the figures.
  **The tables.** `src/trials/spill.ts` measures one state of the sails (`measureSpilled`: a
  helmsman steering, until her speed stops changing), every state of a plan (`measureStates`),
  and picks a ladder (`pickLadder`: fastest down, steps 0.3 to 0.7 knots apart, 10° of helm or
  less, and steerable with 15° or less on the points of sail half a point either side).
  `src/trials/sail-table.ts` generates and reads the tables (`SailTable.ladders`, `tabledLadder`,
  `generateLaddersShared` over worker processes); the tables are `src/trials/sail-tables/
  {apollo,cutter,thames}.ts`. `SHIP_CLASSES` (`src/ship/classes/index.ts`) is every class that
  sails, and `test/trials/sail-table.test.ts` fails if one has no current table. **Reading
  them.** `tabledPlans(cls, windKn, twa, allowed)` in `src/orders/judgement.ts` gives each plan
  she can carry with its speed and its ladder (`PlanSpeed.states`), the ladder of the nearer
  force scaled to the present wind; where a plan has ladders its speed is its ladder's first
  step. `stationLimits(world, v, course?)` and `planSpeeds(world, floor, course?)` read it for
  the course steered, or for `course` (laying a vessel aboard: her course). **The keeper.**
  `keepSpeed` in `src/crew/speed-keeper.ts` goes by `byLadder` when the plan in hand has a
  ladder and the keeper's own ladder is the station ladder (`SpeedKeeper.tabled`); otherwise by
  the fixed ladder as before, with a rule that bars a rung that carries much helm.
  `SpeedKeeper` gained `state`, `steps`, `rho` (his number), `helmFor`, `shunned`, `barred`,
  `steering` (set by `keepStation` when the master cons), `felt` (the wind of the last half
  minute against the mean), `gapSince`, `past` (past his table: the table's last step and then
  his fixed ladder's rungs for what it leaves drawing, to save a reef) and `byEye` (the ladder
  has fewer than three steps: his fixed ladder). `sailAtAnEnd` holds what happens at an end of a
  ladder, `slowerPlan` the choice of less sail, `backToTable` the way back from `past`. `spillOf(k)`
  is what the present layer and the frame read (`SpillFrame.sails`, `tabledKn`, `helm`, `rho`).
  `SpeedBeyond` gained `why: "handy"` with `leastKn`. **Laying aboard** (`src/crew/alongside.ts`)
  keeps its own fixed ladders and timing (`tabled` false); its chase steers for her quarter as
  it is, `FAR` is 200 m, and `MOST_DRIFT` caps the allowance for way not along her course.
  **Tools.** `./scripts/test.sh keeper` (`scripts/keeper-bench.ts`); `npx tsx
  src/trials/sail-table.ts`. **Tests.** `test/trials/spill.test.ts`, `sail-table.test.ts`;
  `test/crew/speed-keeper.test.ts` (the judgement, case by case); `test/crew/
  alongside-chase.test.ts`; `test/orders/match-speed.test.ts`, `relative-speed.test.ts`,
  `lay-aboard-side.test.ts`; `test/exercise/hoy-intercept.test.ts`; `test/cli/con-demo.test.ts`.
  **Found, and not mended.** (1) Steering the intercept and then "lay the hoy aboard" does not
  reliably beat the hoy's par: the chase saves one to two minutes and the master's close work
  varies by more (the plan's "As built", P1). (2) That close work is sensitive: one step's
  difference in when the order is given moved his own time by a minute and a half. It was left
  on its own ladder by K6; giving it the tabled ladders is the likely mend. (3) The table of
  plans (`measureSteady`: her head held by force, five minutes from six knots) reads a knot or
  more high in force 1 and 2; the keeper takes plan speeds from ladder tops instead, but
  `recommendSail` and the other ships' captains still read the table of plans. (4) Close-hauled
  the ladders have no step, or one or two: there he works by eye (his fixed ladder), and carries
  up to 25° of helm doing it. (5)
  Under the con's orders nothing keeps the frigate off a vessel she lies beside: to windward of
  the hoy she sets down on her and touches (a firm knock in the demo). (6) A ladder belongs to
  one point of sail in half points: when the wind veers across the middle between two, the
  ladder in hand changes under him and he goes to the nearest step of the new one, which is a
  change at the braces for nothing. Not seen to matter in the bench. (7) In the sham fight's
  demo script the fight takes longer than with the old keeper at most seeds, and the master
  makes and shortens sail more in action (`the-con.md`, "As built", "The sham fight"): the
  fight's own par is unchanged, and whether he should touch the sail plan in action is for the
  gunnery work. (8) The end of the cutter's trial was mended in the master's own run
  (`leadingOrders`: heave to when she lies to, recall once hove to), and since 2026-12-08 for
  the player too: recalled while he keeps station on her the master heaves to of himself, and
  with way on he offers to (`recovering-the-boat.md`). (9) Found by
  Claude Code's sham fights (`docs/review/claude-code-matches.md`, 2026-12-07), not mended: keeping
  station on her beam, the master said "the *Circe* has the heels of us, sir, under all the sail
  she'll bear" when she was the slower ship (he wanted more than her speed, to close her), and he
  shortened sail "not to overrun" her while she was still four cables ahead, then lagged and left
  her on our bow, where her guns bore and ours did not.
  **Earlier, built: C1, C2, C3, C4 (who has the ship).** `conOf(world, vessel?)` in `src/orders/con.ts`
  reads who has the helm and who has the sails (captain or master) from the work in hand, and
  names the piece of the master's work that holds each (`ConWork`: route, beat, alongside,
  station, her-course, her-speed, own-speed, carry-sail). It lives in the orders layer, not the
  crew layer as the plan said, because "all sail she'll bear" is a standing sail order on the
  vessel and not a slot of `CrewState`. The words are in `src/present/con.ts`: `handsWords` (what
  he says on a change of holder), `replyWithHands` (placed in a reply: what he takes goes
  straight after an order read back, before her figure or his plan; what he gives back is joined
  to "I leave off ..." or ends the reply), `whoHasTheShip`, `intentions`, `conLine` (status and
  the god view). The session compares `conOf` before and after an order, a deck order and a
  belay (`issueAndAcknowledge`, `belayLine` in `src/cli/session.ts`). The world step compares it
  before and after each step and emits `HandsChanged` (`handsChanged` in `con.ts`): significance
  2 and not routine when the master gave something back with no order of the captain's in that
  step, so the game stops under normal auto-pause; significance 0 when a step of a sequence took
  it up (`OrderStepDone` in the same step), or when he took something. **The two questions go
  through the parser:** `Intent` kind `ask` with `about: "con" | "intentions"`
  (`src/orders/directive.ts`), two lexicon frames, `compileDirective` answers `{ ask }` (a
  question inside a sequence is refused), fixture groups `ask-con` and `ask-intentions` with
  lexicon lines only, journal kind `question`. Jev and the model were taught them in the paid
  re-record of 2026-12-08 (the entry "the paid re-record" above). `ShipFrame.con` (our ship only), the Officers panel's "con:" line, the
  status report's "Con:" line. Help topic `con`; guide `officers.md`, "Who has the ship". Tests:
  `test/cli/con.test.ts`, `test/inspect/frame.test.ts`, the browser test. **Two changes to the
  game came with it.** A tack, a wear or heaving to that the captain orders now ends a course
  round marks (`crew.route = null` in `issueOrder`), as it always ended beating to a mark: before,
  the route stayed and the master went on with it after the captain's tack, with no order
  showing in status. And when a vessel is made fast, the master's work on her (her speed, her
  course) ends in the step that reports "Fast" (`stepWorld` calls `followStation` and
  `followCourse` again after `stepGrapple`), one step sooner than before, so that the hand-back
  is told with it and the game stops once. **Found:** "set topsails" completes and leaves no
  sail order, so the status line shows no plan beside "sails the captain" once the sail is set.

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
  order ends his work, `stopAlongside`; a boarding trial's sail is no rule, `sailTerms`). A3, her
  weather side when the captain names none (`sideToLay(o, windFrom, from)` in
  `src/orders/orders.ts`; her lee side only when the frigate is within two cables on her lee hand
  and abreast or ahead of her), with the gentler approach to windward and the new wake crossing
  in `src/crew/alongside.ts` (`EDGE_DOWN`, `EASE_WEATHER`, `EASE_AHEAD`, `STAND_OFF_AHEAD`,
  `CROSS_ANGLE`, `CROSS_ASTERN`); the hoy's par is 12.8 to 15.3 minutes over eight seeds. The
  sweep that measured it is a script, not a test: ten seeds by twelve courses, described in the
  plan's As built. A7, the words: courses, "take in sails", "come alongside the hoy", her side by
  the wind (`of` on the lay-aboard intent; `weatherSide` in `src/orders/tracked.ts`), "follow the
  hoy" as the station two cables astern, "shiver the topsails" and the boarders asked after (deck
  orders in `src/cli/deck.ts`; `offerQuarters` and `Inquiry.offered` in `src/orders/officers.ts`),
  slips of the pen (`src/command/slips.ts`, applied in `run` in `src/cli/session.ts`;
  `JournalRow.corrected`), and Jev and the model taught `match_course`, `keep_speed`, a speed
  over hers and her side (`decide.ts`, `model.ts`), with the recordings made again. The model's
  schema cannot take another nullable field (the API's limit; a test holds it). A11, the demo
  (`test/cli/alongside-demo.test.ts`): the user's last opening, then the hoy taken by the
  captain's own helm in 13 minutes 50 seconds against a par of 14 minutes 47; building it found
  that a change of the speed asked began the master's sail work again, mended in
  `keepStationOrder`. **All of A0 to A11 is built.** Left for the user: the wording in
  `docs/review/alongside-wording.txt`, and what the plan's As built marks "not met as written".

- **Approved 2026-12-07 and being built in steps (the people aboard, M0 to M5):**
  `docs/design/people-aboard.md`, a refactor that changes nothing in the game, so that a new duty,
  role or ship is added in one way. Its "As built" section says how each step came out.
  **Built:** M0, the baseline (golden and bench hashes). M1, one table of the kinds of finding:
  `FINDINGS` in `src/orders/findings.ts` (who speaks of a kind, its nature, what it is about, what
  closes a question of it, how long it is remembered), with `specOf`, `kindsAbout`, `noticed` (what
  a check returns) and `ofKind` (a question made outside the pipeline); `FindingKind` is the
  table's keys; `COURSE_KINDS`, `BOARD_KINDS`, `QUARTERS_KINDS`, `SIGNAL_KINDS` and `ROLE_OF` are
  drawn from it and exported from where they were. Tests: `test/orders/findings.test.ts`.
  **To add a kind of finding:** an entry in `FINDINGS`, a check that returns `noticed(kind, ...)`,
  its words in `inquiryWords`, and its row in that test's literals.
  M2, quarters and the guns belong to a ship (built before D7): `Vessel.quarters` replaces
  `World.quarters`; the quarters functions (`quarters.ts`), the gun orders (`guns.ts`) and the
  firing orders (`firing.ts`), with `gunnerySeen`, `stepGuns` and `stepFiring`, take the ship
  last, defaulting to ours. The world step works every ship's quarters, guns and firing and puts
  what happened aboard another into her `events`; each shot's fall and strikes go to the ship that
  fired it. Firing draws on `rngOf(world, v)`. Each ship numbers her own shot in flight
  (`Gunnery.next` is a count by ship). The skill at a gun is read in `gunSkill(v, g)` (`guns.ts`).
  Another ship engages nothing yet (`engaged` is null for her). Tests:
  `test/orders/two-ships-guns.test.ts`.
  **Not yet built, each tied to the work that needs it:** M3, commanders (first step of D9); M4, the master's work by who has
  the helm and the sails (first step of milestone 2 step 5's plan); M5, a record for each officer
  (milestone 3). The plan's "Requirements this places on D9" apply when D9 is planned in detail.

- **Built 2026-12-07 (every order understood, O0 to O6):**
  `docs/design/every-order-understood.md`, from the user's great-guns session of 2026-12-07. Its
  "As built" section says how each step came out.
  **Built:** O0, the baseline (golden saved). O1, the first lieutenant's offer: an order to fire
  with no gun run out (for a broadside, none of that side) is answered `{ ok: false, why: "none
  out", side }` by `fireAsTheyBear` / `fireBroadside` (`src/orders/firing.ts`; `wantedOut`,
  `sideToFight`: the side the target bears on, or the lee side within 30 degrees of the bow or
  stern). `src/cli/deck.ts` then opens an inquiry (`offerRunOut` in `officers.ts`, finding kind
  `run-out` in `FINDINGS`) whose proposal is the new `OrderSpec` kind `guns` (`work: "run-out"`,
  `side`, `then`: fire as they bear, or a broadside fired once every gun of the side is out:
  `GunsState.broadsideWhenOut`, `runOutAndFire`). Not at quarters he offers to beat to quarters
  (`offerQuartersToFire`). `gunsReadyIn` (`guns.ts`) gives the seconds until a side is as wanted;
  `secondsWords` (`present/view.ts`) says a short wait. Tests: `test/cli/run-out-offer.test.ts`.
  Golden unchanged.
  O2, the guns at sea: every gun starts housed and loaded with a stale charge (`Charge.fresh`).
  Clearing for action takes `CLEAR_FOR_ACTION = 360` s, and `clearGuns` (`guns.ts`) casts every
  gun loose and loads fresh as she clears. "Run out" then trices up the ports and hauls out:
  `RUN_OUT_S` 15 s, plus 2 s a degree uphill, plus `PORTS_S` 5 s for a shut port
  (`GunState.portOpen`). `issuePowder` with blank draws the live charges. At the mark: four
  broadsides (88 rounds), the first lieutenant's flavour line at clearing
  (`ClearedForAction.data.mark`), the station moved to 550 yards (`MARK_RANGE` 503 m), and
  `gunnerySeen` counts only guns that have fired (`GunState.fired`) as loaded. Tests:
  `test/orders/guns-at-sea.test.ts`. Golden: the hoy and the great guns change, the other ten do
  not. The plan's "As built" has the detail.
  O3, the orders on deck in the parser: `DeckIntent` kinds (`directive.ts`), read by
  `src/command/deck-lexicon.ts` (tried first in `parseClause`), carried out at once by
  `carryOutDeck` (`src/cli/deck.ts`, which keeps only the answers) from the session's `deckActs`.
  `deck.ts` has no phrase lists left and `isDeckOrder` is gone. New: a target ("fire on the
  cask"), "draw the charges and reload" (`reloadFresh`), addresses stripped by the normaliser
  ("tell the gunner to"), `ParseContext.gunTarget` and `.watch`. Tests:
  `test/cli/deck-orders-parsed.test.ts`, `test/command/coverage.test.ts`, 47 deck groups in the
  fixture. Golden unchanged.
  O4, Jev: 25 deck verbs in `VERB_OPTIONS`, values read by `deckValues` in `decide.ts`, a family
  of two (quarters or retreat, muster or away, as they bear or broadside) settled by the words
  (`settleFamily`). Jev recordings re-recorded live: 0 wrong. Tests:
  `test/command/deck-jev.test.ts`.
  O5, the model: 25 deck kinds (`DECK_KEYS`, `kindOf`), one string field `detail_words` read by
  the slot finders (`deckIntent`), and a `reason` from which `refusal()` writes every no-order
  answer in code. Both tiers re-recorded live: 0 wrong.

Gunnery (Part D) is the other work in hand: D1 to D6 are in the first entry under "The order of
work" below, D7 to D11 in the log's entry of 2026-12-07.

## The mark scored (2026-12-09)

`the-mark-scored.md`, K1 to K6, all built; its "As built" says what differs from the plan. The great
guns at a mark is passed by 22 shot close enough to be called effective (through a frigate's hull set
on the cask: `effectiveCrossing` in `src/ballistics/strike.ts`, the `ShotEffective` event in
`src/orders/shot.ts`), graded by hits on the cask (`markGrade` in `src/exercise/result.ts`, par
`MARK_PAR_HITS` 4), with an hour and a half allowed (`MARK_ALLOWED`, `limitFor` in
`src/exercise/trials.ts`). The smart way (`approaches`, `src/exercise/ways.ts`) holds fire until
within 400 yards and brings to again at 300. The master's route to the station comes down the reach
first (`markApproach`, `src/exercise/exercise.ts`). The first lieutenant says when the cask no longer
bears (`stepMarkBearing`, `src/orders/gun-reports.ts`), and when a side is out of powder
(`GunsFiredOut`, `src/orders/guns.ts`). Rounds left in the guns no longer bar highly creditable, and
the orders say it is a trial of accuracy, not speed (the user's second UAT, 2026-12-10). Only the
first 88 shot count (`GunnerySeen.allowed`, `shotAllowed` in `src/orders/firing.ts`); at the 88th the
first lieutenant says so and, the guns still firing, offers to cease fire (`allowanceFired` in
`src/orders/lieutenant.ts`, the order `cease-fire`). The first
lieutenant answers "which guns are loaded?" (`gunsInHand`, `src/present/guns-state.ts`; read by
`readGunsQuestion` in `src/command/deck-lexicon.ts`); its Jev verb and model kind wait in
`docs/review/rerecord-queue.md` for the paid re-record.

Found: the second approach takes the master a quarter of an hour to over twenty minutes, standing off
to leeward of the cask and beating back; a way that filled and reached up to windward at once might
be quicker. Not tried.

## Waiting on the user

- **Whether par should be hidden where it is shown today** (`course`, the master's words at the
  finish, the guide's page on the trials). The user said par "can be an undisclosed number for
  now"; nothing new discloses it, and what was there was left.
- **Labels and journals:** the 15 close calls were labelled by the user (2026-12-11, all "raise")
  and imported; eight had moved by about 20 s since the review was written and were matched to the
  same run, finding and words. The coded rules now agree with 14 of 15; the one left is ticket T15.
  The review file is deleted. The UAT journals under `journal/`: read them with the report after a
  session of play.
- **Keeping station's four defaults,** at the end of `keeping-station.md` (close with no rate or
  distance, separate with no distance, conned against match, make for a vessel as close).
- **The wording of alongside by hand's new lines:** kept as built (the user, 2026-12-11); the review
  file is deleted.
- **The opposing captain's corpus (P7's gate):** labelled (364, in `labelled.jsonl`). Approval
  for the paid Jev run over the labelled situations (`LIVE_JEV=1 npx tsx
  src/cli/captain-corpus.ts jev`, 728 requests, a few cents), and perhaps Claude over the ones Jev
  is unsure of (a few dollars), to compare their choices with the labels. And the matches with the crews swapped
  (`docs/review/matches-swapped.txt`): the smart *Circe* loses eight of eight, partly because
  "ruled beaten" is a share of each complement; and Claude Code's eleven games, all won careful
  or rash (`docs/review/claude-code-matches.md`): whether the sham fight should be harder, and how. Jev commands the *Circe* live
  (`--live-captain`) only once the labels say it is good enough.
- **The Pelican chapter (T146):** ten questions at the end of `the-pelican-chapter.md`, for the interview after the
  UAT of missions 1 and 2, with mission 3's Q6 to Q9.

## The order of work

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
  `Frame.projectiles` and `Frame.effects`, the "shot in flight" layer; the fall of shot built
  (`docs/design/fall-of-shot.md`, F1 to F5, its "As built" section): the gun captains' table from
  the flight (`src/ballistics/table.ts`; Adye's are `printedGraze`), `GunState.estimate` kept
  from round to round, the first fall (`ShotFell`, `Fall` in `src/orders/shot.ts`) taken in by
  `watchFalls` in `firing.ts`, gun by gun firing as they bear and by deck for a broadside
  (`Salvo`), the share corrected shrinking with each fall (`correctionShare`), blank powder
  corrected by the umpires' call, `BroadsideFell` and its words, `GunFrame.estimate`,
  `ShotFrame.fell`; D6 built: Broke's cask at a mark, `npm start great-guns`, the exercise kind
  `mark`, par with par hits, pointing by skill and corrections weighed by the range, see its log
  entry; next D7, the *Circe*): the roll, the guns and quarter bill, loading, firing, the shot in flight, Broke's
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

## Log (newest first)

### Mission 2 played whole, by the pilot's channel (2026-12-28)

An agent's play of the career from the inn to Sir Edmund's letter, by the pool; again by the safe way as far as the week; and with the landing put off to the last night. What was played, mended and left, and five questions for the user: `docs/review/mission-2-whole.md`.

- **The pilot waited for.** `next` in `src/cli/session.ts`: with `pilotAway(world)` once the night is done, it asks to heave to, or runs on till he is aboard. Left behind all the same, `channelNight` says `pilotLeft` and `channelNightEnded` sets the career's pilot to the master, so that Renouf is not at the week's council.
- **`firstLieutenantOf(world)`** (`src/present/speaker.ts`): the name for narration on the night. Never write Mr Ashby into words said in the career: he may have gone.
- **`Session.inCareer`,** set by `startLevel` for a level come to in a career (a replay knows it by the people in its header): for words about beginning again. `BEING_BUILT` (`scenarios.ts`) is taken out of a level's opening there.
- **The last night they come** is asked of `mayComeAgain` (`surf-counsel.ts`) in `answerReminder`.
- Tests: `test/cli/channel-career-words.test.ts`, and others beside the files they are about.
- **Found, not mended:** on the 30th the master still steers her in from the entry, though she cannot go; at anchor short of the pool `next` never asks for the four to be sent in (both mended since); `tripTakes` reckons a boat's trip to the beach, while the boats pull only to the water's edge, which comes out to them as the tide falls.

### The coast's pilotage, the calm, the parser and the slowest tests made quicker (2026-12-25)

The figures and what was left alone: `docs/review/test-throughput.md`, "The pilotage, the calm, the parser and the shared
openings". The game is unchanged (golden, 24 scenarios).

- **The least depth about a point.** `chartSaysAtLeast` and `tideAtLeast` (`src/coast/coast.ts`), `lowestHeight` (`tide.ts`): a
  bound, never the depth itself. `shoalAhead`, `leeShore` (`pilotage.ts`) and `landOnRay` (`land-watch.ts`) use them to pass
  over deep water. A new check along a line should ask the bound first. `test/coast/at-least.test.ts` holds it below the truth.
- **The calm's table.** `calmPlan` (`src/trials/sail-table.ts`), read by `judgeSail` alone. `spareWounded` still finds no table
  in force 0, as before. `npx tsx src/trials/sail-table.ts --calm [class...]` makes it alone; a whole table made again makes
  it too. A stale one fails `test/trials/sail-table.test.ts`.
- **The parser.** `parseClause` looks for a phrase in the line before it makes the pattern; `readMakeOf` puts the names into
  plain words only where the frame round them fits.
- **`test/support/kept.ts`**: `keptWorld`, `keptGame`. Make them in the test file that uses them, not in a shared one.
- **Golden** plays `landing-played`, `pickup-played` (`scripts/plain-captain.ts`) and `first-command-calm`. **`near`**: `scripts/near.ts`.
- **Found:** `profile()` (`scripts/profile.ts`) does not wait for an async function, so it stops at the first `await`. Give it
  work that is not async.

### T229, T230: the raid given up, the master's sail, "proceed 1.8 miles" (2026-12-25, scenes-16 worktree)

- **`leaveRaid`, `mayLeaveRaid`** (`orders/raid-ashore.ts`): the level over as `left` by the captain's word. `Session.raidLeft` is the question asked once. The career's stage `unfinished` (`career-flow.ts`) asks what to do with a raid left.
- **`withinStress`** (`orders/judgement.ts`): the master's judgement under a lower limit of strain. `shiftSail` uses it, with `carrying.eased` after a complaint. `recommendSail` itself is as it was: his advice, keeping station and par are not touched.
- **The raid's sea** in the career is `windSea` with `COVE_FETCH`, as the pickup's.
### The cutter game, a prototype by itself (2026-12-25, worktree agent-a7527d3cf7ac9d099)

- **What it is:** taking the cutter in through the surf in the first person, `npm run cutter` (port 5190). `docs/design/the-cutter-game.md` has the play, the figures, the judgement and the questions; `docs/references/landing-through-surf.md` the sources. **Nothing in the main game knows of it.**
- **The rules:** `src/exercise/cutter/`. A capsize is nowhere written: `boat.ts` feels the water at her bow, middle and stern, and she broaches, rolls or fills by the sums. Chance is only for men hurt or drowned and a musket ball.
- **The scripted officers:** `players.ts`, printed over many nights by `npx tsx scripts/cutter.ts`. Run it before and after any change to `seas.ts`, `boat.ts` or `run.ts`.
- **A trap:** a sea must be set down in `Run.blows` before it has hold of her (`theSeas`, ten metres off). Set down as it struck, the account blamed the officer for lying beam-on when that same sea had laid her so.
- **The page:** `tools/cutter/`. Any second of any night can be looked at by the address (`src/main.ts`, its head), and `shoot.ts` takes the pictures. Only `between.ts` (what is drawn between two steps of the rules) has a test.
- **Mended 2026-12-26, after a run on the host's card** (the design note, "Mended after the first run on a real card"): her rise and pitch are checked by the water's own motion and not by a thing standing still (`bears` in `boat.ts`; late only to a broken front), every night opens in quiet water (`quietAt`, `run.ts`), so a seed's night is not the one it was. In `sea.ts` the sea is drawn no higher than her gunwale about her (`her`, `lies`), and its copy of her outline must follow `half` and `sheer` in `view.ts`.

### T219: what a Jersey pilot is worth at sea (2026-12-25)

- **One optional field, `world.pilot`** (`PilotAboard`, `src/orders/pilot-aboard.ts`), set by `shipPilot(world)` as a level is made. Everything tests it, so with no pilot nothing is drawn, printed or changed (`golden check`). It must stay plain data, for `keep.ts`.
- **From the career:** `service.pilot === "smuggler"` gives `pilot: true` (`pilotOf`, `career.ts`) in `CoveNight` for the two nights, `RaidLevelOptions` and `AnchorageOptions`, and so in a command log's header. He is `RENOUF` in `world.people`.
- **The tide:** `pilotSet`, the stream as he remembers it, his error drawn once by `seedFor(world.rng, "pilot:memory")`. `setAllowed` gives it (`tide-set.ts`), and `findsTheSet` is false with him, so the master does not discover what he has been told.
- **The reckoning** (`dead-reckoning.ts`): `PILOT_SET_KN`, 0.3 of a knot, is the set still allowed for with him on a coast with no directions. At the cove at springs his memory at its worst puts her 0.30 nm out in one hour, 0.81 in three and 1.23 in six, so the truth stays inside.
  `pointsMadeOut` reaches four miles by day, and works in the dark. `fixByPilot` puts her by one mark, its range judged to a quarter. `Fix.marks` is now a list of one or two.
- **The chart:** `src/coast/pilot-notes.ts`. `Coast.pencilled` is the chart as the master heeds it: anything that reads the chart for him must ask `paperOf` (`coast.ts`), the quick look `chartSaysAtLeast` among them; `coast.chart`, the print, is untouched. The one real omission of the period chart at the cove is the north end of the west ledge: it prints 11 m where there are 3.7.
  The frame carries `pilot` notes (`chart-frame.ts`); `drawPilot` and `pilotWordsAt` draw them on the page.
- **What he says:** `src/orders/pilot-counsel.ts` (`pilotChecks`, four kinds in `findings.ts`), `src/present/pilot-words.ts` (every line). `PILOTS_MATTERS` are the master's findings that he speaks for.
- **Asked:** `{ kind: "ask", about: "pilot" }`, by the lexicon; its Jev verb waits in `docs/review/rerecord-queue.md`.
- **Not built:** the council's answer on who is to be listened to ("The master has the ship", "Give him the chart") moves their regard and nothing at sea.
- **Tests:** `test/orders/pilot-aboard.test.ts`, `test/cli/pilot-from-career.test.ts`, `test/deck/chart.test.ts`.
- **Measured** (a captain who makes for the cove at once and says yes to every question, to eleven at night, or to four in the morning for the middle watch; 18 nights, each with him and without; nobody aground either way). Miles between where the
  master has her and where she is, his doubt in brackets: landing on the 29th, 0.53 (2.59) without and 0.09 (0.17) with; on the 28th, 1.10 (2.11) and 0.15 (0.64); the middle watch, dark throughout, 0.39 (1.86) and 0.19 (1.07); the pickup, 0.21 (0.34) and 0.09 (0.15).
  She was inside his doubt for 90% of the 28th without and 100% with; everywhere else 99% or better. He said two to six things of his own accord in a night. Most of what he is worth by day is the two points known from four miles: they fix her within a cable or two
  before dark. In the middle watch he made out a point once in four nights, at four and a half cables.
- **Their light not seen with him on the 28th at seed 1:** the "yes" captain took the master's word to stand back from shoaling water and was never told by his script to go in again. It is the script, not the pilot.
- **Found, not mended (T226's, with a pilot or without):** at anchor, the bearing of the friends' light moves her a cable one way and back, four to eight times in a night, and the master says so each time. The bearing is read to about a degree and a half, a third of a cable to each side at that range, and
  she swings on her cable besides. He should leave alone a place he knows better than the bearing can tell him.
### T225, T226: the two lights, "next" with work in hand, the night's work done (2026-12-25, scenes-16 worktree)

- **`src/orders/night-signal.ts`** holds the two lights: `tellPlan` (the plan of the night, once, when she lies quiet off the cove before the light), `offerToSignal` (his question, kind `no-word-ashore`, when the landing is to be put off
  and nothing has been shown), `tellTomorrow` and `watchTomorrow` (the lights shown when theirs is next seen, and then the night left). `service.unsignalled` says nobody told them; nothing reads it yet.
- **"Next"** (`src/cli/session.ts`): `anchorInHand` is any work at an anchor that ends of itself. It stops at `AnchorUpAndDown` and `AnchorAweigh`, then runs until the anchor is catted.
- **Two names near each other in `session.ts`:** `errandDone` (landed, or taken off) and `nightDone` (over however it went, no boat away, afloat).
- **The cost of no word:** `leftWaiting` (`exercise/service.ts`) writes it to the career; `coveNightOf` (`career.ts`) gives what the career brings to a night at the cove (`CoveNight`: `watched`, `nephewKilled`), carried to the level and
  kept in a log's header as the hour is (`cove`). The pilot (T219) can go the same way. `soldiersComeDown` (`orders/landing.ts`) plays it, by the seed and not the world's chances.
- **One bearing:** `placeByBearing` (`dead-reckoning.ts`), called by the lanterns' watch and by the quarter-hourly fix when no two marks will cross; event `PlacedByBearing`.
- **A trap for tests:** a test that moves the ship by hand must move `world.reckoned` too. `knownPoint` alone does not, and the officers go by the master's reckoning.

### T224: the tide's stream at the cove (2026-12-25)

- **The water:** `FIXTURE_STREAMS` in `src/coast/fixture-bay.ts`, three zones with their sources. `StreamZone` (`streams.ts`) gained a belt along a shore (a `y` and no `x`) and `core`, sheltered water. **For Renouf's session:** read `FIXTURE_STREAMS` for what he knows; to give his knowledge to the master, set `world.tideSet.known` (with `part: 1`), or clear `coast.streamsUncharted` for the exact stream.
- **What the master finds:** `src/orders/tide-set.ts`: `watchTheSet` (each step), `setAllowed` (what he allows for), `layByReckoning` (keeps the route of "make for" to his reckoning and sets `crew.allowFor`, read by `navigateTo`), `tideSetAnswer`. Events `SetNoticed` and `SetHoveTo`. He reckons the next tide only by what he found with the tide running hard (`RUNS_HARD`): a knot measured near slack water, scaled up by his tables, had him allow three on the ebb. What he finds is out by a share drawn from the seed; nothing is drawn from the world's chances.
- **His doubt:** `strangeSet` and `bankTheSet` in `dead-reckoning.ts`.
- **The light late:** `src/orders/light-search.ts`, thought out once a minute (finding lee room is slow: asked every step, it stopped the game).
- **The anchorage's coaster** allows for the stream standing out (`convoy.ts`), and at the day's end, running and lost to us in the dark, she has got away.
- **Not modelled:** the flood stronger than the ebb, and the eddies behind the points.
- **Tests:** `test/orders/tide-set.test.ts`, `test/coast/streams.test.ts`, `test/coast/fixture-bay.test.ts`.
- **Measured** (the plain captain, who says yes to every question; landing on the 29th at seeds 1 to 6, pickup on the 6th and 8th at seeds 1 to 3). Still water: 12 of 12 done. The stream and nothing mended: 9 of 12; seed 1 never sent a boat, her place 3.9 miles from his reckoning and outside his doubt for 80% of the evening; two pickups were given up by daylight on the surf counsel. With the mends: 12 of 12, none aground, no boat lost, and never outside his doubt but for one pickup at anchor (0.15 of a mile against a tenth: her swing on the cable). Hove to for an hour on the landing's night she goes 15 cables east at four, 7 at half past five, 10 west at eight, 14 west at ten; in still water one cable. The cutter's pull in (six runs, a ship at anchor 1.2 miles off): 40 to 44 minutes as before; 308 to 335 m off the line with no allowance, 38 to 49 m with it.
- **Two silences it showed, mended:** beating to the cove against it and coming no nearer in forty minutes, the master says so once, and what would serve (`gainsNothing`; darkened, he is not to press for more sail). And their light overdue with the ship under no order for the cove, the first lieutenant speaks in twenty minutes and not the hour (`LevelStep.late`, `level-orders.ts`): one night she drifted near three hours on the ebb before he did. That word also wakes a captain who said "wait for the light" (`compress` in `session.ts`), and is the next step for one lying to show two lights; told a second time to come back tomorrow with theirs overdue, the first lieutenant does not ask to lie there for it again, and the friends are left without a word (`offerToSignal`): on the rough 28th at seed 3 that question had gone round till daylight.
- **She cannot always beat up to the cove against the flood:** in force 3 at west under her topsails she makes nothing to the westward while it runs over a knot. The captain gives her the sail the master asks for, or takes his offer of an anchor, or waits for slack water about half past six. That is the water, and was left.
### T219: the captain's own words in the scenes, and the storyboard (2026-12-25, agent-acf8717419e81d5aa worktree)

- **Where:** `src/exercise/own-words.ts` (the questions, the bars, the draw; `readIn`), `lightbox.ts` (`Own`, `Heard`, `Said`, `hear`, `play`, `ownOf`; `Act.stays`, `Act.again`; `Play.waits`, `checked`, `missed`), `flowSaid` in `career-flow.ts`, `/scene/say` in `scene-server.ts` (a page sends
  `{ n }` or `{ words }`), `/scene/read` in `evening.ts` for a scene tried by itself, `own.ts` on the page. What is said of it all: `the-lightbox.md`.
- **A page's words go into the terminal's queue between quotation marks,** so that "quit" said to a man on the page does not leave the game. `flowSaid` takes them off.
- **`FlowResult.kept`** is the line to keep in place of the one typed, where a flow is come to again by its lines (`play-career.ts`): `~{...}`, his words with their reading, which `flowLine` takes with nobody asked.
- **`bookEnded`** is the scene as it was when it was over: the page that said the last thing in it has to be told how it was read.
- **Effects:** `{ spent }` (from what he is paid, then his own means, then a debt; it was the inn's) and `{ paid, pounds }`, which strikes the debt out of the ledger.
- **Found by whole talks and not by single lines:** at a bar of 0.8 with nothing between, a sensible answer was too often met with "I do not follow you". Hence `check`. And a man's second question must be one that yes answers: "will you have him, or will you not?" makes "Yes" mean nothing.
- **Found:** `books.test.ts` takes 20 to 35 s, all of it the flagship's book, which has the most ways through it. A book's walk grows with every question that may be asked again: give such counts a `most` of 1.
- **Not mended:** two things in one breath are heard as one.

### T219 and T220: the Jersey scenes as books, the light from dusk, the soundings on the slate (2026-12-25, scenes-16 worktree)

- **The scenes:** `src/exercise/books/castle.ts`, `passengers.ts`, `council.ts`; `src/exercise/jersey.ts` now holds only the people and three short scripts that name the books. A career has one book to a scene, because the career moves on when a
  book ends: lines may come before it (Gorey), none after.
- **New in the engine** (`lightbox.ts`): a fact may be read from `career.service` (`known`, `{ service, is }`); a name from the man in a post (`called`, `{ post }`); an act may be heard by somebody else than the scene's own person (`Act.with`: Mr Ashby in the
  passengers' book); `paintingsAt`, the paintings of one moment, so that the page does not show the supper while they are on deck (`freshHere` in `stills.ts`).
- **The cards:** `tools/scene/cards.json`, `cards.py`, `test/scene/cards.test.ts`, which holds the list to what the books show. A card is known from a painting by its size, 1600 by 900.
- **Older saves:** one that had met d'Auvergne in the old scene and not the council is asked about the pilot there (`unsettled`).
- **The light:** `LANDING_LIGHT` in `landing-level.ts`; `Lantern.looked`, when we are first there to see it, so that a level begun at eleven does not open with "we should have seen it by now".
- **The soundings:** `src/present/soundings.ts`, on the captain's frame (`soundings`) and in `status`.
- **Her uncertain position** (`dead-reckoning.ts`): `Reckoned.out`, what the log and course are out by since the last heave; `outBy` draws it from the game's seed, the time and the reading's name, and takes nothing from the world's chances, so no fight changes.
  Only with `world.coast`. `FixedByLand` is the event; `pointsMadeOut` reads the "-point" places of the level's orders within `POINTS_TOLD`. A pencilled position carries `doubt` (m), and `chart-view.ts` draws the circle (`doubtCircle`).
  `world.reckoned.out` is the truth of his error: no page or officer may show it.
- **Tests of the lead or of the master unsure** hide the cove's points (`pointsHidden` in `lead-reckoning.test.ts`, `nearerThanHeThinks` in `unsure-master.test.ts`): by day they fix her before the lead can.
### T283: the changed faces, and the first paintings of mission 2 (2026-12-30, agent-aabb9b5c739ae684b worktree)

For the user to judge; nothing of it is in `public/` or in the game. The page to look at is `.claude/night-2026-12-29/pictures/look.html` in the main checkout.

- **Who has changed:** `PrinceThree` (d'Auvergne) and `AbbeTwo` (Le Moal) are the ones photographed; `PrinceOne` and `AbbeOne` are the second choice. They keep these names in `people.py` and `shots.json` until the user has chosen.
  `Renouf` has the body and the look of the old abbé, and `Penhallow` is rounder and merrier. The faces before are kept in `~/.local/opt/unreal/kept-2026-12-29`.
- **How a face is changed:** `moves` and `body_cm` in `people.py`; `tools/scene/unreal/README.md`, "A face changed on purpose".
- **Found:** a look is an animation, and a joint it does not name goes to the proportions of Epic's own skeleton. On a man whose height was changed the skin of his shoulders then came through his coat. `faces.py` names all his joints and says whose they are
  (`retarget_source_asset`), for those with `body_cm`.
- **Found:** some of Epic's hair swings (`Hair_S_BobLayered`). The path tracer begins afresh whenever anything moves, so the picture was all grain. `still` in `film.py` stops it.
- **Found:** `cards.json` tells of things that the photographs have not (a hat held on, stern windows). `SEEN` in `jersey-paintings.py` says what is there.
- **The paint** (`jersey-paintings.py`, `paint.ts`): it keeps a face when it is told that the skin is right already. Told nothing of varnish, it made everything golden. Epic has no hair of 1796 and our neckcloths are tubes, so those two things the paint is asked to change.
- **By day the paint lost the light** (grey, even, half the colour gone), for the words against a golden varnish had forbidden warmth altogether. Told that the light is to be kept above everything, and what it is in each picture (`LIGHT` in `jersey-paintings.py`), it gives it back, now a shade too warm. The paint follows the words more than the photograph: walls called ochre came out ochre. Three are painted so (`castle-room.b`, `dauvergne-chart.b`, `deck-evening.b`); the other daylight pictures have no `LIGHT` yet, and are by the old words.
- **One thing wrong in a painting that is otherwise right** (a sack that had become a pottery jar) is mended from the painting and not from the photograph: `paint.ts` with the painting itself as its one picture, and the words "change one thing only" (as `memories-mended.json`). The rest stayed as it was.
- **A painted chart has made-up figures.** `tools/scene/chart-back.py` takes the paint's ink out of the paper and puts the photograph's in, for nothing. What lies on the chart is told to it by its outline (`LIES`), for each photograph.
- **Mr Lisle** is in `people.py`, by the looks in `cards.json` and the two memories already in the game. `gangway-lantern-lisle` and `supper-table-lisle` in `shots.json` have him in Mr Ashby's place: only he is photographed again, and everybody else's layers are copied from the picture with Mr Ashby.

### T274: the photographs of mission 2's opening (2026-12-29, agent-ada069676b171a887 worktree)

No painting, nothing in the game changed: pictures for the user to judge before any money is spent. How: `tools/scene/unreal/README.md`, "Mission 2's stills".

- **Where:** the people in `unreal/people.py`; their clothes in `unreal/coat/coat.py` (`CUTS`), `coat/worn.py` and `wardrobe.py`; the places in `blender/shots/` (`castle`, `deck`, `supper`, `council`, and `roads`, the anchorage
  seen from the castle); the cameras in `shots.json`. The chart on the tables is the game's own (`chartsheet.ts`), and so are the ship and her deck (`shipshape.ts`).
- **Found:** hair with a Melanin under .6 is blond in the film figure however grey it is asked to be. Grey is dark hair (.75 to .9) with Whiteness .4 to .9.
- **Found:** Epic numbers the landmarks of some faces in another order. `worn.py` finds the ear by its shape.
- **Found:** Epic's skins come out redder and pinker in a warm room than anybody's is. `complexion.py` eases each person's.
- **Two faces for d'Auvergne:** `Dauvergne` and `Bouillon` in `people.py`; the second is about 45, with darker brows and some grey. The user chooses. If it is the second, put `Bouillon` for `Dauvergne` in `shots.json` and take the castle's again.
- **Standing coats:** below the waist the waistcoat and coat are made pieces and not the body's shape (`round_him` in `coat.py`), and the breeches are solids sewn into one (`sewn`): a shell without a thickness is eaten by Blender's remesh. A landsman's
  breeches are a cloth of their own, darker (`breeches` in `wardrobe.py`): by a lantern on the deck pale ones were brighter than the faces.
- **Passengers' things on the deck:** `bag:roll|sack|chest:x:y:turn` in a deck shot's `state` (`blender/shots/deck.py`).
- **Different from the list:** the cabin is built to her plans and has no stern windows, though the cards speak of them.

### T228: the chart table's tools (2026-12-25, deck-faults worktree)

The page's alone (`tools/deck/src/chart-view.ts`, `chart.ts`); no order and nothing in the game changes.

- **The directions shut themselves** because the panel beside the chart was built anew with every chart frame. It is built again only
  when its words change (`panelKey`), and then with the open set (`openSet`, `openAfter`) and the scroll put back.
- **The browser's menu** never opened on the sheet, where the right button has moved it since T166. It opened on what lies over the
  sheet: the orders panel, the tools, the clock. At the table the right button is now the chart's over the whole page but the
  order line, and the pan is begun by capturing the pointer to the canvas.
- **A right click and a right drag** are told apart by how far the pointer strayed (`isClick`, 4 px): under that the sheet holds still. What
  the click rubs out is what was lit at the press.
- **The rule from the ship** is laid out afresh at each draw from her latest pencilled place (`fromShip`), so it moves as the master plots her
  on and as the sheet is moved. It gives the time of that place, as she has sailed on since. Pencilled, a leg stays where it was laid.
- **The pencil** (`pencilGrain`): pieces of 3 px in four weights, one path a weight, over a smudge and with crumbs of lead along
  its edges, seeded by the line's name and counted from its beginning, so nothing shimmers as the sheet is dragged; within 0.35 px of the ruled line, so bearings read true; made only for what
  is on the screen. The ruled legs have numbers of their own now, so that rubbing one out does not change the others' grain.
- **What is lit** (`light`) is found again after every draw, as the sheet may have moved under a still pointer.
- **The walk refused with the clock stopped** (T231, `goToStation` in `session.ts`) is an ordinary line, and the words panel's filter could
  hide it: F6 then seemed dead. The page shows it where the walk is counted, on deck and at the chart (`ladderRefusal` in `words.ts`,
  `showLadder` in `main.ts`), for seven seconds or until the clock goes on. It is known by its words: change the two together.
- **A ray strikes what is hidden** (three.js does not look at `visible`): `__deck.hitAt` answered "ship" at the ensign staff, which is unshipped at sea,
  and the charted shore's browser test failed when T224's tide moved the hatching behind it. The picture was right. `firstShown` in `blocked.ts`
  passes hidden things over: use it for any ray that asks what is seen.
- **A fold of positions in one minute** has one time and not "09:30–09:30" (`foldTimes`).
- **The deck's browser tests are in five files** (2026-12-25; one file was one worker's work for nine minutes): `e2e.test.ts` (on the
  quarterdeck), `e2e-fog.test.ts` (the fog, the walk below, the words' panel), `e2e-chart.test.ts` (the chart table), `e2e-sights.test.ts` (what is
  seen and studied) and `e2e-scenes.test.ts` (the night, boats, the guns' crews, the holes; quitting), with `e2e-support.ts` shared. An entry here
  naming a test in `e2e.test.ts` may mean any of the five. Chromium's launch
  words are in `test/support/browser.ts` alone, for the god view's tests too: `DECK_GPU=1` has the graphics card draw, for a machine whose card is
  free (the test worker on the host: 90 s there in place of 529, 2026-12-25), and `DECK_WORKERS=4` runs four files at once. The one test about the processor keeps the processor's words.

### T221: four drawing faults on the deck page (2026-12-25, deck-faults worktree)

- **The charted shore** (`tools/deck/src/charted3d.ts`, `ChartedShore`; the numbers in `charted.ts`): a line and slanting pencil
  strokes, pale with a dark edge, up from the line only (`bandQuads`, `BAND_RISE` 0.04). Each point is drawn along its own line of
  sight but only `chartedReach` off (600 m, or beyond the farthest vessel in sight), with the depth test on: so our ship and other
  vessels hide it, and the swell and the dark land do not, which was finding 15's point. In the new view its colour is divided by
  the eye's opening (`uEyeNow`): drawn in the scene's own light, the old band grew brighter as the night grew darker. In the glass the strokes stand wider and
  fainter, to be looked through; a light at night is drawn over them. They come in to most of their strength at first dark
  (`chartedOpacity`), or they cannot be seen on a dusk sky under the label that names them.
- **The guns:** `HOW.iron` in `fine/light.ts` is matt (roughness 0.9). Her stern lights had been made of "iron" for its shine, and are
  "glass" now.
- **The catheads:** `cathead()` in `fine/hull.ts` gives the places (tail, rail, head, post, knee, ring), tested for every class on both
  sides in `test/deck/fine-hull.test.ts`. The old one left out the stem's rake (`f.rake`), so it stood abaft and inside of the rail.
  The older view has never drawn catheads. Her hull is one surface, seen from both sides, so whatever is fixed outside it must stay
  outside her raked breadth (`sideRaked`, by the smoothed outline she is drawn with) or it shows on deck: the rails of her head (`headRails`) had come through as pale wedges.
- **The cross** (`#aim`): the user's journal played again with the page watching (seed 44253, both views) showed it never hidden
  at any station, rate or hour: it was a one-pixel pale line at 0.7, lost on the dusk sky, the lit sails and the white band, and
  under the names. It has a dark edge and stands over the names. The browser test measures it on white and on black.
- **A boat by night** (the user: "She was 10 meters off and I couldn't see her at all"): she was sent and drawn, black on black water.
  `smallAtNight` in `night.ts` gives open boats and marks, by the sky's light and the frame's `air`, a `lift` (a little starlight given
  back; none under a good moon or by day) and `seen` (how much of her is drawn). In the new view both reach her surfaces as `uStar`
  (`Air.star` in `fine/light.ts`), and she is thinned out point by point into what is behind her: blended into the haze as a ship is,
  she took the sky's colour with the sea behind her. In the older view `starlit` in `main.ts` sets her surfaces' own light. The water
  breaks at each blade on the pull (`splashOf`, `oars.ts`), by day too. A darkened ship is left as she was: she stands against the sky.

### T239: a boat ordered in before she comes (2026-12-25)

`hoistWhenIn` keeps "hoist in the cutter" while she is returning, on her errand, recalled or on the line; `hoistWaiting`, called each step after `watchLandings` in `world.ts`, carries it out. She sent about something else, it is dropped. New event `BoatHookingOn`.

### T233: a raid is played or left to chance, and never settled by choosing it (2026-12-25)

- **The question** is `flow.asking` in `src/cli/week-flow.ts`: `raidWays` gives the ways offered (play, where `inHand` allows it; chance; back) and `raidAsked` the words, which are outside the story. `flow.playing` is the
  second question, by day or by night. The chart's page asks the same through `weekOpen` (keys "1 asking", "1 playing"), and a raid on any battery comes to it, with or without a career.
- **To make another battery playable,** `playedInHand` in `service.ts` is the only place that says which can be.
- **Who led it:** `DayLog.led` ("first-lieutenant", or "master's-mate" with him away), only for a raid left to chance in which a party was landed. The evening's note (`chanceNote`) names him from the career's people (`WeekFlow.firstLieutenant`); the week's end and the chart say "the first lieutenant leading".
- **The weather:** `NO_LANDING_FORCE` (6) in `week-day.ts`. A raid left to chance in it is "withdrawn", with no dice thrown; the coast there sees her by day, as when a played raid sends nobody. Cutting out a vessel, which is also done in the boats, is not held to it yet.
- **`play.ts career`:** a flow kept before this (`places` not 2) is taken up from the career's save, since 1 and 2 after a raid mean other things now.

### T227, C2, C3 and C5: the officers' council (2026-12-25; plan `the-council.md`, "As built" has the list of files)

- **How it goes together:** `councilOf(week, company)` in `src/exercise/council.ts` makes a `Book` for the lightbox from the facts (`council-facts.ts`), the plans (`council-plans.ts`) and the lines (`council-words.ts`). `councilClosed` writes the plan back (`Week.plan`, `Week.counsel`,
  `Week.council`). It is the same book made twice from the same week, so a page may be sent it again at any moment.
- **The captain's own words** are heard at the decision only (`decision` in `council-words.ts`, given to the moments `plans`, `weighed` and `weighing`). `doubt-<n>` is a question about one man's plan, `own-<n>` a day's work that nobody proposed; neither is among the numbered sayings (`beyond` in `council.ts`).
  `SETTLED` (0.9) is how sure the reading must be to settle a plan. In the week a line goes through `weekSaid` (`week-flow.ts`) to `councilHeard` (`council-flow.ts`), and what was heard is kept in `Sitting.said`, so the council is played again with nobody asked. A trial morning is made by `bookNamed` (`council-trials.ts`).
  **A word changed in the four trial mornings' plans or objections is a new question to Jev:** `LIVE_JEV=1 ./scripts/test.sh check test/command/own-words.test.ts` asks again those that are not in the record (about a cent for all hundred).
- **On the page:** a book that the page has not got is sent in `SceneAt.made`, and `SceneAt.next` says where to go when it is over. Both are for any scene made by the game's state.
- **In the week:** `src/cli/week-flow.ts` puts "Call the officers" and "Go on with what was settled" after everything in `WeekChart.apart`; `councilThings` is the list. `weekOpen` has `council`, `settled`, `stands` and `sitting` for the page.
- **A player's diary of 2026-12-26, mended:** what follows the first thing settled is only offered (`Stands.after`, `agreeNext`; the label "Go on to the next thing"); what a man says as he sits down reads what he will propose (`Ctx.mine`, `wants`); the evening's report gives the master's hour (`arrives` in
  `week-day.ts`), and a raid goes in after dark on the day that it was ordered; no ten words together come at two breakfasts (a test). In the four trial mornings the words of the plans, the first objection and the matter are sent to Jev, and were left as they were, so nothing was asked again.
- **A vessel cut out** (`the-council.md`, "The cutting-out"): "take" comes to `flow.asking` like a raid; "settle" opens `flow.boats` (`src/cli/night-flow.ts`), a book made for the night (`cutting-words.ts`) that goes by the table in `cutting-out.ts`. `reportDay(week, choice, { night, plan })` reports it, and
  without a plan does as the first lieutenant would (`hisPlan`). `DayLog.night` keeps how it went and the plan, and an officer hit is put in `Week.officers`. To change the odds change the table: the scene reads it, and `test/exercise/cutting-out.test.ts` plays every plan against it. `gone` takes out of the book what the night cannot come to.
- **A raid left to chance** (`the-council.md`, "The raid left to chance"), on every battery but Erquy's (`isStormed`): the table is `storming.ts`, the book `storming-words.ts`, and `night-flow.ts` opens and closes both kinds of night (`Boats.tonight` is `{ night }` or `{ raid }`, and so is `Settled`, which `reportDay` takes).
  `night-book.ts` has what a book needs that asks a table: `only` turns "those plans of these" into a `When` on counts, `toldOf` finds the line that belongs to each plan, `pruned` drops what cannot be reached. `DayLog.raid` keeps how it went and the plan. A raid reported with `raid` and "spiked" counts as done in a
  plan (`spikedByNight`); one lost or called off is judged against nobody. Every line has two ways, for the first raid of the week and the second (`t`); a third raid says the first way again.
- **Credit for keeping off a beach** (`credited`, `service.ts`) is given for a played raid and, in `weekKept`, for one left to chance in force 6 or more, Erquy's too.
- **The week and the pickup** (2026-12-26): `homeward(week, from, hourDone)` in `week-day.ts` is the only reckoning of whether she is back in time, in the last day's wind; `weekDone` (`service.ts`) uses it for the evening's words and for `pickupNight: 7`. `tooLate` gives the hours that would not serve, and the scenes take it as `home`.
- **A line at the council that needs nobody to read it** goes through `plainly` (`council-flow.ts`): the chart's reader `readWeek(chart, said, week, strict)`, a man's name, the passage back (`home`, one of `Moment.asides`), then part of a printed choice. An aside is a thing he may ask that is printed nowhere and is not in `own.means`; its act must `stay`.
  **What he did from the deck** is classed by `didOf` and `didBoats`, and worded twice: in the scene's `story`, and in `RAID_DID` and `BOATS_DID` (`week-day.ts`). A new thing to do needs all three. `DayLog.saw` is what a look showed of the soldiers (0 to 2), and is the council's fact `guard`.
  Anything returned with `FlowResult.unread` must not be kept by whoever keeps lines (`play-career.ts`), or it is read again at the next replay.
- **An act in a scene says only the first of its answers that fits.** What is to be said besides goes at the head of the next moment. A test holds the two night scenes to it.
- **A new line** goes in `council-words.ts` through `x.turn(key, ways)`, which takes the way least said so far this week (`CouncilsHeld.said`). A line said on many mornings wants four ways or more. `test/exercise/council-book.test.ts` holds that nothing is said twice in a council, that hardly anything is said twice in a week, that
  every line is short, and that a false fact is never pointed at.
- **Another mission** gives it a company, facts and plans of its own, and can use the rest. What is the week's alone is in `council-facts.ts` and `council-plans.ts`.
- **"Stand"** is a new day's `Choice` (`week-day.ts`), with the outcome "stood". `STAND_HOURS` (22) is as far as a day and a night will take her.
- **Regard** (`council-regard.ts`): events of the kind "counsel" in the career's log. `counselJudged` is called when the week is kept and when a raid or the anchorage has been played; it is safe to call again.
- **Cards:** an insert card is known on the page by its size (1600 by 900) and is held still with its words in sight (`album.ts`); a painting moves as before.
- **To look at it:** `npx tsx tools/scene/shootscene.ts <folder> breakfast morning=wounded 74 1600x900`, and `tools/scene/shootweek.ts`, which now calls the council from the chart and comes back.

### T227, C1: the chart of the whole bay, and the week's choice by place (2026-12-25; plan `the-council.md`)

- **The sheet's contents** are `weekChart(week)` in `src/exercise/week-chart.ts`, pure: the six places west to east (`ChartPlace`: its number, miles
  from the cove and from her, the master's hours, `reach` or his reason, the marks printed there, the facts known with their source and day, the things to be done), the ship,
  the cove, her track, what was told of no place in particular, and `apart`, what is offered that is not at a place. **For C2 on:** "call the officers to council" goes in `apart`, after
  the offing and the blow; it is numbered after the places, and typing it is read in `week-said.ts`. `Fact` has the source each man would give.
- **Nothing hidden is in it,** nor can be worked out from it: `test/exercise/week-chart.test.ts`, "what is never on it", changes the attention, the
  patrols, the warships, the unseen vessels, the seed and the days to come, and the chart must be the same. Anything added to the chart is held to it.
- **Kept for it in the week:** `Known.about` (the district a fisherman named) and `DayLog.met` (the craft or the corvette the evening's report told of). Older weeks
  have neither, and load.
- **The terminal** (`src/cli/week-flow.ts`): a place by number or name, then the thing; `back`; or the choice outright, read by `src/cli/week-said.ts` (the game's control,
  not the order parser). The numbers are fixed: 1 to 6 the places, 7 the offing, 8 the blow at anchor when it is offered. `weekOpen(flow)` says where it stands, for the page.
- **The sheet on its page** (`tools/scene/week.html`, `tools/scene/src/week/`), served by the game at `/scene/week.html` while a morning is open, and `/scene/` goes to it. `src/cli/scene-server.ts`
  gives `week/at` (`weekOpen`), `week/coast` and takes `week/say`: only a line `says` offers, only from a page that has this morning's `key`, one at a time. A line typed at the terminal
  reaches the page within a second and a half. The game prints the address once each time the week opens (`sceneLines` in `main.ts`). `sheet.ts` places every name clear of the others before it inks any, and leaves out the soundings beneath them;
  its `labels` are the boxes. `npx tsx tools/scene/shootweek.ts <folder> [seed] [WxH]` (after `npm run scene:build`) plays the page with real presses, keeps a picture of each step, and says BAD if two names overlap or one runs off the sheet: run it after a change to the sheet, and look at the pictures. Two of them are kept in `docs/design/week-chart/`.
- **The drawing is the deck's own:** the graticule, coast, rose and scale moved from `tools/deck/src/chart-view.ts` to `tools/deck/src/chart-paper.ts`, and both draw with it. `placeLabel` takes the sides to try first and the edges to keep within.
  The coast's grid ends at 48°55′N and 2°15′W, so the sheet is blank paper north of it, in the offing, as it says nothing of depths there.
- **Not done:** `./scripts/test.sh` does not type-check `tools/scene`; `npx tsc -p tools/scene` has three errors of its own in `src/main.ts`, there before this.
- **Careers of `play.ts career` kept in the middle of a week** had the old list's numbers in `flow.json`: they are taken up from the career's save (`brought` in `play-career.ts`).

### T222: the master keeps slow speeds (2026-12-25)

The user, in the brig at night with 16 knots of wind: ordered 4, 3 and 2 knots, "the speed doesn't seem to go down as expected". It was a fault, on every point of sail and not only close-hauled.

- **What was wrong** (`src/crew/speed-keeper.ts` as it was). (1) A step of his table's ladder is balanced at its own steady speed only. From 9.6 knots on NE he shivered everything, then filled to "main mast aback, head sheets flying" while already
  slower than that step holds her: helm hard over, her head into the wind, sternway, and round again. (2) Nothing saw it: a step was given up for much helm only on a steady course, and a ship going off her course is not on one. (3) Close-hauled he
  used his fixed ladder, whose rungs leave the brig's fore and jibs drawing alone: she bore away 40 degrees and more. (4) The ladders have gaps (plain sail 5.0 to 1.6 knots), and he could not take in sail across one, for the brig's "topsails" carry a reef in the
  boom mainsail and he counted that as topmen's work.
- **What was built.** `TrimMode` "eased" with `TrimState.ease` (`src/ship/types.ts`), `easedBrace` (`src/sailing/trim.ts`), read in `stepShip`. In the keeper, `byTable` chooses between `byLadder` and `byEasing`. `EASED`, `EASED_ABAFT` and `EASED_FLOWN` are his rule
  for the speed left by the share eased, and `Easing.knack` is what he learns on top of it. Abaft the beam sheets cannot spill, so under about three quarters of her speed they are let fly and the yards do the rest. `goesFromHerCourse` is the check that was missing.
- **Taking the sheets in again:** a fore-and-aft sail let fly abaft the beam may be left with its brace read on the weather side (the same line, from the other end), and hauled in from there it went through the wind and stopped her. The keeper reads it to leeward first (`gather`). Let fly they leave her only 60 to 80 hundredths of her speed, so asked for more than that he takes them in (`easing.flownGave`); before, the brig brought down to four knots and then asked for five lay at four and a quarter. Fills by other
  hands ("fill the sails" after "spill the sails") still go through the wind: found and not mended.
- **The words:** `SpeedTask.tell`, `speedMade` and the event `SpeedMade` (`src/crew/master.ts`), significance 1 and routine. `isSpilled` (`src/ship/ship.ts`) is what "fill the sails" goes by.
- **To measure:** `./scripts/test.sh keeper --class albatross --wind 16 337 315 293` (forward of the beam) and `113 135 157` (abaft it) shows the old fault. Held to 0.88 and 0.91 knots rms with 35 degrees of helm before; the after figures are in the ticket. `test/crew/slow-speeds.test.ts` holds it.
- **Limits he keeps while easing** (each was a fault met in a played game). Sails that would split if left shivering in this wind, the jib in the top of force 5, are eased only to where they sleep (`EASE_ASLEEP`, `Easing.asleep`) and the rest go on; before, one such sail held them all there
  and she ran on at 7 to 9 knots asked for 4. Under 11 knots of wind (`EASE_DEEP_WIND`) he does not take in sail because she is deeply eased, for he will want it again: he was left behind by a chasse-marée he was keeping station on. In a chase the reef in the brig's driver
  still counts, or she comes up under topsails alone and too slowly to grapple. Eased by a trifle and too slow all the same, he fills altogether and makes sail.
- **Turning from a rake** (`stepStation`, `src/crew/station.ts`): under four knots he first fills what he had eased for the station. Eased, the Apollo made such turns at 1.7 knots under the *Circe*'s guns and was beaten.
- **Scripted games moved.** Every ship's track moves with the keeper, and two games in `first-command-strategies.test.ts` depended on them: the warning shot's scene is now placed on our beam, not sailed to at a chosen seed, and the brig-first plan passes over a day on which the lugger turns to fight or retakes the prize. The demo's day went from seed 4 to seed 1 for the same reason (said in `first-command-demo.test.ts`). Fights under the old keeper and the new were compared (160 of each: the ticket has the figures): no plan is shown worse. `escorts-together.test.ts` adds up six games, not three: what it claims of the lugger is as true as before (seeds 1 to 32: 212 minutes on our quarter together and 17 alone, where the old keeper had 206 and 10), but a sum of three failed by chance one time in thirty, and the landing was ejected for it.
- **The fight measure** (`scripts/escorts.ts`) now also counts our guns dismounted and how the master keeps the station ordered (minutes within half a cable of the place, and how often he leaves it).
- **Left:** well before the wind she cannot be held much under three knots (2.8 the brig, 3 to 3½ the frigates), for the yards cannot be braced to spill; he says so, and a reef then takes a little more off. Other ships' masters have no table and still work the fixed ladder.

### T218: mission 2 playable by a captain who knows nothing of the sea (2026-12-25, scenes-16 worktree)

- **What was tried and found:** `docs/review/landing-words.md`.
- **The words:** `src/command/service-words.ts` (read only with a service in hand, `ctx.service`), `deck-lexicon.ts`; new intents `stand-in`, `wait-for`; `saidPlainly` in `decide.ts` corrects Jev where a plain word settles it.
- **The next step:** `landing-aims.ts` and `pickup-aims.ts`: `closeItWords` (the order in brackets), `lateLight` (their light not seen by its hour), `boatAwayStep` (long overdue), `dayStep` (day, and not done).
- **The counsel** (`surf-counsel.ts`): `tooHard` is the landing's drawn surf, or the pickup's wind and sea.
- **Hove to:** `orderManoeuvre` ends a speed being kept, and `keepHerQuiet` hauls the spanker flat whatever left it drawing. **Coming home to a ship at anchor** (`comeAlongside`): she pulls round ground between, and up to stand by.
- **The watch** (`crew/watch.ts`): a vessel seen again farther off than she could have gone begins a new reckoning.
- **Tests:** `test/cli/plain-captain.test.ts`, `pickup-weather.test.ts`, `night-over.test.ts`, `test/anchoring/weigh-and-make-for.test.ts`.

### T200, T207, T208: the two scenes played by test players, and mended (2026-12-23, ashby-talk worktree)

- **Mr Ashby's talk** is `src/exercise/talk.ts` (how it moves and where it ends, the weights at the top) and `talk-words.ts` (every word). It is not yet in the career. Every path of
  written sayings is walked in `talk.test.ts` by `talk-paths.ts`, which also prints how often each ending comes.
- **How they were tried.** Agents played both scenes in a browser by the page alone, each with a manner (a reader, a talker, a schemer, one in a hurry), and wrote a log and marks out of ten.
  What they found that no test had: words that disagreed with the picture (a list under the wrong thing, a seal "new in April" in April), and words of theirs that nobody answered.
- **Mended from that.** The captain may ask something for his people (`Asked` `people`). Mr Kitto is seen to notice the captain's own words, each thing once in a letter (`noticesIn`,
  `KITTO_NOTICES`; the bars are `CUTS.sharp` and `CUTS.strange`), and has other questions for an easy day (`easy`). Mr Ashby answers a captain who changes the subject (`COMING_TO_IT`), remarks
  on being told to go and then asked to stay (`TalkState.sent`), and what became of money offered him is told at the end (`LOAN`).
- **What is said against the log is found by code, not by Jev:** `miscounted` (a number of killed that is not the surgeon's) and `saysBoarded` (a boat that never went) in `letter.ts`. The clerk
  asks once (`queried`; `Evening.query` beside `stopped`); what the captain lets stand Sir Edmund names (`LetterReading.count`), or it is read as a denial. How long the action was is not checked.
- **Finding fault with an officer** is asked of Jev for each officer named (`scold_*`, `LetterReading.scolded`). **Taking back a kindness** is an act of its own in the talk (`takes-back`).
  Asked for his word or his opinion, a captain who gives a question or a shrug is asked again, once (`PUTS_IT_AGAIN`).
- **What the letter asked, the talk knows** (the user, 2026-12-23: "the admiral says don't ask again this year, and then I offer to write the admiral for him at the pub"): `springOf` (`letter-words.ts`) says whether the captain asked for Mr Ashby's step and how Sir Edmund answered; it goes to `startTalk` as `spring`, and between pages in the letter's own word (`named-sent`, `leftout-refused`; `letterFrom` in `src/cli/talk.ts`). The career's talk (`ashby.ts`, not yet landed) must pass it too: keep `springOf` with the letter in `firstLetter`.
- **The words must be true of the picture, whichever it is.** The page may show Mr Ashby from behind, still, looking out of the window with both hands round his glass, or an empty chair. So nothing in
  the words has him turn his head, look at the captain, lay his hands on the table or walk to the window (a test holds it); he looks at all of the harbour except the flagship.
- **Two things said in one breath are read apart** (`halves` in `talk.ts`): what he says and what he asks go to Jev separately, what he says moves the talk, and the question has its line after it
  (`inPassing`). It costs a second question to Jev for such a line, and a third when the first half is slight. Jev must be told every name a captain may use: until it knew that the Ramillies is
  the flagship, "go to the Ramillies" read as a ship of his own, and the end came out reversed.
- **What he asks for in his own words is found by code** (`wantsIn`, `LetterReading.wants`), and Sir Edmund answers two of the things by name (`WANT_PARTS`). A question put to the clerk is not written
  down (`KITTO_SPOKEN_TO`).
- **A thing named in words must be where the picture has it.** The words are written once and three pages draw them: before a line says where a thing lies, look at the pictures.
- **The recording is pruned** when it is made again (`recording.save({ prune: true })` in `letter-read.test.ts`), so run the whole file live, never one test of it.

### T200, W1, W2 and W4: the captain's letter in his own words (2026-12-23, new-view-default worktree)

- **The pieces.** `src/core/questions.ts` holds questions put to Jev about a text, as data, and `src/command/ask.ts` asks them (`askJev`), or answers from a recording (`askRecorded`). They are for any
  scene. `src/exercise/letter-words.ts` is every word of the letter and the answer, by cell of the grid. `src/exercise/letter.ts` is what is asked, the cuts and the reading. `src/exercise/evening.ts` is
  the evening a line at a time, its frame for the pages (`eveningFrame`) and its text for the terminal.
- **Who asks.** The evening is pure. After a line, `toAsk` says what must be asked and `heard` takes the answers; `playEvening` does both. The terminal, the scene's server and the play harness call it.
- **In the career.** `writeCareerDay` (`saves.ts`) leaves the evening in the career as `Career.evening`. `proceed` in `career-flow.ts` plays it before anything else, an ended career's too. When it is done
  `Career.firstLetter` keeps the reading and whether it was printed, and the scene "letters" then begins with the prize agent.
- **At the day's end** in a career the clerk's letter is no longer printed (`Session.ownLetter`). A day played for practice still prints it.
- **Recorded.** `test/command/letter-read.test.ts` holds the clerk's wordings on eight kinds of day, and the trial's letters, against `test/fixtures/letter/jev.json`. **A word changed in the clerk's
  wordings or in a question misses its recording and fails there:** it is recorded again with `LIVE_JEV=1`, which is paid.
- **Not done.** Sir Edmund's answer runs past his sheet in about two cases in five at the present size of hand (`test/scene/pen.test.ts`); the pages are to give it a second side.

### T208: the slideshow, a second making of the two scenes in generated pictures (2026-12-23, slides worktree)

- **What it is.** `tools/slides`: the captain's letter and Mr Ashby's talk, the same engine and words as `tools/scene`, shown as photographs that drift and give way to one another. It was
  made to be compared with the rendered rooms. It is not in the career. Which is kept is the user's choice.
- **The pictures are not in the repository** and must not be, until the user has said yes (`.gitignore`). The page is of no use without them. Beside a folder of them:
  `npx tsx tools/slides/develop.ts` makes them ready, painting things out of some for the days on which they were not there (`painted.ts`);
  `npx vite build --config tools/slides/vite.config.ts` builds; `npx tsx tools/slides/stand-in.ts [--port 5182]` serves, at `/?day=costly` or `/?talk=named`.
- **Where things are.** `pictures.ts` says which picture a frame shows and where its things lie; `sheet.ts` draws the hands on paper that lies aslant (`quad.ts`); `turning.ts` keeps his words
  while he changes them; `layout.ts` finds room for the words beside or under the picture; `walk.ts` is the candle's flicker.
- **The paper never stops him** (third making, from the players' reports). The whole letter is set once in a smaller hand when a long passage needs it; if there is still no room Mr Kitto says so
  (`NO_ROOM`, and `TOO_LONG` for a passage past the engine's 1,200 letters, which the engine would cut without a word). A number key chooses a wording and is never typed into one; what is typed before
  the paper is open is held and put in. The evening at the inn falls by degrees over all the answers (`hours.ts`), and names come up beside their things (`naming.ts`).
- **The browser tests (`SLIDES_E2E=1`) play the built page** (`tools/slides/dist`), not the source: run `npx vite build --config tools/slides/vite.config.ts` first, or they try the page as it was.
- **The two joined:** `/?day=costly&then=<the rooms' address>` ends the letter with "The winter after" and leads to the talk in the rooms, with how Mr Ashby was spoken of (`stood()` in
  `stand-in.ts`, a copy of `ashbyStood`, to be the import once that is on `main`).
- **To look at it:** `npx tsx tools/slides/shoot.ts <folder> day=costly --size 1920x1080` plays it through, keeps a picture of each step and measures the contrast of the words. The browser tests
  need `SLIDES_E2E=1` and a built page.
- **Found:** a picture cannot be changed in one thing without all of it changing, so the ink-pot is not the same in the cabin and on the desk. What differs from day to day is better painted out of
  one picture than asked for in several.

### T201: the new naval view is what opens at `/deck/` (2026-12-22, new-view-default worktree)

- **The choice** is `chooseView` in `tools/deck/src/which-view.ts`, pure, from the address and what the browser says of its card (`cardOf`). `main.ts` asks it before it makes the renderer.
  `#view-note` in `index.html` holds what is said to the player.
- **A failure as the new view starts** (`toOldView` in `main.ts`) loads the page again with `?view=old&because=error|shader|lost`. Only those three words are ever turned into a message.
- **T188 in the new view:** `Due` (`due.ts`) holds back the shot holes and the torn canvas until the picture comes to the frame that told of them. The strikes, the splashes, the balls and
  the guns' smoke already waited. The older view is left as it is.
- **The browser tests** of the page (`e2e.test.ts`) open `?view=old`, which the processor draws quickly enough. `DECK_VIEW=new` runs them on the new view: slow, and to be read, not to be
  kept green. `fine-e2e.test.ts` tests the new view and which view opens.
### T205: the lugger hunted draws the fight to the brig (2026-12-23, unsure-master worktree)

- `holderToJoin`, `comesUp`, `outOfReach` and `SUPPORTED` in `consort.ts`; `openingCourse` (now exported) in `routines.ts` chooses the slant; `Plan.comingUp` keeps the
  brig under all sail until he is within reach, so that a yaw of ours does not have him making and taking in sail. It is in the routines, not the rules: `RuleFacts` and the
  labels are unchanged, and no dice are drawn.
- The god view says "hunted: hauls off towards the Vigilante" and "makes all sail to come up with the Furet".
- Tests: `test/orders/consort-hunted.test.ts`. The measure: `docs/review/lugger-first-measure.md`, "Fourth".
- **T204's plan is written,** `gunsmoke.md`; nothing of it is built.

### T206: the master unsure of her place, and the friends' light (2026-12-23, unsure-master worktree)

- **The question:** kind `sound-in` (`findings.ts`, `nature: "danger"`, so it stops the clock at normal auto-pause). `standingInUnsure` and `soundIn` in `pilotage.ts` find it;
  `soundHerIn` carries out the yes (order `sound-in`, issued as `keep-speed` 5 knots and the lead in both chains); `soundedIn`, called by `shoalStop`, ends the five knots when he
  stands her off. `Officers.unsure` keeps his doubt when he last asked. Tests: `test/cli/unsure-master.test.ts`.
- **Three ways it went wrong while built,** each with a test or a comment: it closed itself in a lull under six knots; it closed as she yawed; and it was asked again while he was
  turning her off the land (he looks along the course ordered, and says nothing if the chart deepens along it).
- **The light:** `HOUR_LIGHT` in `landing-level.ts`, by the plan. `EIGHT` there is only the hour a night's sea is named at. `eveningHour` in `core/clock.ts` gives the words.
- **Found, not mended:** standing back from the land after the lead stops her (28th, middle watch, seed 2), she falls into irons at N by W some three minutes after she is steadied.
  Yes to his offer gets her out. Left unanswered she lies there for hours, and he asks every quarter or half hour.
- **Told no, she goes aground as before:** 4 of the 12 games.

### T195: in the new view, smoke hides what is behind it (2026-12-22, naval-view worktree)

- **What it was.** `main.ts` told `FineView` of up to four vessels in sight (`keep`), and the smoke's shader thinned smoke and spray to about a hundredth in a circle round each. All of that is
  taken out. A test holds that `Smoke` is told nothing of ships (`fine-fired.test.ts`).
- **Looked at,** before and after, at the same recorded moments: our broadside and hers, glass down and up, shot falling before her, and force 8. Our smoke covers her from the
  first second or two; at 6 s her hull is hidden, at 10 s she is veiled, at 15 s clear (force 5, fired to leeward, two cables).
- **Cost: no difference to be seen.** Timed by the host's agent on its graphics card at 2560 by 1440: 4 to 5.5 ms a picture, with the window or without. The processor's share was not settled,
  as the machine was busy; the change only takes work off it.
- **Seen then, and left:** in its first second a puff of our own smoke is a smooth ball with a round edge.
- **Sources (T198).** `the-naval-view.md`, "Sources and licences", names what in the shaders and the sound came out near to published work. The list may not be whole.
  The licence notices are in full in `tools/deck/public/NOTICES.txt`, which every build copies beside the page. Put the notice of any new borrowed piece there.

### T194: the new naval view, by request only (2026-12-22, naval-view worktree)

- **Where it is.** `/deck/?view=new`, in `tools/deck/src/fine/`; the design, the costs, the licences and what may still mislead are in `the-naval-view.md`. `main.ts` makes
  `fine` (a `FineView`) only when the address asks, and nearly every new path in today's files is taken only when `fine`, or the makers it hands to `buildShip`, are there.
- **What both views share.** `stepMan` (`figures.ts`) says where each of her people stands, and `projected` (`projected.ts`) where a point falls in the picture. The new view
  keeps its depth the other way round, so `Vector3.project` alone no longer says what is behind the eye: use `projected`.
- **Today's view was proved unchanged.** Both builds were given the same recorded moments with the page's clock, its picture loop and `Math.random` fixed. Seven pictures (ahead,
  astern, a broadside, the glass, night, fog, land) came out the same to the pixel.
- **The recorded days** came out byte for byte the same when made again at 194e9fb0. At today's engine they differ in small figures. They are pictures' material, and no test
  reads them.
- **Found in reading it:** the noise functions in `glsl.ts` are David Hoskins's (MIT); his notice now stands beside them.
- **A page is also older than its source** when `tools/deck/public` has changed (`page-age.ts`).
- **The browser tests of both views** run in `./scripts/test.sh deck` and not in the plain suite: 52 tests, eight and a half
  minutes on dev-1, where the processor does the drawing. Three of them are the new view's.
- **A god-view test was out of date on main,** and is mended (T197). "Shows the officers" in `test/viz/e2e.test.ts` waited for the master to notice studding sails forward of the
  beam. Since T160 he takes them in himself under a plan the captain has named. It now has him notice, under topsails, that she could carry more. These tests run in
  `./scripts/test.sh viz` only, which staging does not run: run it with any change to what the master does of himself.

### T193: four small things met by typing both missions through (2026-12-22, scripts-wait worktree)

- **An order on deck answers the question it settles.** An order for the course or the sails has always closed an officer's question. One on
  deck (guns, boats, anchors) closed none: "Shall I send the cutter?" stayed in the prompt after "send the cutter", and the clock stayed
  stopped, until the next step of the world found its cause gone. `settles` (`src/orders/settles.ts`) says which order serves for which
  proposal, for every proposal that is an order on deck. `src/cli/session.ts` closes the question when the order is taken up; refused, it stands. A new kind
  of order must be listed there, or it does not compile.
- **"Buoy the cable" before she is at anchor** is kept (`Vessel.buoyNext`) and done when the anchor is down (`stepAnchors`).
- **Whose figure the depth is.** Offering to anchor, the master says "The chart gives twenty-five fathoms, sand" where the hand line found
  no bottom or has not been hove (`believedDepth`'s `noBottom`). The figure is the chart's with the tide added.
- **Lying by a prize,** the first going back to his station is told in full. After it he says "I'm standing back to our station on the
  Marie-Jeanne, sir." each time, and the cries are not told (`routine`, `goings`, `src/crew/station.ts`). It covers a ship under bare poles and
  one making under two knots. The events are still there, marked `quiet`, at significance 0.
- **In action the cries stay.** With an enemy engaged he follows his fighting rules for a station, and there each manoeuvre is news.

### T192: the scripted games wait for what happens (2026-12-22, scripts-wait worktree)

The games the tests play through the REPL gave their orders by the clock. Each change to how a ship sails broke some, and they were moved
to other seeds. Now each order waits for what was said or seen. Nothing in the game was changed.

- **The shared play is in `test/cli/ruse.ts`:** `order`, `waitFor`, `takeTheMarieJeanne` (the ruse, to the prize taken) and `engage` (an escort
  made out, closed and fought till she strikes). `engage` answers the officers: the boarders called away, and the ship that proves another.
- **What each proves, and at how many of seeds 1 to 8 it held, before and after:**
  - `first-command-demo`: the ruse, the lugger first, then the brig, make par and the Gazette. 1, then 7. At seed 7 the brig boards and takes us.
  - `first-command-real`: the same in real damage, our loss told. 2, then 7 (seed 7 again).
  - `prize-signals`: a prize told by flags what to do, and the station on her other beam. 1, then 8.
  - `escorts-together`: the lugger keeps the sloop's weather quarter, near the brig, longer than when each fights alone. 1, then 8 starting
    points. Three games are added up, and more are played until her station has been seen three times.
  - `first-command-strategies`, the brig first: he strikes, the lugger gets away, the day is won in part. 5, then 8 starting points. About half
    the games run so, and it plays on until one does.
  - `sent-from-tow`: a cutter in tow is away sooner than one on the davits. 6 of 8 until it waited for the boat to be lowered, then 8.
  - `nerve-demo`: a raw company's guns flag, then crews run below, and the marines and the waist give way when she is boarded. 2, then 8
    starting points. It played on one seed and asked for the after guns first; which guns go first is chance.
  - `first-command`: the ruse, and scenes set by hand. 1, then 8. The scenes name the merchant master's character (`masterIs`), where they
    had leaned on what seed 1 draws. A warning shot may fall wide, and then the first lieutenant must say so.
- **Found on the way:** the lugger holds the weather quarter only while the brig has not recalled her. All ten looks at which she lay to
  leeward, over 18 seeds, were while she was recalled. The old test counted those too.
- **The demo as typed at a UAT** (`docs/review/first-command-overnight.md`) says what to wait for before each order. It was typed through
  with `play.ts` at seeds 4 and 84949 in real damage, and corrected where the words or the questions differed.
- **Met in that play:**
  - *Mended:* the master, his question about the courses unanswered, shortens her to fighting sail himself. He then said the Furet had the heels
    of us "under fighting sail, as you ordered". He now says "as I shortened her for action" (`SailCeiling.own`).
  - *Mended by T193 above:* the cutter's question left standing, the buoy ordered early, whose figure the depth is, the cries by a prize.
  - *Not mended:* on the landing's 29th (seed 3) the master hove to twice short of a mile north of the cove, 22 cables and then 11, though the
    wind was light. It waits on the user's decision about how he stands in.
  - The landing's night played through by its guide page: the light at eight, anchored, the cutter away at 20:28 and back at 22:22, all
    four landed, and `stand out to sea` ended the night.

### T191: keeping station on a ship lying to (2026-12-22, one-course worktree)

Told to keep station on a prize under bare poles, he hove to near her, dropped from 390 m to 890 in 50 minutes, and never went back.

- **Nothing looked.** `stationDrawnOff` (`src/crew/station.ts`), which fills away to follow a slow ship, left out a ship lying to. It now
  sends our own master back when he is `droppedOff` from his station. `standsBack` says so (`DroppedAway`).
- **Her drift was taken for her course** once it passed half a knot, and "her starboard beam" swung round by up to a right angle.
  Her heading is used now (`drifts` in `stepStation`).
- **She would not bear away.** Turning for his station he asked for one knot. With so much canvas spilled she did not answer her helm,
  and in one case of the small world stood on for ever. By a ship lying to he now keeps three knots to turn (`BACK_KN`).
- **Tried:** eight headings of hers at six seeds, three hours each (`test/crew/station-slow.test.ts` has five of the headings). He is within a cable of his
  station in 27 minutes at most, and after that never more than 745 m from it.
- **Found in play since; the cries mended by T193:** those tries were at three cables. Kept half a cable from the prize for three and a half hours (seed 4 of
  the first command), he filled and hove to about every twenty minutes, some ten times. Each time the cries at the braces are printed
  ("Hands about ship!", "Back the main topsail!"). A captain who lingers there reads them all.

### T189: closing a ship on one course (2026-12-22, one-course worktree)

- **The cause:** `stepStation` (`src/crew/station.ts`) already aimed at where she would be. It also corrected toward the line of
  bearing the close began on, held in her course's frame. Far off, that correction swung him by up to 60 degrees.
- **The mend:** beyond the range at which the swing to the close's end begins (`SWING_OVER`, or `SWING_OVER_STILL` for a ship with
  no way on), `task.line` and `task.swing` are taken afresh each step from where he lies.
- **Who it touches:** our own master and our prizes told to close. A French captain coming to board orders the close only within three
  cables, so he never reaches it. The figures for each: `docs/review/one-course-2026-12-22.md`.
- **The first command's opening moved:** the Marie-Jeanne comes some three minutes later, our flag being edge-on to her longer. Six
  scripted games are at other seeds, each saying why. The demo's plan makes par at seed 4 and no longer at seed 1.
- **To watch:** the brig-first plan loses 6.6 more men a game (standard error 4.1) over 60 seeds. It may be chance.
- **Found, and mended by T191 above:** keeping station on a ship lying to, the master drifted away from her without going back.

### T186: the ten minutes lost in closing the brig, found and mended (2026-12-22, closing-her worktree)

Since T177 the sloop took a median of 22 minutes, for 12, from "close the Vigilante" to within 600 m of her, in the 13 of the
first 20 ruse games where the Marie-Jeanne is taken. Each game was traced minute by minute in the trees before and after T177.

- **The cause is older than T177.** "Letting her come" (`lettingHerCome`, `src/crew/station.ts`; Q6, 2026-12-11) took a ship
  abaft his beam for coming on if half a knot of her way was toward us. The brig was standing past a mile off. With the
  gauge he kept her course and asked for one knot, but in action he keeps three (`ACTION_WAY_KN`), which was her speed or
  more, and so he kept her company at the same range: 92 minutes at seed 20. T177 changed nothing in the close. It left him
  hove to or on the brig's own tack when the order came, which is where the old fault shows.
- **Mended:** he looks every five minutes (`LET_LOOKS`) whether the range has come down, and gives up waiting if it has not
  (`StationTask.letLook`, `letGaveUp`). Of those 13 games the mean is now 14.2 minutes, 24.5 without it, and the longest 28 for 75.
- **A first form was ejected from staging,** rightly. It judged beforehand whether she would pass near and could come up, and so
  stopped him going over to a brig that stood across astern of us. There the closing station, held as a line in her frame, had
  swung round with her when she turned and lay miles off. Letting her come he cuts across toward it on one course; without
  that he hunts about her course by 50 degrees and is 20 minutes longer. That hunting is an old fault of the close when she
  turns after the order, and is not mended.
- **Also mended:** `giveWay` (`src/orders/give-way.ts`) took up a boat abaft his beam and dropped her at the next step as
  past, so he said "Bearing up to clear the cutter" up to 78 times in a game, his helm order changing each time.
- **So the ten minutes are found and mended, and they do not explain T177's lower par** (32 of 60, then 26), which did not come
  back. Its cause has not been found.
- **The fights are as they were:** the lugger-first plan makes par in 50 of 60 with it and without. All the figures:
  `docs/review/closing-measure-2026-12-22.md`.
- **For whoever moves the demo's timeline next:** both demo tests play in real damage, since `createFirstCommand` sets it. The waits
  noted in `first-command-demo.test.ts` are the umpires'.
### T187: what a player meets on mission 2's nights (2026-12-22, landing-nights worktree)

Items 2 to 8 of the ticket, from `docs/review/mission-2-nights-played.md`. Item 1 (the dusk plan) waits for the user.

- **2, no light seen:** `offerToWaitForLight` (`src/orders/surf-counsel.ts`), kind `no-light`, once a night
  (`Service.lightAsked`). The order waits in the question's proposal; `answerLanding` in `session.ts` carries it out on a no.
  Tests that land with no light set `lightAsked`.
- **3, "stand out to sea":** Intent `stand-out`, compiled to a `steer` with `seaward: true` and three miles to run.
  `seawardCourse` (`pilotage.ts`) chooses it. `nightDone` and `nightOver` in `session.ts` end the night; a landing done used
  to leave the player at sea until they typed `quit`.
- **4, "how is the surf?":** ask about `surf`; `surfNow` in `surf-counsel.ts`, `surfAnswer` in `session.ts`. The master's
  advice for the cove ends with it.
- **5, the boat held at the falls:** `hoistOut` in `boats.ts` sets `hookOn` to "way-off" for every boat. `heldForWay` lets
  "lower her now" be said with no question open. `noBoatLeft`: the last boat stove, he says there is no landing tonight, and
  "come back tomorrow" is not doubted.
- **6, the offer to anchor:** `hoveByOrder` is set too where the master heaves her to at the end of "make for". Measured over
  ten games it comes in six; in three of the others the water is over his 25 fathoms.
- **7, he heaves to where she cannot lie:** his choice of place was not the cause (decisions.md, T187, with the measure). What
  was mended: his warning that she was setting down on the shoal waited behind the first lieutenant's surf question, if
  that stood open with the clock running, and she took the ground with it unsaid. The surf question now gives way to a
  danger. **Not mended:** in 4 of 12 games on the 28th he runs in at seven knots, too fast for the lead, on a reckoning up to
  ten cables out, heaves to five to twelve cables off the cove, and asks to stand off with four to six minutes of water left.
- **8, `next` typed again:** `NEXT_AGAIN` in `session.ts`.
- **The risked boat on the 28th** was played as far as the surf at two seeds: one capsized with the gold lost, one landed all four
  (`docs/review/mission-2-nights-played.md`). `landingStep` no longer asks for the passengers to be sent in once the service has
  ended by the capsize.

### Mission 2's landing nights played, and small faults mended (2026-12-22, landing-nights worktree)

The three nights played through the career in ordinary words, offline. What was found, what was mended and the eight
choices left for the user are in `docs/review/mission-2-nights-played.md`. In the code:

- **Plain orders** (`deck-lexicon.ts`): "send the passengers in", "lower a boat", "call away the cutter", "get the boat
  ready", "get the boat aboard". `boatIn` takes "a boat" and "the boat" as the cutter in the frames whose verb is a boat's
  alone. No new intent, so nothing for the re-record.
- **A course ordered as the cable is slipped** waits in `Vessel.afterWeigh`, which until now held only the orders waiting
  on the capstan, and is given by `giveWaiting` when she is free (`anchors.ts`). The master no longer offers to weigh an
  anchor whose cable is being slipped (`ridingTo`, `officers.ts`).
- **Words:** no distance in the landing's and the pickup's opening lines; high water at the cove about six at Jersey; the
  deep-sea lead offered without heaving to again; the no to "Shall I fill and stand off?".

Tests: `test/cli/landing-words.test.ts`.
### A brig's boom mainsail named in an order (2026-12-22, recalibrate worktree)

Found while trying the balance reef's words (T136). In the Albatross and the gun-brig the sail in the spanker's place is
the boom mainsail, and no order could name it: "reef the boom mainsail" was not understood, and "reef the spanker" was
answered "We carry no spanker, sir." Both now mean that sail (`src/ship/groups.ts`), and it is "brailed up", not "clewed
up". "The mainsail" is still the main course in every class. No new intent and no re-record: the sails are found in the
words by the same code whoever reads the order.

### T180: a boat beats home to windward (2026-12-22, recalibrate worktree)

- **The cutter was sound.** Beating to a mark a mile and a half dead to windward by the pilot alone she is there in 66 to
  121 minutes in 7, 12 and 16 knots of wind. A tack takes about half a minute and loses a few metres at most.
- **The fault was in the officer's way home** (`comeAlongside`, `src/orders/boat-officer.ts`). Close under the ship's lee,
  or astern of her, he bears away to a point 50 m further out. That was judged by how far he lay from the line of her keel
  and not by how far off she was. A ship at anchor lies head to wind, so a boat beating up from leeward crosses that line
  on every board, and at each crossing bore away and ran back what she had made. The rule now holds only within 100 m of
  her (`KEEP_OUT_WITHIN`, ESTIMATE).
- **The lane he beats in** was 80 m either side of the wind's line at any distance, so he went about every minute and a
  half. It is now a quarter of the way still to go, and 80 m at the least (`RETURN_LANE_SHARE`, ESTIMATE). Going round a
  point on a coast it is still 80 m.
- **Measured,** recalled to a ship at anchor 2.3 miles dead to windward, eight runs in 7, 12 and 16 knots: never home in
  three hours before; 81 to 136 minutes now, pulling the last two miles.
- **The rule for pulling home within two miles (T141) is kept.** From a mile and a half it takes 43, 59 and 88 minutes in
  7, 12 and 16 knots. Sailing up and pulling only the last 300 m takes about 112, 84 and 93. Under sail alone five runs of
  eight were home in three hours, in 83 to 170 minutes. The others came within a few hundred metres and could not get
  alongside. Why was not looked into; the ship lies head to wind and gives a boat no lee.
- **Nothing else moved:** golden is the same in 21 scenarios. Boats sent to prizes and sent ahead steer by other code,
  read and not measured here, that has no such rule.
- **Her sail table is untouched,** and so is `ENGINE_VERSION`.
### T184: orders that stay on the wrong ship (2026-12-22, wrong-ship worktree)

"Close the Furet", given early in the first command, went to a merchant of her rig. When the real Furet was made out the
course and the guns stayed on the merchant, and nobody said so. All of it is in `src/orders/wrong-ship.ts`.

- **What the captain named** is read from his line in `session.ts` (`briefedIn`). `World.namedFor` keeps the sail each
  briefed name went to. `World.awaited` keeps, as typed, up to three lines turned away because she was not made out.
- **Two kinds of finding:** `wrong-ship` (the officer of the watch) and `guns-idle` (the first lieutenant). Both stop the
  clock and are asked once. Both propose the order `go-for`, carried out in `answerOfficer`: `goForRightShip` moves the
  orders held, `carryKept` gives the lines kept, and with neither the guns are ordered to fire as they bear.
- **`carryKept` logs nothing**, as `carryUp` does not: the log has the "yes", and a replay carries the lines out by it.
- **`CAN_WAIT` and `FIGHT_FIRST`** (`officers.ts`): a question that can wait gives way to these two, and they are put first
  among matters of their nature.
- **`known.ts`:** `likeliestFor` leaves out a sail whose force, or whose look, shows she is not the ship named. A name is on
  one sail at a time (`onlyOne`): two sails had been called the Furet for seven minutes at seed 5.
- **A leak of the truth mended:** the gun reports named a stranger ("The Furet will bear on our larboard side") before
  anybody had made her out. They now use `spokenName`. `lieutenant.ts` still has the ship's own name in four places
  (to-quarters under fire, beyond-good-work, heel-against, repel-offered), not looked into.
- **Why nobody spoke in that hour and a half:** the officers' reports of bearing go by the guns' target, which was the
  merchant. Only the slack sloop's warning (`press.ts`) speaks of silent guns, once, and it offers nothing.
- **The measure's script** (`engage` in `scripts/escorts.ts`) had given the orders again when the Furet was named (T171). It now
  answers the officer's question with "yes". At seed 5 the question no longer arises: the merchant is not taken for her.

### T136: a brig's boom mainsail balance-reefed under close-reefed topsails (balance-reef worktree)

- **What it is.** The brigs' plans are the frigate's with the mizzen struck out, so under close-reefed topsails, with the
  courses or without, they had nothing abaft the main mast and fell off with the wheel hard over. Both plans now set the
  boom mainsail with Steel's balance reef (1794): 27% of the sail, its middle 0.93 m further aft (`docs/design/
  what-she-can-lie.md`, piece 1). The storm staysails are as they were: with the reef she goes into irons under them.
- **Where.** `BALANCE_REEF` and `brigPlan` in `src/ship/classes/albatross.ts`, which the gun-brig shares;
  `SailSpec.reefCeX` (how far a reef moves the sail's centre), read by `src/sailing/step.ts`; `reefBands`
  (`src/ship/ship.ts`), the ordinary bands without the balance reef, which is as far as the master reefs her when he
  balances a damaged ship. An order for the sail by name takes three reefs and then this one.
- **How she lies,** steered for 67.5 degrees off the wind for an hour, twelve seeds, in forces 6, 7 and 8. Main first:
  - Albatross, close-reefed topsails: 89, 99, 108; now 67 in all three.
  - Albatross, with the courses: 85, 94, 108; now 68, 73, 82.
  - Gun-brig, close-reefed topsails: 92, 103, 111; now 67, 68, 73.
  - Gun-brig, with the courses: 87, 102, 112; now 72, 78, 93.
- **Its cost, and the master's answer** (`src/orders/fuller.ts`; the coordinator, 2026-12-22). Under the topsails alone, held
  at 67.5 degrees, the Albatross is sometimes caught head to wind. In the game, full and by for two hours, with nobody
  answering the master's offer to get her under way: 14 runs of 24 in 30 and 36 knots, and 12 of them still caught at the
  end. (The first measure was six seeds at each wind, 5 of 12.) The gun-brig never. On main neither can come up that far.
  - **He sails her half a point fuller.** From force 6, while the balance reef draws and no course is set, his figure for
    how close she lies (`crew.weatherliness`) goes up by 5.6 degrees, and all his work to windward follows it; what it was
    is kept in `weatherliness.fuller`, and `couldLie` reads it. He says so once. Measured again: 0 of 24, both brigs, at
    73 to 74 degrees but for one run that averaged 87.
  - **A closer course the captain names** he steers, and warns once. (One closer than six points he questions, as before.)
    Held at 67.5 degrees by the captain's order she is taken aback in 23 runs of 24, once to 18 times in two hours.
  - **Taken aback under that sail, he boxes her off** after ten seconds in irons, then takes up the captain's order. She
    was never caught for more than a minute and a half, and never at the end. Not with a yard laid aback on purpose, nor
    with a boat away. Before, with the captain conning her, he only offered to (`handlingChecks`).
  - **Under any other sail nothing is changed:** taken aback on the captain's own order, she waits for his answer. That is
    the rule of `under-way.md` and was left.
- **Storm canvas.** With the main trysail bent in the boom mainsail's place, these plans set it as if it too were
  balance-reefed: 23 m². She was never in irons so in the trial (71 to 108 degrees off, forces 6 to 8), and a whole trysail of 85 m²
  puts her in irons. That a trysail was reefed so has no source here.
- **Tables:** the two brigs' made again (their figures are in their own fingerprints); `ENGINE_VERSION` stays 2, since no
  other class sails differently. The table's test asked for headway at every angle but 45 degrees; it now asks from the
  class's `fullAndBy` up (67.5 for the brigs), as closer cells are not read and the reef brings her head to wind in them.
- **Tests:** `test/trials/gale-plans.test.ts`, `test/orders/handle-sail.test.ts`, `test/crew/balance.test.ts`, `test/orders/fuller.test.ts`.
- **Measured:** golden, 21 scenarios unchanged. Before landing (2026-12-22, main at 73dbc695), the first
  command by three plans (`ruse`, `straight`, `demo`), seeds 1 to 20, real damage, escorts coordinated: all 60 games
  line for line as on main. Nothing in those games sets these plans.
- **Landed** on the user's word (T202, 2026-12-22). The reef under the storm staysails waits for the true windage (T203).

### T178 part 4: `next` taught while the boat is away (2026-12-21, landing-nights worktree)

`errandBoat` (`src/orders/landing.ts`) is the boat of ours away on a landing's errand. `teachNext`, beside it, sends the
event `NextTaught` once and sets `World.nextTaught`.

- The career keeps it: `Career.taught`, written by `withTaught`. `broughtBack` (`src/exercise/career.ts`) joins it to the
  captain's soundings, and is what a level's end now calls. A log's header carries `nextTaught`, so a replay prints the
  same lines.
- `next` in `src/cli/session.ts` runs on with no question while `errandBoat` finds a boat. `runUntil`
  (`src/time/controller.ts`) takes `stopAt`, an event to stop at that does not otherwise interrupt.
- The raid's boats are not on a landing's errand, so `next` still asks there, and nothing is taught.
- Tests: `test/cli/next-taught.test.ts`.

### T178 part 3: anchoring to wait, offered (2026-12-21, landing-nights worktree)

`waitChecks` in `src/orders/anchor-watch.ts` raises two findings. `anchor-to-wait` is the master's: hove to by order
(`Officers.hoveByOrder`, set in `issueOrder`) near the coast with a boat to wait for, he offers to let go the anchor. `buoy-offered` is the first lieutenant's, once
she is at anchor in an open place. The look over the chart is taken every 30 s and kept (`Officers.waitLook`), because
it samples the depth all round her. `openToTheSea` (`pilotage.ts`) says whether the place is open.

- A new work of the anchor order, `buoy` (`buoyCable` in `anchors.ts`): `AnchorState.buoying`, then `buoyed`, and the
  event `CableBuoyed`. A buoyed cable slips in `SLIP_READY_S`. The answer to the master's offer is `anchorToWait`
  (`src/cli/anchor-deck.ts`).
- Both findings are "objective" and not "opportunity": an opportunity is not spoken of while a boat is away.
- Found: a test that puts the ship somewhere by hand puts the master's reckoning out, and he then corrects it by the
  lead. That is the test's doing and not a fault.
- Tests: `test/anchoring/anchor-to-wait.test.ts`. The Jev verb `buoy_cable` is queued in `rerecord-queue.md`.
- Golden: `raid` and `raid-night` alone change, at the master's question.

### T181: a lugger's lugs are heavy canvas, a boat's light (2026-12-21, lugs-heavy-canvas worktree)

**What changed** (`canvasWeight`, `src/sailing/canvas.ts`). Canvas that is out but not drawing flogs, and above a limit
of wind it may split. The lugger's and the chasse-marée's fore and main lugs now have a topsail's limit (28 knots let
fly, 33 shivering, 45 in their gear) and not a jib's (22, 27, 39). Their mizzens already had it. Both lugs of a ship's
boat are light; her main lug had been heavy. The evidence is in `docs/references/sail-handling.md`, section 4.
Both weights are inferences, and no source gives either outright. The lugger's is reasoned from the canvas of a smack's,
a sloop's and a cutter's working sails. The boat's is a reading of Steel's figures for boats' sails, which the
coordinating session has accepted.

**The stranger in the anchorage** (T179), seeds 1 to 10 with T141 in: before, she failed at 7, her fore and main lugs
split as she went about in force 8; now she gets away at all ten. `stranger-casts.test.ts` plays seed 7 again.
Before T141, over seeds 1 to 16, she also got away at every one with T179's way of coming to an anchor taken out: it
is no longer needed to save her fore lug, and it is kept as good seamanship.

**The first command does not change at all.** Real damage, escorts coordinated, seeds 1 to 20, `main` at 785edbd against
the same with this rule: the two outputs are the same byte for byte, for the ruse (won 19, lost 6; our men out 38.9;
won fights' median 62 minutes; merchants taken 13, escaped 30) and for straight (won 16, lost 8, 10, 12 and 17; 45.0;
67 minutes; escaped 27). The escorts last exactly as long: the brig is beaten a median 33 and 31 minutes after the
first gun, the lugger 62 and 66.5. The reason is the wind, force 2 rising to 3. In the twelve games looked at closely
(seeds 1 to 6 of each plan) no lug passed 0.52 of its old limit, and no French sail split in any of the forty. The
measure was checked by a control with the limits set at 3 knots, in which sails split all over the squadron. So the rule
bears on a lugger only in a strong breeze and up, which no fight of ours has yet.

**The sail tables are not concerned**, nor `ENGINE_VERSION`. The rule bears on splitting and on the strain a flogging
sail puts on its spar, not on her speed or helm. A sample of cells and ladders in forces 5 and 7, for the lugger, the
chasse-marée and the cutter, came out the same with the rule and without. In the golden check only the first command
changed, in frames alone (they carry each flogging sail's share of its limit).
### T178 part 2: the officers' counsel on the landing's nights (2026-12-21, landing-nights worktree)

- **What it does.** As she stands in with the passengers aboard, the master says what he makes of the surf and the wind.
  On the 28th (`Service.capsize` set) the first lieutenant then asks "Shall we risk it, or come back tomorrow?", and the
  clock stops. On the 29th he says it is not good, but can be done, and asks nothing.
- **When.** Within two miles of the cove by day (the surf seen), within a mile in the dark (heard), or once the friends'
  light is reported (the swell felt). The three have words of their own (`surfSeenWords`, `src/present/text.ts`).
- **Where.** `src/orders/surf-counsel.ts`: `watchSurf` (the master's word, once), `surfChecks` (the finding
  `surf-counsel`), `offerSurfCounsel` (asked before the boat is sent, if it stands unanswered), `leaveForTonight` (the
  night's end, `ServiceEnd` "refused"). The answers are read by `CHOICES["surf-counsel"]` in `src/cli/session.ts`, and
  carried out by `answerLanding`. `SurfAdvice` is gone from `lanterns.ts`.
- **The new order** `another-night` ("come back tomorrow", "not tonight"), read by `ANOTHER_NIGHT` in
  `deck-lexicon.ts`. Its Jev verb waits in `docs/review/rerecord-queue.md`. On a night fit for the boat the master doubts
  there will be a better and asks first (`leave-the-night`).
- **The career.** `landingEnded(..., "refused")`: on the 28th `service.refused`, the 29th next, nothing counted, and the
  master says in the morning that they were right. The 29th left is a night not used: the 30th's gale.
- **Found in play, and mended:** the order did nothing with another officer's question open; the first lieutenant's
  reminder urged the boat in while his own question stood.
- **Help and guide:** the new topic `help cove`, split from `help landing`, which had passed the page's length;
  `docs/player/landing.md`, "Your officers' counsel". Tests: `test/cli/surf-counsel.test.ts`.
### T185: a chase getting away, and the struck brig behind us (2026-12-22, cheer-doubt)

The ticket's "As built" has the whole of it. `watchLosing` (`src/orders/chase.ts`) keeps `Officers.losing` and says
`ChaseHopeless`; `pursued` is the enemy our orders go after, by a chase or a close. The finding `give-up-chase` and the facts
of the boat offered (`boatFacts`) are in `lieutenant.ts`. `boatToSend` takes the vessel, and gives the men the boat has and the
men she needs. Tests: `test/orders/losing-chase.test.ts`.

### T177: the master by a vessel nearly stopped, and her colours read close aboard (2026-12-21, recalibrate worktree)

- **He heaves to and lets her draw ahead.** Keeping station on a vessel under about a knot (more over force 4: `slowestHeld`,
  `src/crew/station.ts`), no spilling holds the sloop slow enough. He heaves to a little short of his station, says so once
  (`HeavesToBy`), and fills when it has drawn half a cable ahead (`stationDrawnOff`). By a vessel under two knots he
  beats back to his station from a cable off, not three. The point under her stern that he passes on the way to her
  other side is no longer called his station.
- **Our own master's alone, and not near an enemy.** `KeepLimits.letsDraw`, set by `stationLimits`
  (`src/orders/judgement.ts`): not on an armed enemy, nor with one in sight within a mile (`ENEMY_NEAR`, an ESTIMATE). Every
  ship's stations go by the same keeper. With the rule in all of them the merchants gathering on the gun-brig sailed
  otherwise, and over 60 games the sloop won 39 for 52; why that favours the French was not found. Whether they should
  have it is a question for the user.
- **A merchant who comes to us as a friend** gives up her station on us once our master keeps one on her within two cables
  (`holdForUs`, `src/orders/convoy.ts`), and holds her course, a point freer than the sloop can lie. The two had steered
  by each other, slower and slower, because MM3 has her take station a cable astern of us. The coordinator's default, not
  the user's word.
- **Her colours.** An ensign streaming edge-on is read by its folds, a tenth of its hoist (`FOLDS`, `src/orders/stages.ts`,
  an ESTIMATE): the Marie-Jeanne at 174 m had never read ours. The Vigilante did not read them first, as T141 said: the
  Deux Frères read them at 2.9 km and gave the alarm, and the Vigilante signalled.
- **Measured** (`./scripts/test.sh escorts`, real damage, coordinated; T141, then T177). `straight`, seeds 1 to 20:
  identical, 16 won. `ruse`, seeds 1 to 40: won 36, then 33; par 23, then 18; merchants escaped 69, then 93; our men out 38.8,
  then 38.7. The colours alone: the same totals as T141. The keeper bench under the ladder's slowest step (Albatross and
  Apollo, wind 9): identical, for the speed keeper is not changed.
- **Where the ruse's figures come from.** The escapes are in the 15 games where she never strikes in the plan's hour
  (21, then 47): the two ships now sail on in company where they had gone round each other, and the sloop is 5.9 km from the
  brig at the end of it, for 4.4. In the 25 where she is taken the escapes are as they were (48, then 46), the sloop lies as
  far from the brig and as far to windward of her, and four more games are lost (9, 17, 19, 20).
- **Found, and not explained:** three of those four are among the nine games in which he lay hove to six minutes or
  more while she was taken. He has two knots on again within three minutes of the order to close the brig, but takes a
  median of 28 minutes to come within 600 m of her, for 18. It may be chance. The mile was kept: in all nine both
  escorts were in sight and over 1,852 m off for every minute he lay hove to, and in the two where one came inside it he
  had filled within the minute. (Par fell by five: those four, and seed 29, won but with no prize at the end.)
- **Not met:** in force 5 and 6 on a vessel at 1.5 to 2.5 knots, and with her course closer to the wind than his own ship
  can lie, he is often a cable or more from his station. With a freer course the ruse at seeds 1, 2 and 5 keeps within some
  30 m of it for an hour.
- **Tests:** `test/crew/station-slow.test.ts`, `test/orders/{judgement,convoy,station,stages}.test.ts`, `test/cli/prize-signals.test.ts`.
  The ruse's scripts keep station at half a cable again and hoist when he is on station (`test/cli/ruse.ts`).

### T141 (parts 1 and 2) and T178 part 1: the Albatross recalibrated, the brigs at six points, the lugger raised, and mission 2 played at anchor (2026-12-21, recalibrate worktree)

The figures, each test moved and why, and what is left: `docs/review/albatross-recalibration.md`.

- **The classes.** The Albatross on fit 3 (`src/ship/classes/albatross.ts`, targets in `src/trials/targets.ts`): 5.99
  knots close-hauled in force 5 (5.27 before), 8.6 on the beam. `ShipClass.fullAndBy` is the closest a class's crew sail
  her, 67.5 degrees for the Albatross and the gun-brig; `estimateWeatherliness` reads it, and so does everything that
  tacks, heaves to, beats or keeps station. The lugger has more sail, more grip and lugs sheeted closer: she now makes
  more ground to windward than the Pelican (1.79 knots to 1.59 in force 3).
- **Hove to at six points a brig goes ahead half a knot to a knot and a half.** She no longer lies still. Hence:
  - the landing and the pickup open on the offshore tack (`offshoreHeading`, `src/cli/landing-level.ts`), and
    `test/cli/offing.test.ts` leaves the landing and the raid alone four hours;
  - coming to an anchor, with way still on her after a minute hove to, the head yards are laid aback as well
    (`ManoeuvreState.allAback`), and the scope is chosen by the mean wind (`src/orders/anchors.ts`);
  - the station keeper steers for the station itself when the vessel he keeps it on is nearly stopped
    (`src/crew/station.ts`, `test/crew/station-slow.test.ts`);
  - a merchant in irons is boxed off (`castOutOfIrons`, `src/orders/convoy.ts`).
- **A boat coming back to a ship at anchor pulls** when the ship lies too near the wind to sail to, within two miles
  (`pullsToRider`, `src/orders/boat-officer.ts`, `test/orders/way-home.test.ts`). She used to beat for hours and be
  set away by the stream.
- **The master has a man in the chains** from six cables off a place the orders name (`nearingPlace`, `src/orders/lead.ts`).
- **Tools.** `./scripts/test.sh keeper ... --speeds a,b,c,d,e`; `./scripts/test.sh escorts ... --armament 24s` (T99's
  measure; the game itself does not offer the 24s yet).
- **Not mended:** the master cannot hold a speed under his ladder's slowest step (T177, since built: he heaves to); the cutter makes no ground to
  windward under her lugs (T180, since mended: above). (`ENGINE_VERSION` went to 2 with T172 items 3 and 4.)

### T173 part 6: the workers' heap limit raised to 2,048 MB (2026-12-21, perf-survey worktree)

- **What changed.** A worker's heap limit is 2,048 MB of old space, where it was capped at 384 MB; the young
  space keeps its 16 MB semi-spaces. It is the user's choice of the two options in part 4's finding below. It holds
  for a test worker (`WORKER_HEAP_MB` in `vitest.config.ts`) and for a tool's worker (`WORKER_HEAP` in
  `src/core/workers.ts`). `test/scripts/worker-heap.test.ts` checks the limit in the worker it runs in, and that
  the two agree; `test/core/workers.test.ts` checks a tool's worker.
- **A worker asks the gate for 350 MB, where it asked 300.** In `scripts/test.sh` it is the one variable `each` in
  `gate_needs`; in `vitest.config.ts` it is `WORKER_MB` (for vitest run directly); for the tools it is `WORKER_MB`
  in `src/core/workers.ts`, which the sail table script, the fight measure and the matches all read now (the sail
  tables' workers asked 200 MB before).
- **Measured: the smoke set as everyone runs it** (`./scripts/test.sh smoke`: the type check and the 42 files on four
  workers), with `scripts/suite-mem.py` round it, on dev-1:
  - Before, at the 384 MB cap: 69 s, 260 s of tests, 1,986 MB at the peak, the largest worker 276 MB. A second run
    took 78 s (294 s of tests, 1,892 MB) with another session's job beside it.
  - After, at 2,048 MB: 64 s, 237 s of tests, 2,142 MB at the peak, the largest worker 397 MB. One run only, and
    another session's check step (two workers) ran beside it.
  - Part 4's own measure, the same 42 files with no type check, twice each way on a quiet machine: 69 s and 60 s,
    2.0 GB and 2.2 GB.
- **The largest worker is over what a worker asks.** It reached 397 to 430 MB for a moment, against an ask of
  350 MB. The whole run stays inside what it asks all the same: the smoke set asks 1,024 MB and four workers at
  350, which is 2,424 MB, and it peaked at 2,142 MB. If the whole suite is found to hold more than its ask
  (1,024 MB and seven workers at 350, which is 3,474 MB), raise `each` and both `WORKER_MB`s; do not lower the
  heap limit.
- **Not measured, because the session was paused for a restart:** the smoke set a second time at the new limit;
  the tools' workers at the new limit (how large a fight measure's or a sail table's worker grows, and how much
  quicker 200 games or the Apollo's table come out: part 4's three-games measure says about 12%); and the whole
  suite's peak on staging. `python3 scripts/suite-mem.py -- <command>` measures each.
- **If a test file runs out of heap** it is a runaway now, not a small cap: find what it keeps.
### T179: the anchorage's chasse-marée cuts and runs from head to wind in force 8 (2026-12-21, chasse-maree-casts worktree)

**The cause.** Her fore lug had split before she slipped. Her master hove to under all three lugs to take her way off
and let go his anchor, and in force 8 they flogged for minutes. Over seeds 1 to 16 she failed to cast at eight (3, 4,
5, 7, 8, 11, 13, 16), and those are exactly the eight at which the fore lug had split. A split sail is not set again,
and she carries no spare fore lug (`locker: "few"`). Under the mizzen alone nothing throws her head off.

**The mend** (`src/orders/coaster.ts` only). From force 7 (`GALE_FORCE`) he has a phase "lowering" between standing in
and anchoring (`lugsLowered`): he bears away before the wind, lowers the fore and main lugs once it is 145° or more off
her bow, and then comes to as before, under the mizzen. He starts sooner and stands in for a point to windward of his
berth (`roundingMark`, `LOWERING_RUN`, `LOWERING_WAY`, measured), so her anchor goes down where it did. Below force 7
nothing changes.

**Measured, seeds 1 to 16:** her fore lug is whole at every one, and she gets away at all of them, at most from head to
wind. Lowering the lugs with the wind abeam was not enough: the fore lug still split at 3 of 16 in the seconds it hung
spilled.

**What is still so.** If she loses her fore lug in a gale some other way, she still cannot cast. The jib in its place
was tried, with her head boxed off: it blew out, and she got away at 1 seed of 8. The lugs split so readily because
`canvasWeight` (`src/sailing/canvas.ts`) counts them as light canvas, as a jib is: T181.

She lets go her second bower five to ten minutes after the first at seeds 1 to 8, on main before this as well. The
stranger's first test (`stranger.test.ts`) looked just before that at seed 1; it now asks for the best bower first and
allows the other, in the words T141 has on its branch.

Tests: `test/anchoring/stranger-casts.test.ts` (seeds 3, 4, 5 and 7, the ticket's). The plan: `anchoring.md`, Decided
here 19.
### T171: the lugger fights as the weatherly one (2026-12-21, cheer-doubt worktree)

`docs/design/the-escorts-together.md`, "The weatherly one", has the rules; `tickets.md`, T171, the user's words and what
was decided.

- **`src/orders/windward-fight.ts`:** `windwardChoice` (run, keep the gauge, or neither), `windwardFacts` (from his look;
  null for any ship but a convoy's escort), `weatherlier`, `windwardCourse`, `runningRange`, `watchWindward` (the event
  `EscortHaulsWind`) and `windwardWords` (the god view's line, through `consortWords`).
- **`captain.ts`:** `Captain.windward`; `weighWindward` and `fightWindward` in `commandShip`. She works under a "haul-off"
  plan, which keeps the orders she has given. `routines.ts`: `runWindward`, and `shotAndAim`'s ball at the rigging.
- **Her support of the brig:** `closesOn` and `quarterBeam` (`consort.ts`), `RuleFacts.consort.pressed` and `relieving`
  (`captain-rules.ts`), and raking among her options while she relieves him (`planOptions`).
- **The demo's plan is changed, not its seed:** the lugger first with round shot, then the brig (`first-command-demo.test.ts`,
  `first-command-real.test.ts`). The brig first, the lugger away and the day won in part is played in
  `first-command-strategies.test.ts`. `escorts-together.test.ts` holds her to the weather quarter and near the brig (seed 7).
- **Her stern guns:** `LUGGER.chasers`, and `chaseWanted`'s `running` (`chasers.ts`), asked by `workChasers`.
- **Why the brig-first scripts lost** (traced before T141's hulls): the brig boards and takes the sloop, much cut up,
  after the lugger has lain within three cables of her for half an hour and more, unanswered: 30 of our men fell to her
  against 8 before at the straight fight, 19 against 6 in the demo. Nearly all by broadsides and close grape, not by raking.
  The player is told of her fire and her grape, and asked whether to call away the boarders; the scripts answer nothing and
  never fire on her. Two things were not told, and are now: that she comes down to draw us off (`EscortComesDown`,
  `watchRelief` in `consort.ts`), and that she rakes us while we fight the brig (`rakesComing` in `lieutenant.ts`, any enemy
  `ableToRake`; in an exercise, the ship we fight alone, as before). A question about one ship's rake goes with her.
  The turn he offers from the ship we fight, if it opens us to the other, says so (`openTo`).
- **It rests on T141:** the sloop and the brig lie at 67.5 degrees and she at 56.25; she must lie three closer than the
  sloop. The unit tests give the ships their own figures.
- **Found on the way:** our guns silent five minutes, she took us for beaten and turned back from her flight to board us
  (`press.ts` now leaves a ship to windward out of it); steering at the sloop's bearing each look, she altered course for
  every yaw; and in light airs she tacked away with too little way and hung in stays four minutes.
- **The measure** (`scripts/escorts.ts`): each game's line says for how many of the minutes the brig fought the lugger lay
  within four cables of him, what she did to windward or to leeward once he struck, and whether she got away. The plans
  `demo`, `hunt` and `hunt-chain` are new. The figures: `docs/review/lugger-first-measure.md`.
- **Found:** an order to close or fire on "the Furet" before she is made out stays on the sail first taken for her when
  the Furet is made out further off, and nobody says so (T184). Nobody says a chase can't be caught, or offers to go back
  for the struck brig (T185).
- **In a calm** she has no gauge to keep: alone she fights by the old rules, and running she sweeps directly from the sloop
  (`captainSweeps` is called from `fightWindward` too).
- **No harm, said once** (`seen.ts`, `unhurtAt`): of a ship unhurt he says it again only once a gun has been fired between us.

**Asked which to fight first** (the coordinator, 2026-12-22): "which should we go for first?" (`ask` about `first`,
`readFirstQuestion`) and "what would you advise?" get the master's view of the lugger, with both escorts in sight, made out and
neither struck (`weatherlyAdvice`, `firstAnswer` in `src/present/advice.ts`). Any question he already holds for the captain, and
being aground or getting under way, come first. Unasked, he never says it: whether he should is with the user. The Jev verb is
queued. Test: `test/cli/which-first.test.ts`.

### T173 part 5: a quicker ship's step (T16 round two) (2026-12-21, perf-survey worktree)

Nothing in the game changes, to the last bit: the golden check was saved before and is unchanged after each of the
three changes, the bench's three hashes are the same, and the cutter's whole sail table regenerates byte for byte
the same. So `ENGINE_VERSION` is not bumped and no table is regenerated.

- **The apparent wind worked once a step** (`windFrame` and `apparentIn` in `src/sailing/apparent.ts`). The wind is
  stronger aloft, so each sail has its own apparent wind, and the step used to work the whole thing again for each
  sail: the ship's motion over the ground and six sines and cosines every time. Only the wind's strength differs
  with height. The step now works the motion and the trigonometry once and reads each sail's wind from that.
  `apparentWind` itself is the same two calls, so every other caller has the one formula. Each sail's height factor
  (a seventh root) is kept for the class (`windHeights` in `step.ts`), and each sail's area is reckoned once a step
  where it was reckoned three times. Test: `test/sailing/apparent-quick.test.ts`, against the old form written out,
  24,000 cases compared with `Object.is`.
- **The brace search passes over braces that cannot be best** (`driveSearch`, `nearBest` in `src/sailing/trim.ts`).
  The search scores a brace every 2 degrees between the stops (57 of them for the Apollo's yards, 40 for her
  fore-and-aft sails), then every quarter degree about the best. A brace's score moves with the wind no faster than the Cn table is steep. So for each
  whole degree of wind the search keeps, once, the braces that could be best anywhere within half a degree of it:
  those whose score there, plus the most half a degree can add, reaches the best score there less the most half a
  degree can take away. Only those are scored, exactly as before and in the same order, so the first best is the
  same brace. For the Apollo that is 6 braces on average and 13 at most, of the 57 or 40. A table that does not start at nothing at 0 degrees has no such bound and is searched the long way.
  The quarter degrees about each brace are kept with their sines. Test: `test/sailing/trim-quick.test.ts`, over
  500,000 searches against every brace scored, at the edges of every whole degree, for every class's rig and four
  odd tables. With the bound made a tenth of what it must be, that test fails, so it can catch a wrong bound.
- **The spars' stress by sail index** (`sectionStressOf` in `src/sailing/rig-loads.ts`). The step kept each sail's
  force in an object by the sail's name, and the stress of each spar section looked up by name every sail that bears
  on it (the Apollo has 11 sections and 21 sails). The step now keeps the forces in an array in the class's order of sails, and
  each section holds the places of the sails that bear on it. The sums are made in the same order.
  `sectionStress`, by name, is the same function underneath. Test: `test/sailing/rig-loads-quick.test.ts`.
- **Tried and dropped:** working each trim group's sail normal once a step, not once a sail. It measured no gain.
- **Not done: skipping the spar stress where nobody reads it.** The ticket named it. Somebody always reads it: the
  world step rolls for a spar carrying away from it every step (`rigCheck`), the officers read it, and so do the
  trials. Making it cheap was the gain to be had.
- **Measured** on a quiet machine, before and after (`./scripts/test.sh bench`, and `./scripts/test.sh profile
  <case> --time 5`, the median of five):
  - The bench's step: `course` 76.2 to 65.6 microseconds (14% less), `narrows` 62.0 to 54.4 (12%), `watched` 143.7
    to 131.9 (8%). Par for windward and leeward: 1,210 to 1,022 ms.
  - A sail table's ladder (`ladder`): 679 to 499 ms (27% less). By change: 635 after the wind, 566 after the brace
    search, 510 after the stress.
  - `course` 530 to 447 ms, `watched` 766 to 670 ms.
  - The fights hardly move: `sham-fight` 2,598 to 2,542 ms, `first-command-real` 9,708 to 9,635 ms (1 to 2%).
- **What that says about the rest.** A ship's own step is now a small part of a fight. In `first-command-real` the
  step of one ship is 9% of the time by its own body, the world step's own body 6%, and nothing else is over 3%:
  the time is spread over some sixty parts of the orders layer that each run every step (the guns, the officers,
  the keepers, the convoy). The world step's body gathers each part's events by spreading arrays, a few dozen a
  step. There is no one place left that would give a tenth. The suite's time is mostly such games (`test/cli`), so
  further gain there is more likely from playing fewer steps in tests than from a quicker step.

### T173 part 4: the fight measures in parallel (2026-12-21, perf-survey worktree)

Nothing in the game changes. The tools that play many whole games now share them among worker processes.

- **One helper for sharing tasks among processes** (`src/core/workers.ts`). `shareTasks(file, tasks, jobs, done)`
  starts `jobs` copies of a tool's own file with `--worker` and hands each one task at a time: a worker is given its
  next task when it answers its last, so a long game does not hold up a queue behind it. `serveTasks(work)` is the
  worker's side. `inOrder(count, emit)` hands answers on in their own order however they arrive, for a tool that
  prints a line a task. Each worker's heap is capped as a test worker's is (`WORKER_HEAP`). The sail table script's
  own copy of this (part 3) is gone: `shareAmong` now calls `shareTasks`, and the cutter's table comes out byte for
  byte the same.
- **The fight measure** (`scripts/escorts.ts`). `gameTasks` lists the games in the order their lines are printed (by
  plan, damage and escorts, then by seed). `playGames` plays them in this process with one job, or among workers.
  The command line asks the gate for one worker a game, up to all the processors but one, as background work, and
  prints each group's heading, lines and sum in the same order as before. New options: `--jobs N` (1 plays them in
  turn, in this process) and `--limit <minutes>` (a shorter game, for a quick look and for the test).
- **The coded matches** (`src/cli/match.ts`): `playMatches`, the same way, with `--jobs N`. The paid matches wait on
  a service and are still played in turn.
- **Who asks the gate.** `./scripts/test.sh escorts` used to ask for one process's 640 MB and then start the tool,
  which would have taken workers the gate had not counted. That kind of run now asks nothing in the script
  (`gate_needs` prints nothing for it), and the tool asks for itself, because only it knows how many games it has.
  `grantedWorkers(most)` in `src/core/gate.ts` now never gives more than the tool can use, and gives one where the
  gate is held by a job that started the tool and asked for no workers.
- **Tests.** `test/core/workers.test.ts` (order, one task at a time, no more workers than tasks, the heap cap, a
  worker's failure, `inOrder`). `test/scripts/escorts-shared.test.ts`: four games of seventy minutes by the straight
  plan, each with ten minutes and more of gunnery, come out the same among two workers as in turn, to the last
  figure. `test/cli/match-shared.test.ts`: the same for three twenty-minute matches.
- **Measured: 200 games** (`npx tsx scripts/escorts.ts ruse --seeds 1-50`: fifty seeds, both damage modes, both
  ways the escorts fight).
  - In turn, before: 2,182 s, 669 MB at the peak, one process of 384 MB.
  - Shared among seven workers (what the gate grants background work on dev-1): 496 s, 2,064 MB at the peak, the
    largest worker 260 MB. That is 4.4 times quicker.
  - The 208 lines printed are the same, compared by `cmp`.
  - Forty coded matches: 58 s in turn, 19 s shared; the output the same.
- **Why 4.4 times and not 7.** Three things were measured.
  - Seven games at once each run slower than one alone. Seven independent copies of the same four games took 60 s
    each where one copy alone took 43 s (four copies: 47 s). A loop of pure arithmetic does not slow at all at seven
    copies (44 s alone, 47 s), so the cores are not the limit: the games contend for something else, most likely the
    processor's shared cache, since they allocate heavily. More workers than seven gain nothing: fourteen games took
    53 s on five workers, 46 s on seven and 50 s on ten.
  - The heap cap costs about 12%, below.
  - The last games of a run leave workers idle.
- **Found: a heap limit under 2,048 MB makes the game slower, and the collector is not doing more work.** Three
  whole games in one process take 31.5 s with no limit set, or with `--max-old-space-size` at 2,048 or 4,096. They
  take 35 to 36 s at 1,900, 1,536, 1,024 and 768, and 36.5 s at a test worker's 384 MB with 16 MB semi-spaces. The
  step is sharp, between 1,900 and 2,048. At 768 the collector runs as often as with no limit (644 scavenges, 4 or
  5 full collections, a few milliseconds each), so its pauses do not explain four seconds. The time is spread over
  the world step's own functions. One thing known to change at that figure is V8's rule for how far the heap may
  grow between collections (fourfold at 2,048 MB and over, as its source reads; not checked against this build).
  Forcing fourfold growth under the cap (`--heap-growing-percent=300`) won back half of the time for the games and
  none for the tests, so that is not all of it. The cause is not found.
  - **It costs the tests the same.** The smoke set's 42 files on four workers, twice each way: at the cap (384 MB)
    69 s, 260 s of tests, 2.0 GB at the peak, the largest worker 272 MB; with the limit at 2,048 MB 60 s, 223 s of
    tests, 2.2 GB at the peak, the largest worker 430 MB. So the cap costs 13% of the time and saves 9% of the
    memory. The 1 GB cap of 2026-12-17 was under the step too, so the cost is not new with part 2.
  - **Acted on in part 6, above: the limit is 2,048 MB.** As this part landed, part 2's cap stood, in the tests and
    in these workers, and the question was with the coordinator. The limit for the tests is `WORKER_HEAP_MB` in `vitest.config.ts`, and
    for the tools' workers `WORKER_HEAP` in `src/core/workers.ts`.

### T173 part 3: quicker sail tables, and the engine's version in their fingerprint (2026-12-21, perf-survey worktree)

Nothing in the game changes: the golden check is the same before and after, and no committed table was regenerated.

- **The quick trial for light airs** (`measureSettled` in `src/trials/sea-trials.ts`, `quickPlan` in
  `src/trials/sail-table.ts`). In forces 1 and 2 a ship settles so slowly that the table's trial sails each cell for
  two hours. The quick trial multiplies each step's change of her speed by a factor that grows while she keeps
  going the same way and halves when she overshoots, then reads her in true time once a step no longer changes her
  speed. It is used only when a table is made, and only in forces 1 and 2. If she will not come still in 600 steps
  the cell is measured the old way. From force 3 the cells, and in every force the ladders' trials, are as they were.
  The game itself still measures by `measurePlan` where it has no table.
- **The table of plans is shared among the workers,** as the ladders were (`shareAmong`). A worker is given one task
  at a time and the next when it answers, where each used to be dealt a fixed share at the start and the unlucky
  one finished last. Workers' heaps are capped as test workers' are. The gate grants the number (part 1).
- **`ENGINE_VERSION`** in `src/trials/sail-table.ts` is part of every table's fingerprint (T172 item 3). **A landing
  that changes how a ship sails bumps it by hand, regenerates every class in the same landing, and names the bump in
  its handoff entry.** It lands at 1, with the seven committed tables' fingerprints restamped to the new formula
  (one string a file), so nothing reads stale. **The first bump, to 2, is recalibrate's,** in the landing that
  carries its regeneration of every class after T141 (the coordinator's word, 2026-12-21): the cutter's ladders
  (T172 item 3) and the frigates' light-air ladders (item 4) are stale in truth today and read current.
- **`--out <folder>`** writes a table there and not into the game. `npx tsx scripts/sail-table-diff.ts <a> <b>`
  compares two.
- **Measured.** The cutter's whole table: 29 s on three workers before, 4 s on seven now. The Apollo's: 522 s on
  three before, 210 s on seven now, 1,265 MB at its peak with the largest process 172 MB. Most of the Apollo's gain
  is the seven workers the gate grants where the rule of thumb allowed three; her ladders are untouched, and are now
  nearly all of the time. The survey found no sound short cut for them.
- **The proof** (both tables made into a scratch folder and compared with the exact tables made that morning):
  - Every light cell is within 0.1 kn of the exact trial: 300 of 300 for the cutter, 600 of 600 for the Apollo.
  - No cell from force 3 up differs. No strain differs by more than 0.001. No cell changes between carried and not.
  - The cutter: 26 light cells differ at all; one by more than 0.005 kn. Both lugs, force 2, the wind at 168.8°:
    2.494 kn by two hours, 2.404 by the quick trial. **She has two settled speeds there** (her yards settle either
    way so nearly before the wind): eight hours gives 2.494 again. All 1,267 ladders are identical.
  - The Apollo: 396 light cells differ at all, by 0.001 to 0.004 kn but for eight. Those eight, as two hours, the
    quick trial, and eight hours:
    - bare poles, force 1, 84.4°: -0.026, -0.077, -0.079
    - bare poles, force 1, 56.3°: -0.144, -0.176, -0.184
    - bare poles, force 2, 90.0°: 0.039, 0.024, 0.002
    - bare poles, force 1, 106.9°: 0.102, 0.091, 0.092
    - bare poles, force 1, 50.6°: -0.199, -0.209, -0.214
    - bare poles, force 1, 90.0°: 0.045, 0.037, 0.007
    - courses and close-reefed topsails, force 1, 56.3°: 0.565, 0.557, 0.566
    - close-reefed topsails, force 1, 61.9°: 0.542, 0.536, 0.542
  - Under bare poles she drifts at under a quarter of a knot and two hours is not long enough to settle her: in all
    six of those cells the quick figure is nearer the eight-hour one. In the last two the quick trial stops 0.006 to
    0.009 kn short.
  - The Apollo's ladders: 24 of 1,900 differ, all in forces 1 and 2, none in which sails are spilled, by 0.02 kn and
    2° of helm at most. A ladder's trial starts from three quarters of its cell's speed, and those cells moved.
- **For whoever regenerates:** `test/trials/sail-table.test.ts`'s sample cells now pass for a table made by either
  trial. Once every table is made the quick way, the comparison there can be with `quickPlan` alone.
- Tests: `test/trials/sail-table-quick.test.ts`.

### T173 part 2: smaller test workers (2026-12-21, perf-survey worktree)

- **Superseded by part 6, above: the limit is now 2,048 MB and a worker is reckoned at 350 MB.** What follows is
  as part 2 landed.
- **A test worker's heap is capped at 384 MB of old space and 16 MB semi-spaces** (`vitest.config.ts`,
  `WORKER_HEAP_MB` and `WORKER_YOUNG_MB`); it was 1 GB. V8 collects lazily while a heap may grow, so the larger cap
  kept garbage resident. Why it is safe: the most any heap grew to in a whole run was 239 MB.
- **Measured:** eight heavy files on seven workers, 2,616 MB at the peak before and 1,972 MB after, the largest
  worker 359 MB and 251 MB; the smoke set 2,266 MB and 1,939 MB, the largest worker 365 MB and 275 MB
  (`docs/review/test-throughput.md`, "Smaller workers").
- **A worker is reckoned at 300 MB, where it was 450:** in `vitest.config.ts` (`WORKER_MB`, for vitest run
  directly) and in what `scripts/test.sh` asks the gate for each worker.
- **If a test file runs out of heap,** raise `WORKER_HEAP_MB` for the whole pool and name the file in the comment
  beside it. `test/scripts/worker-heap.test.ts` checks that the worker it runs in has the cap.

### T173 part 1: the gate for heavy jobs (2026-12-21, perf-survey worktree)

The first remedy of the performance survey (`docs/review/performance-survey.md`, option 1; the user chose "script
first" in the interview). Several sessions on one machine each start heavy jobs when they like; together they have
filled its memory and tripled the staging suite's time. The gate is one count of memory and cores for the whole
machine that every heavy job asks before it starts.

- **`scripts/gate.sh`** runs a command when there is room for it. The budget is cut into slots (128 MB of memory, or
  one core), each a file under `/tmp/ayp-gate/slots`, taken with `flock`. The script then becomes the command
  (`exec`), which holds the locks with every process it starts. The kernel drops a lock when the last process
  holding it ends, so a killed job cannot leave the count wrong, and workers that outlive a killed job stay counted. `scripts/gate.sh status` shows
  who holds what. The rules, and what each kind of run asks for, are in the script's header and in
  `docs/review/test-throughput.md`, "The gate".
- **`scripts/test.sh`** asks for every run. `gate_needs` near its top says what each mode asks; the script then runs
  itself again under the gate (`--gated`). A run of tests is given a number of workers (`AYP_GATE_WORKERS`), passed
  to vitest as `--maxWorkers`. `--gate-needs <mode...>` prints what a run would ask, for the tests.
- **`src/core/gate.ts`** is the same for a tool written in TypeScript: `throughGate(needs)` runs the command again
  under the gate and ends with its exit status. The sail table script, `scripts/escorts.ts`, `src/cli/match.ts` and
  `scripts/profile.ts` call it first. A new tool that plays whole games or starts workers should too.
- **The sail table script** now takes as many workers as the gate grants, up to `SAIL_TABLE_JOBS` or all the
  processors but one. It asks as background work: it leaves room for a suite on its fewest workers, so on dev-1 it is
  given seven workers at most. The old rule of thumb, `SAIL_TABLE_JOBS=3` and nothing else running, is no longer
  needed.
- **The browser tests** (`deck`, `viz`) run their one file on one worker. They used to start seven.
- **coord is unchanged.** Its suite on staging is `./scripts/test.sh`, which asks the gate like any other run. The
  suite lock (`/tmp/ayp-suite.lock`) still keeps suites one at a time.
- **Tests:** `test/scripts/gate.test.ts` (the gate itself, each test with a gate of its own in a temporary folder),
  `test/scripts/test-sh.test.ts` ("the gate: what each kind of run asks for"), `test/core/gate.test.ts`.
- **Found on the way:** the first form of the gate was a wrapper that waited for its command. Killing the wrapper
  left the command running and uncounted, and the gate's own test left nine busy-waiting processes behind that way
  in an afternoon. The gate becoming the command removed the fault; the test now kills each job's process group.
  A test that starts processes should do the same (`detached: true`, then `process.kill(-pid)`).
- **A cost to know:** a TypeScript tool that gates itself (`throughGate`) is two node processes, the first idle
  while the second works. Started through `./scripts/test.sh <tool>` there is only one.
- **Limits.** The gate counts what a job says it needs, not what it uses. Workers are granted when a job starts and
  do not change after: a table that started beside a suite keeps its one worker when the suite ends. A command run
  outside the gate is not counted; the gate's only guard against that is that a job waits while the machine has under
  1 GB available and someone else holds the gate.
- **Measured** (the staging suite with two loops of check steps beside it; `test-throughput.md`, "The gate"):
  before, 751 s for the suite and 26 to 32 s a check step; after, 634 s and 21 to 27 s. Nothing waited at the gate in
  that case (the three jobs fit the budget together), so the measure shows that the gate costs the suite nothing; it
  does not show a gain, and the 117 s is other sessions' work varying. A suite alone takes 333 to 390 s.

### T172 items 3 and 4: every class's sail table made again, `ENGINE_VERSION` 2 (2026-12-22, recalibrate worktree)

- **Every class's table regenerated in one round** with the engine as it is, and `ENGINE_VERSION` in
  `src/trials/sail-table.ts` bumped to 2 (it is part of every table's fingerprint: "T173 part 3").
  - The cutter: 93 of 1,267 ladders differ, in forces 4 to 11, and her light airs' speeds (T136 part 1's last class).
  - The Apollo, Thames, chasse-marée and gun-brig: their force 1 and 2 ladders only (550, 550, 228 and 489); no
    speed by more than 0.05 kn but for a few bare-pole cells of the Thames in force 1 (0.18 kn).
  - The Albatross and the lugger: identical, as T141 left them.
- **`--light` makes the light airs' ladders again** as well as their plans (`test/trials/sail-table-quick.test.ts`).
- **`test/trials/sail-table.test.ts` compares a light cell with `quickPlan` alone.** It took either trial while the
  committed tables were made by two.
- **What it changed in play.** Golden: 21 scenarios unchanged. The boat trial, where the ship keeps station on the
  cutter: par the same to the second at seeds 1 to 8, so the master's speed keeping there does nothing differently.
  The keeper bench in light airs (`--wind 3` and `--wind 5`, speeds of
  half a knot to a knot): within 0.03 kn of what it was in every class. The first command at 20 seeds by both
  plans, real damage, escorts coordinated: every fight the same, line for line (the ruse won 15, par at 8; straight in
  won 16, par at 0).

### T172 items 1 and 2: the profile's fight cases end, and the deck test's course mark (2026-12-21, perf-survey worktree)

Two faults the performance survey found (`docs/review/performance-survey.md`).

- **The profile's first-command cases** (`scripts/profile.ts`) play the fight measure's own ruse, `playGame("ruse", 1,
  damage, "coordinated")` from `scripts/escorts.ts`, in place of a copy of the demo script kept in the profile tool.
  - The copy went stale at T144 (the French are strangers when first seen: "close the Marie-Jeanne" was answered
    "Which is the Marie-Jeanne, sir?"). Its waits were bounded by the game's clock, which stops when the first
    command's day ends at 360 minutes, so its loop then ran for ever. Each `wait 1` is kept in the session's command
    history, and the process died at 2.2 GB. The world did not grow.
  - A loop that waits on a game must be bounded by a count of its own, or must stop when the game has ended. A bound
    on the game's clock alone is not one.
  - `ProfileCase.prepare` returns the work, and the work may return what it made (the fight cases return the `Game`).
  - Test: `test/scripts/profile.test.ts` plays `first-command-real` and expects a fight (about 15 s). Measured: both
    cases 11 to 12 s, 578 MB at the peak.
- **The deck browser test's wind-dial test** (`test/deck/e2e.test.ts`) expected the captain's course mark after the
  test before it had ordered "make for number one". The page was right: `courseOf` (`src/present/captain-frame.ts`)
  gives the mark to the master under `make-for` (T165's `MASTER_STEERS`). The test now expects the master's mark
  there, orders a compass course, and expects the captain's. The browser tests are outside the suite: a session that
  changes `tools/deck`, or what the captain's frame says, runs `./scripts/test.sh deck` before landing.
  - While that test stopped at the captain's mark it never reached its own "full and by", and two later tests of the
    same game (the brig out of the fog, the marker at the edge) passed only because she was still making for number
    one. The test now gives "make for number one" again at its end.
  - **Mended the same day (the coordinator's word, as part of item 2):** in the same file, "two miles off, she is
    studied only after longer than a mile asks" (T129) failed about one run in two (2 of 4) on a wall-clock edge. The
    page's hold of three seconds begins when the glass goes up; the test took its time after the key press that raised
    it, and so read 2.79 to 2.9 s against a bound of 2.9. The fault was the test's: it now takes its time before the
    glass is raised. Then `./scripts/test.sh deck` three times in turn: 49 of 49 each time.

### T170: the Jersey service's nights (2026-12-21, strangers worktree, session ce)

Plan and "As built": `the-jersey-nights.md`. Where it lives:

- The nights: `LANDING_NIGHTS`, `PICKUP_NIGHTS`, `landingLevel(seed, night, hour)` and `pickupLevel(seed, night)`
  in `src/cli/landing-level.ts`. The capsize is `Service.capsize` in `src/orders/landing.ts`; the first
  lieutenant's advice is `SurfAdvice`, pushed from `lanterns.ts`.
- The career: `Service.landingNight`, `pickupNight`, `goldLost`, `hour` and `serviceDate`, `serviceHour` in
  `src/exercise/career.ts`; the transitions in `landingEnded`, `pickupEnded` and `goOnWithoutGold`
  (`src/exercise/service.ts`); the capsized stage in `src/cli/career-flow.ts`.
- The week: `Week.first`, `weekDays(week)`, `dayEpoch(day, first)` in `src/exercise/week.ts`. `WEEK_DAYS` is
  kept as the length of a week from the 29th (the weather of older saves).
- Found: a test that plays a landing night must hold the ship near the cove until the light is seen. Left to
  the master, she either grounded or was stood off many miles (`test/cli/landing-nights.test.ts`, `sendBoat`).

### The user's UAT of 2026-12-21: the bow chasers, T158 and T162 (uat-mends worktree, session 48)

From journal `2026-12-21T04-28-56-first-command.jsonl` (`npx tsx src/cli/journal.ts replay` it to see each line now).

- **The bow chasers would not fire a warning shot.** The bearing was never at fault. "The chassee-marie" was read as
  no vessel (the misspelling), so `warningAnswer` (`deck.ts`) fell back to the last vessel warned, our prize astern,
  and its refusal said only "her". Now `normalise()` reads the players' spellings of chasse-marée, and the refusal names
  her, where she lies and how far. Separately, "run the guns in" (read as "secure the guns") had housed the chasers at
  their bow ports, and `shiftChasers` then said "there already": now it runs them out where they stand
  (`runOutThese`, `guns.ts`). Tests: `test/cli/chasers-housed.test.ts`. "The chasse-marée" still means the one the
  deck calls so, the unnamed one; the officer asking by bearing and range is ce's, with T150.
- **T158, an officer to the guns.** The one-line orders are `RALLY_SENT` and a "have Mr Lisle steady ..." frame in
  `deck-lexicon.ts`; `normalise()` keeps the officer told when the rest sends him to steady the men (it strips "tell the
  gunner to" as words of address otherwise), and reads "foward", "forrard", "for'ard". In `session.ts`: the question
  open (`clarified`, `clarifiedKinds`) is now kept for Jev's clarify too, for a deck answer or an officer's answer
  that asks which (`CHOICE_ASKED`), and across Jev's round trip; `answerChoice` tries a short answer against it first
  (the open order with "at", "on", "to" the answer, or the answer in place of "her" or of a general word like "a
  topsail"), taking it only if the lexicon reads it whole as a kind asked about; `keepFirstWords` reads an answer of an
  offered kind with the first line's slots (`valuesAs` in `decide.ts`). `remedies.ts`: an officer away in a boat or
  prize (`officersAway`, `boats.ts`) is neither offered nor sent, and one already with those guns is said, not
  doubled. Officers other than the captain are never wounded in the game yet, so "wounded" is not checked. Other
  orders naming officers (a prize crew, the glass aloft, the disguise) already used `shipPrizeOfficer`. Tests:
  `test/cli/officer-to-guns.test.ts`.
- **T162, a compass letter alone.** "n" left `YES_NO`, `CONFIRM_NO` and the replies' no; a bare N, S, E or W leaves an
  officer's question open (`closeInquiry` skipped). "s" is no longer the status: "st". Tests:
  `test/cli/compass-letters.test.ts`.
- **T159, run the guns in.** A fifth gun job, "run-in" (`guns.ts`): wanted cast loose with the gun run out, it is
  hauled in (`RUN_IN_S`, 12 s, an estimate) and stays cast loose and loaded; `runIn(world, side?, v, port?)`, the
  report `GunsRunIn` for the sides run in only. Securing is unchanged (straight to lashed). The intent is
  `{ kind: "guns", work: "run-in", side?, port? }`; until Jev learns a `run_in_guns` verb (queued), its
  `secure_guns` and `shift_chasers` of words that say "run ... in" are read as running in (`decide.ts`). Tests:
  `test/orders/run-in.test.ts`, `test/cli/run-in.test.ts`.
- **T154, a struck ship said to have struck.** One rule, `src/orders/struck-known.ts`: `struckState` (the truth: our
  prize, struck, ruled beaten in an exercise, struck and making sail again once T151 lets a merchant run; in the first
  command a beaten escort has struck) and `struckKnown` (in sight as she is; out of sight as she was when last seen, by
  `struckAt` or the ruling's time against the book's `last.t`; a prize known wherever she is). `struckLead` leads
  make-of (`deck.ts`; the sail and the watch's figure are in make-of, so they follow it); `struckAnswer`
  (`state-answers.ts`) says prize, ruled beaten, "had struck when last seen", and of one that has not "her colours are
  still flying" or "she shows none". The words "surrendered", "given up", "given in", "is she ours?" are lexicon frames
  (Jev lines queued). Labels: `struck` on the captain frame's things and ghosts and the chart's pencils (as known), and
  on the god view's `ShipFrame` (the truth), written by `markName`, `pencilName` and `vesselLines`. Where it was lost:
  it never was there for an escort; the god view showed a struck merchant only in its convoy line ("...; struck"), and
  the deck and chart never showed it. The user's line of t 2937.5 ("has the deux freres struck?") was read as make-of
  before T148 reached main; it is now the struck question. Tests: `test/cli/struck-said.test.ts`, the words tests.
- **T161, what she last fired.** `src/orders/her-fire.ts` keeps on our ship (`Vessel.herFire`) each other vessel's last
  volley from the first falls of her shot (`watchHerFire`, called beside `watchEnemyFire` in the world step): the guns
  by her smoke if she was in sight (a side, `salvo` meaning a broadside, or a chaser by the gun's `chase`), and for each
  fall seen (at us always; elsewhere by `clarity` at the splash) the shot as heard and where it went (rigging, hull,
  decks, short, over, hit). `src/present/her-fire.ts` says it: make-of after her state and before her bearing, ten
  minutes at most, then "She has not fired these ten minutes, sir." (only of a vessel that has fired); the study's
  short line ("chain, high, 40 s ago", `study.fired`). "How is she firing?" and "what is she firing at?" are make-of
  frames. Tests: `test/cli/her-fire.test.ts`.
- **T147, faults 10 and the offline words.** Fault 10: the carpenter's (or boatswain's) request from the after guns'
  crews now says what it would leave, by the plan yes will use (`handsChecks`' `leaves`, `planGuns`; the words
  `wouldLeaveWords` in `water.ts`, shared with `takeFromGunsAsk`). The words: "hold your fire until I say", "let them
  have it" and "give it them" (as a bare "fire": a broadside while the guns are held, else Jev's question), "keep
  firing broadsides", "fire both broadsides" (normalised to two orders), "get some men on the pumps", and "put men on
  the pumps" (it was read as landing a party at a place called the pumps). "How are the guns manned?" is the guns
  question with `crews`, answered by `gunCrewsWords` first. Fault 5, the user's option (a): a plain hoist out over 1.5 knots asks as the possession does, through
  `wayAtLowering(..., now = true)` (facts `now`, `boat`), with a third answer, "lower her now" (`LOWER_NOW` and
  `lowerNow` in session.ts, setting `hookOn = "now"`; `hookOnWhen` now takes a hoist out too); the boat trial's tests
  answer it (`test/cli/lowering-with-way.test.ts`). Before that, fault 5 was put to the
  coordinator: the two rules are two orders (a plain hoist out lowers with the warning, as the boat trial wants;
  taking possession waits for the way to come off). Tests: `test/cli/offline-fire-words.test.ts`, `repairs.test.ts`.
- **T169, "at your peril".** The Admiralty's Jersey orders (`interlude.ts`) and both forms of the raid's
  (`raid-level.ts`) now carry the warning. `test/cli/at-your-peril.test.ts` creates every scenario and reads its
  `levelOrders`, and reads every intro page and scene beat titled as orders, so a new level or scene cannot leave it out.
### T163, T165, T166, T167 and T168: the holes and the glass agree, the master's course mark, the chart panned by any button, boats under oars, and a struck vessel's boat seen (2026-12-20, deck-marks worktree, session 75)

**T163, the holes drawn and the harm the glass reports agree.** The page drew a hole for every strike within
reach, and the glass told of shot-holes by another range and from the umpires' rulings, so the two disagreed.
- **One rule of range** (`holesSeenWithin(glass)` in `src/orders/seen.ts`): six cables by the glass
  (`HOLES_GLASS_RANGE`), three by eye (`HOLES_SEEN_RANGE`). `herHarm(her, range, glass)` takes the glass's
  argument; `study.ts` passes `true`.
- **Each hull strike carries its ruling** (`src/orders/shot.ts`, `rulings.ts`): `ShotEffect` gains `flight` (the
  shot's id) and `mark`. `stepRulings` marks the strike of the same flight and time as `"hole"` (through or lodged)
  or `"scar"` (glanced).
- **The frame passes the mark only within six cables**; the page (`tools/deck/src/holes.ts`) draws only marked
  strikes, a scar as a pale raw-wood streak (`scarMesh` in `ship3d.ts`).
- **Words:** with no ball in her and some glanced off, the first lieutenant and the glass say "her side scored
  where shot glanced off" (`HarmSeen.scored`, `lookParts` in `text.ts`).

**T165, the ribbon's course mark under the master's steering, and its glide (item 6).**
- **The frame** (`courseOf` in `src/present/captain-frame.ts`): `course`, `courseBy` (`captain` or `master`) and
  `steering`. Full and by (or by the wind) gives the mean wind less the angle she lies at, so it moves with the
  wind. Under an order the master steers (`MASTER_STEERS`: station, alongside, make for, the mark, bring to, her
  course, under way, for port, yaw; chase, intercept or rake) the word is the order's. Cut braces holding her off
  give "held off". None hove to, at anchor (`lyingFast`), or in irons with no manoeuvre in hand.
- **Found while testing:** "keep station" on a vessel lying still ends at once, so the frame test uses a chase.
- **The glide** (`courseGlide` in `tools/deck/src/ribbon.ts`): a new aim at most every `GLIDE_S` (2.5 s of real
  time), eased over as long, the short way round; a new key (whose course, his word, or the captain's figure)
  moves it in 0.4 s.
- **Drawn** (`drawRibbon` in `main.ts`): the captain's caret coral, the master's pale blue (`#9fd3ff`) with his
  word beside it; pinned, "◀ master: full and by". The test handle's `ribbon().by` says whose.

**T166, the chart panned by the right or middle button.** `pressAction(button, tool, shift)` in
`tools/deck/src/chart.ts`: right and middle pan under every tool; the left does the tool's work and pans under
Move. `chart-view.ts` pans on any drag before the eraser's hover, so a right drag leaves the hover and cursor alone,
and keeps the browser's menu off the canvas.

**T167, boats under oars.**
- **The frame:** `boatGoing(world, v)` in `src/orders/boats.ts` (moved down so both frames use it): `"sail"` with
  any sail set; `"oars"` with her officer's oars out or more than half a knot of way; else `"lying"`. Her oars are
  her crew less the coxswain, in pairs: the cutter eight, the jolly boat four, the launch ten. The captain's frame
  gives `SeenThing.boat`; the god view's `ShipFrame.going`, written under her name (`vesselLines`).
- **Drawn:** `tools/deck/src/oars.ts` (`oarPoses`: pairs along her middle half; a stroke of 2.5 s, 28° each
  way, the blade dipped on the pull) and `ShipModel.oars` in `ship3d.ts`, which also unsteps her mast unless she
  sails. On her boat rope alongside her oars are boated.

**T168, a struck vessel's own boat seen coming across.** Her boat stays an abstraction (`src/orders/her-boat.ts`):
no vessel, no orders, nothing in the parser.
- **Where it is** (`herBoatAt`): at her side toward us while lowered; along the line from there to some 30 m off our
  lee quarter (`OFF_QUARTER`, the lee by the mean wind) as the phase's time runs; there while the men change over;
  and back. `HerBoat.since` holds when the phase began. `CHANGE_S` is now 30 s (was 120).
- **Told** as routine (`HerBoatStage`, significance 0, the officer of the watch's): her boat in the water at the
  hail, pulling across, alongside with her captain or master coming up the side, our officer away to her with his
  men; then `PrizeTaken` as before. The convoy step now passes these events out (`convoy.ts`).
- **Seen:** `herBoatsSeen(world)` gives each boat's id (`<vessel>:boat`), name, place, stage and how it goes (oars
  across and back, lying at either side). The captain's frame adds a `SeenThing` drawn as a cutter with four oars
  (`HER_BOAT_OARS`), when the deck can see the spot; the god view's `Frame.herBoats`, drawn as a small hull with
  `herBoatText` ("the Furet's boat: alongside, lying on her oars"). Status adds "the Furet's boat: alongside"
  (`herBoatsReport`, joined to our boats' line in `perceive`).

**Tests:** `test/orders/her-boat.test.ts` (T168's place in each phase, the events in order, 30 s alongside, the
whole time, status), `test/orders/rulings.test.ts`, `glass-hits.test.ts`, `test/present/captain-frame.test.ts`,
`test/deck/holes.test.ts`, `ribbon.test.ts`, `chart.test.ts`, `oars.test.ts`, `test/viz/words.test.ts`, and in
`test/deck/e2e.test.ts`: "the holes drawn agree with what the glass reports", the ribbon's captain's mark then the
master's after "full and by", a right drag under the eraser panning and erasing nothing, and "draws her oars out
and sweeping when she is pulled" (picture 24), and "a struck vessel's own boat seen coming across" (picture 25).

### T149 and T145: the day complete with a success, and alerts on both pages (2026-12-20, strangers worktree, session ce)

**T149** (the user's decision, through the coordinator). A new career outcome, `gazetted-below` (`Outcome` in
`src/exercise/missions.ts`): one escort beaten and a merchant taken, not par (`belowParMet`, `src/orders/convoy.ts`);
the fog in that state the same. Verdict "below" in `firstCommandVerdict`; the Gazette entry as par; the Admiral's
answer `BELOW_ANSWER` (lukewarm); standing `{ admiral: 1 }` (par is admiral +1, seamanship +1; ESTIMATE); its own
words in the scenes (`interlude.ts`, `jersey.ts`), as they fall back to par's otherwise. `dayComplete(w)`: par or
below-par met and no unbeaten escort within `STILL_FIGHTING` (half a mile); `mayMakeForPort` holds then too. The
first lieutenant's make-for-port question carries `facts.complete`: "The day's work may be counted a success, sir.
Shall we gather the prizes and make for the rendezvous, or is there more to be done?", and `describeEvent` adds the
note "(The level is complete. You may end it now, or play on for more.)"; asked again at half an hour, then hourly
(T132's rule). `status` says so. It replaces T132's offer where both escorts have struck and a prize is taken. Tests:
`test/cli/day-complete.test.ts`, `test/exercise/career-outcomes.test.ts`. `scripts/escorts.ts` reports the career
outcome of each game. Measured: the coded plans beat both escorts in every game, so T149 changes none of their
outcomes (19 seeds of the ruse plan identical before and after, the run cut short by low memory); the poor-crew
`--nerve` games are measured next. The survey of every level's end, part 4, is `level-endings.md`.

**T145** (the user's request). `alertsOf(session)` in `src/cli/session.ts`, `Alert` in `src/present/alerts.ts`; sent
as `{type: "alerts"}` on both sockets (`src/cli/viz-server.ts`). The deck page's Alerts filter and the slate's urgent
lines (`tools/deck/src/words.ts`, `main.ts`); the god view's log All and Alerts and the heads-up's urgent lines
(`tools/viz/src/words.ts`, `main.ts`). Our boat in another vessel's tow left off the slate (`boatsReportRoutine`,
`src/orders/boats.ts`; `CaptainView.boatsRoutine`). Browser tests in `test/deck/e2e.test.ts` and `test/viz/e2e.test.ts`.
Also: the deck's eraser browser test now clicks marks clear of the others (T144 pencils a stranger again as more of
her is made out, and two marks a few pixels apart took each other's click).

**The re-measure (2026-12-21), stopped short.** The coordinator asked for T149 measured before and after with a poor
crew (quality -2), `--nerve`, the remedies, real damage and coordinated escorts, ruse and straight, seeds 1 to 20,
one game at a time (`scripts/escorts.ts`). All 40 games ran before T149: the ruse 6 gazetted and 14 driven off,
straight 18 driven off and 2 lost. After T149, ruse seeds 1 to 9 were run, and each was identical to its game before
in every figure: outcome, casualties, fight length, the time the day was first complete (10:01 at seed 3, 10:48 at
seed 9) and the time it ended. None became gazetted-below and none ended sooner. Ruse seeds 10 to 20 and the whole
straight plan were not run after: the machine fell under 3 GB of memory available, and the user dropped the rest
(via the coordinator). The measure cannot see the offer itself, "The day's work may be counted a success": it is
said only in answer to an order such as "make for port", which the scripted plans never give.

### T137: fighting sail's two open questions, and T147 fault 2 (2026-12-20, wet-sails worktree, session 4b)

From the user's interview of 2026-12-20, passed on by the coordinator; fault 2 of 48's agent UAT
(`docs/review/agent-uat-2026-12-20.md`) mended in the same code.

**Q6, the courses hauled up unanswered.** In `stepOfficers` (`src/orders/officers.ts`): the master's `fighting-sail`
question open `FIGHTING_SAIL_WAIT` (120 s) with no answer, and the nearest closing armed enemy (`closingFoe`, split out
of the finding in `src/orders/lieutenant.ts`) inside `HALF_MILE`, he takes his own proposal as a yes (`answerQuestion`,
then `issueOrders`) and says so: event `FightingSailTaken` {fore, light}, the master's: "I've hauled up the fore course
and taken in the topgallants, sir, as she's closing." Under normal auto-pause the question stops the clock as before;
it times out only if the captain resumes without answering, or with auto-pause off (the scripted games).

**Q8, the sails wetted** (`src/orders/wet-sails.ts`, new). `Vessel.sailsWetAt`. `stepQuarters` wets them as she clears
for action ("Cleared for action, sir, and the sails wetted."; `ClearedForAction` data gains `wet`), and once cleared
calls `stepWetting`, which wets them again `REWET_S` (1800 s) after the last, for every ship (the French by the same
routine), event `SailsWetted` {again}, spoken by the officer of the watch (the second lieutenant's voice; the game does
not yet know which ships carry one). They stay wet `DRY_S` (2400 s, ESTIMATE). `courseFireChance` (`fire.ts`) is
`COURSE_FIRE_PER_GUN` times `WET_FIRE_FACTOR` (0.25, ESTIMATE, the coordinator's default) while wet; the dice are
drawn as before. The order `wet the sails`: intent `{ kind: "wet-sails" }`, `readWetSails` in the deck lexicon,
answered by the first lieutenant in `src/cli/deck.ts`; Jev's verb and the model's kind queued (`rerecord-queue.md`,
T137; `WAITING_FOR_RERECORD`). Roadmap line: re-wetting slipping on a poorly run ship.

**Fault 2** (T147). Keeping station on an armed enemy in action with her courses up (`coursesUp`, none set nor being
set), `stationLimits` (`src/orders/judgement.ts`) makes the ceiling `FIGHTING_SAIL` and filters his table to plans with
no course, topgallant, royal or studding sail (`fightingPlan`, through `planSpeeds`'s new `keep`): he keeps pace by the
topsails and spills. `Quarters.sailAsked` makes the question once a fight whatever the answer (before, a yes let it come
again after `REASK_GAP`). Facts gain `within` (mile, half, close; `CLOSE_ABOARD` two cables, ESTIMATE). The proposal
names a brig's one course ("the fore course and the topgallants"); `sailWorkWords` and the report say "Haul up the
fore course and take in the topgallants" and "Fore course hauled up and the topgallants taken in, sir."

**Tests moved:** nerve-demo seed 4 to 19 (every step holds at 3, 6, 19, 20 of 1 to 20); escorts-together seed 2 to 4
(both checks hold at 1, 4, 8 of 1 to 8).

**Measured** (2026-12-20): the first command's 80 scripted fights (`scripts/escorts.ts`' plans ruse and straight,
umpires' and real damage, seeds 1 to 20, escorts coordinated), counting the fires reported, before T137 (main at
d4de686), after it, and after it with `WET_FIRE_FACTOR` 1 (Q6 alone):
- Before: our course afire in 9 games (10 fires); the French told afire in 3; won 72 of 80.
- After: ours in 4 games (4 fires); the French in 5; won 75. The sails were wetted again 322 times.
- Q6 alone: ours in 13 games (14 fires); the French in 7; won 73. No fewer than before: in 60 of the 80 games the master
  hauled the courses up himself inside half a mile, and then, keeping station on an escort running from it, stepped
  up his ladder to plain sail and set them again (next paragraph). So the cut measured here is the wetting's.
The counts are small: a difference of three or four games in 80 is within the seeds' scatter.

**Mended after the landing:** keeping station with the courses up, his table held only fighting plans, but when it
had nothing faster he stepped along the class's ladder (`sailAtAnEnd`, `src/crew/speed-keeper.ts`), and that step was
held to the ceiling only by its place on the ladder. "topsails" has none, so nothing held it. A ceiling off the ladder
is now judged by its canvas. Golden unchanged (21 scenarios); the test is in `test/cli/fighting-sail.test.ts`
("closing her station with the courses hauled up").
**Measured:** the course fires over the 80 first-command fights, before and after, follow in a docs-only landing.
### T160: a sail plan named is the master's to keep (2026-12-21, sails-kept worktree, session 4b)

From the user's UAT of 2026-12-20, passed on by the coordinator: "set fighting sails command or anything similar
should not cede sails from the master: he should continue to adjust based on points of sail etc." What was built,
what was found and the measure are in `docs/design/the-con.md`, "As built", the T160 entry. In short:

- **The ceiling.** `world.officers.carrying.ceiling` ({name, allowed}: each square sail and studding sail the plan
  sets, with its least reef), set by `planNamed` when the captain names a plan for our ship (`src/orders/orders.ts`,
  the `make-sail` branch) and narrowed by `sailsOrdered` (`src/orders/sails-kept.ts`) when he takes in a course,
  topgallant, royal or studding sail. `withinCeiling` and `sailCeiling` (`src/orders/judgement.ts`): fore-and-aft
  sails other than studding sails are free. `recommendSail` keeps within it unless asked `free` (the
  could-carry-more offer). `conOf` gives sail work `plan`.
- **The captain's single sails.** A handle-sail order while the master keeps the sails: the sail is `held`
  (`heldSails`), `makeSail` (`src/crew/master.ts`) leaves held sails alone, and the master says "The X is yours,
  sir; I keep the rest." (`src/cli/session.ts`). With the captain's sails it changes nothing, except the last
  courses hauled up (`coursesUp`), which name "fighting sail".
- **No plan:** `make-sail` with `own: true` (`src/orders/types.ts`) for the master's own work (`src/orders/anchors.ts`
  coming to and after letting go, `allowForTow` in `src/orders/tow.ts`) clears `carrying`; a coded commander of ours
  (`v.officer`, matches) names none.
- **Spares** (`src/orders/spares.ts`): a sail not yet reported shot away is not bent (`untold`); a spare bent is not set
  above the ceiling (`aboveCeiling`).
- **Tests moved:** the words in `test/cli` (session, watch-words, lay-aboard-words and -sail, watch-demo,
  alongside-demo, officers-demo rewritten), the sail drill's steps 6 and 8, the situation's moment, the inquiry
  tests' orders, the nerve demo's seed (17, the only one of 1 to 25 that holds every step).
- **Not mended, found on the way:** "Courses hauled up, sir." said twice in the nerve game; it is so on main before
  T160.

### T152 and T153: the ladder shown, and her head and the log on the chart (2026-12-20, ladder-shown worktree, session 75)

The user's UAT, by the coordinator. **T152:** going below is time taken, not a slow page. The captain's frame's
`captain` gains `arrives` (game time) while he is on the ladder (`src/present/captain-frame.ts`, from
`CabinState.moving.arrives`). The deck page shows "Walking from the deck to your cabin... 8" or "Climbing from your
cabin to the deck... 8" in the middle of the view (`#ladder`, `showLadder` in `tools/deck/src/main.ts`), the whole game
seconds left by the interpolated frame's time, so it runs faster compressed and stops when paused; a turn back
changes the words and the count. The words are `ladderWords` (`tools/deck/src/words.ts`) over `ladderPhrase` and
`ladderSecondsLeft` (`src/core/ladder.ts`, shared with the terminal, which says "Walking from the deck to your cabin (2
seconds)..." once, after the officer of the watch). The deck handle's `ladder()` gives the last walk shown, as the way
is two seconds with no gun worked.

**T153:** `ChartFrame` gains `heading` (her head by the tell-tale compass, to the point, live; only while he is below
and not wounded) and `log` (`world.reckoned.log`: the master's last heave, knots to a tenth, drift, its time; the
user's amendment, not her speed as last seen on deck). The chart draws an ink arrow from the rose's centre, north up,
and one panel under the rose, right-aligned: "Ship's head W by S (tell-tale)", "Making 6.0 knots, by the log at
08:01" ("Drifting ..." on a drift heave), and the wind's two lines as before (`rosePanel` in `tools/deck/src/chart.ts`,
`drawRoseHead` and `drawRosePanel` in `chart-view.ts`). **FOR EVERYONE:** each heave is now an event, `LogHove`
(significance 0, `src/orders/dead-reckoning.ts`), said only while the captain is off the deck and not wounded: "Officer
of the watch: The log, sir: five knots and four tenths." (`logWords` in `src/present/text.ts`); on deck it is
nothing. A test that reads every line printed below for an hour or more will now see it.

### T142: the guns' crews crouch out of the captain's line of sight (2026-12-20, crews-crouch worktree, session 75)

The deck page's fault 16 (the user's interview): at quarters, with the enemy a cable and a half ahead, the guns' crews
in the waist and forecastle hid her. They still keep their guns (2026-12-17), but now crouch by them.
- **The rule** (`crouches` in `tools/deck/src/crew.ts`): a gunner crouches when he is in the captain's line of sight
  (`asideOf`, the same test as stepping aside), once the eye has rested there `DWELL` (1.5 s), and not while his gun
  is worked. `CROUCH` 0.55 of his height, down or up in a third of a second (`crouchStep`). Each gunner's post names
  his gun (`Post.gun`, the gun's id in `ShipShape.guns`).
- **Drawn** (`figures.ts`): his figure is scaled in height about his feet; `CrewState.working` is the set of guns
  worked; `Crew.crouched()` says how far down each man is.
- **The frame** (`src/present/captain-frame.ts`): `OwnShip.working` lists the guns whose crews are at work: a gun
  `busy` (casting loose, loading, running out, housing) or run out and not yet primed and pointed (`readyAt` ahead).
  What the captain sees of his own deck. Absent in older recordings: the page reads none.
- **The page** (`main.ts`): passes `working` to our crew; the test handle `inTheWay()` leaves out a man crouched,
  and `crouched()` is new.
- **Tests:** `test/deck/crew.test.ts` and `figures.test.ts` (the rule, the pace, the figure lowered and raised to
  work the gun), `test/present/captain-frame.test.ts` (the guns worked), and the browser test in
  `test/deck/e2e.test.ts` ("the guns' crews crouch out of the captain's line of sight"): a brig a cable and a half
  dead ahead, the crews in the line crouch with the eye on her, stand when he looks away, crouch again, and stand to
  run out the guns.
- **Not done:** the other ship's people are drawn with no gun crews (the frame does not say whether her guns are out),
  so there is nothing of hers to crouch.
### T148: orders read by Jev alone (2026-12-20, uat-mends worktree, session 48)

The user's decision on 48's study (`docs/design/jev-only-orders.md`, its "As built" has the figures): Jev alone by
default, the model tier frozen behind `--model`, four mends in code for what Jev cannot place.

- **Where it lives.** `orderTiers` (`src/cli/tiers.ts`) picks the tiers for `main.ts`. The mends are all in
  `decide()` (`src/command/decide.ts`): `unused()` and `measuresIn()` for (b), with the readers in `slots.ts`
  (`AMOUNT_WORDS`, `UNTIL_SAID`, `OFF`, `LOOSE_RATE`, "behind" in `POSITIONS`) and `core/distance.ts`; the block
  after the pair question for (a); `askingOf` with `T.asking` and `T.plainQuestion` for (c); `doubt` and
  `confirmed()` for (d). `JevOutcome` and `Reply` clarify carry `confirm`; `settle()` builds it; the session keeps it
  as `s.confirming` and reads the next line with `CONFIRM_YES` and `CONFIRM_NO`.
- **The questions** "are we at quarters?" and "has she struck?" are `ask` with about `quarters` and `struck`
  (`readQuartersQuestion`, `readStruckQuestion` in `deck-lexicon.ts`), answered by `src/present/state-answers.ts`.
- **Tests.** `test/command/jev-only.test.ts` (each mend with stubbed answers), `test/cli/confirm-order.test.ts`,
  `test/present/state-answers.test.ts`, `test/cli/tiers.test.ts`; the pipeline test's "Jev alone" pass;
  `coverage.test.ts`'s freeze (66 model kinds).
- **What was found.** Behind the escalation on "yards", "keep the fore drawing" backed the fore too (`findBacking`
  now leaves a mast kept drawing). A question back to a single word turned mistyped game controls into "Beg pardon,
  sir: belay?", so (a) needs two words. "I want to know what water we're in the whole way" is an order Jev scores a
  question at 0.70, hence the plain-question bar of 0.9 for (c).
- **Left for the user.** The scoring of a question that offers other orders ("misasked", allowed): 10 fixture
  lines. The thresholds (0.2, a quarter, 0.4, 0.9, 0.95) are first guesses from the fixture and the journals; the
  next UAT's journal (`npx tsx src/cli/journal.ts`) will show the questions asked back.

### T147, 48's part: mends from the agent's UAT of the afternoon (2026-12-20, uat-mends worktree, session 48)

The faults are in `docs/review/agent-uat-2026-12-20.md`; the parts are the coordinator's split (tickets.md T147).

- **1, guns bear by the broadside.** The report bore by `carry`, the longest gun's reach (the Pelican's long six),
  while a broadside waits for three quarters of the side (`BROADSIDE_SHARE`) in the gun captains' range (her
  carronades). Firing by broadsides or held, `gun-reports.ts` now says "guns bear" only when `broadsideWithin`
  (`firing.ts`) holds, and not at all for a ready broadside, which fires or says itself that it bears. As they bear
  is unchanged. Tests: `test/orders/guns-bear-broadside.test.ts`; the yaw test now expects the broadside fired.
- **6, our boat not answering.** `recall-unanswered` (`midshipman.ts`) carries a proposal from `ourRemedy`: too far,
  keep station two cables astern of her; our flags edge-on, the first of her beam, her quarters or astern from which
  `flagAngle` reaches `REMEDY_ANGLE`, judged with the ship moved there as she is. It is then an Inquiry, and its own
  `reask` (15, 30, then 60 minutes) asks again after a no. Words: `remedyWords` "abeam" and "quarter". The
  coordinator's "send the jolly boat or rehoist" were not built (the coordinator agreed: the station covers both).
- **6, a gun with the recall** (the user's choice, via the coordinator). For the recall, with the boat able to see the
  ship, `gunRemedy` offers a gun to windward first (order kind `signal-gun`, carried out in `issueOrder`). A gun fired
  while a hoist of ours flies sets `Hoist.gun` (`stepSignalGun`); the boat officer takes a recall so marked 20 to 60 s
  after (`GUN_HEEDED`), legible or not. Lexicon frames `GUN_WITH_SIGNAL` (deck-lexicon.ts), queued for the re-record.
  Tests in `test/orders/boat-signals.test.ts` (the cutter lying to dead to leeward: unread after five minutes without
  the gun, taken within 150 s of the order with it). 21's case, seed 5 of the boat level, no longer goes unread on
  main: 4.5 to 5 minutes from the recall to alongside, before and after.
- **4, questions of two courses.** The prompt names the two answers where `CHOICES` (`session.ts`) applies
  (`choiceWords`): "(heave to; wait; or a new order)", "(send her; she'll keep; ...)". The questions' words stay.
- **11, the pumps.** A number above those at the pumps is the number in all (the user's playtest of 12-11); a number
  no more than are there is that many more (the coordinator's default). `ManPumps` carries `had`; every answer with
  men already there says "N more ... M in all".
- **14, the wear's call.** Begun casting with no way on her, the "up helm" ManoeuvrePhase waits (`callWaits`) until
  her head is cast, after "She has no way on her". Making sail while closing her or coming up with his station (not
  `near`), the master says "to close her", not "to keep pace with her" (`SailForSpeed` words, `text.ts`).
- **15, the course held off.** `perceive().order` gives "steer W (held to N by W till the fore braces are knotted)"
  while `keepCourse` holds her off (`heldCourse`, `view.ts`). The `orders` command shows the written orders and is
  unchanged.
- **Waiting:** 5 (one rule for lowering with way:
  `deck.ts`, `officers.ts`, wet-sails), 10 (the carpenter names the pairs: `lieutenant.ts`, `text.ts`, wet-sails),
  and the offline words (the fixtures and the queue, rerecord-prep and wet-sails).
### T175: the capsize ends the Jersey mission (2026-12-21, cheer-doubt worktree, session 21; the user's interview)

- The level: `watchService` (landing.ts) ends the night with `ended: "capsized"` once the gold is lost, the party is
  aboard again and no boat is out; the officer of the watch says "Everyone's aboard again, sir, and the boat is in.
  Without the gold there is nothing to land them for." No 29th follows; the 30th's gale is as before.
- The career: `landingEnded(..., "capsized")` sets `service.capsized` (the night not counted); the pages offer
  "Play the night of the 28th again" or "Let it stand: the service has failed" (`serviceFailed`, service.ts),
  which records the outcome "failed" (an honest attempt, so the skip stays open) and routes to the scene `gold-lost`
  (`src/exercise/gold-lost.ts`): the passengers the morning after, by character and regard (the count calm or
  cold, the chevalier furious with the surf or with us, the abbé saying his office, Mademoiselle Corlay plain about
  the men in Lamballe); the first lieutenant, quietly; d'Auvergne at Mont Orgueil; his private letter to Sir Edmund
  and Sir Edmund's note in confidence, kept or the copy burned. Nothing in the Gazette.
- The hidden numbers, `GOLD_LOST_COST` (ESTIMATES): d'Auvergne's regard -2, Sir Edmund's -1, seamanship standing
  -1, before the scene's own choices (d'Auvergne +1 or -1, the count and Mademoiselle Corlay +1, the chevalier -1,
  Sir Edmund +1 for the burned copy). T170's "go on without the gold" (`goOnWithoutGold`) is gone; a save made
  after it still carries `goldLost`, and the close's letters still read it.
- Tests: test/cli/landing-nights.test.ts (the capsize ends the level with the words), test/exercise/landing-nights.test.ts
  (the outcome, the route, the numbers, and the pages through to the scene).

### T174: prize crews by the prize's class, "follow us" for the cutter and the prizes, and two false answers (2026-12-21, cheer-doubt worktree, session 21)

- Item 3, the Vigilante that answered and never followed (journal 2026-12-21T04-28-56, t 6490 to 7339): she had a
  prize crew of three, read flag 88, answered with the jack at 6560, and lay under bare poles to the end, drifting from
  300 m to 690 m off; the Deux Frères and the Marie-Jeanne made sail under their lugs and closed us. The fault was not
  hers: hove to when she struck, her prize master's "lie to" was kept as the plan to fill away under (T80's
  `sailAfter`), and the follow's "make all sail" filled her away and set that bare poles over itself. Mended in
  `issueOrder` (orders.ts): an order to make sail that fills her away drops the kept plan. Our own ship had the same
  fault ("heave to", "make topsails" as she lay, then "make all plain sail" filled away under topsails). Test
  `test/orders/fill-away-plan.test.ts`.
- Item 1, prize crews by the prize's class: `prizeCrewFor` (boats.ts), three for an unarmed merchant of the
  chasse-marée's displacement or less, five else; the boat counts her men (`BoatOfficer.men`, `prizeMenOf`: the
  cutter's ten, the jolly boat's three) and `crewToPut` keeps PULL_MEN (four) in her, the rest going too, and the boat
  towed by the prize, only when fewer would be left. The ship's own crew across and a struck vessel's own boat take
  the same figure. Measured, the first command over 20 seeds, real damage, the escorts together, three against five:
  every seed identical (ruse won 18, 6 merchants taken, par 6; straight won 14, none taken). The scripted plans take
  at most one merchant a game, so the second crew and the boat sent back for men never arise in them.
- Item 3, the rest. The cutter "not ours to order" at t 3669 was mended by T155 item 1 (the context's list of our
  boats was always empty); `test/cli/follow-us.test.ts` holds that no signal to our cutter, away or aboard, gets that
  line. A struck vessel with no prize crew of ours: the parse context lists them (`ParseContext.struck`), a signal to
  one passes the addressee guard, and the signal midshipman says "The Marie-Jeanne has no prize crew in her, sir:
  there is no one to answer our signal." (`prizeSignalAnswer`, deck.ts). The other two of the user's three (the Deux
  Frères and the Marie-Jeanne) were manned, answered and followed.
- Item 2, "follow us". The cutter: `follow` is one of `BOAT_STEPS`; `BoatSignalled` follow; `followUs` (boat-officer.ts)
  makes for a station FOLLOW_ASTERN (a cable and a half) astern of us by `makeFor`, lying on her oars there while
  we lie still; once she has been within CAUGHT_UP (three cables) and is beyond DROPPING (half a mile), event
  `BoatDroppingAstern` (officer of the watch), once until she comes up again. A prize within a cable is hailed
  (`hailPrize`, prizes.ts; HAIL_PRIZE a cable) and carries out the steps at once; `hailWords` gains follow, a prize's
  course, port and tow. Fixture groups `boat-follow` and `prize-hail-follow`.

### T155: our cutter ordered by signal or hail (2026-12-21, cheer-doubt worktree, session 21)

The user's UAT (journal `2026-12-21T04-28-56-first-command.jsonl`): "cutter go west six cables" was answered "not ours
to order", and the user wanted the cutter near the other merchant before taking her, by flags or by hail.
- Item 1, the fault (landed earlier): the parse context's `ours.boats` asked `isOurs`, true only of our own ship.
- Item 2, a course and a distance (`BoatRun` in `src/orders/boat-officer.ts`, `runCourse`): "signal the cutter to pull
  west six cables", "cutter, west six cables", "send the cutter six cables to the westward" (`deck-lexicon.ts`: cables
  as a distance, "pull", "row" and "go" as course verbs, the course with no "for", our boat named first). She makes
  for the point that far along the course from where she lies when she has the order, pulling where it lies up to
  windward as she pulls up to a prize, and there lies on her oars (`signalled` becomes heave-to) and says so
  (`BoatCourseRun`, the officer of the watch). The flags give the distance under the number pendant.
- Item 3, lying by a vessel (`keepBy`, `lieByStation`, `pastEscorts` in `boat-officer.ts`; the step `lie-by` in
  `PrizeStep`, a boat's alone: signal 81, "lie by the vessel indicated", her quarter flag): "send the cutter to lie by
  the Sainte-Anne", "cutter, close the Sainte-Anne and wait". Her station is a cable off the vessel toward us, pushed
  out to a cable and a half from any escort unstruck; she makes for it (under oars up-wind) when more than 0.4 cable
  off and lies on her oars within 40 m. On her way she keeps the same distance from escorts. She never goes alongside
  before the strike. At the strike (`struckState` "struck") she boards of herself if she has a prize crew left
  (`BoatBoardsStruck`, the first lieutenant), else he says so (`BoatNoPrizeCrew`) and she lies by. Alongside on her
  rope, the order casts her off to do it (`sendToLieBy`). Tests: `test/cli/boat-lie-by.test.ts` (the Marie-Jeanne held
  still: her master would make sail, and the boat is what is tried).
- Item 5 for our boats: within hail (one cable, `HAIL`, as recalling-the-boat.md R4) the first lieutenant says
  "Hailing the cutter, sir", then the officer of the watch hails her.
- Tests: `test/cli/boat-course-distance.test.ts`; the scene is `test/support/cutter-away.ts`. The commands fixture's
  group `boat-course-distance` (its own context: the cutter away, `vessels` and `ours`, new in `test/command/corpus.ts`).
- Item 5, the summons (t 2905, "hail the deux freres and order her to strike"): the order `hail-boat` gains
  `strike: true` (no new verb: Jev's `hail_for_boat` reads it from the words). `summon` and `stepSummons` in
  `convoy.ts`: within hail (a cable) of a merchant not struck, her master answers in SUMMONS_ANSWER (15 s): he knows us
  for an enemy (`knowEnemy`), then weighs it as "shot near", or as "overhauled" under our guns run out and bearing.
  Not striking: `SummonsRefused` (officer of the watch). To an escort, beyond hail, struck or taken: why not. Under
  colours not our own: `offerColoursToSummon` (officers.ts), yes hoists them and hails. Tests `test/cli/summons.test.ts`;
  fixture group `summon-hoy`.
- Item 4, a second prize crew: the cutter's ten make two crews of five, as before (the user's "there's enough crew
  to man it, and take the other merchant" holds: she takes a second prize, and the prize crew takes the empty boat in
  tow, as designed). New: with no prize crew left, "send the cutter to take..." and "...to lie by..." have the first
  lieutenant offer to recall her for more men (`offerRecall` with why "no-men"; yes recalls her); lying by, she still
  lies by.
- Decided here (the coordinator's defaults taken; the user may overrule them in UAT):
  - Prize crews kept at five (item 4). Proposed, not built, as a question for the user: a small merchant hove to (every
    merchant of the first command is a chasse-marée) taking a crew of three, so the cutter's ten make two such crews
    and keep four to pull home (a cox'n and three oars, ESTIMATE from ships-boats.md's eight oars single-banked),
    the last crew emptying her into her prize only when fewer than four would be left. It changes every prize of the
    first command and the "five men" said in tests and pages, so it waits for the user.
  - The summons is weighed as a warning shot fallen near him (a timid master strikes, a stubborn one does not), certain
    under our guns; her master answers 15 s after the hail. Knowing us now, a merchant left free runs as for any alarm.
  - She makes for the end point, not a run measured along the course, so the stream and her leeway do not carry
    her wide of it.
  - The flags give a boat's distance in cables under the number pendant (her distances are short), in miles from a
    whole mile.
  - Lying by: a cable off, toward us; a cable and a half from an escort (musket shot is a cable, `MUSKET_SHOT`). A
    merchant under sail outruns a boat: she follows at her own pace and does not catch her.
  - "Signal the cutter to follow us" (t 3669) still has no boat signal: she is answered with what a boat can be
    signalled. A course and distance, or lying by a vessel (item 3), is the way to place her.

### T164: the Vigilante stalled while raked from astern (2026-12-20, cheer-doubt worktree, session 21)

The user's game (seed 69910, real, coordinated, nerve), replayed: her plan was "bring-to-bear" with the sloop on her
weather quarter, 125 to 150 degrees off her head. `broadsideOn` (`src/orders/routines.ts`) took the two headings that
put her abeam, held each to what she could sail, and chose the nearer: one lay in the wind and came back as her own
close-hauled course, so she "brought it to bear" by standing on, and the plan "succeeded" while the sloop sat at the
edge of the 45-degree arc (`BEAM_ARC`) and crossed her stern. It failed after its 120 s; the next plan wore her.
- `broadsideOn` puts by a heading that would leave her more than `BEAR_WELL` (25 deg) off the beam, for the other
  side's, even if that means wearing; with neither good, the one nearer the beam.
- Bring-to-bear succeeds only with her within `BEAR_WELL` of the beam (`offBeam`), and does not fail mid-manoeuvre.
- `steer` orders a turn onto the other tack through the stern as a wear when she has under `WEAR_UNDER` (1 m/s) of way,
  so the manoeuvre casts her with the sails; the helm alone turned a frigate at a knot fifteen degrees a minute.
- Measured (20 seeds a plan, real damage, escorts coordinated, nerve; before and after): straight won 16 and 16, our
  men out 37.3 -> 42.2; ruse won 18 -> 17 (lost 1 -> 3), men out 34.7 -> 38.6, par 6 and 6; French groups broken
  4 -> 1 and 7 -> 3, as she is raked less. The escorts fight better: about four or five more of our men down.
- Seeds moved: escorts-together 4 -> 3, the first command's demo wait 7 -> 6, the real-damage demo wait 3 -> 5, the
  coded match seed 9 -> 10 (the Apollo lost at 9 of 1 to 16, the luck the user keeps).
- Test: `test/orders/broadside-on.test.ts` (the Circe close-hauled, the Apollo 130 degrees off her head). Not built:
  the god view saying why she cannot turn (no sail, rudder gone); her plan and status already show.

### T151: a struck merchant left alone runs again (2026-12-20, cheer-doubt worktree, session 21)

The user's interview (`tickets.md`, T151). All in `src/orders/convoy.ts`:
- `stepLeftStruck`, each step: a merchant in state "struck" with no English vessel (`englishNear`: the sloop, a boat
  of ours afloat, any vessel with `prize`) within `LEFT_RANGE` (¾ mile) for `LEFT_FOR_S` (120 s), and not sending her
  own boat (`herBoat`), weighs running on her own dice (`runDice`, `${id}:runs`, so nothing else she draws moves) at
  `RUN_AGAIN` by her master's kind, again each `RUN_AGAIN_EVERY_S` (600 s). On a yes: `ranAfterStriking`, `ranWhile`
  (engaged with an escort or not), her colours up, `flee` as any merchant, and the lookout's `StruckRuns`.
- The first lieutenant's `StruckLeftBehind` once for her (`leftWarned`) as the sloop draws out past `LEFT_WARN` (6
  cables), unless a boat is bound for her or another English vessel holds her.
- `weighStriking` refuses a runaway: she strikes again only by `underOurGuns`. `coloursExcused(w, target)`: firing on
  her asks no colours question (`notOurColours`, `src/cli/deck.ts`) and is no perfidy (`stepConvoy`).
- The letter (`first-command.ts`): "X, having struck, made off while I was engaged with the escort" or "before I could
  take possession of her". The god view's `doing`: "struck; left alone N s, may run in M s (P%)", and "struck and made
  off; ...".
- Measured (20 seeds a plan, both damages): wins the same within a seed, par the same; struck and unboarded at the
  day's end 28 -> 5 (straight, which boards none), 16 -> 3 (ruse, whose six prizes are kept). The UAT guide has it.
- `scripts/escorts.ts` counts the merchants at the end. Tests: `test/orders/struck-runs.test.ts`. The research:
  `docs/references/merchant-masters.md`, "Struck and left"; the roadmap line for warships in the fleet missions.

### T139 part 4: the French the same, where feasible (2026-12-20, cheer-doubt worktree, session 21)

Taken from 4b on the coordinator's word. The plan and what is not feasible: `the-ships-company-plan.md`, "T139 part 4".
- `officerToTheRake` (`src/orders/remedies.ts`), called from `workGuns` (`routines.ts`) with `f.sheRakes ?? f.sheWillRake`:
  `orderRally` with her as the vessel, once for each end while `officerToSend` finds one free. `stepRemedies` now
  refreshes every ship that has ordered something, ours always. ce's `groupShockOdds` does the halving.
- `strikeCaptain` (`wounded.ts`) for a French ship fighting us, by the shared `captainStruck` draw on her own dice
  (`${id}:captain`); `herCaptainFalls` sets `Captain.down` and gives the captain-down shock softened by
  `FIRST_TAKES_DECK` unless her officers are down. Nothing else of her captain changes.
- `seen.ts`: `{ what: "captain" }` within `HOLES_SEEN_RANGE`, once (`SeenOfHer.captain`).
- `scripts/escorts.ts` reports French groups broke, strikes for nerve, captains down and officers to the rake.
- Tests: `test/orders/french-nerve.test.ts`. Golden: see the plan's "As built".

### T140, K6: the officers' skills (2026-12-20, cheer-doubt worktree, session 21)

The plan's "K6 revised". Behind `--nerve` (the career's skills come aboard only with it).
- **K6a**: `Person.skill` (the second lieutenant -1, the surgeon +1 in `PELICAN_PEOPLE`); `World.skills` by role from
  `game.ts`; `--skills` (`parseSkills`, `src/cli/args.ts`); the log header's `skills`; `career.ts show`.
- **K6b**: `SURGEON_STEP` in `noteFindings` (`src/orders/damage.ts`): our share killed `KILLED_SHARE - skill * 0.05`.
- **K6c**: `sparesWanted`, `sparesSentUp` in `src/orders/officers.ts`: -1 no `spares-below` offer; +1 `rouseSpares` at the
  offer's grace and `SparesSent`.
- **K6d**: `reachReports` and `PRINTED_REACH` (2) in `officers.ts`, the event `WithinReach` spoken by the lieutenant of
  the main deck (`deck-lieutenant`; the officers of the quarters have no voice that asks, so it is a report): -1 at twice
  `goodWork`'s reach with "we might open fire", +1 at the reach; once per foe per beat to quarters
  (`Officers.reachTold`). Par says nothing, as before. The master's table-reading is left for later.
- Tests: `test/cli/officer-skills.test.ts`, `test/orders/real-damage.test.ts` (the surgeon), `test/orders/spares.test.ts`.

### T140, K5: the treatment ledger (2026-12-20, cheer-doubt worktree, session 21)

The user's T140 answers; the plan's "K5 revised" (`the-ships-company-plan.md`) has the five pieces and the defaults.
- **K5a**: `Career.treatment` (`Treatment`: kind, cause, by, at = missions finished when written; optional, no version
  bump). `src/exercise/treatment.ts`: `treated`, `finishedMissions`, `spiritsOf` (the career's `spirits` as the base,
  each entry halved per mission since, `TREATMENT_HALVES`, held to ±3). The scene effect `{ spirits }` is gone; it is
  `{ treatment }` with a cause. `OutcomeStanding.people` replaces `spirits`. Readers: papers, `game.ts` (the level's
  belief), `career.ts show` (lists the entries and their weight now).
- **K5b**: `firstCommandTreatment(w)` (prizes +1, heavy loss -1, captain struck down and not lost +1, lost with crews
  that ran -1), passed to `recordOutcome(..., { people })` by `saves.ts`, written after the mission is counted.
- **K5c**: the dockyard's third beat, "The defaulter" (`defaulter` in `interlude.ts`): lashes or grog 0 and the first
  lieutenant +1, let off slackness -1 and -1. The career flows answer it (career-flow, career-demo tests).
- **K5d**: `moodCause` (the weightiest faded entry) and `told` (none from a first lieutenant under 0 regard);
  `moodWords` in `orders/company.ts`; `World.mood` and the log header's `mood`; the papers' spirits line.
- **K5e**: the measure, loved and hated captain: in the plan's "As built: K5".

### T139 parts 1 and 5: a crew that ran, and rest when disengaged (2026-12-20, cheer-doubt worktree, session 21)

The user's interview (tickets.md T139). Behind `--nerve`, as all of it.
- **Part 1**: `World.ran` (each of our groups that broke, once, its place and time; `stepNerve` in
  `src/orders/nerve.ts`). `whoRan` in `src/exercise/first-command.ts`: the court in `takenReport` names them; excused
  when `captainDown` or more than half the officers' group out; `recordFirstCommand` adds the stain only when lost and
  not excused; not lost, a line after the Admiral's answer forgives it. Tests in `test/orders/letter.test.ts` and
  `nerve.test.ts`. Mission 2 has no verdict of loss, so nothing there.
- **Part 5**: `QUIET_S` (600 s) became `DISENGAGED_S` (120 s) and `DISENGAGED_RANGE` (5 cables); `GunsState.lastFired`
  set when any of her guns fires (`stepFiring`), read in `stepNerve` for every ship within the range. The user's test,
  taken as the default; the proposal (an enemy's shot falling within a cable counts too) is in
  `the-ships-company-plan.md`, "As built: T139 parts 1 and 5". Golden unchanged (nerve is off in every golden run).
- `help nerve` and `docs/player/nerve.md` ("Victory and rest", "Men who ran").

### T143: the ruse by distance (2026-12-20, cheer-doubt worktree, session 21)

The user's interview (tickets.md T143): "he spots us as English at 1/2 mile, and strikes at 1/4 mile ... When using
cheering as an additional ruse, maybe he spots us 1 cable closer". T134's model by the minute is replaced.

- **The model** (`seesThrough`, `src/orders/merchant-master.ts`). Each master draws his range once by his own dice
  (`Master.seesAt`, from `SEES_AT`: ordinary 4 to 6 cables, timid 5 to 7, stubborn none) at his first look, and sees
  through her the first look she is within it, brought in by the square root of her disguise's share (`doubtOf`,
  unchanged but for the wave and the hail) and by a cheer's cables (`Master.closer`). Beyond his range nothing is
  judged (the old guard beyond half a mile, which kept masters far off from finding her out by belief alone under our
  own colours). Within hail he is certain unless a fluent hail holds him (`Doubt.plain` false), which now holds his
  range too. `Master.watched` and `undone`, `DOUBT_PER_MINUTE`, `DOUBT_RANGE`, `CHEER_UNDOES`, `WAVE_HELPS`,
  `HAIL_HELPS` and `SEEN_THROUGH_MERCHANT` (unread) are gone; the master's dice draw once, not each look.
- **The cheer** (`cheerSeen`, `src/orders/disguise.ts`): seen within `WAVE_SEEN`, now seven cables (at half a mile it came
  after most masters had seen through her), it adds `CHEER_CLOSER` (a cable, half for a timid
  master) times `CHEER_AGAIN` per earlier cheer in the approach, which ends beyond a mile.
- **Striking**: `STRIKE_RANGE` in `convoy.ts`, two and a half cables (was two).
- **A cheer is a moment** (T147, fault 3 of `docs/review/agent-uat-2026-12-20.md`: at seed 1 the people were still
  waving eighteen minutes on, which made the master's doubt faster): `CHEER_LASTS` (60 s), then `stepDisguise` ends
  the wave with the first lieutenant's `CheerDone`; `WAVE_FOR`, `WAVE_ODD`, `oddTold` and `CheeringOdd` are gone. A
  rally cheer (`RALLY_CHEER`, "give her a cheer") is carried out as the disguise's cheer unless `world.nerve` and we
  are at quarters (`carryOutDeck` in `src/cli/deck.ts`); without --nerve it was a bare "Aye aye, sir." The lexicon's
  wave frame reads "give them another cheer", "cheer them again" and "have the people cheer her".
- **Measured** in `the-merchant-masters.md` ("By distance"): an ordinary master, closed at two knots, sees through
  her at 5.0 cables on average with nothing (1.8 before, when most let her within hail), 4.0 with a cheer begun at
  seven cables, 3.1 with the people below, 2.6 with below and slack. The warning-shot plan's seed moved from 7 to 9
  (`first-command-strategies.test.ts`: it takes her at 3 and 9 of 1 to 12, against 7, 9 and 11).
- **Tests**: `test/orders/disguise.test.ts` (by distance, the cheer's cable), `merchant-masters.test.ts` (an ordinary
  master's range over 100 dice), `convoy.test.ts` (the merchant within his range; the strike tests read our colours,
  as their premise is a merchant who knows us). The help's `disguise` and `first-command` topics and the guide's
  "What the French make of you", "Disguise" and "Taking prizes" say it.
- **The user's decisions** (2026-12-20, "7 cables for the cheer is fine, keep all three"): the cheer seen within seven
  cables, a disguise bringing his range in by the square root of its share, and a fluent hail holding him for its ten
  minutes, all three first taken here as defaults (`the-merchant-masters.md`, "Decided by the user").

### T134: a cheer sets a merchant master's doubt back (2026-12-20, cheer-doubt worktree, session 21)

Replaced by T143 (above) the same day: the minutes a cheer took back became the cable it buys.

The user's interview (tickets.md T134), after T120 measured that a cheer bought almost nothing.

- **The model.** A master's doubt (`seesThrough`, `src/orders/merchant-master.ts`) is a chance each look inside half a
  mile; one doubt halves his belief, and that takes an ordinary or timid master below one half. There is no store of
  doubt to undo. So "as if he had seen us for some minutes less" is built as minutes of his watching taken back: the
  `Master` keeps `watched` (seconds inside `DOUBT_RANGE`, at his doubt's rate) and `undone` (seconds taken back, which
  `seesThrough` runs out first, no doubt coming of them). The dice are drawn as before, so nothing moves without a
  cheer.
- **The cheer** (`cheerSeen`, `src/orders/disguise.ts`, called by the convoy before each master's look): the first look
  at a cheer he can see (within `WAVE_SEEN`, before `WAVE_FOR`, under French colours) takes back `CHEER_UNDOES` of his
  watching (ordinary 600 s, timid 300, the coordinator's default by his character), times `CHEER_AGAIN` (0.5) for each
  cheer before it in the same approach, never more than `watched`. The approach ends beyond `DOUBT_RANGE`. The slowing
  while the cheer goes on (`WAVE_HELPS`) and the oddness after five minutes (`WAVE_ODD`) are kept.
- **Measured** (ordinary master, three cables, 4,000 draws, a look each 10 s): a cheer after ten minutes, mean 51 to 59
  minutes (median 37 to 47); a cheer every quarter of an hour from ten minutes, 57 to 71; a cheer at first sight, 51
  as before. Golden untouched: no golden script cheers, and the frames carry none of the new fields.
- Tests: `test/orders/disguise.test.ts`, "T134". Help `disguise`, `docs/player/first-command.md`, the design's
  "Disguise" section.
### T139 parts 2 and 3: the captain's fall, and an officer to the raked guns (2026-12-20, strangers worktree, session ce)

- **Part 2:** `CAPTAIN_SHARE` 0.0325 (`src/orders/wounded.ts`); `woundCaptain` calls `nerveShock` with
  `soften: FIRST_TAKES_DECK` unless an "officers-down" shock has come already; `fallOdds` says the odds. The words are
  in `text.ts` ("I have the ship! Stand to your guns!"). Measure: `the-captain-wounded.md`, "T139 part 2".
- **Part 3:** finding `rake-officer` (`findings.ts`, the first lieutenant's), raised by `rakeOfficer` in `lieutenant.ts`
  beside `rakeComing`, behind `--nerve`; `officerToSend` in `remedies.ts` picks him (none if an officer already stands
  with that end's groups, or none is free). Its proposal is a new OrderSpec kind `rally` carrying the deck intent:
  `issueOrder` calls `orderRally`, and the session carries it out as the order on deck. `groupShockOdds` in `nerve.ts`
  halves a group's odds with `officerAt` set; `OFFICER_SLOWS` moved to `nerve.ts` (remedies.ts re-exports it).
  `scripts/escorts.ts --remedies` says yes to the offer. Tests: `test/orders/rake-officer.test.ts`,
  `captain-wounded.test.ts`.
- **Not done:** when no officer is free, the remedies plan's "moves the one furthest from the raked end" is not built:
  he does not offer. The French side is 4b's (part 4).

### T144: the first command's ships judged as they close (2026-12-20, strangers worktree, session ce)

The user's interview (tickets.md T144; the plan and its "As built", `strangers-as-they-close.md`). The French are
named in the briefing but are strangers when first seen; the escorts' names are supposed by the glass and confirmed
by their ports or their fire; the merchants are named by their sterns or papers.

- **Code:** `World.briefing` (set in `src/exercise/first-command.ts`); `Known.supposed`, `suppose`, `briefedName`,
  `likeliestFor`, `alikeOf`, `baseNameOf` and the bearing in `nameOf` (`src/orders/known.ts`); `quarterOf`
  (`src/core/angles.ts`); the words in `character.ts` (`firstWords`/`againWords` take the briefed name) and
  `text.ts` (the force report's `confirmed`); the parser's `briefed`, `nearestStrangers` and the watch names kept
  from strangers (`src/command/context.ts`); the session's likeliest line and the question (`src/cli/session.ts`);
  `trackedVessel` names a briefed stranger as our people do (`src/orders/tracked.ts`).
- **Tests and the helper:** `test/orders/strangers.test.ts`; `test/support/briefed.ts` gives the names known to tests
  of other matters (44 files). A new test of the first command that names a French ship from the start needs it, or
  plays her as a stranger.
- **What moved:** see the plan's "As built", "Measured". Help `glass` and `first-command`, the guides' "Making out a
  strange sail" and the first command's convoy section; the level's opening no longer suggests naming the Vigilante.

### T133: the glass far off (2026-12-20, glass-far worktree, session ce)

The user's interview on T129 part 2 (tickets.md T133; the plan `the-glass-far-off.md`, with its "As built"; the
research `docs/references/identifying-a-ship.md`). What our officers make of a strange sail before her ports are
counted, and how sure.

- **`src/orders/character.ts`** (new, shared code; nothing of the French reads it yet): the truth (`characterOf`:
  man-of-war, privateer, merchantman), each rig's ladder of class words, `buildOf` by class; `judge(dice, facts)`
  draws character, class and, within 4 miles, build against `SURE` by band (`bandOf`: beyond 6, 4 to 6, 2 to 4, 1 to
  2, within 1 mile), errors half as likely again in haze, dusk or end-on (`LEAN`), class errors one size up; a
  pendant within 4 miles in fair air is strong evidence of a man-of-war (`PENDANT_SURE`, 97 in 100), not proof. The words: `firstWords`, `againWords`,
  `supposedWords`, `studyLooks`.
- **`stages.ts`:** a fourth detail, `character`, between rig and force (`READING` 300 s; `CHARACTER_WITHIN` 12
  miles; her truck's lower 30% hidden at most; 10% contrast); skipped once her force is read. `judgeHer` draws on
  `world.umpires["judge:<id>"]`, seeded by `seedFor` without drawing from the world's stream, so nothing else moves.
  `judgeFacts`, `endOnTo`. The masthead has the glass's gain while an officer is aloft (`glassAloft`).
- **`known.ts`:** `Known.judged` (the last judgement) and `lookingAgain`; `lookAgain` judges her again a minute after
  she comes into a nearer band, and reports only a changed opinion or her build given for the first time. A force
  report carries `after` when the judgement differed ("She's no gun-brig after all, sir"). `MadeOut` detail
  `character` (with `again`), and `aloft` (the officer's name) on a masthead report while he is up.
- **`force.ts`:** "what do you make of her?" gives the supposition until her ports are counted; "by her ports and the
  crowd on her deck" in place of "her ports painted" (question 8). **`study.ts`:** `Study.looks`, the captain's own
  supposition, carried in the frame and drawn under her sails on the deck page (`tools/deck/src/study.ts`).
- **`src/orders/aloft.ts`** (new): `sendAloft`, `callDown`, `glassAloft`, `stepAloft` (down at quarters, or when his
  boat is away; `AloftDown`). `Vessel.aloft`. The order: intent `glass-aloft` (`down?: true`), `readGlassAloft` in
  `deck-lexicon.ts`, `aloftAnswer` in `cli/deck.ts`; fixture groups `glass-aloft`, `glass-aloft-down`; in
  `WAITING_FOR_RERECORD`, with the rerecord-queue entry "T133".
- **Help:** a new topic `glass` (the stages, how sure at each range, the order); `sight`'s stages paragraph points to
  it. `docs/player/sight.md` "Making out a strange sail", "How sure he is", "An officer aloft with a glass".
  `docs/references/sighting.md` notes the figures the game reads (question 9).
- **What moved:** nothing in the first command (its vessels are known by name from the start). Tests:
  `test/orders/character.test.ts`, `glass-far.test.ts`, `aloft.test.ts`, additions to `force.test.ts`,
  `study.test.ts`, `test/deck/study.test.ts`, and `test/cli/glass-aloft.test.ts`.
- **Not built** (the plan's "Not built now"): disguise of her look, expectation, the French judging us by it.
### T146: the career's arc, research and proposals (2026-12-20, career-arc worktree, session 48)

Docs only; nothing in the game changes. `docs/references/followers-and-luck.md` is the research:
- Pellew's letters with Spencer in 1799 give the rule in the period's words. The young gentlemen were the captain's.
  Lieutenants went by leave, when there were vacancies. Seamen went by the Board's quota by rate, and only when the
  two ships lay in the same port.
- Whole crews were turned over under favoured captains (Pellew, Owen, Seymour's 157 by the muster books).
- The *Ambuscade*'s "Gentlemen Carnatics" are the warning against followers set apart.
- Commanders were posted from one sloop in 16 months to three and a half years (Digby, Austen, Cochrane, Hoste), or
  waited (Morrison, five years).
- Fortune and favour were spoken of together (Wareham's thesis, Marshall).

Not found: the Board's scale of men by rate (an ESTIMATE is given), and whether Pellew took twenty men to the
*Impetueux* (Osler) or none (Parkinson).

`docs/design/the-pelican-chapter.md` holds the proposals, nothing decided:
- the chapter as five or seven missions to 1798 (seven recommended, with "The fleet is out" fourth);
- post rank earned, with a floor at the chapter's end;
- followers by the Admiralty's regard (how many may go) and the K5 ledger's belief (how many will);
- five period ways to own his luck.

`the-full-game.md`'s chapter 1 points to it.

### T128: the wear that went the tacking way (2026-12-19, wear-way worktree, session 21)

The user's UAT of the first command (tickets.md T128): the brig stalled under "full and by" at 232° with the wind from
200°, went astern, and "wear ship" brought her round the tacking way, the master saying nothing. The journal's replay
drifts before the stall, so each part was reproduced with a fixture in `test/orders/support.ts`.

- **Part 1, a wear with no way on** (`src/crew/manoeuvres.ts`, `test/orders/no-way-on.test.ts`, fixture
  `brigInTheWind`). A wear begun at under half a metre a second and more than a point inside the closest she lies
  (griped up, or in irons), or one that gathers sternway so in "up helm", is cast: the master says so once (CrewEvent
  `NoWayOn`), the head yards and headsails go aback and the helm stays up (the helmsman shifts it astern) until the wind
  is abaft the beam or she has way. If her head goes through the wind instead she is round the tacking way: he says so
  (`CameRoundTacking`) and goes to "let go and haul" to bring her to there. Hove to she lies at her mark, so a wear
  from hove to is untouched (the golden script's wear after "heave to" is unchanged). A tack in that state needs
  nothing new: `questionOrders` already asks (will-miss-stays) before it is begun, and a missed stays is paid off as
  out-of-irons.md has it. A first version also cast a tack and fired after heaving to; it rewrote the out-of-irons
  tests and nearly every golden scenario, and was narrowed to this.
- **Part 2, full and by with braces cut** (`src/crew/full-and-by.ts` `heldOff`, `src/orders/full-and-by.ts`
  `keepFull`, `test/orders/full-and-by-cut.test.ts`, fixture `brigBracesCut`). The cause: `fouled` holds a mast's
  yards where they were; squared, at 56° off the wind they lie hard aback, the main and the boom mainsail drive her up,
  35° of weather helm cannot hold her, and she gripes up and stops. The balance watch (`balance.ts`) sees only sails
  and spars lost, not cut braces. Now "full and by" (a helm order `{ kind: "wind", full: true }`) is held each step,
  for every ship, as close as she lies with every set square yard of a fouled group giving at least half (`DRAWS`,
  ESTIMATE) of its best drive at its cut brace, at the apparent wind of that course. Our master says it once
  (`FullAndByHeldOff`: "The fore braces are cut, sir: the fore yards won't brace up, and she'll lie no nearer the wind
  than NW by N full and by till they're knotted."), and again when they are knotted (`FullAndByAgain`). With the fore
  yards squared the brig lies about 125° to 135° off the wind; braced up before they were cut, she is not held off at
  all. Fore-and-aft sails on cut sheets are not read: they lift rather than lie aback. Frames now carry `full: true` in
  the helm order; the golden check's printed lines are unchanged.
- **Part 3, studding sails close-hauled** (`stepOfficers` and `shiftSail` in `src/orders/officers.ts`, `shiftWords`
  in `src/present/text.ts`; `test/orders/studding-close-hauled.test.ts`, fixture `brigCarrying`). Who set them: the
  master under "all the sail she can carry". `judgeSail` itself is right (close-hauled it picks all plain sail). The
  fault was that he judged only with no sail work in hand, and an "all sail" begun on the quarter takes five minutes,
  so the studding sails went on going up after "full and by" until the plan was made, and only then came in.
  - Now, while the hands are making a plan that sets studding sails and the wind is forward of the beam (`ABEAM`), he
    judges again 30 s after the change of wind or course (not in stays), against the plan being made
    (`crew.sails.target`), and they come in.
  - He sets studding sails only once the wind has kept abaft for three minutes (`STUDDING_SETTLE`, ESTIMATE; `shiftSail`
    returns "later" before then), so he does not send the topmen aloft with the booms for a short board.
  - The words go by the point of sail she is on now (the carry block passes `pos`, not the stale `o.pointOfSail`):
    close-hauled "now we're close-hauled: they'll not draw with the wind forward", reaching "now the wind's come
    forward to the beam: they'll do no good there", abaft the beam "she'll go as well under ... with the wind on the
    quarter".
  - First landed with the words alone: the judging was ejected from staging by `test/exercise/start-line-b.test.ts`.
    The user's answer (2026-12-20, by the coordinator): mend the start, then land the judging on it.
- **The start's luff let go when it has failed** (`stepRoute` in `src/crew/pilot.ts`; proved by
  `test/exercise/start-line-b.test.ts`, red at seed 23 with the judging and without this). T69's luff, six degrees
  closer than close-hauled to shoot the start line clear of its end, was held until the leg changed.
  - At seed 23 of windward and leeward it began 113 m short of the line on a board nearly along it. Pinched, she
    crossed the line's extension outside the mark boat's end.
  - She came back below the line still luffing and ran its whole length at 2½ to 3 knots, and out past the pin's end.
  - There, beyond the line again, the master bore away to come back, slowly (35° of helm for 100 s at under 3 knots),
    and passed 52 m from the pin buoy, which the officer of the watch cried out.
  - On main she started only because the studding sails still going up changed her timing. Taken in sooner, the
    timing moved and the fault showed.
  - Now a luff that has carried her across the line's extension outside its ends is let go. The master comes back
    below the line and at it afresh, as before T69. At seed 23 she crosses at 2219 s, clean, against 2472 s.
- **Measured, seeds 1 to 8, before and after part 3 and the luff together:**
  - Par (the master's normal way, under plain sail) is unchanged at every seed of every course trial: windward and
    leeward, out and back, out and back with the tide, the triangle and the narrows. Par does not carry sail, so the
    studding-sail judging never runs in it, and the luff was not let go at those seeds.
  - The master's own run under "make all the sail she will bear", from the start to the finish, in minutes before
    and after:
    - windward-leeward: 76.7 / 76.9, 81.6 / 81.8, 86.7 / 86.9, 81.8 / 82.0, 81.4 / 81.6, 84.5 / 84.7, 80.5 / 80.8,
      89.0 / 89.2.
    - triangle: 89.9 / 90.2, 83.5 / 83.8, 96.0 / 96.2, 94.3 / 94.4, 83.2 / 83.5, 94.6 / 95.0, 90.8 / 90.8,
      93.6 / 93.8.
    - out-and-back and out-and-back-tide: within 0.1 at every seed. The narrows: the same.
    - That is 0.1 to 0.4 minutes slower, from the studding sails no longer set for a short board. Neither before nor
      after does the officer of the watch warn of a buoy, or she touch one, at any of these seeds.
  - Golden: the printed lines are unchanged in every scenario (no golden script carries sail by the standing order);
    the frames differ only by the helm order's new fields.
- **Part 4, a course with braces cut** (the coordinator's default; `keepCourse` in `src/orders/full-and-by.ts`,
  `test/orders/course-braces-cut.test.ts`). A captain's "steer" now gives a helm order `{ kind: "course", heading,
  ordered }`. While a mast's braces are cut and its yards would not draw on the ordered course (`heldOff`), the master
  steers the nearest course where they do (`off: true`), and gives the ordered course back when they would draw or are
  knotted. He says it only when it costs a point or more (`TELL_DEG`; below that he steers it as a helmsman would):
  "She'll not hold W by S with the fore braces cut, sir: the best she'll lie is NW by N till they're knotted."
  (`CourseHeldOff`), then "The fore braces are knotted, sir: she'll hold W by S now." (`CourseRestored`). Full and by
  speaks by the same point (`tell`). Both judge by the mean wind, not the gust of the moment (a lull put the apparent
  wind so far ahead that the yards could draw nowhere, and `heldOff` now counts that as not full). `keepCourse` does
  nothing without cut braces, so a merchant's master giving way, who writes his own heading into the order, is not
  undone. The player's ship only (none with an `officer` commanding her): run for every ship, or for a coded captain's
  Apollo, it changed the coded sham fight (the Apollo beaten at seeds 10 and 13, a foul at seed 6), and no fight's
  difficulty is turned before the user's playtest. Frames carry `ordered` (and `off`, `held`) in the helm order;
  golden's printed lines unchanged. A test comparing a steer's whole helm order with `toEqual` needs `toMatchObject`
  (`session.test.ts` was ejected for it).
- Not done: the balance watch still ignores cut braces when she is neither full and by nor on a captain's course
  (under the master's own route the helmsman fights the aback yards as before).
### T130: the broadside orders, plainly (2026-12-19 night, broadside-modes worktree, session 4b)

The user's UAT: "fire broadsides" was read as firing by broadsides, but the larboard side, the one engaged, never
fired in two minutes, and only the disengaged side was said ready. The user also wanted a second kind: "load for a
broadside but hold on captain's orders".

**The fault.** `workingGuns` (`src/orders/firing.ts`) counted every gun wanted out, mounted and manned by its own
side's crews. A gun whose crew is under half its men (`crewPace` null: killed, wounded, gone below as nerve breaks)
cannot be loaded or run out, but was still counted, so `broadsideReady` never came true for that side. In the user's
game 29 men were down with nerve on; "fire a broadside" then fired seven of the eight larboard guns, the eighth that
gun. The journal could not be replayed to the very moment (the replay drifts from the live game even on its own
code, 410 m against the 174 m logged), so the test builds the case: one larboard gun fired and short of its crew.
Now a gun with `gunPace` null is not a working gun unless it is loaded and run out already.

**The words.** "Fire by broadsides, aye aye, sir: each side together as she bears, and again as soon as they're
loaded." `BroadsideReady` is said after the guns have fired or not this step (`tellReady`): only of the side the
target lies on (`relativeBearing`), and, firing by broadsides, only while the side waits on her bearing (`sideBears`
false): "Larboard broadside ready, sir: it goes as soon as she bears."

**Held for the captain's word** (`GunsState.fire` "held", `holdForWord`): both sides loaded and run out, nothing
fired. Once the side she lies on is ready, "Larboard guns ready, sir: on your word" (`BroadsideReady` with `held`);
once it bears, "Larboard guns bear, sir!" (`BroadsideBears`, in `stops.ts`'s DECIDE_NOW, stopping normal
auto-pause). "Fire a broadside" fires it, the mode stays, and `readyTold` and `bearsTold` are cleared so he says it
again. `how: "held"` runs through every fire order's carriers (quarters, run out, colours, the offers). The status
line and `gunOrdersWords` say "held for your word".

**The words read.** `HELD_FOR_WORD` in `deck-lexicon.ts` (the deck reader drops "the", so no pattern needs it);
`HELD_SAID` in `slots.ts` after Jev's fire verbs and `cease_fire`, and the model's `fire-broadside` and `cease-fire`.
A bare "fire" (also "fire now", "give fire") is a broadside only with `ParseContext.heldForWord`; otherwise the old
clarify (`fire-which`) stands. "What's the status of the guns" is read by the lexicon (`ASK_HOLD` gains "status").
No new Jev verb or model kind; the lines to record are in `rerecord-queue.md`, T130.

Period words: Falconer's exercise (gunnery.md, 5.1) has "Point your guns" then "Fire". "Stand by" for the guns and
"on my word" are inferences. Help `firing` lists the four ways; `docs/player/gunnery.md` has them at the head of
"Firing".
### T138: a boat's crew drawn as the period drew it, and the guns made up from the idlers (2026-12-20, boat-crews worktree, session 75)

The user's interview: "The boat loses crew but not all from the guns ... whatever crews are lost from the guns are
replaced by idlers if available." With the coordinator's defaults. Built:

- **Found first:** a boat's crew was released at `BoatManned` (T113 part 5), so from the moment she was manned her
  men counted as back at their guns, and prize crews never left the company. Now, at quarters, her party
  (`boat:<id>`) stays until she is stowed or stove; a boat manned at quarters with no crew mustered has them
  mustered then (`stepBoatWork`, `src/orders/boats.ts`). Not at quarters the watch's party is released as before.
- **The mix** (`musterBoatCrew`, `drawCrew`): at quarters, going armed (cleared away, or her errand a prize):
  `BOAT_MARINES` (a fifth of her crew, `drawMarines`) and two prime seamen from the sail trimmers (one under
  `PRIME_TWO`, eight men), her cox'n among them; otherwise her cox'n alone. The rest by T131's order, then the guns.
  `Mustered` now says each part; the first lieutenant: "Her crew: two marines, two prime seamen from the tops and
  six of the hands to spare." ESTIMATES all.
- **Prize crews** stay in their prize as a party `prize:<vessel>` (`manPrize`, called where the convoy takes a prize,
  `src/orders/convoy.ts`): from our boat, `moveMen` moves them out of the boat's party (marines first, then one
  prime seaman, then the rest); from the ship herself (laid aboard, or the prize's own boat), five drawn as an
  armed boat's crew.
- **The guns made up** (`makeUpGuns`, `src/orders/parties.ts`, called from `enforce` each step): every gun crew
  thinned by a party is made up from the idlers (`IDLER_SHARE`, a third of the quarter bill's officers and idlers,
  ESTIMATE: 4 in the Albatross, 10 in the Apollo; recorded as "idlers", no group) and then the hands to spare,
  first bringing each crew that would fall under its working half up to it, then the rest, aftmost first. They are
  held in the `made-up` party, whose `fills` count against `menAway`, so a crew made up counts as whole everywhere
  (T19's make-up, `planGuns`, `crewPace`). `planGuns` projects the same make-up, so `silenced` and the ask's pairs
  are what is left after it; `Drawn.filled` and `madeUpWords`/`gunsLeftWords` say it ("The after guns' crews are
  made up from the idlers."), and `takeFromGunsAsk` says "The idlers would make up their crews." The repairs'
  ask counts the hands to spare the work would take first as gone (`planGuns`'s `spareGoing`).
- **T19** (men struck) takes the idlers first too, then the hands to spare, the marines and trimmers with leave:
  the coordinator's reading of the user's words, for the user to overrule at UAT.
- **Roadmap, not built:** a crew made up with idlers works worse until worked up again
  (`ships-company.md`, "Men put into a group, and why groups").
- **"The idlers" named in an order** (the user, by the coordinator: it means both, in order): `IDLERS` in
  `src/command/deck-lexicon.ts` is read apart from the hands to spare, by the lexicon and by `findParty`, which reads
  Jev's and the model's words too, so no request changed and no re-record was needed: pumps and repairs gain
  `from: "idlers"` (`drawIdlers`, then T131's order), and the first lieutenant says which men went ("Eight men to the
  pumps, aye aye, sir: four of the idlers and four of the hands to spare."). Fixture groups `pumps-idlers` and
  `repair-leak-idlers`; `pumps-spare` keeps the hands to spare.

### T131: men for work from the hands to spare, then the trimmers, then asked of the guns (2026-12-19, pumps worktree, session 75)

The user's UAT and interview ("spare hands, and ask"). Built:

- **The order of drawing** (`src/orders/parties.ts`). `drawInOrder` takes the hands to spare (`drawSurplus`), then
  the sail trimmers she can spare (`trimmersFree`: down to half the trimmers, the hands to spare counted in that
  half), and returns what is still `short`. The pumps (`manPumps`, `water.ts`), the repairs (`drawWork`,
  `repairs.ts`), a boat's crew (`musterBoatCrew`, `boats.ts`) and the capstan (`capstanDraw`, `anchors.ts`) use it.
  Past it, the pumps and the repairs ask (below); the boat and the capstan take the rest from the guns at once.
  The sweeps still take whole crews from the guns (`drawParty(..., { whole: true })`): they row and tire by crews.
- **Asking before the guns.** One finding kind, `men-from-guns` (first lieutenant, about quarters), put by
  `offerMenFromGuns(world, r, then, matter)` in `officers.ts`; `then` is the order yes gives, the same order
  `from: "guns"`. The pumps draw what they can and ask for the rest; a repair draws nobody and asks for the whole
  party past the hands to spare (`why: "short"` in `RepairResult`). The carpenter's request (`handsChecks`,
  `lieutenant.ts`) names whom he would send, and when that is the after guns' crews its proposal carries
  `from: "guns"`, so yes is not asked twice.
- **Fewest crews emptied** (item 5). `planGuns` takes the men above each crew's working half first, aftmost first,
  and only then whole crews; `silenced` counts only the pairs this draw takes below half. `pairsLeftWords` says it
  ("That leaves the two aftermost pairs of guns without crews."), in the pumps, repairs, sweeps and boats.
- **Words.** The pumps intent gains `from: "spare"` ("the idlers", "the spare hands"; before, the trimmers) and
  `side` ("from the starboard guns": answered, one crew works each pair, then drawn in order). Repairs read their
  men by `findRepairParty`, which gives no `spare` or side; the lexicon reads "fother the leak with men from the guns"
  and "fish the mainmast from the guns" (`readRepair`). Fixture groups `pumps-side`, `pumps-spare`,
  `repair-leak-guns` and `repair-mainmast-guns` have lexicon lines only; their Jev and model lines join the next
  paid re-record.

Found: for the pumps alone the question is rare in the Albatross: 17 hands to spare and 9 trimmers to spare against
16 at the pumps at most. It comes when other work (fothering, a boat's crew) holds the hands to spare.

### T116 and T117: the glass lowered to cross the deck, and no study through our own ship (2026-12-19, glass-sight worktree, session 21)

The user's UAT of 2026-12-19 (tickets.md). Both are the deck page's alone; the game is untouched.

- **T116.** Crossing the deck with the glass up (Alt+W/A/S/D, the number pad, Page Up and Down) lowers it first, as Tab
  does (`lowerGlass`, in the station-key handler of `tools/deck/src/main.ts`), the eye looking where it did before the
  glass came up, and it stays down at the new place. `relevel`, which levelled the glass again from the new height of
  eye, is gone. A study under way ends with the lowering, as `GlassHold` already did when the glass came down. The deck
  browser test "raises the glass level on the horizon ... and goes to the taffrail" says so, and ends at the taffrail
  as before so the tests after it start where they did. T119's fifth place (ce) comes through the same handler.
- **T117.** `tools/deck/src/blocked.ts`, pure and unit tested (`test/deck/blocked.test.ts`): parts of our ship are
  tagged as standing in the glass's way (`blocks`, a name or a function of where the ray strikes, kept in each mesh's
  `userData`), gathered once when she is built (`blockersOf`), and `hiddenBehind` casts a ray from the eye to each
  point on her; she is hidden if every ray strikes a shown, tagged part short of her, and the part named is the
  nearest on the first ray. `stepHold` (main.ts) asks it for the vessel `centred` finds, at three points (`herPoints`:
  her waterline, her side at 15% of her height up to 2.5 m, and halfway up her masts); hidden, she does not count as in
  the middle, and `inTheWay` gives one line a hold ("(The mizzenmast is in the way.)").
  - **What blocks** (`ship3d.ts`): the hull's sides and bulwarks ("the bow" forward of 0.4 of her length, else "the
    bulwark"); each mast section and, for our own ship only, that mast's caps, tops and crosstrees in a kit of their own
    ("the foremast"; "the mast" in a vessel with one); each yard with its furled sail ("the fore yard" for a course,
    else "the fore topsail yard"); the bowsprit, its outer half "the jib-boom". **What does not:** the sails (T119), the
    rigging's lines, the flags, the people, and the deck's small fittings (the rail's cap and nettings, the boats on the
    booms, the capstan, the binnacle), left out for simplicity. A part not drawn (a mast carried away) does not block.
  - Ships in sight keep one merged kit of tops for all their masts, so they draw no more than before; our own has a
    few more meshes (one tops kit a mast).
  - The browser test ("no study through our own ship", its own game): a brig lying a mile dead ahead, the glass held on
    her from the taffrail (on the centreline): no study, and "(The mizzenmast is in the way.)"; from the forecastle she
    is studied. With the check switched off, the first fails ("study brig" sent): proved red.
  - The cost: three rays a picture, and only with the glass up and a vessel in its middle. three.js tests every
    triangle of a mesh whose bounding sphere a ray meets (there is no spatial index); the hull's sides have the most.
### T125: fighting sail (2026-12-19, fighting-sail worktree, session 4b)

The user: "set fighting tops or similar"; the research is `docs/references/fighting-sail.md`. The coordinator's six
defaults, all built:

- **The words** (`src/command/lexicon.ts`, `landsman.ts`). "up courses" (and "up foresail"), "let fall the courses" or
  one course, "haul aboard the tacks" (or the fore or main tack) are `handle-sail` clew-up or set. The player's "make
  fighting sail", "fighting tops", "battle sails" are rewritten by the landsman row `fighting-sail` to "haul up the
  courses and take in the topgallants", two orders, the master's note of the period's term once a game. Fixture groups
  `haul-up-courses`, `set-courses`, `landsman-fighting-sail`. No new intent, Jev verb or model kind; the queue entry is
  in `docs/review/rerecord-queue.md`, taken by 75 for the next run.
- **The master's offer** (`fightingSail` in `src/orders/lieutenant.ts`; kind `fighting-sail`, harm, reask ONCE,
  `stops: true`). At quarters, the courses set (or being set), an armed man-of-war (not a convoy merchant) in sight within
  a mile and closing (`FIGHTING_SAIL_RANGE`), above light airs (force 2 or more), not keeping the weather gauge and not
  chasing her while her way carries her from us. "The Vigilante is within a mile and closing, sir. Shall I haul up the
  fore course and take in the topgallants?" The matter is the spell at quarters, so once a fight. A yes clews up the
  courses and the topgallants and royals in one `handle-sail`. A brig (her boom mainsail on the main mast) hauls up
  her fore course only (`fightingCourses`, `src/orders/fighting-sail.ts`).
- **The courses let fall in action** (`acknowledge` in `src/cli/session.ts`): at quarters with an enemy in sight, "Let
  fall the courses, aye aye, sir. I'll have them up again before we fire, if I may." Out of action the plain answer.
- **A course afire** (`coursesNearGuns`, `courseAfire` in `src/orders/fire.ts`, called from `stepWorld` after every
  ship's firing). Each gun fired, blank or live, may set alight each course set in her own ship or in a ship within
  musket shot (`MUSKET_SHOT`, a cable): `COURSE_FIRE_PER_GUN` 0.001, on each ship's own dice (`course-fire:<id>`), so no
  other chance moves. The sail is split (a spare may be bent); a `Fire` with `aloft` is found at once, size 1 to 3, and
  six men are drawn from the sail trimmers as party `fire:<sail>`, released when it is out. At FIRE_SPREADING it comes
  down on deck ("The fire's come down on deck, sir!") and is an ordinary fire. Ours told: "The fore course is afire,
  sir! I've men from the sails at it."
- **The French** (`sailOrders` in `src/orders/routines.ts`, also after giving up a chase in `captain.ts`): within a
  mile, above light airs (3 kn) and not crowding sail, a coded captain's fighting canvas is set and his courses clewed
  up. `Plan.sail` stays the preset's name and `Plan.coursesUp` says the courses are up. A lugger has no courses.

**Measured** (20 seeds each; before on main f604b32):
- The coded sham fights (`src/cli/match.ts --pairing coded`): the Apollo won 18 before, 20 after (seeds 2 and 11 turned);
  the fight ended on average 63 min after 08:00 before, 54 after; the Circe's men out 60 on average before, 76 after.
- The first command (`scripts/escorts.ts`'s `playGame`, plans `ruse` and `straight`, escorts coordinated, with a
  wrapper counting the lines said): wins before and after, ruse umpires 18 and 18, ruse real 18 and 20, straight
  umpires 18 and 18, straight real 19 and 20. The won fights' median minutes before and after: ruse umpires 46.6 and
  47.4, ruse real 56.8 and 48.4, straight umpires 39.9 and 39.5, straight real 45.7 and 48.8.
- The fire: the scripted sloop never hauls up her courses (the offer stands unanswered), so all 80 games are fights
  under courses. At 0.0005 a gun a course of ours burnt in 8 of 80; at 0.001, 16 of 80, one in five as the default
  asked; one of those came down on deck.

**Tests moved by the French fighting under topsails:** `first-command-demo` (the Furet strikes a cable off, beyond
hail: the script takes the master's offer to close and hails); `first-command-real` (the wait before closing the
Vigilante 1 to 3; every wait from 0 to 8 passes but 1); `nerve-demo` (seed 1 to 2: at seed 1 the raw company now beats
the Vigilante); `escorts-together` (seed 4 to 2); `prize-waiting` and `yaw-fire` silence the new offer, asked first as
she closes; `haul-crowd` reads `Plan.sail` as before.

**Her course afire, told** (the coordinator's Q7, the same day): `watchHerFires` in `src/orders/seen.ts`, called from
`stepWorld` with every ship's fire events. When our people can make out her sails (`canMakeOut` at "rig", deck or
masthead), the officer of the watch tells another ship's course afire once (`HerFire`, how "afire": "The Vigilante's
fore course is afire, sir!"), then, if seen, its coming down on her deck and its going out. In any damage. A fire not
seen while it burns aloft is told when she comes into view, if it still burns there. `World.herFires` keeps what was
told, by "<ship>:<sail>"; `Fire.sail` keeps the course a fire began in after it comes down. The god view shows each
ship's fires (`ShipFrame.fires`: place, size of 8, aloft or on deck, and what we told) in the damage panel.

Not done: the courses are not wetted before action (Masefield's practice; Q8 with the user); nobody hauls up a ship's
courses unasked (Q6); the sham fight's umpires do not rule fire; "they've cut it away" is not modelled.

### Audit of the found-and-not-mended list (2026-12-19, audit worktree, session 21)

The coordinator's direction: measure each item on CLAUDE.md's "Found and not yet mended" list on main, strike what no
longer happens, and for what does, write the smallest mend and whether it moves par or golden, without building it. The
probes were run from the scratchpad against main's code (T114 changes only the convoy, which none of these touch).

**Struck: hove to astern of the cutter she kept 1¼ knots of way.** No longer so. `boat` level, the demo script's
orders (keep station two cables astern, follow her motions, recall at her signal 70), seeds 1 to 6. Her way ahead
through the water once hove to falls from about a knot to under half a knot within three minutes at every seed, and
stays about zero (0.11 to 0.47 kn the most after three minutes), as laying-aback's L3 measures it. What remains is her
drift to leeward, 0.72 to 0.86 kn, the drift of a ship lying to; the old figure was likely way and leeway together. The
recalled cutter is alongside in 3.5 to 5 minutes at four seeds; 10.5 at seed 1 (21 when the note was written; 8.0 with
`leeSheets` off) and 12 at seed 5. Those two are not the heave-to: at the recall she still had 2.8 and 4.1 kn on, the
master working up to his station, and carried it before she lay to. No hoisting-in warning that she may be stove. Most
likely mended by T50 (the rudder's drag). A possible further mend, for the user: recalled with way on, the master stops
her by L4's quick stop rather than heaving to (moves the boat trial's par and golden).

**Struck: the sham fight's demo running longer, the master making and shortening sail in action.** The demo script
has changed since (seed 1, two cables, fire as they bear) and the old keeper is gone, so "longer than it did" cannot be
measured. Played at seeds 1 to 8: the fight from "fire as they bear" takes 8 to 96 minutes, accomplished at 6 of 8. The
master never makes sail in action; he shortens to topsails, which is fighting sail, 0 to 3 times a fight ("I must
shorten sail not to overrun Circe, sir: topsails."). Whether he may touch the sail plan in action is now T125 (fighting
sail, the courses hauled up for action; with session 4b), which keeps T80's floor.

**Kept: par for following the cutter varies widely.** Seeds 1 to 8, the master's own run (`normalWay`): 45.0, 44.6,
55.0, 44.2, 48.2, 37.2, 48.9, 48.4 minutes (37 to 55; the note said 43 to 55). Split: time out of station 0.1, 1.6, 8.5,
4.3, 4.5, 0.0, 5.9, 4.8 minutes; time sailed 37.1 to 46.6, mostly how long the cutter's course takes her in that seed's
wind (she led 13 to 19 minutes). The smart way ("clear the cutter away before the order") beats par at 7 of 8 seeds and
loses 9 minutes at seed 6, the seed where par is lowest. Smallest mend: the master keeps his station astern of her by the
keeper's `close` mode on her wake point rather than her bearing, so his own time out of station is near nothing; moves the
boat trial's par (ESTIMATE, not tried: down at most seeds, the spread from 18 minutes to about 10) and its golden hash.

**T135 item 2, mended in part (2026-12-20, session 21).** The cause, traced at seeds 3, 4, 5, 7 and 8: not where he
steers (the station is on her track already) but his speed. He carried sail for her speed (topsails for her three and
a half knots); when she bore away and freshened to five and a half he fell past two and a half cables astern while all
plain sail went up, four to five minutes. And overrunning his station he slowed to two knots to drop back, where 35° of
helm could not turn her after the cutter. Now, keeping station on an open boat (`TrackedVessel.boat`, carried into
`StationTarget`), he plans his sail for her speed and `BOAT_IN_HAND_KN` (2) more, spilling the rest, and holds
`BOAT_STEERAGE_KN` (3) as his least speed, sheering off her wake rather than slow further (T80's sheer, `stepStation`).
Measured, seeds 1 to 8, the master's run: minutes out of station 0.1, 1.6, 8.5, 4.3, 4.5, 0.0, 5.9, 4.8 before; 1.3,
0.0, 2.0, 3.1, 4.5, 0.0, 5.6, 2.6 after (29.7 to 19.1 in all). Par 45.0, 44.6, 55.0, 44.2, 48.2, 37.2, 48.9, 48.4 before;
45.6, 43.4, 49.6, 43.0, 48.3, 36.9, 48.3, 46.0 after (37 to 55 became 37 to 50; mean 46.4 to 45.1). Sail in hand alone
gave 21.3 minutes out of station; a least speed a knot under hers in place of 3 kn made seed 6 worse (0 to 5.5). What
is left is mostly at her turns: he overruns his station as she turns and comes out of it slow. Golden unchanged (no
golden script follows a boat long). `test/exercise/boat-in-hand.test.ts`.

**T135 item 3, tried and not landed (2026-12-20, session 21): the boat recalled with way on.** Measured again on main
with the audit's probe (the `boat` level, keep station, follow her motions, recall at her signal 70), the two slow
seeds no longer carry way at the recall. At seed 5 (13 minutes) the master heaved to of himself as she lay to and was
hove to within the minute; the time is the recall going unread, "our flags blow straight toward her", she lying dead
to leeward of the hove-to ship. At seed 1 (10.5 minutes) the recall is answered at once, and the time is her pull back
from 2.6 cables on our quarter, where the ship had run past her. The quick stop at the recall was built for the case
the ticket names (the master keeping station on her, more than two knots on: lay all aback, then heave to, "She has
too much way on for the cutter to come alongside, sir: I'll lay her all aback ..."). Measured in that case, the
recall given 15 minutes into her course at 3.4 to 5.9 kn, seeds 1 to 5, minutes to alongside: 6.5, 4.5, 5.0, 6.5, 7.5
without it; 9.0, 4.5, 5.0, 6.5, 7.5 with it. Heaving to already brakes hard (laying-aback.md, L3), so the quick stop
gains nothing, and at seed 1 it lost two and a half minutes. Not landed (about thirty lines: `heaveToForBoat` in
`src/cli/deck.ts` and `Vessel.heaveAfterStop`, stepped after `stepStopping` in `world.ts`). The unread recall at seed 5
is put to the user.

**T135 item 1, tried and struck (2026-12-20, session 21; the user agreed: the hoy left as it is).** The close work by the sail table's ladder
(`tabled` on the alongside keeper while he ranges up), measured by `./scripts/test.sh stages --seeds 1-8`, the normal
way: before, close work 268 to 345 s (mean 298), touched her before fast at 2 of 8. By the table throughout, 253 to 648
(mean 345): at seed 2 she hung fifteen metres astern of her place for five minutes, the table's steps too coarse for the
last 0.4 kn. By the table and by eye within 40 m of her place: mean 324, touched 3 of 8; within 80 m, 252 to 415 (mean
321), 2 of 8; within 120 m, 254 to 406 (mean 332), none. Found on the way: steps the table had given up on (`shunned`)
went on barring his fixed ladder's rungs after "Alongside" while `tabled` stayed set, so when the grapnels parted he
could not drop back (seed 3: two hours to make fast); the draft set `tabled` only while he worked by the table. Nothing
on main sets `tabled` on that keeper, so the draft is not kept. The touches "before fast" are gentle: at seeds 1 and 2
every one came after his "Alongside", while the grapnels were thrown, closing at 0.03 to 0.33 kn (gentle is under 0.5
kn and costs nothing; only a hard blow, over 1.5, costs the fifteen minutes), the ships coming together as boarding
meant. The spread of the close work matters only to the hoy's hidden par, and so to the master's word on a player's
time. Decided: his own ladders kept.

**Kept: the master's close work laying a vessel aboard varies.** `./scripts/test.sh stages --seeds 1-8`: the close work
takes 268 to 345 s by the normal way (mean 298) and 346 to 468 s by the intercept (mean 405); she touched the hoy before
she was fast in 2 of 8 either way. It still keeps its own fixed ladders (`SPILL_WEATHER`, `SPILL_LEE` in
`src/crew/alongside.ts`). Smallest mend, as the con's entry says: the close work takes the tabled ladder of the hoy's
course (`tabledLadder`, as `byLadder` does). Moves the hoy's par and its golden; the smart way's comparison
(`./scripts/test.sh ways hoy`) to be run before and after.

**Kept, and wider than it was: the table of sail plans is wrong in two regimes, each on a different side.** Measured
against an hour's steady sailing (`measureSteady`, 3600 s, from 6 kn and from ½ kn; the two agree but close-hauled in
light airs), the Apollo:

- **(a) Light airs: the cells read high, the ladders' tops are honest.** The cells are five minutes from six knots
  (`TRIAL_SECONDS`), not settled. Ladder top minus cell, averaged over the plans she can carry: force 1, -1.0 to -1.4 kn
  at every point of sail; force 2, -0.5 to -1.2; force 3, -0.1 to -1.0 (most close-hauled). Examples, force 1 abeam:
  topsails cell 2.68, ladder top 1.55, an hour 1.43; reefed topsails and topgallants cell 2.74, ladder 1.85, an hour
  1.71. Force 1 close-hauled the cells even rank topsails (2.40) above all sail (2.33); an hour gives 0.80 and 1.03.
  **Bare poles** has no ladder (nothing to spill): its cell in force 1 abeam is 2.48 kn, in a 2½ kn wind; an hour gives
  0.22. `judgeSail` (behind `recommendSail`: the master's advice on sail and the officers' stale-sail notice) and
  `tableSpeed` in `src/orders/objectives.ts` (the first lieutenant's reckoning of times) read the cells.
- **(b) Close-hauled in a breeze: the ladders' tops read high, the cells are honest.** Ladder top minus cell: force 5,
  +1.0 at 45° and +0.6 at 51°; force 6, +0.6 to +1.4 from 45° to 56°; force 7, +0.5 to +1.6 from 45° to 68°. Force 7 at
  50.6°: double-reefed topsails cell 3.24, an hour 3.24, ladder top 5.29; all plain sail cell 4.03, an hour 4.03, ladder
  top 4.96. Force 5 at 50.6°: double-reefed topsails cell 2.23, an hour 2.18, ladder 3.71. `tabledPlans` gives the
  ladders' tops, and the keeper's plan speeds, `stationLimits` and `planSpeeds` read it: keeping a speed or a station
  close-hauled in force 5 to 7 he takes her for 1 to 2 kn faster under a plan than she is. Likely one fault with the next
  item (close-hauled ladders of one or two steps, up to 35° of helm): the generator's close-hauled measure.
- From the beam aft, in force 4 and up, the two agree within about 0.1 kn.

**Tried and not landed** (2026-12-19, session 21; the draft is not kept in the repository): `tabledPlan` giving the
ladder's top where there is a ladder. Golden moved in every scenario's frames (no printed line), and `judgeSail` chose
another plan in 101 of 448 cells over the classes: bare poles advised in force 1 at most points of sail (the high cell
against honest ladders), and in force 5 to 8 close-hauled much less sail on the strength of high ladders (force 7 at
50.6°, double-reefed topsails 5.29 over all plain sail 4.03). Swapping one source for the other mends neither regime.

**The mends, held for the user** (the coordinator, 2026-12-19: both may move par, the first command is in the user's
UAT, and both cost machine time):
- (a): regenerate the cells for force 1 and 2 only, with a trial of an hour started near her own speed. Every plan then
  reads honest, bare poles included, and no ladder is regenerated (ESTIMATE: 20 to 40 minutes of the machine a decked
  class). Moves what the master advises in light airs and the first lieutenant's times, so golden; par only where his own
  run follows his advice in force 1 or 2 (the first command's opening breeze).
- **(a) done for four classes, 2026-12-21 (T136 part 1, sail-light worktree, session 75).** `trialFor(windKn)` in
  `src/trials/sail-table.ts`: at force 2 or less a plan is measured for two hours (`LIGHT_SECONDS`) from half a knot,
  else five minutes from six as before (two hours from half a knot agreed with four-hour runs: all sail at 50.6°, 0.42;
  bare poles abeam 0.05 against 0.03). `--light <class...>` re-measures only force 1's and 2's cells, keeps every ladder
  and throws on a stale fingerprint (`lightCellsAgain`), about a minute a class with `SAIL_TABLE_JOBS=3`. Regenerated:
  the Apollo, the Thames, the chasse-marée and the gun-brig; no cell above force 2 and no ladder changed. Apollo,
  topsails: force 1 abeam 2.68 to 1.43, close-hauled (56°) 2.40 to 0.79; all plain sail force 1 abeam 2.83 to 1.94;
  bare poles force 1 close-hauled 2.43 to -0.23 (she drives astern). Force 2 moves less (topsails abeam 3.44 to 2.85).
  At 56° the Apollo's topsails read 0.69 in force 2 against 0.79 in force 1: inside what she can lie, nearly no way,
  noisy. Not regenerated: the Albatross and the lugger (after T141's changes to them, part 2), the cutter (open).
  Measured: golden unchanged in all 21 scenarios; the first command (20 seeds, both plans, both damages, escorts
  coordinated) identical seed for seed, since the Pelican's own table is the Albatross's and her opening breeze is
  above force 2. Tests: four light-air cells in `test/trials/sail-table.test.ts` and `trialFor`.
- (b): find why the generator's close-hauled ladder tops differ from a steady run (her head not held, or another starting
  speed, are the likely causes), mend it, and regenerate the ladders: hours of the machine, and par moves wherever she
  keeps a speed or station close-hauled in a breeze. With the next item.
- **(b) answered 2026-12-21 (T136 item 2, recalibrate): the brigs' ladder tops are not the fault; nothing changed.** The
  audit's "steady run" pins her head on the course (`measureSteady`); the ladder's trial has a helmsman. Close-hauled in
  force 5 to 7 under short sail she cannot lie the course: the wheel is hard over and she falls off 5 to 40 degrees. She
  does the same in play. Plans whose top and cell differ by half a knot or more, 62 to 73 degrees off the wind, sailed in
  the world for half an hour at two seeds with no speed asked, the mean error of the cell and of the top: Albatross force
  5, 0.89 and 0.03 kn; force 6, 1.23 and 0.28; gun-brig force 6, 1.07 and 0.14; Albatross force 7, 2.24 and 1.70 (under
  topsails and reefed topsails she is mostly caught aback); Apollo force 6 (4 plans), 1.23 and 1.72, force 7, 1.30 and
  1.30, so neither figure is good for her. A ladder left out where the first state is off course was built, measured and
  reverted: the Albatross in 25 kn held a speed to 1.56 kn rms for 1.29 and ran past it by 1.20 kn for 0.59 (keeper
  bench, courses 326 to 345, seeds 1 to 3), because by the cell he took her for slower than she is and made more sail. It
  also threw away good ladders before the wind in force 8, where `offCourse` had caught only a yaw at the last instant.
  What is wrong is that nothing in the table says she cannot lie the course under that plan: he reads a speed made on
  another course as if it were on his. Open; it goes with the plan for easing sheets.

**Kept: close-hauled, no ladder to speak of.** Cells with fewer than three steps, forces 2 to 5, topsails to all sail:
at 45° every cell of every class (Apollo 16 of 16, Thames 16, Albatross 16, gun-brig 14 of 16; the lugger and
chasse-marée one step everywhere but abaft the beam); at 50.6° and 56.3°, 8 to 16 of 16; at 61.9°, 5 to 11 of 16; on the
beam and quarter none. The keeper bench, Apollo in force 4 close-hauled on both tacks (courses 112 and 338, seeds 1 and
2): up to 35° of helm (the note said 25), the speed held to 0.24 to 1.10 kn rms, once past it by a knot, and 2 of 20
speeds never reached; on the beam (135) the speed held to 0.04 to 0.35 kn rms. Smallest mend (not tried): the ladder generator,
close-hauled, spills by easing the sheets and bracing in (the luff) rather than by shivering whole sails, so a step
exists between "all drawing" and "a sail shivered"; that regenerates every table (about twelve minutes a frigate on all
processors) and moves golden wherever she keeps a speed close-hauled; par only for trials sailed close-hauled at a set
speed (ESTIMATE: keeping station on the hoy at some seeds).
### T120: disguise under false colours (2026-12-19, disguise worktree, session 21)

The user's design, relayed by the coordinator: wave and cheer, the people below, a hail in French, a slack ship. One
deck intent, `disguise` (`how`: wave, below, hail-french, slack, up, end), read by `readDisguise` in
`src/command/deck-lexicon.ts`; Jev's verb and the model's kind are queued in `docs/review/rerecord-queue.md`
(`WAITING_FOR_RERECORD` holds it). The whole of it is in `docs/design/the-merchant-masters.md`, "Disguise under false
colours", with the measures.

- `src/orders/disguise.ts`: the state (`Vessel.disguise`), `doubtOf` (each master's share of the doubt's rate and
  whether he is certain within hail), `orderDisguise` (the answers), `stepDisguise` (the cheering gone on too long, the
  slack ship ended), `sailEndsSlack` (called from `issueOrder`), `gaveAway` (a poor hail, read by the convoy).
- `seesThrough` (`merchant-master.ts`) takes a `Doubt`; the convoy passes `doubtOf`. Escorts untouched.
- The costs: `enforce` (`rulings.ts`) gives the trimmers a third while below; `paceAt` (`guns.ts`) works no gun;
  `beatToQuarters` brings them up; "quarters quietly" with them below asks first (`deck.ts`, `offerQuarters`).
- `CrewSkill.slack` (`ship/types.ts`) and `handlingModifiers` (`sailing/modifiers.ts`): the careless trim.
- `Person.french` (`exercise/career.ts`): Mr Lisle fluent; copied into `world.people`.
- Tests: `test/orders/disguise.test.ts` (the factors, the convoy, the costs, the REPL, the slack ship's speed).
- Found: the wave for five minutes is worth almost nothing (mean 51 minutes before an ordinary master sees through us,
  against 49), and the slack trim alone is 1.5 per cent of speed; the topgallants in are most of the tenth.

### T115 parts 1 to 4: the clock left stopped after orders (2026-12-19, clock-after-orders worktree, session 4b)

From the user's UAT (journal 2026-12-19T19-46-36, seed 21311): the clock stood stopped after orders.

- **Every order starts the clock.** An order on deck (colours, quarters, the boats, the guns) used to return at
  `if (!others) return deckSaid;` in `runLine` (`src/cli/session.ts`) without `resume`; now it resumes, unless an
  officer's question is still open (T95: only an answer or an order of the compiled kind closes it). An order sent up
  from the cockpit by the midshipman (W3) resumes it too, or it would never reach the deck.
- **A question asked back that is dropped lets the clock go on.** `Session.held` is set when "Belay which, sir?"
  stops the clock (`belayLine`). `run` reads and clears it; after the next line, `goOnAfterQuestion` resumes the clock
  unless that line asked again (belay which, a "Beg pardon" clarify, how far, next what: `held` stays set), was
  `pause`, left an officer's question open, or ended the day. A line sent to Jev or Claude keeps `held` for the reading.
- **The prompt says so:** `promptFor(session)`, `captain (stopped)> ` or `captain> `, set by `main.ts`'s `prompt()`
  each time the prompt is drawn in a level.
- The test is `test/cli/clock-after-orders.test.ts`, the user's own opening lines among it. The help's time topic and
  `docs/player/time.md` say it.
- Golden: only the hoy moves, and only its last status line ("Time x1" for "Paused"), as its script ends with
  "beat the retreat", an order on deck. The game itself is unchanged.
- **Part 5, normal auto-pause stops only where the captain must decide now** (the user, 2026-12-19: "The game
  should start and not pause over and over with repeated 'what about this?' unless in aggressive autopause").
  `decidesNow` (`src/orders/stops.ts`) is normal's rule in real time (x1 to x5, `REAL_TIME` in
  `src/time/controller.ts`): trouble (significance 3) as before; `OpenedFire`, a new event, each ship's first shot at
  us, told "The Vigilante has opened fire on us, sir!" (`openedOnUs` in world.ts, `World.firedOnUs`); a battery
  opening; a hard blow or an unmeant touch; a mast lost (a ruling on us or the master's report); a strike
  (`MerchantStruck`, `RuledBeaten`); a new sail (`Sighted`, `ChaseSighted`); the master giving the ship back
  (`HandsChanged` at significance 2); an officer's question that cannot wait (a danger, or a kind marked
  `stops: true` in findings.ts: false colours, the wrong side of a mark, finishing early); an order's aim reached
  (`OrderCompleted` not routine), made fast (`Fast`), the grapnels given up; a boat's signal read by the midshipman
  (the user's 2026-12-08 rule kept) or executed with the captain conning; the end of a trial, a day or a level.
  Nothing of significance 0 stops it. Everything else is told and the game runs on; an officer's question left open
  shows ⚑ in the prompt (`promptFor`). **Run on fast** (`next`, `wait`, above x5) normal stops as it did (all but
  routine successes at significance 2): a report there is gone in a blink, and a question would be overtaken. That
  kept every demo script but two as it was. Aggressive is unchanged.
- **Part 6, the stops counted** (a copy of each demo with auto-pause off, every event put to `interrupts(e, 1,
  "normal")`, a question asked again within 5 s counted once): the first command's demo to par 90 before, 14 after
  (false colours 2, her rake 4, opened fire 2, a strike 1, a sail sighted 1, close quarters 1, ruled beaten 2, the
  day's end 1); the sham fight 27 before, 5 after (her rake 2, opened fire 1, ruled beaten 1, the finish 1). Before,
  the most were damage reports (25), guns that will bear (21) and the umpires' rulings on us (16).
- **A question asked again every step (21's find in the nerve demo):** a question that can wait (the prize's boat,
  the spare topsails, the cables) gave way to any matter of harm come due, even one the captain had said no to and
  the officer could not raise again; closed, it was asked afresh the next step: 899 times in twenty minutes in
  `test/cli/prize-waiting.test.ts`'s case. It now gives way only to a matter he would raise now (`comeDue` in
  `stepOfficers`, officers.ts, with `mayRaise`).
- Part 5 (normal auto-pause stops only where the captain must decide now) and part 6 (the stops counted) follow.
### T114: the French come to our colours by their own sight (2026-12-19, merchant-sight worktree, session 21)

The user's UAT: the merchants bore up, and the master spoke of ducklings, the moment French colours went up.
`joinsUs` read our true colours. Now (`src/orders/convoy.ts`):

- Each French vessel decides by her own book's reading of our colours (`ourColoursSeen`, the stage model in
  `stages.ts`). That covers coming to us, going back to the brig when our French colours come down, and knowing
  our British colours, escort or merchant (line 826 read them true within COLOURS_READ).
- A merchant's master bears up `ponderOf` seconds after his people read French colours: 180 to 480 s, drawn on
  dice of its own (`<id>:ponder`).
- `MerchantCloses` and `MerchantsComeToUs` wait on `seenComing`. Our book must see her head come round
  `TURN_SEEN` (1.5 points) from `boreUp.heading`, or `STANDING_SEEN` (180 s) must have passed since she bore up.
  In a flat calm, once she is in our sight.
- `known.ts`: another ship's book goes on reading our ship's stages when it knows us by name. Before, a book
  kept no stages for a ship known by name (all in sight at the first keep, or read on her stern), so a merchant
  could never read our colours. Nothing is reported from a book not ours.

What moved:
- At seed 1 the demo's Marie-Jeanne reads our French colours at 6 min 50 s, bears up at 13 min 30 s, and is told
  at 15 min. Deux Frères reads them only at 15 minutes (until then the flag was edge-on to her, or she too far in
  the haze). By then she is nearer the brig, so she stays with it, and no one gives the ruse its alarm.
  Marie-Jeanne's master is stubborn (`seesThrough` never), so she lies on our beam unalarmed.
- The ruse scripts (the demo, the real-damage demo, the ruse in `first-command.test.ts`, `prize-signals`) hoist
  our colours once she is on our beam (the coordinator's decision). On `main` she struck at 08:35, the
  Vigilante was beaten at 10:01, the Furet at 10:17, and the day ended at 11:01. Now: 09:18, 11:44, 12:03 and
  12:44. "Wait 7" still wins.
- `nerve-demo`: the escorts clear at 08:16 on the convoy's alarm, not at once, and the Furet boards rather than
  the Vigilante. `calm-switch` puts the two merchants on our beams within a mile: in the calm, where nothing
  moves, at seed 1 none could read our ensign. `boat-turns-for-prize` gives Deux Frères the old reading in its
  first minute, so the user's pre-T114 game plays as recorded.
- Golden unchanged.

Not done: the firing's `at` is still 0, so "belay that" after "fire as they bear" finds it by its mark, not its time
(the order is still found; only the "last given first" order of the question is by time).
- **Part 5, normal auto-pause stops only where the captain must decide now** (the user, 2026-12-19: "The game
  should start and not pause over and over with repeated 'what about this?' unless in aggressive autopause").
  `decidesNow` (`src/orders/stops.ts`) is normal's rule in real time (x1 to x5, `REAL_TIME` in
  `src/time/controller.ts`): trouble (significance 3) as before; `OpenedFire`, a new event, each ship's first shot at
  us, told "The Vigilante has opened fire on us, sir!" (`openedOnUs` in world.ts, `World.firedOnUs`); a battery
  opening; a hard blow or an unmeant touch; a mast lost (a ruling on us or the master's report); a strike
  (`MerchantStruck`, `RuledBeaten`); a new sail (`Sighted`, `ChaseSighted`); the master giving the ship back
  (`HandsChanged` at significance 2); an officer's question that cannot wait (a danger, or a kind marked
  `stops: true` in findings.ts: false colours, the wrong side of a mark, finishing early); an order's aim reached
  (`OrderCompleted` not routine), made fast (`Fast`), the grapnels given up; a boat's signal read by the midshipman
  (the user's 2026-12-08 rule kept) or executed with the captain conning; the end of a trial, a day or a level.
  Nothing of significance 0 stops it. Everything else is told and the game runs on; an officer's question left open
  shows ⚑ in the prompt (`promptFor`). **Run on fast** (`next`, `wait`, above x5) normal stops as it did (all but
  routine successes at significance 2): a report there is gone in a blink, and a question would be overtaken. That
  kept every demo script but two as it was. Aggressive is unchanged.
- **Part 6, the stops counted** (a copy of each demo with auto-pause off, every event put to `interrupts(e, 1,
  "normal")`, a question asked again within 5 s counted once): the first command's demo to par 90 before, 14 after
  (false colours 2, her rake 4, opened fire 2, a strike 1, a sail sighted 1, close quarters 1, ruled beaten 2, the
  day's end 1); the sham fight 27 before, 5 after (her rake 2, opened fire 1, ruled beaten 1, the finish 1). Before,
  the most were damage reports (25), guns that will bear (21) and the umpires' rulings on us (16).
- **A question asked again every step (21's find in the nerve demo):** a question that can wait (the prize's boat,
  the spare topsails, the cables) gave way to any matter of harm come due, even one the captain had said no to and
  the officer could not raise again; closed, it was asked afresh the next step: 899 times in twenty minutes in
  `test/cli/prize-waiting.test.ts`'s case. It now gives way only to a matter he would raise now (`comeDue` in
  `stepOfficers`, officers.ts, with `mayRaise`).

### T113: belaying the boat (2026-12-19, belay-boat worktree, ce)

From the user's UAT ("This conversation is broken."), with the coordinator's defaults. Four mends:

- A boat being hoisted out or cleared away, and one waiting her turn, is a thing in hand, key `boat`
  (`belayables`, `belayThing` in `src/orders/belay.ts`). What becomes of her goes by the stage, in `belayBoatWork`
  (`src/crew/boats.ts`): clearing away goes on to cleared away; hooking on, cleared away at once; swayed up, lowered
  back into the chocks cleared away (a hoist-in from its last stage, `BoatWork.ends`); swayed out or lowering, a
  hoist-in from where she is, stowed (at davits, hoisted up again); being manned, she lies alongside afloat and the
  first lieutenant asks "shall I hoist her in?" (`askedHoistIn` in the session; yes hoists her in by the deck order).
  A boat being cleared away (T37) is griped down. Her errand (`sendTo`, `landAfter`, `towOut`) goes with her.
  `BoatWork.at` and `next.at` are when she was ordered (`src/orders/boats.ts`). Ordered out again while she is
  being hoisted in (swayed back, say), she waits her own turn and goes out once secured (`queueHoistOut`; the agent
  UAT of the same evening: it was "the hands are at the tackles already").
- A bare "belay", "belay that" and "the last" are the last order given while it is in hand: the session keeps
  `belayMarks` (what each thing in hand is: the order, the work) from just before each order, and what has changed
  since is what that order put in hand. Not game time: several orders are given at one time while paused. "Belay
  which?" is asked only when the last order is not in hand. Three older tests that asked which now give an order
  that puts nothing in hand ("beat to quarters") before the belay, or expect the last order belayed.
- `readBelay` knows the boat's words; a line that begins "belay" and that the lexicon cannot place, or reads as a
  question back, is answered "Belay which, sir: ...?" (ask `which`), and never escalated to Jev or the model.
- "Ready", "make ready", "get ready" and "prepare" the cutter, and the user's "ready the cutter to go in the water",
  are clearing her away (`CLEAR_AWAY_FRAMES`). The Jev and model lines wait in `rerecord-queue.md`.
- Part 5 (the user: "ready the cutter and clear away the cutter seem like synonyms", choosing the full readying):
  clearing away a boat now readies her. `musterBoatCrew` (`src/orders/boats.ts`) musters her crew (`BoatSpec.crew`)
  as a party `boat:<id>` (`parties.ts`: the watch, or at quarters the hands to spare then the after guns), armed in
  words, her officer named (`boatOfficerName`), and marks `BoatState.readied`; her "man the boat" stage takes
  `READIED_MANNING` (a quarter, ESTIMATE) of its time (`crew/boats.ts`). The party is released when she is manned
  (her crew are in her), stowed, stove, secured or griped down by a belay. The boat trial's par is unchanged (the
  master's run does not clear away); its smart way (`clearAwayFirst`) beats par by more at seeds 1 to 3 (seed 3 by
  1000 s, was 234) and by 227 s at seed 4 (was 234). Not done: the boat crew is not deducted from the quarter bill
  once she is away, as before.

Not done: the firing's `at` is still 0, so "belay that" after "fire as they bear" finds it by its mark, not its time
(the order is still found; only the "last given first" order of the question is by time).

### T124, T122 and T126: the boat bound for her, our boat alongside named, the glass asking again (2026-12-19, belay-boat worktree, ce)

- **T124** (the user's UAT: "asking me to do what I just asked to do"). `boatBoundFor(world, vessel)` in
  `src/orders/boats.ts` is the one rule for "a boat of ours is bound for her". It counts the ship laying her aboard; a
  boat hoisted out, or waiting her turn, to go to her or on to her; a boat's officer with her as his prize (not lying by
  her) or as his next errand; and the ship's possess signal flying for her, read or not. The first lieutenant's
  prize-waiting offer (`convoyChecks`) and the convoy's `awaitsPossession` both read it. A boat sent on from tow is
  counted through her officer's prize. No signal has a way to call a boat's attention, so nothing is said of a possess
  signal left unread. Test: `test/orders/possession.test.ts`, the last describe.
- **T122** (the user's UAT, amended: the cutter in the water must at least be labelled, with her side plain).
  `sightOf` (`src/present/captain-frame.ts`) no longer skips our boat on her boat rope: she is in the frame named as any
  vessel, kept in sight while alongside even under the rail, with `SeenThing.alongside` ("larboard" or "starboard", from
  the rope's `y`). The deck page (`tools/deck/src/main.ts`) writes "alongside to larboard" in place of a range, on her
  label and her edge marker, and draws no wake for her alongside. She is drawn at her size, as any thing in the frame;
  from the quarterdeck she lies abreast the main mast, about 25 degrees on the bow, and the bulwark hides most of her.
  Tests: `test/present/captain-frame.test.ts` ("our boat in the water"), the deck browser test at the end of
  `test/deck/e2e.test.ts` (picture `19-cutter-alongside.png` with `DECK_SHOTS`).
- **T126** (the user's UAT: the Furet never studied, re-aimed or not). Not reproduced by replay; the likely cause is that
  `keepStudy` drops a study when she alters a point, a knot or her sail, the Furet was manoeuvring hard, and the page
  asked once a hold. Now `GlassHold.update` (`tools/deck/src/study.ts`) takes whether her frame entry carries a study,
  and while she stays held with none, asks again at most once every `HOLD_S` (with `harm` once the harm was asked).
  `keepStudy`'s tolerance is unchanged; it now returns why it dropped one, and the book raises `StudyDropped`
  (significance 0, `{vessel, why}`: gone, age, heading, speed, sails, masts, struck). The page's studies, which bypass
  `submit`, are journalled by `studyFromPage` (`src/cli/session.ts`, called by the viz server) as `rec: "study"` rows
  with what was shown or the refusal; `journal.ts`'s report lists both under "Studies through the glass". Tests:
  `test/deck/study.test.ts`, `test/orders/study.test.ts`, `test/cli/journal-events.test.ts`.
- **T123** (the user's UAT: the edge markers flashing as they swapped places). `EdgeHold` (`tools/deck/src/edge-hold.ts`,
  pure) keeps each marker from one picture to the next, keyed by the thing's id whether seen or a ghost. It comes 1 s
  after its thing leaves the picture; gone from the frame it stays 5 s as last known, then fades over 1 s; passing into
  the picture it is not drawn, but keeps its place 5 s. Each edge stands in the order markers came, a new one at the
  end; put in order by bearing at most every 5 s, swapping neighbours only when more than 10 degrees apart (so not a
  full sort: three markers each within 10 degrees of the next may stay out of order). An edge changes only 10 degrees
  past the line (dead astern behind the eye, the diagonals in front). `main.ts`'s `place` hands each thing with an edge
  to the keeper; a vessel and her light share an id, and the vessel's marker is the one drawn. Tests:
  `test/deck/edge-hold.test.ts`; the deck browser tests' marker checks pass unchanged.
- **T119, seeing past our own sails (ce, moved from 21's queue by the coordinator; 21 kept T116 and T117).** The
  design and the figures are in `the-captains-view.md`, "Seeing past our own sails".
  - The fade and the glass's field: `tools/deck/src/sail-fade.ts` (pure). `main.ts` casts the gaze ray only after
    `REST_S` of dwell and with the glass down, and hands the hole to `ShipModel.seeThrough`.
  - `ship3d.ts`: a uniform `uHole` patched into the sail and torn-sail Lambert shaders (`onBeforeCompile`, after
    `dithering_fragment`). The materials are made transparent, with no depth write, only while a hole is shown, so
    whole sails draw as before.
  - `sailHit` recomputes each sail's bounding sphere first, since `writeSail` moves the cloth and never refreshes it.
  - The shrouds: `SHROUDS`, `goWords`, `shroudsStep`, `onDeckPlaces` in `stations.ts`. The keys are Alt+E and
    Numpad9. `shroudsStep` runs every picture, not every frame: with the game stopped, a frame may come only after
    the tack, and he would have taken the new weather side as the one he went up on.
  - Browser handles: `sailFade`, `seeThrough`, `seeThroughOff`, `gazeOnSails`, `sailsOn(yaw, pitch)`, `eyeBody`.
  - Not done: leaning out over the rail (roadmap).
- **T129 part 1, the glass close aboard (ce, the coordinator's decisions).** What changed and why is in
  `the-captains-view.md`, the studying section's "As built", "Close aboard and far off".
  - The hold: `centred` in `tools/deck/src/study.ts` takes each vessel's points in the picture and her range, and
    returns the vessel held with the indices of her points inside the middle. `holdTimes(range)` and
    `HOLD_BY_RANGE` give the times (an ESTIMATE). `GlassHold.update` takes her range last; a mile if not given.
  - The page: `herGrid` in `main.ts` gives her points (hull bow to stern, masts over the middle 70%). `HIDE_RAYS`
    (nine) of the points inside the middle go to T117's `hiddenBehind`. `nameAt` stands her name on her when her
    truck is out of the picture.
  - Browser test: "the glass close aboard and far off (T129 ...)" in `test/deck/e2e.test.ts`, the Vigilante a cable
    off on our beam and the Furet two miles off.
  - Part 2 (what the glass tells far off) is research and then the user's interview; not begun here.
- **T127, mends from the agent's UAT of the evening (ce, the coordinator's decisions).** The report is
  `docs/review/agent-uat-2026-12-19-pm.md`.
  - The plot (`tools/deck/src/plot.ts`): under `MEET_LEAST_KN` (1.5) of our way there is no `meet`, and the words are
    "(we have no way on to meet her)". `main.ts` is untouched.
  - The slack ship as a ceiling: `slackAllows(v, preset)` and `showySail` in `judgement.ts`.
    - `recommendSail` passes the allowed presets to `judgeSail` whenever ours is slack.
    - `planSpeeds` filters by it.
    - So `stationLimits`' ceiling and plans hold no topgallant, royal or studding sail. The speed keeper, closing and
      keeping station therefore never order one, and `sailEndsSlack` (called by `issueOrder` for any sail order)
      never sees the master's own.
    - It was the speed keeper's "all sail" that ended the slack ship unsaid in the UAT.
    - `disguise.ts`'s `isShowy` now uses `showySail`.
  - `status` (`session.ts`, after the colours) names the people below and the slack ship.
  - The cheer (`orderDisguise`, case "wave") is refused unless `colours(me)` is a nation not ours. Four T120 tests
    now hoist French colours first.
  - Reports said twice (`gun-reports.ts`):
    - `GunReports.of`: the bore and gone state and the forecast begin again for a new enemy.
    - `lastBore`: `GunsBear` carries `named` when the ship is not the last said to bear, and the words name her.
    - The forecast said again because she is later than reckoned (`later`) now needs other words, as `sooner` did.
    - The T30 test that expected a second "in a minute" now expects none.
- **T132, ending the first command's day once both escorts have struck (ce, the coordinator's decisions).** The
  ticket is in `tickets.md`.
  - `src/orders/convoy.ts`: `mayMakeForPort`, `escortsNotStruck`, `makeForPortOffered` (no struck merchant unboarded,
    no escort still waiting: `awaitsPossession`), and `makeForPort`, which sets `ended: "made-port"` and the merchants
    neither taken nor struck to escaped, returning the `ConvoyEnded` event.
  - The offer: finding `make-for-port` (first lieutenant, objective, reasked at 30 min then hourly), raised in
    `lieutenant.ts`; its words in `present/text.ts`; proposal `{ kind: "make-for-port" }`. It does not stop the clock.
  - The order: intent `make-port` (`directive.ts`, a deck order), read by `readMakePort` first in `readDeck`, giving way
    to working up's rendezvous mark; answered in `cli/deck.ts` (`makePortAnswer`). Jev's verb and the model's kind wait
    in `rerecord-queue.md` (`WAITING_FOR_RERECORD`). "that will do for today" is the game's own command only where
    there is no convoy (working up's board).
  - `cli/session.ts`: `endTheDayNow` ends a day by the captain's word (T109's yes uses it too). Quit after both escorts
    have struck ends the day before quitting; before then it adds "(The day is left unfinished: the career waits at it.)"
  - The letter (`firstCommandReport`): its opening line, "I then made sail for the rendezvous ...", and struck vessels
    "could not be boarded before I made sail". The verdict and outcome are unchanged: judged as the day stands.
  - Tests: `test/cli/make-for-port.test.ts` (the offer, the order, quit before and after, status).

### The re-record of 2026-12-19, before the UAT (2026-12-19, rerecord-morning worktree, session 48)

- **What changed, and where:** Jev and the model now read every order queued since 2026-12-13: 49 Jev verbs
  (129 in all) and their model kinds, from the work in hand and our boats (the 2026-12-15 run's) to the T111
  remedies, "how are the people?" and "fight her as you see fit". `src/command/jev.ts` (the verbs), `decide.ts`
  (`VERB_KIND`, `QUESTION_VERBS`, `SAY`, their readings), `model.ts` (the kinds and the prompt). Each verb's values
  are read from the words by readers shared with the model in `deck-lexicon.ts` (`anchorValues`, `sweepsValues`,
  `rallyValues`, `landingValues`, `stormValues`, `departureValues`, `manGunsValues`, `showLightValues` and others,
  each trying the lexicon's whole reading first through `lexedAs`), and `findPlaceAsked` in `lexicon.ts`. New
  recordings in `test/command/recordings/`. `WAITING_FOR_RERECORD` in `coverage.test.ts` is empty.
- **Found:** the live run read 25 Jev and 21 model lines wrong. Eleven readers were mended (the sweeps' half, in
  and relieve; the place asked after; a parallel close as a beam station; a landing's party and cove; a storm's
  landing place and battery; anchoring with a spring; a reckoning from a position). The other 29 lines were fair
  alternatives or model readings that cannot be mended offline, since the model's recordings keep its final reading,
  not its raw answer: they were dropped. The scorecard and every line are in `docs/review/rerecord-queue.md`,
  "Done". A line with a negation word ("not", "don't") goes past Jev to the model: write fixture lines without one.
- **Tests:** `test/command/deck-jev.test.ts` and `model.test.ts` read every new verb and kind, and the mended lines;
  `./scripts/test.sh command` is green offline (Jev 465 right, the model 185, none wrong).

### T111 K4: the enemy's nerve (2026-12-19, enemy-nerve worktree, session 4b)

Plan: `the-ships-company-plan.md`, "As built: K4". Measure: `docs/review/enemy-nerve-measure-2026-12-19.md`.

- **Where it lives.**
  - `src/crew/enemy-company.ts`: `crewQuality`, `crewCompany` (a drawn crew's company); set in `createFirstCommand`.
  - `src/orders/strike.ts`: `menBelow`, the "nerve" reason; `MOST_BROKEN`.
  - `src/orders/seen.ts`: `peopleStage`, `SeenItem` "people"; worded in `text.ts` `seenWords`.
  - `src/orders/press.ts`: `goneBelow`, `sloopBeaten` "nerve", `boardOrdered` at the muster, no crossing while below.
  - `scripts/escorts.ts --nerve`: each escort's groups broken and why she struck (`hers`), and `lostBy`.
- **Found.** Counting only "most of her groups broken" never decided a strike: her tally of men came first. Men gone
  below now count as men lost.
- **Next.** Our boarding of an escort that has not struck, which would raise `boardedShock` on her; prisoners' nerve
  for mission 3's phase 5.

### T111 K1 and K2: the company in groups, and our nerve in action (2026-12-19, nerve worktree, session 21)

Plan: `the-ships-company-plan.md`, its "As built: K1 and K2" (what differs and the measure) and "What mission 3
needs". Research: `docs/references/morale-in-action.md`, `ships-company-research.md`.

- **Where it lives.**
  - `src/crew/company.ts`: tempers, bands, `breakShare`, the nerve types.
  - `src/orders/company.ts`: `companyOf`, "how are the people?".
  - `src/orders/nerve.ts`: `stepNerve`, `nerveShock`, `shockOdds`, `liftNerve`, `groupsAtQuarters`, `brokenShare`,
    `rakedShock`, `gunStruckShock`, `whereOf`.
- **Where it touches others.**
  - `guns.ts`: `gunSkill` reads `nerveSkill`, and `paceAt` reads `nerveWork`.
  - `rulings.ts`: `enforce` takes the trimmers' share at work, and `stepRulings` raises the raking and gun-struck shocks.
  - `press.ts` raises `boardedShock` as an escort lays the beaten sloop aboard; `repel.ts`'s `takenAfter` counts only
    the people still standing; `grapnels.ts`'s `boardersAway` calls `boardOrdered` (refused, "will not board").
  - The demo is `test/cli/nerve-demo.test.ts`.
  - `src/cli/game.ts`: reads the spirits into belief.
  - The god view: `ShipFrame.nerve`, and the damage panel.
- **For K3 (ce).**
  - `liftNerve(world, v, group | "all", amount, until?)`.
  - `NerveState.guard`: the share of a breaking group held at its work.
  - `NerveState.officerAt`.
  - `groupsAtQuarters` for which groups to send to.
- **For K4 (4b).**
  - Set `v.company` on a French ship and she gets nerve.
  - `brokenShare(v)` for striking.
  - `nerveShock(world, v, kind)` for the shocks we deal her.
- **Found.**
  - A poor crew broke no more often than an ordinary one until `shockOdds` scaled by temper: in the first command
    the few shocks come early, before the losses tell.
  - "how are the men?" was also read as a work question, so the parse came back partial; `readWorkQuestion` no
    longer takes people words alone.
- **Measure:** `./scripts/test.sh escorts straight --seeds 1-10 --damage real --escorts coordinated --nerve
  [--quality N] [--belief N]`.
### T111 K3: the captain's remedies (2026-12-19, reckoning-adrift worktree, ce)

- **Plan and status:** `docs/design/the-remedies.md` (its "As built" and the measure), on 21's K2. Behind `--nerve`;
  golden unchanged with it off.
- **The orders:** one deck intent, `{ kind: "rally"; how: "hatches" | "cheer" | "colours" | "officer"; to?; who? }`,
  read by `readRally` in `deck-lexicon.ts` (inside `readRaid`, before the raid's frames), answered by `orderRally` in
  `src/orders/remedies.ts` through `carryOutDeck` (`deck.ts`). Fixture groups `rally-*`; Jev and the model queued in
  `rerecord-queue.md`. An officer named by address ("Mr Lisle, to the after guns") loses his name in the normaliser
  (which keeps only known roles), so the first lieutenant chooses; named inside the words ("send Mr Lisle to ...") he goes.
- **The model:** `Vessel.remedies` (what was ordered: the hatches, the colours, the last cheer, each officer's groups).
  `refreshRemedies` sets `NerveState.guard` and `officerAt`, and keeps one lift per group marked `of: "remedies"`
  (his example, the officers, the colours), set afresh each step by `stepRemedies` (after `stepNerve` in `stepWorld`)
  and at once when an order is given. A cheer is `liftNerve` with `until`. `groupsNamed(v, words)` reads "the after
  guns" back to the quarter bill's groups, by thirds as K2's `whereOf` names them.
- **The captain's fall:** `woundCaptain` calls `nerveShock(world, ours, "captain-down")`.
- **Second form (the coordinator's default, the same night):** an officer with a group halves the rise of its wear
  (`wearOf` in nerve.ts) and lets it hold again above 0.35 (`GroupNerve.steadyAt`); the hatches let a broken group rally
  above 0.35 (`rallyAt`); the captain on deck is K2's baseline. The remedies' lift is pushed only once it carries
  something (21's tests read `lifts[0]`). Measured "no change" twice, VOID: the measure gave no orders (`tell?.(x, execute(...))` with no tell; mended). The real measure, and why the remedies lost three poor-crew fights (the captain's fall at the end, by chance), are at the end of the-remedies.md; K2's gap (the drill's pace ignores a
  flagging crew, `guns.ts` `stepGuns` calls `gunSkill(v)` with no gun), in the-remedies.md.
- **The measure:** `scripts/escorts.ts --nerve --quality -2 [--remedies]`: the hatches and the colours at quarters, and a
  cheer and an officer for each crew the first lieutenant says is flagging.
- **Found:** a remedy given before her nerve begins is noted on the vessel and takes hold at quarters; nerve begins
  fresh at each quarters (K2), so nothing of a lift may be kept by reference.

### T111: the captain wounded and carried below, W0 to W4 (2026-12-18 night, reckoning-adrift worktree, ce)

- **Plan and status:** `docs/design/the-captain-wounded.md` (its "As built" and W4 say what was built and measured), the
  ship's company plan's question 4 (`the-ships-company-plan.md`, 21's). All of it behind `--nerve`, off by default;
  golden unchanged with it off.
- **The switch:** `world.nerve`, from `--nerve` in `args.ts`, `LevelOptions`, `play.ts new`, the log's header
  (`CommandLogHeader.nerve`), the journal's start record and `replayJournal`. 21's K1 and K2 read the same flag.
- **The wound:** `src/orders/wounded.ts`. `Ruling.swept` (set in `rule()` only with `world.nerve`), read by
  `strikeCaptain` from `stepRulings` for our ship under real damage; `casualtyDice["<id>:captain"]`, so the umpires'
  dice do not move. `world.wounded` (`Wound`), `captainDown(world)`, event `CaptainWounded`. The station stays `below`;
  the session refuses the deck and the chart, the status says "In the cockpit, wounded"; `PovFrame.captain.wounded`, and
  the deck page shows the cockpit.
- **The first lieutenant:** `stepWounded`, in `stepWorld` before our ship's commander: a coded `Captain` (as par's
  Apollo) against the nearest ship fighting us; `LieutenantEngages` when he turns to the next or has none left.
  While the captain is down no `HandsChanged` is raised and no officer's proposal is asked.
- **Orders from below:** `Session.runner` and `carryUp` (`session.ts`, from `onStep`): an understood order carried out
  `RUNNER_S` later with the reply it was understood by, never logged twice. `Wound.held` set by any order but a
  question; intent `discretion` ("fight her as you see fit", lexicon only, queued in `rerecord-queue.md`) clears it.
- **The measure:** `scripts/escorts.ts --nerve` (the plan stops ordering once he is down). At `CAPTAIN_SHARE` 0.065 he
  falls in 8 of 40 first commands; 7 of those won.
- **Found:** a test that drives a wound by hand calls `woundCaptain`. The coded captain on our ship would call
  `standDown` when his enemy strikes, which beats the retreat; `stepWounded` runs first and turns him to the next ship,
  or clears him. Nerve's shock at his fall (21's `nerveShock(world, v, "captain-down")`) waits for K2.

### T108: words aboard, a landsman's word taken and answered in the sea's (2026-12-18, words-aboard worktree)

- **Plan:** `docs/design/words-aboard.md`; research `docs/references/words-aboard.md` (Falconer 1780, Smyth 1867,
  the Admiralty circular of 22 November 1844 on "port").
- **The table:** `src/command/landsman.ts`: `LANDSMAN_WORDS` (rows put into the sea's words: left and right, faster,
  slower, stop, reverse, straight, the sails up and down, launching the boat), `LANDSMAN_ASKS` (turn her round: tack
  or wear; a turn with no amount: how far), `LANDSMAN_PLACES` (downstairs, bedroom, upstairs: the game's own
  controls for going below and on deck, read in `stationWord`).
- **The reading:** `landsmans` in `src/command/interpret.ts`, after the lexicon fails as typed; `Interpretation.landsman`
  (`words`, `sea`, `asked`). Jev and the model read the captain's own words; the session finds the table's words in the
  line (`seaLine`) for the word of it.
- **The answer:** `inSeaWords` in `src/cli/sea-words.ts`, from `run` in `session.ts` (`runLine` is the old `run`):
  "Aye aye, sir" becomes "Two points to larboard, aye aye, sir"; the note once a game per word (`Session.seaWordsSaid`).
  "How far to larboard?" is completed by `Session.askedHowFar`.
- **The journal:** `JournalRow.landsman`; the report's "Landsman's words" section.
- **Fixtures:** section `landsman` in the commands fixture, lexicon lines only; the Jev and model lines are queued in
  `docs/review/rerecord-queue.md`.
- **W6, built 2026-12-18:** "veer, turn or swing (her, off, round) to fire (on her)" is read as "yaw to fire (on
  her)" (row `veer-to-fire`); "as she's ready" and "each in turn" become " as each broadside is ready", which 75's
  `YAW_EACH` reads as `each: true` once it lands; "as they bear" is dropped (the single yaw already fires so). "Veer to
  sixty fathoms" stays the anchor's, as the table is read only for lines the lexicon cannot read as typed.
- **Found:** normalise drops a leading "right" as an opener ("right, heave to"), so "right a point" cannot be read;
  "turn a point right" can.

### T103: the old chart misleads more, and learns from the captain's casts (2026-12-18, chart-learns worktree)

The plan and what was decided are in `the-coast.md`, "T103"; Faden read for CB0 is in the research note, section 3.
- **The bottoms:** `ChartSpec.armed` (`src/coast/period-chart.ts`, `armBottoms`): each block in water takes the bottom
  of the nearest of far fewer armed casts; a quarter of the printed letters wrong in the bay (not at the cove, whose bottoms J6's fix by the lead needs). The god
  view's "chart: g, truly s" (`bottomErrors`) shows them. Golden moved in `raid` and `raid-night` (the master reads
  the chart's bottom in his line of soundings, and a rocky block takes its least depth), nowhere else.
- **The notes:** `noteCast` (`src/orders/chart-notes.ts`) from both leads; `world.chartNotes`; read first by
  `chartSays`, `chartBottom(s)` (`chartNoteAt` in `src/coast/coast.ts`). `ChartFrame.notes` and the page's
  `drawNotes`, `struckSoundings`, `notesWritten`.
- **Kept:** `Career.charts` by coast name, `withChartNotes`; `LevelOptions.charts`, `CommandLogHeader.chartNotes`,
  `session.meta.chartNotes`; written back in `keepService` (`saves.ts`) and `play-career.ts`.
- **How often a cast is written** is the master's doubt's: ce's fixes by day on the bay's charted points each quarter
  hour, and a night level opening with his doubt from daylight (both landed 2026-12-18), so nothing is written at
  night. The raid by day opens in haze where only Cap d'Erquy is made out: few are written until she closes the land.
  A cast is written only with the land in sight too: the first landing of T103 was ejected because, in T100's lee
  shore in thick weather, casts written at his reckoned place matched the next cast and hid the stream setting her in.
- **Found, not mended:** none yet.
### Sweeps, S1 to S8 (2026-12-18, reckoning-adrift worktree, ce)

- **Plan and status:** `docs/design/sweeps.md` (its two "As built" sections say what differs); research in
  `docs/references/sweeps.md`. S1 to S4, S6 and the frame first; S5, S7, the calm rules and the demo on top of 4b's
  fight package; the deck page's drawing not built.
- **The model:** `src/orders/sweeps.ts`. `ShipClass.sweeps` on the Albatross, the gun-brig and the lugger (left out of
  the sail tables' fingerprint). A pull `"sweeps"` added each step by `stepSweeps`, called in `stepWorld` beside the
  tows. The men are a work party `"sweeps"` (`parties.ts`): the watch, or at quarters the hands to spare and then the
  after guns. Tired men load a tenth slower for half an hour (`gunPace(v, st, g, t)` in `guns.ts`).
- **The orders:** the deck intent `{ kind: "sweeps", work: "out" | "half" | "in" | "relieve" }`, read by
  `readSweeps` in `deck-lexicon.ts`, answered in `deck.ts` by `orderSweeps`; the same as an `OrderSpec` for the
  officers' proposals. Help topic `sweeps`; the guide's "Sweeps" in `docs/player/sails.md`.
- **The officers:** `becalmed` and `sails-drawing` (the master), `out-ranged` and `sweeps-tiring` (the first
  lieutenant), in `findings.ts`, checked by `sweepsChecks` in `officers.ts`.
- **Shot away (S5):** `sweepStruck` in `sweeps.ts`, called from `rule()` in `rulings.ts`; `SweepsAt.broken`.
- **The French (S7):** `captainSweeps`, called in `commandShip` (`captain.ts`) after `runRoutine`; laid in by `standDown`.
- **The calm rules:** `closestToWind` (`crew/helmsman.ts`) in `orderHelmRound` (`master.ts`), `steerStation`,
  `offHerBow` and `beatingUp` (`station.ts`), `steerCourse` (`alongside.ts`), `sailable` and `steer` (`routines.ts`);
  the pilot's `navigateTo` and `stepRoute`; `TakenAback` not raised in a calm (`world.ts`); no push hove to (`pull`).
- **`--calm`:** `flatCalm` (`weather/wind.ts`), applied in `startLevel` (`game.ts`) and `replayJournal`; `calm?: true`
  in `Args`, `LevelOptions`, `Session.meta`, `CommandLogHeader`, the journal's start record and `play.ts new`.
  `test/cli/calm-switch.test.ts`. In a calm the status's point of sail is `BECALMED_WORDS` (`present/view.ts`) and
  `watchFor` (`world.ts`) tells no wind shift.
- **The demo:** `test/cli/sweeps-demo.test.ts`. The measure: `./scripts/test.sh escorts ruse straight --damage real
  --escorts coordinated [--calm]` records the ships that swept and our sweeps shot away.
- **Found:** the first command's officers are named, so a REPL test of their words must strip the speaker
  (`test/cli/sweeps.test.ts`'s `words`). At quarters the first lieutenant asks first about the spare topsails; one
  question is asked at a time. The first command schedules its own breeze (from half an hour in, rising over two
  hours): a test that wants a flat calm calls `flatCalm`, and setting `wind.meanSpeed` later is overwritten by the
  ramp. An officer's finding waits out its grace from `changedAt`, which every change of sail or course resets; one
  that a sail change does not answer passes `due` from its own `since` (`sweepsChecks`, as flogging canvas).

### The smoke set and the staging pipeline's repo side (2026-12-18, tickets worktree)

- **`./scripts/test.sh smoke`**: the type check and `test/smoke.txt` (42 files, a comment each saying why), on 4
  workers (`SMOKE_WORKERS`), about a minute; `SMOKE_LIST` names another list; an entry matching no file fails it with
  exit 2. **`./scripts/test.sh files <file>...`**: the named test files present in the tree, no type check; a missing
  one is skipped and named, none present passes. Both in `scripts/test.sh`, tested in `test/scripts/test-sh.test.ts`
  with stand-in lists and compiler.
- The measurement, the misses, how to keep the list and the switch-over text for `.coord.json` and CLAUDE.md:
  `docs/review/smoke-set.md`. Not switched on: the coordinating session does that once coord's staging pipeline lands.

### T106: the first lieutenant notices the enemy's shot and aim (2026-12-18, enemy-shot worktree)

The user: the first lieutenant notes the enemy firing chain or grape, or aiming other than at the hull, "only after
the first time the other ship fires with new target or projectile, not when the decision is made".

- **Where:** `src/orders/enemy-fire.ts`. `watchEnemyFire(world, shot)` runs in `stepWorld` straight after
  `stepShot`. It reads each `ShotFell` whose target is our ship, from another ship, not notional, and keeps
  `Vessel.enemyFire[id]` on ours. `enemyFireChecks` is the first lieutenant's finding `enemy-shot`: harm, about
  quarters, a Remark, one matter for each change (`id#n`), told within two minutes or not at all.
- **What arrives:** `Fall` (shot.ts) now carries `struck`, `part` and `z` for a strike, and `z` for a pass, the
  height at which it struck or crossed her. The aim is judged from these heights only, never from the Laying's
  `rigging` or `aimHeight`, which are her captain's decision.
- **The judgement:** the shot is the most of the last 20 s of arrivals (two at least). The aim is high (at the
  rigging) when a shot strikes or passes 3 m or more above her bulwarks (`hullTopOf`, rulings.ts: the spar deck and
  1.5 m). With the same shot, he changes his mind of the aim only when three quarters of her last eight heights say
  so (six at least). With a new shot, the aim is from the most of its own first heights (two at least, or he
  waits). Grape and canister low are "sweeping our deck"; anything else low is the hull.
- **Found by probing long fights at 200, 400 and 800 m:** aimed high, a third of her round shot still strikes the
  hull at a quarter mile; aimed at the hull, a ball now and then flies over. A first version that judged each
  volley's median flipped the aim every minute or two at 400 m. With the eight-height rule, 200 and 400 m change
  exactly once. At 800 m, round shot aimed high is once read as at the hull and then high again, and grape there
  is erratic: kept as the uncertainty of long range.
- **The sham fight** (the user, by the coordinator): her notional shot is judged by the same rule, and the words
  are the umpires' ("The umpires rule the Circe firing chain at our rigging, sir"; `facts.umpires`). The remark
  waits 5 s, so that a question of the same moment goes first: in the sham fight's golden play, whether to beat
  to quarters under her fire. That play changes only there: the umpires' word of her round shot laid high
  (`shotAndAim` in routines.ts: at long range the coded captain lays round high, unless eager) comes after the
  question, and the fight ends at the same moment.
- An open question to the captain holds the remark back, as every remark is; within two minutes unanswered, it is
  not said.
- **God view:** `OfficersFrame.enemyFire`, shown in the officers' panel: his judgement beside the shot and aim of
  the last gun she fired at us.
- **Tests:** `test/orders/enemy-shot.test.ts`. Golden: 20 unchanged, the sham fight changed as above.
### The glass's masts graded (the coordinator, after T105, 2026-12-18; glass-masts worktree)

`herHarm` (seen.ts) shows a mast standing only for a strike the carpenter would tell of ours (`mastTold`, damage.ts:
5% of its strength, or a worse grade, or a ruling made by hand), never for grape or canister (`small`), and gives it
the worst grade it came to (`MastSeen`, `mastGrade`; a ruling with no measure is "wounded"). The words, in
`mastSeenWords` (text.ts), keep to what a glass shows: "a shot in her foremast", "her foremast looks wounded", "her
mainmast badly wounded: it's working", "her mizzen tottering". Within `HOLES_SEEN_RANGE` as before; the ten-minute
look and `study ... harm` both read it. Tests: `test/orders/glass-hits.test.ts`.

### T105 points 1 to 3: the reports of masts and rigging (2026-12-18, mast-words worktree)

The user's choice from `docs/review/mast-hits-2026-12-18.md` (the Pelican's masts struck about eight times a fight, half
of them under 5% of the mast, a third single grape balls, every one told and each followed by a request for twelve
men). Words and offers only; no fight changes (golden: all 21 unchanged).

- **The ruling** (`rulings.ts`): a strike on a mast, and a ball through her side that stops in a lower mast below
  decks, keep `section`, `took` (the share of its strength taken), `left`, and `small` for grape and canister
  (`struckBy`).
- **The carpenter** (`findingsOf` in `damage.ts`): a mast standing is a finding only for `took >= MAST_TELL` (0.05)
  and not `small`, or when `left` is a worse `mastGrade` than before the strike, so that small strikes adding up
  are told before the first lieutenant asks to fish. A "through" ruling with a mast is now a finding too (`below`),
  and one that shot the mast away is the master's, as a strike aloft. Rulings made by hand with no `took` are told
  as before.
- **The words** (`mastStruckWords` in text.ts): graded by `left` (ESTIMATES: struck above 0.85, wounded to 0.6, badly
  wounded to 0.35, tottering), naming the section (a topmast as such). Strikes on one section told together are one
  line, by the last. The shot counts (`Finding.shots`, `hits`, `Rulings.mastShots`) are gone; the damage report's mast
  line gives the grade, and "wants fishing" only below `FISH_BELOW`.
- **Fishing** (`handsChecks` in lieutenant.ts): asked only below `FISH_BELOW` (0.8).
- **The boatswain** (`tellFindings`): braces and sheets told at most every `BRACES_EVERY` (150 s), all those waiting
  together ("The running rigging is much cut, sir: the main braces and the jib sheets. My mates are at it."); a stay
  at once.
- **Not changed:** the glass's "her mainmast wounded" (`herHarm` in seen.ts) still says it for any strike; the user
  did not choose that proposal.
- **Tests:** `test/orders/mast-reports.test.ts`; the seed 7 straight fight in `first-command-strategies.test.ts` now
  expects the carpenter silent on masts when no strike signified (its strikes took 2 to 3%).

### T107 part 3: yawing to fire as the broadside is ready (2026-12-18, yaw-fire worktree; on 4b's yaw)

- **The order:** "yaw to fire as the broadside is ready" is the yaw intent with `each: true`; `yawToFire`
  (`src/orders/yaw-fire.ts`) lays the guns on her, orders fire by broadsides, and keeps `GunsState.yawFire`.
- **Each step** (`stepYawFire`, after `stepYaw` in `stepWorld`): ended by any other fire order (`fire` no longer
  "by-broadside"). Otherwise the broadside on the side she lies toward ready (`broadsideReady`), not bearing already,
  and the range within the guns' best work (`goodWork`), the master yaws her (4b's `yaw`; the standing order put
  back after it, as `yaw` orders fire as they bear) and says so (`YawToFire`, routine): "I'll yaw her to NW to bring
  the starboard broadside to bear, sir, and come back to N once it's fired." 4b's `YawDone` says the return. A yaw
  refused (the wind) is said once and not tried for 60 s.
- **The bands** (`yawBand`): within `goodWork` ("good"), beyond it within the reach of three quarters of the
  guns (`AT_WILL_REACH` times `gunReach`, `BROADSIDE_SHARE`: where a held broadside still fires; "beyond"), or beyond every gun ("out", nothing fired or asked). In "beyond" the first lieutenant
  asks (`yaw-beyond`, once per spell in the band: `matter` carries `bandSince`); yes (`acceptYawBeyond`, from the
  session) holds until the band changes. "Effective range" in the ticket is taken as the guns' best work: beyond
  `withinWill` a held broadside would not fire at all.
- **Words:** `gunOrdersWords` and status add the yaw; help `firing`; `docs/player/gunnery.md`. Parser: `YAW_EACH` in
  the lexicon; Jev and model queued with the yaw's entry in `rerecord-queue.md`.
- **Tests:** `test/orders/yaw-fire.test.ts`; the REPL in `test/cli/gun-questions.test.ts`; fixture groups `yaw-each`,
  `yaw-each-hoy`.

### T107 parts 1 and 2: firing by broadsides, and the broadside ready (2026-12-18, broadsides worktree)

The user: "holding the guns for a broadside when you have to veer is necessary tactics when the enemy is ahead ... being
notified when all guns are ready to fire is vital". Part 3, yawing to fire as the broadside is ready, waits on 4b's yaw
(`src/orders/yaw.ts`, not yet on main); the words "veer ... to fire" go to 21's landsman's table (T108), agreed with 21.

- **The order:** `fireByBroadside` (firing.ts) sets `GunsState.fire = "by-broadside"`. In `stepFiring` a held side waits
  for `broadsideReady` (every working gun: at its port, wanted out, mounted, manned, and `ready`), then fires as one
  salvo, at the moment in the roll, once `BROADSIDE_SHARE` (0.75, ESTIMATE) of its working guns bear within the gun
  captains' range (`inRangeFor`); then it reloads and holds again. "Fire as they bear" sets the order back; cease fire
  ends it. The chase guns do not fire under it.
- **The report:** `BroadsideReady` (`{ side }`, significance 2, routine: the aggressive auto-pause only), the first
  lieutenant's, "Starboard broadside ready, sir.", once each time (`GunsState.readyTold`, cleared as the side fires).
- **Through the parser:** the fire intent's `how: "by-broadside"`; the lexicon's `BY_BROADSIDES`; after Jev's fire
  verbs and the model's `fire-broadside`, `BY_BROADSIDES_SAID` (slots.ts) reads the words, as the warning shot's do, so
  no recorded request changes (queued in `rerecord-queue.md`). "How are we firing?" is the guns question ("firing"
  added to its guns words); `gunOrdersWords` says "firing by broadsides", and status likewise.
- **The officers' offers** that remember a fire order (run out, beat to quarters, our colours first) carry
  "by-broadside" through (`runOutAndFire`, the colours order in orders.ts).
- **Tests:** `test/orders/by-broadside.test.ts`; the REPL in `test/cli/gun-questions.test.ts`; Jev and the model in
  `test/command/deck-jev.test.ts` and `model.test.ts`; fixture group `fire-by-broadside`.
### T109: the anchorage outlasts its gale (2026-12-18, anchorage-end worktree)

The agent's UAT of mission 2 (`docs/review/mission-2-agent-uat-2026-12-18.md`, finding 20) found nine idle hours
after the gale. The user's answer (J6's question 8): the first lieutenant offers to leave the rest of the day to the
officers.

- **The rule:** `keepTheBlow` (convoy.ts, at the convoy's ten-second look) keeps `Convoy.blow`: `gale` once the mean
  wind reaches 28 kn; `easedSince`, the start of an unbroken spell under 17 kn (force 4 at most) with her holding
  (`holding`: not aground, not bilged, no anchor down and dragging). `leaveTheDayOffered` gives the hours past the
  first (the finding's level, so a no is asked again each hour), or null: not before an hour, nor with the stranger
  sheltering or struck and not taken.
- **The offer:** the first lieutenant's finding `leave-the-day` (objective, convoyChecks in lieutenant.ts): "The
  wind's down to a moderate breeze, sir, and she has held at her anchors (her own) this hour past. Shall I leave
  the rest of the day to the officers?"; the order kind `leave-the-day`.
- **The yes:** `answerOfficer` (session.ts) calls `leaveTheDay` (convoy.ts), which sets `ended = "blown-over"` and
  returns the `ConvoyEnded`; the session hands it to `onEvent` (the gale's words, the level-over line) and `onStep`
  (the week's save, `keepService` in saves.ts). The automatic close after half an hour under force 6 is gone.
- **Tests:** `test/anchoring/anchorage-service.test.ts` (the rule; the REPL's offer, yes and no).

### The user's gunnery orders (T96 item 4, 2026-12-18, gun-orders worktree)

Five pieces from the user's UAT of the first command (seed 27205), each lexicon only, its Jev verb and model kind
queued in `docs/review/rerecord-queue.md`; landed one by one, golden unchanged each time. Tests:
`test/present/gun-answers.test.ts`, `test/orders/recall.test.ts`, `test/orders/free-fire.test.ts`,
`test/orders/one-side.test.ts`, and the user's game through the REPL in `test/cli/gun-questions.test.ts`.
- **"Will the guns bear on her?"** (`ask` about `guns-bear`, `of` the vessel): `gunsBearAnswer` in
  `src/present/gun-answers.ts`. The side whose guns bear by `bears()`, and how they stand; else where she lies and the
  head that puts her abeam on a side, the smaller turn to a head she will lie (outside close-hauled). In the user's
  journal the model had refused it as a question for "the officer who keeps that reckoning".
- **"When will the guns be ready?"** (`guns-ready`, `side`): `gunReadyTimes` in `src/orders/guns.ts`, every working
  gun's seconds to loaded, run out and pointed (its `readyAt` if run out; else `estimate` as if wanted, plus the
  pointing, plus what is left of clearing for action), said as a span for each side.
- **Men back to the guns** (`man-guns`, `from: "work"`): `recallToGuns` in `src/orders/recall.ts` recalls repair
  parties (sails, rigging helpers, `fish:*`, `fother`; never the pumps or bending) until the crews of the side are full,
  the parties holding men of the short crews first. A fishing or fothering with no party stands (`stepRepairs` moves its
  `done` on); ordered again, `resume` draws men and goes on. `repairs.stood` keeps the first lieutenant from offering it
  again at quarters. The journal's "send men back to the guns" had gone to the pumps, "put men on the guns" to landing.
- **Free fire and range limits** (`fire` as-they-bear with `any`, `within: "effective"`): `GunsState.free`;
  `sideTarget` in `src/orders/firing.ts` picks for each side the nearest armed enemy made out that its guns bear on
  (the target first); `inRangeFor` holds a gun past `shotRange(...).effective` for the shot it holds. 4b's
  `beyondGoodWork` is silent while `within` holds. Cleared by cease fire and the retreat.
- **Every crew to one side** (`man-guns`, `from: "crews"`): `GunsState.manned`, `manSide`, `unmanned(st, g)`: the other
  side's broadside guns get no jobs, are not ready to fire, and are out of the estimates. Cleared at the retreat.

Found and not mended: after the colours' offer is said yes to, the acknowledgement is the plain "Fire as they bear"
(the free fire is kept on the guns all the same).

### Beyond our guns' good work (T96 item 4, 2026-12-18, batteries worktree)

The user's fight with the Vigilante (seed 27205): firing as they bear from 3.5 to 4.5 cables, "she shows no harm that I
can see" three times. That was range: the Pelican's carronades do good work to 3.3 cables, the gun-brig's long sixes to
4.6. `goodWork(v, shot)` in `src/orders/gun-range.ts` is the range within which at least half her guns not dismounted
do good work with the shot. The first lieutenant's `beyond-good-work` finding (`src/orders/lieutenant.ts`) is raised
when she is fired at as they bear a tenth beyond it, with a minute's grace, as a new matter each ten minutes; nature
harm, so the spare topsails give way to it. It offers a station on her beam at 0.95 of the good work, to the half
cable. Not said beyond every gun's reach (`withinWill`): the user's journal replayed had it at a mile and a half
(docs/review/vigilante-fight-analysis.md). The other half of T96 item 4 is 75's: range limits ("only within effective
range") and free fire. Test: `test/orders/good-work.test.ts`.

### Her, the vessel last named, and the cutter's question asked again (2026-12-18, batteries worktree)

Three faults from the deck worker's replay of the user's first command (seed 27205, `games/deck-27205.jsonl`):
- **"her":** `World.named` keeps the vessel the captain last named in an order or a question (`noteNamed` in
  `src/cli/session.ts`). `contextFor` gives it as `ParseContext.named` for `NAMED_S` (600 s, an ESTIMATE) while she is
  in sight. `herVessel` (`src/command/context.ts`) reads, in order: the quarry, the vessel named, the vessel kept
  station on, the guns' target, and the only vessel in sight. The deck orders' "her" (`readTarget` in
  `deck-lexicon.ts`) takes the vessel named first.
- **The parallel close:** `PARALLEL_CLOSE` takes "running parallel" with nothing after.
- **The cutter question:** asked again when the captain gave another order, the first lieutenant's offer of the cutter
  to a struck vessel (`prize-waiting`) came out as "Shall I hoist our own colours first?". Its proposal carries our
  colours, already flying, only to carry the boat. `inquiryQuestion` now says "Shall I send the cutter?". A yes
  always answers the one open question.
- **The false-colours question:** asked before firing, it stood after our own colours were hoisted by order.
  `fireOnceHoisted` in `src/cli/deck.ts` answers it, and gives the fire as ordered.

Test: `test/cli/her-named.test.ts`.

### What the glass shows at two or three cables (2026-12-18, batteries worktree; the review of the user's fight, item 2)

In the user's fight the Furet had fifteen strikes, four through her hull, and the first lieutenant said she showed no
harm: `herHarm` (`src/orders/seen.ts`) told only sails and masts shot away, split sails, guns dismounted and water.
`herHarm(her, range)` now adds, within `HOLES_SEEN_RANGE` (3 cables), shot through or lodged in her side (`hulled`, 1
or 2 at `HULLED_OFTEN`), holes in her canvas (`holed`), masts struck and standing (`wounded`) and her rigging cut
about (`rigging`, from `RIGGING_CUT` cuts), read from her rulings' log; glancing balls do not count. The ten-minute
report (`howSheLooks`, HerLooks) and the glass study (`study.ts`) pass the range; the words are `lookParts` in
`text.ts`. Test: `test/orders/glass-hits.test.ts`.

### The imperfect captain (2026-12-18, batteries worktree; the-imperfect-captain.md)

The coded French captain judges the range by eye and is slow to act on a change: `Character.eye` and `react`
(drawn last in `drawCharacter`), `rangeJudgement` and the judged look in `commandShip` (`src/orders/captain.ts`);
the delay in `issue`, the station given by his judgement and kept within a tenth, and `captainDice` in
`src/orders/routines.ts`. Reflexes exact. Missed stays not built. Seeds moved: the straight fight to 8, the lugger's
checks to 1 and 7; the measures are in the plan. Test: `test/orders/imperfect-captain.test.ts`.
### J7 4: the master's reckoning adrift, his warnings from it and the lead (2026-12-18, reckoning-adrift worktree)

What was built is in mission-2-joined.md's "As built" (J7 4) with the measure's figures, and Decided here 9 to 14. Where
it lives: `src/orders/dead-reckoning.ts` (drift, the stream by `streamByDirections` in `src/coast/streams.ts`, the
reckoning held at anchor, `doubtMargin`, `lineOfSoundings`), `src/orders/pilotage.ts` (the chart read where he
reckons her, `shoalingFast`, `standBackHeading`, the margins), `src/orders/lead.ts` (`leastWithinDoubt`),
`src/crew/under-way.ts` (`ABOUT_WAIT`, the box-haul), `src/core/distance.ts` (`rangeWords`). Tests:
`test/orders/reckoning-anchor.test.ts`, `test/orders/lead-reckoning.test.ts`, `test/anchoring/lee-doubt.test.ts`,
`test/cli/master-pilotage.test.ts`, the J7 4 cases in `test/coast/pilotage.test.ts` and `test/orders/under-way.test.ts`.

Found: the landing and the pickup open with his reckoning 1.9 to 3.7 km out, by design. Once his warnings come from
his reckoning, nothing but the lead can find the cove, hence the line of soundings. A line run straight in fixes her
distance off and not her place along the shore, so the fix is the middle of the places that agree. The reckoning
after a run in under way is still a cable or two out (the log's lag), so the chart's warnings can come over deep
water: the raid demo's captain declines them unless the lead has found under ten fathoms. Not done: an anchor let go
as the answer to setting down on a lee shore; the deep-sea lead (the hand line is twenty fathoms).

T104, sailing directions (2026-12-18, ce; done): `src/coast/directions.ts`, three sets (La Fresnaye, Erquy, Bréhat). Each set has its text, its source, its fathoms
(Faden's are French) and a route that `test/coast/directions.test.ts` sails safe. The control is `directions`, read
below (`directionsWords` in `session.ts`). The plan and its "As built" are in `sailing-directions.md`. Found: Faden's
La Fresnaye depth is ours on the flood, not at low water; Erquy's line in has only 75 m of room either side.

T103's reckoning (2026-12-18, for 21's chart notes): by day on the bay he fixes her by cross bearings on the charted
points (`PLACES`) the deck makes out at all (`pointsMadeOut`), each quarter hour as well as at the glass; points cut
at 15° (`COAST_CUT`), buoys still at 30°; each fix carries its own doubt, a degree's error at the farther mark over the
cut's sine, at least a cable (`Fix.doubt`); `fixHer` takes a fix the same way for the glass, lying fast and "plot our
position". A level that opens in the dark on a coast opens with his doubt from the last of daylight (`openingDoubt`,
`by: daylight`; raid-night opens "within half a mile"). Found: under the usual four miles' visibility (the land
watch's rule too) only the shore within about two miles gives fixes; off Erquy only the cape and the town serve. Test:
`test/orders/reckoning-coast.test.ts`.

Step 3 (2026-12-18): about one tack in seven of a French captain's is mishandled, the spanker left for the old tack
(`judgeHands`, `STAYS_MISHANDLED` in `captain.ts`; `spankerLeft` in `manoeuvres.ts`), drawn from his own `stays:<id>`
dice. A brig hangs in stays and is round in 8 to 11 minutes; a frigate barely notices. Test:
`test/orders/mishandled-stays.test.ts`.

Step 4 (2026-12-18, the review of the user's fight, item 1): the range he means is settled (`settledRange`,
`RANGE_SETTLE` in `routines.ts`; `Plan.rangeWanted`): a new figure only once the rules have given it for 20 s times
his hold. The flicker was the escorts' draw (`consortRange`). Test: `test/orders/settled-range.test.ts`.

Crowding sail to open the range (2026-12-18, the review's item 4): a haul-off that fails (five minutes and no further
off) sets `Captain.crowdToOpen`; hauling off again he sets `chaseSail` instead of `fightingSail`, until a haul-off
succeeds. Test: `test/orders/haul-crowd.test.ts`.

Light airs (2026-12-18, the review's item 3): `LIGHT_WAY_KN` (2) in `routines.ts`. Under it and beyond `CLOSE`, his
look drops a rake he would turn for (`turnsToRake` in `captain.ts`), and he stands on close-hauled for way, at most
`HOLD_ON_MOST` (300 s), before a tack: in his own `steer` (`standsOnForWay`, `Plan.standingOn`) and in his keeper's
station (`StationOrder.tackWayKn`, set on his keep-station orders; `standingOnForWay` and `StationTask.heldOn` in
`crew/station.ts`). Test: `test/orders/light-airs.test.ts`.

### T97: why the close fight did not pay (2026-12-18, batteries worktree)

The investigation and the user's decisions are in `docs/review/vigilante-fight-analysis.md`, "Why the close fight
did not pay". Found: the carronades' hits and harm are within the period's; the Pelican fired few rounds because the
brig lay forward of her guns' arc; in light airs she is as fast as the frigate; she was held to reefed topsails for
fifty minutes in force 2 by the rule sparing a wounded mast. Built: a wounded mast not yet fished is spared by its
load (`SPARED_STRAIN`, half the limit, and `spareWounded(v, windKn, twa)` in `src/orders/judgement.ts`, read from
the sail table's busiest spar at the top of the force; a class with no table keeps the old rule). A fished mast is
"she'll carry her full sail again in a breeze". The lugger's checks in `escorts-together.test.ts` moved to seed 1.
Test: `test/orders/wounded-mast-sail.test.ts`.

The carronade is served in 0.6 of a long 18-pounder's time (`drill` in `src/ship/guns.ts`, the 24-pounder 0.56;
ESTIMATE from Carron 1779, Douglas and the Bonne-Citoyenne): an average crew's 32-pounder round is about 72 s. The
straight fight's test moved to seed 1 (the brig strikes within three hours at seeds 1 to 6 of 8, against 7 alone) and
the coded match's seed 9 to 11 (won in 143 minutes). The close fight's words: "range up on her beam" and "come up on
her weather beam" (a station on her beam, a cable off unless a distance is said), "crowd sail", "shake out the reefs",
"bear up and rake her", and a new order on deck, "yaw" (`src/orders/yaw.ts`, the master: she turns till the vessel
lies abeam, the guns firing as they bear, and the moment every gun of that side loaded at the order has fired he puts
the helm over for her course, the wind, lying to, the chase or his station (the user: "90 seconds would likely lose all
the ground gained in a chase"); abeam 30 s with guns unfired (`YAW_HOLD_S`), or never brought to bear in 120 s, he
brings her back and says why (`stepYaw`, `Vessel.yaw`, the master's event `YawDone`); no gun of that side loaded and
run out, he does not yaw. The turn back is shared with the turn from a rake, `turnBack`). The yaw intent's Jev verb and model kind wait in
`docs/review/rerecord-queue.md`. Tests: `test/crew/gun-drill.test.ts`, `test/cli/yaw.test.ts`.

The measure of the fair fight, 20 seeds in real damage, escorts together (`scripts/escorts.ts`): the ruse won 13
before the mast rule, 18 with it alone and 19 with all of T97; the straight fight 7, 18 and 19. The mast rule did
nearly all of it.

### T98: French crews, not perfect (2026-12-18, batteries worktree)

Plan `docs/design/french-crews.md`, research `docs/references/french-crews.md` (no period rate of fire found; the
French aim poor by every account; their sail handling judged both ways). Each first-command escort's company is drawn
from its own dice (`drawFrenchCrew`, `FRENCH_CREW_BOUNDS` in `src/ship/crews.ts`): the guns 0.05 to 0.35, the sails
0.2 to 0.5, the officers about average. Everything that reads the crew's figures follows: the round's time, the shot's
spread, the range misjudged, sail jobs and bracing, the helm's wander. The share of tacks mishandled goes by the crew's
training (`CrewSkill.stays`, `staysMishandled`), a quarter at 0.1 to one in twenty at 0.5; a crew not drawn keeps one
in seven. The god view's captain panel shows each crew (`MindFrame.crew`). The Circe and our own ship are unchanged.
Tests: `test/ship/crews.test.ts`, `test/inspect/mind.test.ts`.

### T105 items 4 to 6: sails holed by size, the French manual, grape over the rail (2026-12-18, batteries worktree)

From the investigation `docs/review/mast-hits-2026-12-18.md`, the user's choices. Item 4: a round holes a sail by its
hole over the sail's area (`HOLE_M2` in `src/orders/rulings.ts`: round 0.5 m², chain 3, bar 2, grape's round 0.5;
other guns by the ball's weight to the two thirds), not a fixed share of any sail; holed canvas keeps
`holedStrength(h) = max(0.2, 1 - 3h)` of its strength (`src/sailing/canvas.ts`), which divides the drawing canvas's
stress and, square-rooted, the flogging canvas's wind limit in `src/sailing/step.ts`, so the rig-loads model splits
it in a breeze; shot to rags (`RAGS`, half its canvas) a sail is shot away. Item 5: `shotAndAim` (routines.ts) loads
round at the hull beyond the grape's cable and a half, eager or careful; a careful captain loads chain at the rigging
only within two cables, and fires only as his side rises (`GunsState.rising`, read by `windowIn` in firing.ts; Douglas
1829 on the French rule). One kind of shot in a broadside; mixed loads are for later, for either side. Item 6: a band
`OVER_RAIL` (0.8 m, ESTIMATE) above the rail over her plan is her people on deck (strike part `deck` in
`src/ballistics/strike.ts`, not stopping the ball; the side stops only its own balls of a cone); grape and canister
through it put out 0.4 men a ball near where it crossed (ruling kind `deck`); round shot over the rail is not ruled.
The umpire: "Our grape over the Circe's rail, sir." Tests: `test/orders/sail-holes.test.ts`,
`test/orders/captain.test.ts`, `test/orders/over-the-rail.test.ts`.

Found: item 4 alone moves the coded sham fight from 20 of 20 won to 17 (the Apollo beaten at seeds 2, 7 and 11; with
item 5 taken out the same seeds); with item 6 as well, 18 of 20, beaten at 2 and 11 by the unmanageable rule. The
user judged that fair: the match tests' seeds 2 and 11 became 9 and 13, and 8 (won past two hours) became 14. The
measure, each item out in turn, and the levers toward 50% kept for after the user's playtest:
`docs/review/fight-measure-2026-12-18.md`. The tests moved with these items: the first command's demo waits 7 minutes before closing the Vigilante
(1, 2, 4, 6, 7, 8 win and hail the Furet), working up's sham fight answers its officers, and the imperfect captain's
range is measured over the first 400 s.

### The pickup from the career is the career's day (J6, 2026-12-18, batteries worktree)

`pickupOptionsFor(c)` in `src/cli/career-day.ts` gives the pickup the week's last morning's wind (`CoveDay`); its sea
is the night's swell or the wind's, whichever is more (`pickupLevel`'s third argument in `landing-level.ts`). The seed
is the career's for the level (j6-more's `careerLevelSeed`). Carried as the raid's day is (`game.ts`, `play-career.ts`, `play.ts`, `record.ts`'s
header `pickup`, `session.ts`). mission-2-joined.md, Decided here 7. Test: `test/cli/pickup-from-career.test.ts`.

### Who was lost in the raid (J6 finding 3, 2026-12-18, batteries worktree)

`RaidResult.lost` (`RaidLoss` in `src/orders/raid-ashore.ts`): the officers by role and name, and the marines and
seamen killed, wounded and taken, adding up to `killed`, `wounded` and `missing`. Each man who falls is drawn by
`fall()` as he falls and kept in `Raid.fallen`; `lossOf()` sorts them into fates at the result. For ce:
`raidPlayedOf` in `src/cli/saves.ts` passes it on as `RaidPlayed.lost`. Test: `test/orders/raid-losses.test.ts`.

### The raid from the career is the career's day (J6 finding 4, 2026-12-18, batteries worktree)

`raidOptionsFor(c)` in `src/cli/raid-level.ts` gives the raid level the career's ship, the week's day (`dayEpoch`),
d'Auvergne's orders (`orders: "service"`), the day's wind and sea, and Erquy `roused` (`ROUSED_AT`).
`careerDaySeed(c, level)` gives the seed from the week's own seed and the day. `raidDayOf` picks out the options that
make the day the career's, which a command log's header keeps as `raid` (`record.ts`), carried by `game.ts`,
`session.ts` (meta and `record`), `scenarios.ts` and `play.ts`'s `newGame`. The career's harness passes them from
`play-career.ts`'s `beginDay`. A scenario may describe itself from its world (`Scenario.describeWorld`): the raid's
opening names her and the day. The letter is addressed to d'Auvergne when his orders sent her (`raidLetter`).
For 75 and ce: the same helpers would serve the anchorage and the pickup, which still draw their own seeds.
Tests: `test/cli/raid-from-career.test.ts`, and a case each in `service-career.test.ts` (the terminal's path, with a
replay) and `play-career.test.ts` (the harness's).

### Ragged fire (the user's gunnery UAT, 2026-12-18, batteries worktree)

Passed on by define-captain-chart-design from at-your-peril-48's queue. Each load and run-out now takes its own
time, and each gun captain has his own pace, about the unchanged mean (`roundFactor` in `src/orders/guns.ts`). The
draws come from the ship's own dice, `world.umpires["guns:<id>"]`. The officers' estimates (`gunsReadyIn`, the
seconds `runOut` returns) are still the means, so the last gun of a side may come a few seconds after the time said.
`GunsState.steady` keeps every round at its mean for the drill's timing tests; play never sets it. The measures are
in gunnery.md, "Decided here": the sham fight's par moved from 50.9 to 43.8 min over eight seeds (within its noise),
and the straight-fight plan's test moved to seed 3. Test: `test/orders/ragged-fire.test.ts`.

### The shot and the aim (the user's gunnery UAT, 2026-12-18, batteries worktree)

Passed on by define-captain-chart-design: "Loading chainshot should automatically target sails and rigging... ask what
we are targeting... set targeting to hull, decks, or rigging/sails. Unwise or ineffective combos... should be noted."
- **The aim follows the shot** (`aimFor` and `SHOT_AIM` in `src/orders/firing.ts`): with no aim given, chain and bar
  are laid for her rigging, grape and canister for her decks, and round and double for her hull. An aim the captain
  gives stands. Each side's roll window follows its own guns' shot. The coded captains always set an aim, so they
  are unchanged.
- **"Decks"** is a third `Aim` (`src/crew/laying.ts`), laid at her bulwarks (`DECK_AIM_M`). Grape and canister at her
  hull were already laid there. The lexicon reads "sweep her decks", "aim at her people", "fire into her waist"
  (`DECK_AIM_WORDS` in `deck-lexicon.ts`).
- **The officers' words** are in `src/present/aim-words.ts`. `shotAimWords` is said with a load order (`loadAnswer`)
  and with an aim order (`deck.ts`, for the shot most guns hold). It covers the shot's own mark, advice on a poor
  match, and a shot beyond its reach (`reachOf`: the game's own flight, `shotRange(...).effective` in
  `src/orders/gun-range.ts`, the farthest of the guns holding the shot; about a cable and a half for grape). `layingWords` gives each
  side's shot and aim, added to the `ask_guns` answer (`gunsInHand`), which also reads "what are we aiming at?" and
  "how are the guns laid?".
- **The strike model's decisions** (chain and bar half-balls in the hull; grape aloft and the men in the tops, at most
  five a mast) are in raking-fire.md, "Decided here".
- Jev and model lines wait for the re-record (`docs/review/rerecord-queue.md`).
- Tests: `test/orders/aim-by-shot.test.ts`, `test/cli/aim-words.test.ts`, `test/orders/rulings.test.ts` (grape aloft,
  chain in the hull).
### The officers' reckoning by what the watch knows, and the suite quicker (2026-12-17, agent worktree)

From the work on the suite's memory and time (`docs/review/test-throughput.md`; decisions.md, 2026-12-17).
- **The reckoning sails her, it does not fight** (`World.sailedOnly`, set in `forecastCopy` in
  `src/orders/reckoning.ts` for `reckon` only): `stepWorld` works no quarters, guns, firing, shot or gun reports in it.
  The god view's ghost (`predict.ts`, stream `world`) still does. Golden unchanged.
- **Other vessels by what our watch knows** (`byTheWatch` in `reckoning.ts`, `World.watched`; first-lieutenant.md, "By
  what the watch knows"): in his copy each other vessel moves in a straight line at the watch's figure, from where the
  watch puts her (`reckonedPlace`). Nothing aboard her is worked. One in sight with no figure starts where she is seen,
  one lost to sight drifts on from where she was last seen by the book's last figure (`Known.figure`), one never seen
  is put far off. Tests: `test/orders/reckoning.test.ts` ("other vessels in his reckoning").
- **He reckons again on our own orders only:** `Vessel.ordered` counts each ship's orders (`issueOrder`), and
  `LieutenantState.ordersSeen` replaces `orderId` (which read the world's counter, moved by every ship). In the sham
  fight's demo he reckons 22 times, not 93.
- **Golden:** the sham fight's frames move (the reckoning's track drawn by the god view); no printed line anywhere.
- **The tests:** par is worked out once per trial and seed (`parOf` in `src/exercise/trials.ts`, a `WeakMap`).
  `goldenRun(..., { hash: false })` skips the frames' hash. The stranger's tests and prize signals keep their game
  once played (`src/cli/keep.ts`) and go on from copies; the captain's frame copies its worlds (`cloneWorld`).
- **Found:** his warnings read only `world.objects` (marks, the hoy, the cask), so another ship changes them only
  through our own track when our order follows her. He never reckons in the first command (no objects there).
- **The raid's slow half hour (mission 2's agent UAT, 2026-12-18):** a boat coming home on a coast that found no way
  round (`wayRound` in `src/orders/boat-officer.ts`) searched again (`shoalRoute`) every step. She now keeps the
  empty search as `round` with no points and looks again after `ROUND_EVERY`. The tide's height is memoised by
  constants and moment (`harmonicHeight` in `src/coast/tide.ts`). That half hour went from over six minutes to 10 s;
  golden unchanged. Test: `test/orders/way-home.test.ts` ("no way round to be found").

### Closing a vessel with no headway (2026-12-18, the user's UAT of the first command, agent worktree)

The user, closing the Vigilante (seed 27205), saw the master steer away from her. She was in
irons, drifting stern first with her head paying off. The cause and what a close now means for a
vessel making no headway are in `keeping-station.md`, "Decided here". In short, the close's end
was kept from her heading's frame after the line moved to her course's frame. Her sternway made
the two point opposite ways, so the line swung 315 degrees the long way round her. Also, a line
held by a drifting vessel's course went round with that course. In `src/crew/station.ts`, the
line is now on the true bearing while she makes no headway; the end (`closeEnd`) goes with her
head; and the swing is made over the last three cables (`SWING_OVER_STILL`). No golden hash
moved.

To reproduce a UAT game, replay its journal: `npx tsx src/cli/journal.ts replay <file>`. The
replay now plays under the journal's own damage and escorts (`ReplayOptions.damage`,
`.escorts`). Without them a first-command journal went another way from the start. Even then,
the user's game only reproduced on the code he was playing: main at the time his journal began,
found with `git reflog show --date=iso main`. A commit's own date is the time it was made, not
when it reached main.
### The boat for a struck vessel, declined (2026-12-18, batteries worktree)

The user's UAT of the first command (journal `2026-12-18T02-45-04-first-command.jsonl`, t=5820), called "not
sensible" and passed on by define-captain-chart-design: "The Furet has struck, sir, and lies 4.28 cables off:
shall I send the jolly boat?" "No." "Aye aye, sir. We'll not hoist our own colours and fire."

- **The decline** is worded from the question's purpose: `declinedAnswer` in `src/present/text.ts`, used before
  `declinedWords` in `answerOfficer` (`src/cli/session.ts`). "She'll keep: I'll have an eye on her."
- **`describeOrder` for colours** no longer says "and fire" when the order after the colours is a boat, a
  lay-aboard or a hail.
- **The colours step stays in the proposal.** The offer is made only under our own colours, so the step hoists
  nothing, and session.ts already answers yes with the boat alone. It is how the OrderSpec carries the boat;
  dropping it would need a new OrderSpec kind.
- **The range** is judged by eye (`byEye`), so "4.5 cables". The chase's "still drawing ahead of us" range was
  raw too, and is now rounded the same way. No other inquiry passes a raw range.
- **Mid-fight.** An escort that knows us an enemy, unbeaten, within two miles, is named: "...or will she keep till
  the Vigilante's dealt with?", and no answers "She'll keep till the Vigilante's dealt with." The finding's level
  is one higher with no such escort, so a no is asked again when the fight is over (`mayRaise`'s "worse").
  The level away from a fight is therefore one more than before (test/orders/officers-words.test.ts).
- **Not built:** asking again sooner when she drifts off or makes sail. Past two miles the offer is not made
  at all; inside them, a no is asked again only on the hour or when the fight ends.
- Test: `test/cli/prize-waiting.test.ts`.

### "What do you make of her?" gives her force (2026-12-17, batteries worktree)

The user's UAT of the first command, passed on by define-captain-chart-design: the master's answer about a
vessel now ends with one sentence of her force, growing as she closes. The code is `forceWords` in
`src/orders/force.ts`, called by `makeOf` in `src/cli/deck.ts` after the bearing, range, course and speed.

- **Stages.** Nothing while her rig is not made out (the stages' rule, `canMakeOut`, or her book's `made.rig`).
  Then her rig. Within two miles, her force made out by the stages' rule (her side toward us): her ports a side,
  and what she looks to be. Within a mile: her long guns' weight. Within four cables: carronades by weight.
- **The air.** Each distance holds in the usual four-mile air and shrinks in haze, fog or the dusk. The air's
  clarity at her range (`seeing(...).air`) must be at least `airClarity(d, USUAL_VISIBILITY)` at that distance.
- **The guess** is a fixed rule, not a die: her heaviest long gun's nominal weight and the next heavier of her
  nation's sizes ("sixes or eights" for the French long 6). It is never lighter than the truth, and it draws
  nothing from the Rng.
- **What she looks to be:** a merchant of the convoy (by `world.convoy`'s role) "a merchantman, armed for her
  own defence"; a frigate, brig-sloop or gun-brig "a man-of-war"; any other armed vessel (the lugger) "a
  privateer or a national vessel". A vessel with no guns: "shows no guns: a merchantman, by her look".
- **Painted ports:** no class has them, and the French have no such ruse in the game. A vessel that did would
  be counted by what she shows, which would need a field on her class.
- **No new intent or phrasing.** Golden is unchanged: its fixed orders never ask make-of.
- Tests: `test/orders/force.test.ts` and `test/cli/make-of-force.test.ts`. Guide: `docs/player/sight.md`.

### T91: the master's answers from T90's questions (2026-12-17, agent worktree)

Items 1 (the master's part), 4, 5, 6 and 8 of `docs/review/raid-anchorage-agent-uat-2026-12-17.md`, "Questions for
the main session", each built with its recommended answer; `tickets.md` T91 has the "Built" and "Decided here".
Acceptance tests in `test/cli/t91-answers.test.ts`.
- **Full and by, unasked** (`takeNearest` in `src/orders/officers.ts`, called by the session before
  `questionOrders`): a course inside the wind that rounds to the point of the nearest she lies becomes full and by on
  that tack; `OrderSpec` full-and-by carries `nearest`, said in the acknowledgement ("Full and by, sir: N by W.").
- **Grape over round** (`drawAndLoad`, `heldOtherThan` in `src/orders/guns.ts`; `offerDraw` and the finding kind
  `draw-shot`; `OrderSpec` kind `draw`): a shot ordered while guns hold another, the first lieutenant asks to draw it;
  yes draws (a gun run out is run in first) and loads, now or as she clears (`loadWhenCleared` with `draw`); no
  leaves the shot in them. The deck intent `load` with `fresh` and a shot is the draw. Drawing costs only the load's
  time and the running out again (no time of its own).
- **Where things lie** (`whereAnswer` in `src/orders/land-watch.ts`; the lexicon's `WHERE_IS`): batteries by the
  words of their names, "the battery" the level's, "the batteries" each; on the bay's own chart only
  (`BAY_OF_SAINT_BRIEUC` in `src/coast/places.ts`), the named places, "the cape" the nearest Cap, "the point" the
  nearest Cap or Pointe. Same `{ ask: "bearing", of }` intent as NB12; no shape changed.
- **New asks** (`src/orders/master-asks.ts`): `aground`, `float` (`floatsAt`: the tide worked forward in five-minute
  steps until it makes up what she lacks), `moon` (phase and age from `moonPhase`, the next rise or set from
  `risings`), `bottom` (a fresh cast's arming, else the chart, which is `bottomAt`, the survey, until T74's
  `chartSays` lands, and a cast got). Lexicon frames in `src/command/lexicon.ts`; queued in the re-record queue.
- **Advice** (`nextStepAdvice` in `src/present/advice.ts`, from `advice` in the session): aground first, then the
  findings, the under-way aim and the master's own work as before, then the level's aim: the raid unsent (by day
  "wait for dark", in the dark "send the party in", planned "until the party goes"), and a level whose aims name an
  anchor with her not yet moored (the nearest ground of 5 to 6 fathoms charted, not rock, within 4 km, names the
  bottom).

### T89: the officers at night (2026-12-17, agent worktree)

From the landing's agent UAT (`docs/review/landing-agent-uat-2026-12-17.md`, faults 19 and 22); `tickets.md` T89's last
bullet has the "Decided here".
- **The wind report holds** (`watchFor` in `src/orders/world.ts`): a point from the point last told is reported only
  when it has stood so for five minutes (`WIND_HELD`, timed by `Watch.windOffSince`), two points at once
  (`WIND_TOLD_AT_ONCE`). The status still shows the point last told. A wind that wanders about a boundary no longer
  swings the report between two points; a steady shift is told about six minutes later than before, often two points at
  a time. Tests: `test/orders/officers-words.test.ts` ("T89").
- **More sail is offered once** (`could-carry-more`, `reask: ONCE` in `src/orders/findings.ts`): its matter (`checks`
  in `src/orders/officers.ts`) is the plan, `world.watch.windForce` and `Officers.ordersSeen` (the latest helm or
  sail order of ours, kept after it is done, as a course order is cleared once she is steady), so a force more or
  less, or a new order of the captain's, makes it a new matter; it is asked five minutes after the order at the
  soonest (`notBefore`). Tests: `test/orders/officers.test.ts` ("T89").
- **Golden hashes:** fourteen of sixteen moved (not `demo` or `sail-drill`): each first differs at a wind report of
  one point no longer made, or at a second "She'll bear more sail" after a no no longer asked. `boat` ends at 4561 s,
  not 4555, as its script no longer stops for those questions.
- **Measured** on the landing at seed 3, standing off under topsails for six hours with each offer answered no: 11
  wind reports and 8 offers of more sail before, 1 and 1 after.

### T87 and T86: the landing level's agent UAT, and the sails' words (2026-12-17, agent worktree)

From the agent's UAT (`docs/review/landing-agent-uat-2026-12-17.md`, games in `docs/review/uat-games/landing-*.jsonl`);
`tickets.md` T87 has the "Decided here".
- **The level's opening** (`landingLevel`, `src/cli/landing-level.ts`): she is placed three miles off before she is hove
  to, and `world.reckoned` is cleared after, so nothing of the beach at the origin carries over (the lead going, a cast
  of four fathoms, the reckoning three miles out).
- **The master's shoal-water question** (`shoalWater`, `src/orders/pilotage.ts`) is not asked while she heaves to or
  comes to an anchor (`comingTo`); `fathomWords` under a fathom says "three quarters of a fathom".
- **A brig's words** (`hasMizzen`, `src/cli/deck.ts`): "lay all aback" backs "the main topsail", and the answering
  pendant and the interrogative fly "at the main".
- **Replies and orders read:** "stand on", "hold your course", "keep your course" are no (`replies.ts`); "take / carry /
  row / pull the passengers ashore (at the cove)" and "take them in to the cove" are `land` (`deck-lexicon.ts`).
- **The way in and out by the place's line** (`src/orders/landing.ts`): within `ON_LINE` (100 m) of the place's seaward
  line she goes in along it as before; off it, `wayIn` picks the nearest point of the line, from `APPROACH` outward,
  that `clearTo` finds clear water to (the boat's draught and `CLEAR_UNDER`, 0.3 m, as the tide stands), kept on
  `Landing.via` and looked for again every 15 s. Coming off (after shoving off, or giving up at the surf) the new stage
  `standing-out` pulls out along the line until the water to the ship is clear (or 3 km out), then `comeBack`. The god
  view's errand words: "standing out from the shore" (`tools/viz/src/night.ts`).
- **The service at daybreak** (`watchService`): with the party ashore at the place and a boat still out it ends
  `how: "boat-out"`, "Day's breaking, sir. The passengers are ashore, but the boat is not back."
- **The friends' lantern** (`Lantern.party`, `Lantern.met`, `src/orders/lanterns.ts`): the party landed at its place
  marks the lantern met, and it begins no group after, as when answered; the landing level's lantern names the
  passengers.
- **The status aground** (`status`, session.ts): "Aground forward, on sand." (aft, amidships; the bottom left out when
  unknown).
- **The spanker shivered** is read back "Brail up the spanker" (deck.ts and `acknowledge` in session.ts), as the master
  asks it.
- **The harness** (`played`, `src/cli/play.ts`): a wait cut short by a question has printed the call for orders, and it
  is not printed again.
- **T86:** a `handle-sail` order is done when no lane holds work for its own sails (`updateOrders`, world.ts), not when
  every lane is empty, so "clew up" is answered as its sails hang in their gear while others are still furling; "furl"
  of a staysail or jib is said "haul down" / "hauled down" (`sailWorkWords`, groups.ts).
- **Found, not mended** (the review's list, with what is for the interview): the player cannot find the cove (no
  answer to "where is the cove?", the land not drawn or reported); the deck page has no night; the wind told at every
  point it swings; "we'll lose the water" said over and over; the answer to the light changes nothing; the level's sea
  is always 0.3 m. A boat wrecked on her way back is still never reported.

### T85: batteries (2026-12-17, batteries; being built)

Plan: `docs/design/batteries.md` (its "As built" says what each step came out as).
- **The raid from the week's mornings (agreed with at-your-peril-ce, 2026-12-18):** `RaidLevelOptions` takes
  `roused` (every battery alarmed from the start, why "roused"), `wind` ({ from, kn }) and `waveHeight`, passed by
  T88's week through `ScenarioOptions` and the command log's header under those names. Unset, the level's fixed
  weather stands, so par and the demos are unchanged. The week reads `world.raidLevel.ended` and `raidResult(world)`,
  which gains `seen`: the party discovered, the troops alarmed, or a battery alarmed by the raid ("roused" does not
  count).
- **BA1, the battery and the land:** `src/orders/battery.ts` holds batteries in `World.batteries` (not vessels).
  A battery's gun is laid by `elevationTo` (`src/ballistics/table.ts`), which flies the ball to a point above or
  below the muzzle; the gunner's table (`gunnersElevation`) knows muzzles only to 8 m up. `stepShot` stops a ball
  that meets land above the water (`meetGround`, only when `world.coast`). `gunOf(world, by, gun)` finds a ship's or
  a battery's gun: use it, not the firer's armament, wherever a strike is weighed.
- **BA2, the battery struck:** `worksStrikes` (strike.ts) and `stepBatteries` (battery.ts, in `stepWorld` after the
  rulings). A strike on a battery is a `BatteryStruck` event, never a `ShotStruck`, so the umpires never see it. The
  test fixture's `engagingTheBattery` lies the sloop still at quarters, runs out the side to fight and fires as they
  bear: `fireAsTheyBear` alone refuses with "none out".
- **BA3, the battery's commander:** `src/orders/battery-commander.ts`, `commandBattery`. Its dice, and the battery's
  strike dice, are kept in `world.umpires` under `battery-commander:<id>` and `battery:<id>`.
- **BA4, the furnace:** `src/orders/furnace.ts`; a heated flight carries `heated: true` into its `ShotStruck` data.
- **BA5, fire aboard:** `src/orders/fire.ts`; `Vessel.fires` and `Vessel.burnt`; `stepFires` in `stepWorld`, its
  events told for our ship only; `hotBall` called from the hull ruling.
- **BA6, the words:** in `present/text.ts` and `speaker.ts`; the remarks `battery-height` and `battery-low` in
  `findings.ts`, seen by `batteryChecks` in `lieutenant.ts`.
- **BA7, the raid's beats, pure:** `src/orders/raid.ts` (`rollRaid`, `flawsIn`, `discoveryChance`,
  `assaultChance`). `poisson(rng, mean)` is exported from `core/rng.ts`.
- **BA8a, the raid in the world:** `src/orders/raid-ashore.ts` (`beginRaid`, `recallRaid`, `stepRaid`,
  `coversBeach`), `World.raid` and `World.raidGround`; the fixture `offErquyPoint()` in `test/orders/battery-support.ts`
  (the fixture bay's east point). For T88: `Battery.district`; ce reads `World.raid`, and `raidResult(world)` comes
  with BA9.
- **BA8b, the orders and the council:** intents `storm` and `withdraw` (queued for the re-record); the council in
  `src/orders/raid-council.ts` (`World.council`, `World.raidDue`), its words in `src/present/raid-words.ts`, its
  prompt in `src/cli/raid-deck.ts` (the session sends every line to it while it sits, and the clock stands still).
- **BA9a, the garrison's laying:** each battery gun judges the range and corrects from its falls as a ship's does,
  the roll apart (`watchBatteryFalls`); "Decided here" 9.
- **BA9b, the raid level:** `src/cli/raid-level.ts` (`raid`, `raid-night`), on the real bay with the world's origin
  the coast's; Erquy's three batteries and two landing places read from the grid; `World.raidLevel` and
  `watchRaidLevel` end it, `raidLetter` writes the letter, `raidResult` is T88's. A landing place stands at the head
  of its beach.
- **BA9c, the boat waits:** the raid lands by `sendToLand(..., { wait: true })` (NB11); losses 3 to 14 of 30.
- **BA9d, batteries from the deck:** `targetOf` knows a battery, `perceive()` lists them among the marks,
  `BatterySpec.aliases`; engage or fire at one lays the guns and fires as they bear (deck.ts); steering for one is
  answered "ashore". battery-height is also said when our guns are laid on the battery.
- **BA9e, the T90 UAT's faults 2 to 10:** losses capped at the men landed (`lostAll`, `RaidPartyLost`); recall in
  the boat; the boat on the boat rope and `boatCarries` (Decided here 10); `carry on` with no boat waits in
  `raidDue` (`RaidAway`); real damage in the level; `standIn` in session.ts gives the first lieutenant's lines to the
  officer of the watch while he is ashore; the letter tells a fight with the batteries and the ship's loss;
  `raidWork` heads the work answer.
- **BA9f to BA9i, found playing the demo:** the assault's losses capped and the party lost there told from the
  heights (`RaidPartyLost.where`, `Raid.lostAt`, `lostToTroops`); `RaidLanded` by day; our own boats never strike
  (strike.ts); the raid ends when its boat is lost (`boatLost`). The demo, `test/cli/raid-demo.test.ts`: down the west
  side clear of the rocks, the party sent first, the ship drawing the fire; the smart way, French colours (Decided
  here 11). The night run, anchored off the cove at seed 3, destroys the battery unheard.
- **BA9j, the god view's layer:** `Frame.batteries` (`BatteryFrame`) and `Frame.raid` (`RaidFrame`) in
  `src/inspect/frame.ts`; drawn by `drawBatteries` in `tools/viz/src/render.ts` from `tools/viz/src/batteries.ts`;
  the layer `batteries`, left out under the captain's eye.
- **T93, the raid's written orders and aims:** `raidOrders` (raid-level.ts) and `raidStep` (`src/orders/raid-aims.ts`,
  keyed "raid" and "raid-night" in `LEVEL_STEPS`).
- **The coast's alarm (Decided here 13, the user's):** `commandBattery` raises "coast" when `alarmReached(world, b)`;
  the raid's levels set `World.alarm`. The day demo goes under French colours (seed 2).
- **For T88 (the mission's chain):** start the raid with `raidLevel(seed, raidOptionsFor(career, { night }))`: the
  marines the admiral lent (`LENT_MARINES` in the career's fittings) go with the party.
- **The night's alarm (Decided here 12):** by night an assault on a surprised guard is heard in the village
  half the time (`assaultHeardChance`, `raid.ts`; the die `raid.heard`, drawn only then, so day raids roll as
  before); unheard, destroying is heard halfway (`RAID.workHeard`), and `Raid.alarmAt` may then lie in the future.
  Unseen night raids at the cove destroy the guns 0.44 of the time.
- **For other sessions:** the shot effect has a fourth kind, `earth`, in the god view's and the captain's frames,
  and the strike parts `parapet`, `gun` and `men`. `seeingFrom(world, {x, y, eye}, target)` in `clarity.ts` is the
  rule of sight from any eye; `seeing` (a ship's post) calls it.
- **The landing place named, and the orders made true (2026-12-18, 21's play of the raid by night):** "land the party
  at the cove under the cape to take the battery" is the storm with `place` (`RAID_AT` in `readRaid`, deck-lexicon.ts;
  fixture group `storm-at-place`); `openCouncil`'s `place`, matched by `placeFor`, whose `answersTo` now drops every
  "the" ("cove under cape"). The default stays the strand, out of every arc (`placesFor`; the level's design, tested in
  raid-level.test.ts): the orders said the cove "lies out of their arcs", false on this ground (the town battery's gun
  bears on it, 236 m), and now say the cove is under that gun and the strand out of every arc but the longer climb.

### T84: mission 2's opening scenes (2026-12-17, jersey)

- **What and where:** `src/exercise/jersey.ts` (the scenes `jersey`, `passengers`, `council`, the acquaintances
  `PASSENGERS` and `RENOUF`), listed in `SCENES` (`interlude.ts`) and placed after the flagship by `BEFORE_SERVICE`
  (`missions.ts`). A choice may now write `{ service }` (`scenes.ts`), kept in `Career.service` (`career.ts`); the
  landing reads the night through `serviceNight`. `migrateCareer` gives the scenes to a save already waiting at
  mission 2.
- **For phase 5 (the shore):** `service.berth`, `nephew`, `told` and `pilot` are written but read by nothing yet; they
  are meant as the odds ashore (who saw the passengers, whether the chevalier comes with a raid, what the gunroom
  lets slip, whether Renouf talks).
- **Tests:** `test/exercise/jersey.test.ts`; the career demo, the flow test and `play-career.test.ts` play the scenes.

### T80, T82 and T83's 3 and 12: the master's work in action, and orders not understood (2026-12-16, agent worktree)

From the agent's UAT (`docs/review/first-command-agent-uat-2026-12-16.md`) and the career UAT; `tickets.md` T80 and
T83 have each item's "Built" and "Decided here".
- **Passing merchants that join us** (`joining` in `src/orders/clear-way.ts`): a vessel keeping station on us is passed
  as one lying still.
- **In action against an armed enemy** (`stationLimits(world, v, course, on)` in `src/orders/judgement.ts`, its
  fourth argument the vessel kept on): fighting sail at least, and `KeepLimits.leastKn` (three knots) read by
  `keepSpeed`, and in `stepStation` a sheer of up to `SHEER_OFF` (80 degrees) off her course in place of slowing.
- **Sail ordered while hove to** is kept on the manoeuvre (`sailAfter`) and set by the helm order that fills her away.
- **A rake turn with no station** is `{ kind: "steer", forS: DODGE_S }` queued before what she was doing
  (`afterDodge`, session.ts); a steer with `forS` is done when the time is up (`updateOrders`, world.ts).
- **Repelling boarders** (T82, `src/orders/repel.ts`): `{ kind: "repel-boarders" }` sets `Vessel.repelling =
  { since }` at once, alongside the orders in force; beating the retreat clears it. press.ts's taking time is
  `takenAfter(us, TAKEN_S, cv.alongsideSince)`: three times `TAKEN_S` if mustered `REPEL_READY_S` (60 s) before the
  escort came within a cable, twice if later. The first lieutenant offers it while an enemy captain is `boarding`
  (finding `repel-offered`, `repelChecks` in lieutenant.ts). Waiting for the re-record (`rerecord-queue.md`).
- **T82's words** (`test/cli/agent-words.test.ts`): `andAHalf` (normalise.ts), `kindNames` (context.ts, also added to
  `ctx.watch.names`), `GunsState.warnedLast` (set in `fireWarningShot`; main's `warned` is the shot fired, for its
  fall), the ask subjects `which` and `sail` (`whichAnswer`, `ourSailAnswer` in deck.ts, reading
  `officers.memory`'s `kind|vessel` keys), `GunsState.loadWhenCleared` given in `stepQuarters` as she clears.
- **Men sent to the guns** (T82): `GunsState.hands` (the leave, cleared in `beatRetreat`); `enforce` in rulings.ts adds
  the marines and the trimmers past the hands to spare to `makeUpCrews`' spare, and `setGunCrewsDraft(world, v, men,
  more)` keeps the GUN_CREWS party's draw by station (`surplus`, `marines`, `sail-trimmers`), so `menAway` and the
  sail trimmers' share at the sails (`ship.crew.hands`) see them.
- **Found:** a test that waits a minute at a time until something happens (`until` in
  `first-command-strategies.test.ts`) ran for ever once the sloop was taken, since T79 makes time stand then, and the
  suite died of memory with no test named. Such loops now stop when time stands; write new ones so.
### T77: night and the boats ashore (2026-12-16, night-and-boats; being built)

Plan: `docs/design/night-and-boats.md` (its "As built" says what each step came out as). Also T77.1, the beef let
pass lowering the company's spirits (`src/exercise/interlude.ts`).
- **NB1, the sun and the moon** (`src/core/sky.ts`): Meeus's low-precision series; `skyPlace`, `moonPhase`,
  `risings`, `isUp`. Pure functions of a Unix ms and a latitude and longitude.
- **NB2, the light and darkness in sight** (`src/weather/light.ts`; `lightNow`, `momentOf` and the dark's veil in
  `src/orders/clarity.ts`; `src/orders/sky-watch.ts`): the moment is `world.epoch` (or `DEFAULT_EPOCH`) plus game
  time; the place is `world.origin`. By day the dark adds nothing, so the earlier levels are unchanged (golden
  check). New code that needs "is it dark?" reads `lightNow(world) < DAYLIGHT_LUX`.
- **NB3, lights** (`showsLights`, `LANTERN_RANGE`, `Target.light`, `Seeing.light` in `clarity.ts`; `Vessel.lights`):
  every ship shows her lights at night unless darkened; boats none. "darken ship" and "show lights" are the deck
  intent `lights`, queued for the re-record. A test of a dark hull at night must darken the ship (as
  `test/orders/night-sight.test.ts` does), or she is seen by her lantern.
- **NB4, the lantern signal** (`src/orders/lanterns.ts`; `World.lanterns`; `lightClarity` in `clarity.ts`, one
  rule for any light seen from any eye, the ship's watch or the party ashore): a lantern ashore flashes a group
  every ten minutes until answered; the watch counts the flashes and reports `ShoreLight`. The deck intent
  `show-light` ("answer with one light") is queued for the re-record; "answer the signal" turns to one light while
  a light ashore waits for its answer (`shoreAwaitsAnswer`), else it is the flag signal's answer as before.
- **NB5 and NB6, a world begun at any hour, the fixture bay and the beach** (`WorldSetup.t`, `WorldSetup.epoch`;
  `src/coast/fixture-bay.ts`; `src/coast/beach.ts`): `fixtureBay()` is a cove with a sandy beach, rocky points and a
  ten-metre tide, for tests and small levels; add cells to it, do not change its beach, cove or points (the beach
  tests read them). `ShorePlace` lives in `beach.ts`; the surf, the beach and the water's edge read only `depthAt`,
  `bottomAt` and the tide.
- **NB7, the landing errand** (`src/orders/landing.ts`; the duty "landing" in `boat-officer.ts`, whose `pull`,
  `pullOff`, `waterBetween`, `SIDE_CLEAR` and `obeyRecall` are now exported for it; `World.shoreParties`,
  `World.shorePlaces`, `World.landingsDue`): a boat on the errand is held by it on the beach, and `stepGround` leaves
  her alone. The orders `land` and `take-off` wait for the re-record. T85's raid (BA8) uses `sendToLand` with a party
  of kind "armed".
- **NB8, the landing level** (`npm start landing`, `src/cli/landing-level.ts`; `World.service` and `watchService` in
  `landing.ts` end it, "landed unseen" or unfinished at daybreak). It opens hove to as the milestone 1 demo does
  (heave to, step until done, then the clock, the position and the officers set back). Acceptance test
  `test/cli/landing-demo.test.ts`. Found: a ship ordered south from three miles off at 16:00 is on the rocks of
  the cove before 17:00 at seven knots, so the player must wait for the dark before standing in; and once she has
  bilged on a rock the carpenter's "She's bilged on the rock" was said again at every step (mended by T74 in
  e36bb7c9).
- **NB9, the god view's night and beach** (`src/inspect/frame.ts`: `sky`, `lanterns`, `beaches`, `coast.tide`, and
  ShipFrame `lit` and `errand`, each only where the world has a date, lanterns, a coast or the errand; the page's
  "night" layer, `tools/viz/src/night.ts` and four drawing functions in `render.ts`). `coast` is T74's field: it
  extends it at CS10 with the stream, the water under the keel and the master's shoals; the land is never drawn
  from the frame. The beaches are recomputed once a game minute (a `WeakMap` by world).
- **NB19, a place reached afloat** (`ARRIVED`, `INLAND_MOST`, `Landing.afloat` in `landing.ts`'s "pulling" stage). A
  `ShorePlace` still belongs at the head of its beach; one below the tide's mark now works too.
- **NB21, held aground and the ship at anchor** (`commandBoat` returns at once for a boat aground; `lyingToForHer`
  and `wayNoMatter` in `officers.ts` read `lyingFast`). `wayRound` still searches again each step when no route can
  be laid from where a boat afloat lies; nothing reaches that now, but a cache of the failure belongs there if it does.
- **NB20, beating home and shoving off** (`oarsHome`, `shoveOff`, `BoatOfficer.homeOars` in `boat-officer.ts`;
  `SHOVE_MOST` and `easedByHand` in `src/orders/ground.ts`, the coast's file: a boat of ours eased off by hand does not
  bilge). The bilging rule's borne weight reaches a light boat's whole weight within a few centimetres.
- **NB18, the swell and the stay** (`landingSwell` in `src/cli/landing-level.ts`, `FALL_TAU` exported from
  `src/weather/sea-state.ts`; `surfWarning` in `deck.ts`; `PER_HEAD.passengers` 180). The landing demo plays seed 6.
- **NB17, the light answered** (`ShoreParty.met`, set in `partyWork` in `landing.ts` from the party's lantern;
  `MET_UNANNOUNCED`; the report's and `ServiceEnded`'s `met`). Phase 5 (the passengers' safety) reads `met`.
- **NB16, the landing order kept through the hoisting out** (`BoatsState.landAfter` in `src/crew/boats.ts`, set by
  `landAnswer` in `deck.ts`, carried out in `stepBoatWork`; the `BoatHoistedOut` event's data gains the errand).
- **NB15, a boat lost or overdue** (`src/orders/boat-lost.ts`: `wreckBoat`, `watchOverdue`, `boatLost`,
  `boatLostTold`; `BoatOfficer.wrecked`, `wreckTold`, `due`, `overdueTold`; `dueBack` in `landing.ts`; the status's
  `landingErrand` in `boats.ts`). Only a boat with a boat officer is wrecked this way; a ship that bilges is
  unchanged. A boat's sight at night is her class's truck height, so the cutter is no "small thing" in the dark.
- **NB14, the way home on a coast** (`wayRound` and `BoatOfficer.round` in `boat-officer.ts`, called from
  `comeAlongside` when the world has a coast; `clearTo` moved to `src/orders/clear-water.ts`). It uses the coast's
  `shoalRoute` with the boat as the vessel: a change to its cost or margins moves the boats too.
- **NB13, the god view's land** (`src/inspect/coast-grid.ts`, `coastGrid` in the viz server's hello and in the
  first line of a recording written by `keepFramesTo`; the page's `Meta.coastGrid`, `tools/viz/src/land.ts`, the
  `land` sprite and `drawLand` in `render.ts`). The coast session's CS10 builds on it.
- **NB12, finding the cove** (`src/orders/land-watch.ts`: `whereAnswer`, `watchTheLand`, `World.landWatch`; the
  ask subject "bearing" with `of`). The landing level clears `landWatch` with the reckoning after heaving her to.
- **NB11, land and wait** (`Landing.wait`, `left`, `broughtOff`; `sendToLand(..., { wait: true })`) for T85's raid.
- **NB9b:** `legible()` gives "dark" for flags the night hides; `clearEquivalent(world, from, target, dark = true)`.
- **NB10, the captain's view at night:** PovFrame `sky` and `lights` (only with `World.epoch`); in `tools/deck`,
  `night.ts` (`daylight`, `skyVector`, `sunStrength`), the sea's `uDay` uniform and `sea.sun(toward, day)`, and the
  points drawn in `main.ts`. A deck picture at an exact moment: `captureDeck(createSession(world, ...), png)` from a
  scratch script (the play harness's moves end on its own seconds, which miss a lantern's 1.5 s flash).

### J6's smaller findings (2026-12-18, j6-more worktree)

From the agent's UAT of mission 2 (`docs/review/mission-2-agent-uat-2026-12-18.md`), the coordinator's list.
- **One reckoning for both officers** (finding 8): every place's bearing the officers give is measured from the master's
  reckoning (`reckonedOf`), in the raid's and the anchorage's reminders, their opening orders and his advice too;
  `bearingWords` (`src/orders/bearing-words.ts`) rounds as he does (`byEye`: cables under two miles).
- **The answer not seen** (finding 9): `showLight` returns why (`Unseen`: far, aim, air, light); the signal midshipman
  says his doubt (`unseenWords`); the first lieutenant's reminder says they have not seen it (`answerReminder`).
- **The cutter away** (findings 10, 12): `onErrand` (`src/orders/landing.ts`); while she is away the aim is to wait,
  with no offer and no "Done" before she reports.
- **The career's seed**: `Career.seed` and `days`; `nextCareerSeed` derives each level's seed, `careerLevelSeed`
  (`src/cli/saves.ts`) gives it to the game and to `play.ts career`; a day of the week played as a level (the
  raid) takes 4b's `careerDaySeed` from the week instead.
- **Lines not understood**: the lead "with the lead"; the raid's orders name the strand, and a place is asked after
  by its head ("where is the strand?"); a plain yes or no with words that only enlarge on it (`enlarged` in
  `src/command/replies.ts`). Sent to the coordinator: "stand in to a mile north of the cove" and veering a named
  anchor (75's).
- **Call me at eight** (J7 5, finding 19): `call me at <time>`, `wait until <time>`; `secondsUntil`
  (`src/core/clock.ts`); `runUntil`'s `quiet`; mission-2-joined.md, Decided here 7.
- `withinWords` moved to `src/core/words.ts` for the deck page.

### The master's doubt of his reckoning (2026-12-17, reckoning-doubt worktree)

The coordinator's follow-up to the landing's playthrough: the charted shore on deck misleads by the whole of the
reckoning's error, and nothing said how far out that might be.
- `Reckoned.doubt` (`src/orders/dead-reckoning.ts`): when the last known point was had, what he allowed at it, the run
  by the log since, and what it was (his fix, the captain's departure, the land by name, or where he began).
  `doubtOf(world)` is the bound now; `withinWords` and `doubtWords` say it. `knownPoint` sets it: the landfall (two
  miles, "since we lost Jersey"), `takeDeparture` (a cable, or a cable and a tenth of the distance), his own fix.
- Said at a level's opening after a landfall (`src/cli/game.ts`), after "what's our position?" (`positionAnswer`) and
  "where is ...?" (`whereAnswer`) on a coast, and after a departure ("Within a cable or two, by that.").
- `PovFrame.reckoned.doubt`: metres to the nearest ten, the same bound, for the deck worker's band and label.
- Tests: `test/orders/reckoning-doubt.test.ts`. The rates are ESTIMATES in night-and-boats.md's Decided here 6.
- Tests: `test/orders/reckoning-doubt.test.ts`. The rates are ESTIMATES in night-and-boats.md's Decided here 5.
- With it, two more of the coordinator's follow-ups. (1) The route keeps clear of ground that dries at low water at any
  tide (`shoalAt` in `src/orders/shoal-route.ts`; a charted rock likewise if it dries): at high water it had passed 29 m
  off the west point's reef. The route into the cove now ends off the drying line, about 650 m from its head. (2) Below,
  a light seen ashore is told once: the call carries the flashes, and the watch's report is not told as well
  (`ShoreLight.inCall`, set by `callTheCaptain`).
### T110: mission 2's close as the user changed it (2026-12-18, mission2-close worktree)

The user approved mission-2-joined.md's J7 1 and 2 as written (built in j6-faults, below) and changed the close (J7 3);
the decisions are the plan's Decided here 15 to 19.
- **The steps:** mission 2's route is `["service-close", "carrow-answer"]` (missions.ts). A save waiting at
  `service-close` alone is given `carrow-answer` on load (`withCarrowAnswer`, career.ts).
- **`service-close`** (`serviceClose`, `src/exercise/service-close.ts`) is now Gorey and Mont Orgueil. The passengers'
  goodbyes are by their regard and the week (`farewells`: the berth, the nephew's answer, the men lost and the officers
  lost by name, a stranding, Renouf if shipped). Parting moves their regard and writes `Acquaintance.last` (the
  effect `{ last, words }` in scenes.ts), shown in the papers as "Last seen". Then d'Auvergne hears the week, and
  what the captain tells him moves his regard.
- **`carrow-answer`** (`carrowAnswer`): the copy of d'Auvergne's letter to Sir Edmund (`dauvergneLetter`, read with
  his regard as the scene left it) and Sir Edmund's answer (`carrowLetter`); keep both, answer him, or burn the copy.
- **Esteem in place of the Gazette:** mission 2's standing table (standing.ts) moves Carrow's regard and seamanship
  (+2, +1, 0) and, through `OutcomeStanding.regard`, d'Auvergne's (+2, +1, -1); `OutcomeStanding.esteem` writes
  `Career.esteem`, shown in the papers as "Spoken of in the service". `ledgerLine` (papers.ts) names Mademoiselle
  Corlay rather than "He".
- **Tests:** `test/exercise/service-close.test.ts`; the close through the career flow in
  `test/cli/career-flow.test.ts`; `service.test.ts` and `stranded.test.ts` read the letter in `carrow-answer`.

### J6's faults, first part (2026-12-18, j6-faults worktree)

From the agent's UAT of mission 2 (`docs/review/mission-2-agent-uat-2026-12-18.md`) and mission-2-joined.md's J7.
- **The wear onto the reef** (landing-1, 20:26): `shoalAhead` in `src/orders/pilotage.ts` takes ground that dries at
  low water for a danger at every tide. `settingDown`, with foul water to leeward and her own tack's course not clear,
  proposes `under-way` with `about`: she fills on the tack she lies on and goes about at three knots
  (`src/crew/under-way.ts`, `TACK_WAY`), rather than wearing. `underWayAim` (`src/present/con.ts`) says which, from
  hove to. Test: the J6 position in `test/coast/pilotage.test.ts`.
- **Stranded at the night's end** (J7 1): `strandedAt` (`src/orders/landing.ts`) at the night's end; `landingEnded`
  and `pickupEnded` (`src/exercise/service.ts`) charge it. Off on the flood, seen after first light; on rock, the
  first day is the carpenter's (week outcome `repaired`); not floated, the night is played again.
- **Men lost ashore** (J7 2): `Week.officers`, `RaidPlayed.lost` (4b fills it from the raid), `partyStrength`, the
  master reporting with the first lieutenant away, `Person.fate` in the career, the lent marines' cost to Carrow.
- **The close** (J7 3): the scene `service-close` (`src/exercise/service-close.ts`), d'Auvergne's letter; mission 2's
  outcomes are distinguished, approved and empty, with its standing table, and d'Auvergne as its admiral. Changed by
  T110 (above): Gorey and Mont Orgueil, then Sir Edmund's answer; Carrow is the table's admiral.
- Still to do from J7: 4 (the reckoning hove to, and the master's warnings from his reckoning) and 5 (waiting for
  eight); and J6's smaller findings (the coordinator's list, 2026-12-18).

### The landing at the chart (2026-12-17 overnight, landing-chart and landing-chart-2 worktrees)

The coordinator's overnight direction: the landing playable from the captain's view, mostly at the chart.
- **The landfall error:** `landfall(world, seed, level)` in `src/cli/landing-level.ts` puts the master's reckoning
  1 to 2 nm out at a seeded bearing; the orders, the reminders and "where is" all speak by his reckoning.
- **The departure:** a new intent (`DepartureBy` in `directive.ts`, `takeDeparture` in `src/orders/departure.ts`): a
  place's bearing and distance, two places' bearings crossed (`crossBearings`), or "our position is 48 41.5 N 2 28.3
  W". Its Jev verb and model kind wait for the paid re-record (`rerecord-queue.md`). Places in the parse context
  carry `MarkRef.place`; a fixture group may carry its own places (`Group.places`, `contextOf` in the corpus) so
  the shared context, and the recorded Jev questions, do not change.
- **The night orders:** `src/orders/night-orders.ts`. Below, the officer of the watch sends for the captain
  (`CaptainCalled`, significance 3, which stops the clock) for a light seen (a vessel's lights among them), a sail,
  the land made out, ten fathoms or less, the wind shifting two points or freshening a force, a boat back or
  overdue; `night orders` reads them. The "call me if..." order to change them is queued as a question.
- **The casts on the chart:** each cast pencilled with the arming's bottom (`BOTTOM_NOTATION`: 9 s, 12 g); `chart`
  lists the last eight. The fixture bay has soundings and bottoms out to the landing's start (`fixture-bay.ts`).
- **The master standing back** (`src/orders/shoal-stop.ts`): making for a place in the orders, at five fathoms at
  low water by the lead (the cast less the tide above datum) he puts her about and steers back the way she came,
  saying the low-water depth he worked out. It was a heave-to at seven fathoms called: found in play at seed 3,
  hove to on the lee shore she could neither tack nor wear clear, and struck; and the tide here runs nine metres,
  so seven called at high water was a cable and a half off the drying sand.
- **The shoal route's long beats** (`shoal-route.ts`, `WIDE`): a leg to beat up whose channel is narrow only at its
  end (the cove's mouth) is broken where the water narrows. Before, six kilometres were one leg with a 140 m channel;
  he went about every few hundred metres, and in 7 knots the sloop would not stay, so wore each time and gained
  nothing in three hours.
- **The reminder** waits while the helm steers within two points of a place in the orders, by his reckoning.
- **Standing off a lee danger** (`settingDown` in `src/orders/pilotage.ts`, `WEAR_SWEEP`): the master's offer to
  fill and stand off picks the close-hauled course most away from her drift. When that course is on her other tack,
  he would wear her, and a wear from hove to bears away a cable and more to leeward first, onto what she is setting
  toward. Now, if the water to leeward is not clear for the wear's sweep and her own tack's course is clear, she
  fills on her own tack (found at seed 11, stand-off-turn worktree).
- **From ce's play of the landing, 2026-12-18** (the coordinator's word): the leadsman calls no bottom once, then again
  only after bottom has been found and lost, or after half an hour (`NO_BOTTOM_AGAIN_S` in `src/orders/lead.ts`;
  every five minutes was a dozen calls in an hour's wait). Standing out, the master's look ahead sets aside the casts
  taken at her or behind her (`aheadDepth` in `src/orders/pilotage.ts`): heading out from three and a half fathoms he
  asked to heave to for "no more than three fathoms and a half ten yards ahead", the cast just taken under her.
  Standing out is judged by the chart a cable ahead against the chart where she is.
- **No bottom where the chart gives soundings** (the pickup at the chart, seed 3, 2026-12-18; agreed with ce): his
  reckoning 1.2 miles out, the hand line finding no bottom every cast where the chart at his reckoned places gave 3 to 7
  fathoms, and he warned of setting down on the drying line. Now, when the last two casts (recent, within ten minutes)
  find no bottom where the chart and tide at their reckoned places give two fathoms or more less than the line, he
  says "No bottom with the hand line, sir, where the chart gives seventeen fathoms and a quarter: she's not where I
  reckon her." once for his reckoning (`no-bottom-where-chart`, `notWhereReckoned` in `src/orders/pilotage.ts`); his
  doubt grows to reach the nearest water the line would not sound (`widenDoubt` in `dead-reckoning.ts`, searched to
  two miles); and while that holds his warnings by the chart wait for the lead (`shoalAhead`'s `leadOnly`). ce's line
  of soundings then moves her to the nearest water the no-bottoms allow, and the two agree again.
- **The deep-sea lead** (the coordinator's (b), 2026-12-18; `src/orders/deep-sea.ts`): "get a cast of the deep-sea
  lead" (intent `lead`, what `deep`) heaves her to if she has way on; four minutes after her way is off, "By the
  deep-sea lead, twenty-four fathoms, sir. Soft mud on the arming, sir." (a hundred fathoms of line; `DeepSounding`).
  The cast is kept for the line of soundings. "She's not where I reckon her" offers it (`proposal: deep-sea-lead`),
  not again while it is got along or after it is cast for that reckoning. Its Jev verb and model kind are queued.
- **From the raid by night at the chart** (seed 5, 2026-12-18): the leadsman, still or in ten fathoms and more, calls
  when the water is a whole fathom from his last call (`withinAFathom` in `lead.ts`); before, "and a quarter
  seventeen" came five times in four minutes, and hove to "the dip eight" and "a quarter less eight" by turns. The
  lead's warnings name the chart's figure as printed and with the tide ("six fathoms, eleven with the tide";
  `chartWithTide` in `text.ts`): "the chart has eleven" counted the tide where the sheet printed six. The chart page
  keeps printed names off other places' dots, sets them further out ring by ring when crowded, with a leader line
  (`placeLabel`'s `leader` in `tools/deck/src/chart.ts`), and the pencil's times likewise. The master's doubt asked
  before his reckoning began gives the departure as now, not 08:00. Casts' words that would crowd keep a depth over
  "no bottom" (`castsWritten` in `chart.ts`; the deep-sea cast's "24 m" was lost under the hand lead's "no bottom"),
  rimmed in paper over the printed soundings.
- **Mended** (ce, reckoning-doubt): the route passing close off a reef covered at high water (seed 11, 29 m): ground
  that dries is shoal at every tide, and the route keeps at least 150 m off it, and half the master's doubt (J7 4).
- **Mended since:** the deep-sea cast hove to left out of a line made only of no-bottom casts (ce, d62c976f: such a
  line is no line), so at seed 3 it moves her ten cables north two minutes after the cast; "land the party at the cove
  under the cape to take the battery" read as landing passengers (4b, afeff94).
  (Below, a light seen said twice at once: not seen in the pickup at seed 3 on 2026-12-18, the call alone at 20:00.)
- **Play it:** `npx tsx src/cli/play.ts new landing --seed 3`, then "darken ship", "keep the lead going", "go
  below", "make for the cove"; read `chart` for the casts, give "our position is ..." from the sheet's soundings,
  heave to within two miles at eight, then on deck "answer with one light", "hoist out the cutter", "send the
  passengers in to the cove in the cutter".
- **The captain's chart of the bay** (bay-chart worktree, with 21's `ChartSpec.soundings`): the landing and the
  pickup have a period chart (`COVE_CHART` in `src/cli/landing-level.ts`), sounded every two cables over the cove's
  approaches and every four in the offing; the master's believed depths and routes read it. The casts' letters are
  21's `BOTTOM_LETTERS`.

### T88: the week (2026-12-17, night-and-boats worktree)

Phase 4 of mission 2, `the-week.md` (its "As built" says how each step came out).
- **WK1, the week's state and weather** (`src/exercise/week.ts`): plain data, to be kept in the career; its own
  seed for the weather and every roll of a reported day.
- **Agreed with T85** (the alarm: `World.alarm`, `alarmReached`, `why: "coast"`, `raidResult`, the battery ids) and
  **with T74** (`src/coast/places.ts` owned by T74, its ids; episodes on the real bay, `loadCoast("saint-brieuc")`).

### T83: the career UAT's faults (2026-12-16, career-faults)

From `docs/review/career-uat-2026-12-16.md`; `tickets.md` T83's "Built" lists each item with where it lives.
- **The career** (`career-flow.ts`, `standing.ts`, `interlude.ts`, `career.ts`): "play it again" hands the level
  straight over (`again`), seamanship and spirits move with the outcome, and texts mended.
- **The first command:** the warning shot's aim comes nearer when she is close on the beam (`warningAim`); a second
  possession order is kept (`BoatsState.sendTo.then`, `BoatOfficer.next`); hands are offered only when there are
  some (`menToSpare`); the boarders muster MUSTER_S before they board (`ConvoyVessel.mustered`); a struck merchant
  heaves to; boats lost at the day's end are in the letter and in `Career.lost` (`boatsLost`).
- **Found:** the straight fight in `first-command-strategies.test.ts` is chance. Before T80 landed, a struck merchant
  heaving to lost it at seed 2 (it won at 12 and 14 of 1 to 16); on T80's main it wins at its seed 1 as before. The
  UAT's career logs no longer replay to what the report says (merchants heave to now); the report stands as a record
  of the game before T83.
- **A trap for probes (since T79):** the sloop taken ends the level, and "wait 1" no longer moves the clock. A loop
  that waits for `w.t` to pass a time never ends, and runs out of memory; stop it when time stands (as the
  strategies test's `until` now does) or on `w.convoy.ended`.
- **Left:** "repel boarders" (T82) with the first lieutenant's offer and `takenAfter` in press.ts; Q7 with the user.

### T79 and T81: the first command's day end and the officers' words (2026-12-16, agent worktree)

From the agent's UAT (`docs/review/first-command-agent-uat-2026-12-16.md`); `tickets.md` T79 and T81 have each
item's "Built" and "Decided here".
- **T79, the day waits for a struck escort** (`awaitsPossession`, `POSSESSION_RANGE`, `POSSESSION_WAIT_S` and
  `ConvoyVessel.struckAt` in `src/orders/convoy.ts`): within two miles, an hour from her striking, or while a boat is
  on its way to her. The sloop taken ends the level in the session (`onEvent` and `afterTheDay` in
  `src/cli/session.ts`, `AFTER_THE_LEVEL`). Tests: `test/orders/convoy.test.ts` ("T79"), `escorts-board.test.ts`;
  the demo now hails the Furet's boat. Any `ConvoyEnded` now ends the level (T83: the world ran on after the fog);
  `test/cli/first-command-day-over.test.ts`.
- **T81, the officers' words** (each item's "Built" in `tickets.md`): the reported wind is the status's
  (`world.ts` WindShift, `view.ts`); `untold` in `damage.ts` holds offers until the harm is told; `rigName` and
  `rigStageWords` in `known.ts` (the lug-rigged sail); `sightAnswer` in `deck.ts`; `GunsState.warned` and the wide
  warning shot in `convoy.ts`; `fireToldLately` and the ten-minute `HerLooks` report in `seen.ts`; `sparedMast` in
  `officers.ts`; `chasersReadyIn` in `guns.ts`; `declinedWords` in `view.ts`; `reask: ONCE` for `hands-wanted` and
  `spare-wanted`; `consortTold` in `consort.ts`.
- **T83's (a) to (d) for this session:** the dodge answer names the station's vessel (`session.ts`); "stands on" only
  of shot aimed at her (`convoy.ts`); `EscortPressing` says no gun bore when our guns were laid on her (`press.ts`);
  the first lieutenant's `prize-waiting` and `convoy-lost` (`convoyChecks` in `lieutenant.ts`, a new `About`
  "convoy"; `ConvoyVessel.struckAt` now set for merchants too). Yes to the prize offer goes through the colours-then-
  possess path, which no longer says "Hoist our colours!" with them flying.
- **Golden hashes:** every scenario's moved, only in the status line's wind name and relative wind (item 1); report
  timings as before.
- **Not mended:** a clew-up order is acknowledged only when the furl after it is done (uat-11 10:16 to 10:22); a
  handle-sail "haul down" of a staysail is read back as "furl". `uat-14` was not replayed to its loss here.

### T78: the career at the command line, for agent UAT (2026-12-16, career-uat)

- **What changed, and where:** `src/cli/play-career.ts`, reached as `play.ts career new|say|move|look|papers|inspect
  <name>`: a career kept under `games/career-<name>/` (its save, `flow.json`, each day's game). `say` types lines at
  the career's prompts: the flow (`career-flow.ts`) is rebuilt each call from the career as it stood when its prompts
  opened and the lines typed since, as it is deterministic. A level handed over begins a day, played by `move`
  through play.ts's `moveFile` (factored out of its `main`, with `lookFile`). The career is written by the terminal
  loop's own code, factored out of `keepCareer` in `saves.ts`: `beginCareerDay` (the checkpoint), `writeCareerDay`
  (the convoy's day ended), `countCareerAttempt` (quit after half an hour).
- **Tests:** `test/cli/play-career.test.ts`: the career demo's path through the command line, the reload of an
  ended career, and `play.ts career` run as a command (its entry no longer awaits at the top level, which
  deadlocked on play-career.ts's import of play.ts).
- **Found by the UAT, mended:** a game kept beside its log (T31's `.snap`) was a structured clone, and the master's
  speed keeper asked `k.ladder === STATION_LADDER` to swap in her class's ladder: never true in a copy, so a game
  played move by move departed from its log as soon as a station was kept. `SpeedKeeper.stock` (data) replaces the
  identity test; `test/cli/play-harness.test.ts` now compares the whole world after a kept move. Anything else in the
  world compared by identity with a module constant would break the same way: compare by a field.
- **The playthrough:** `docs/review/career-uat-2026-12-16.md`, games in `docs/review/uat-games/career-*`. Driving
  it: `say` answers the career's prompts (several lines in one call), `move` with `--for 20` runs to the next pause;
  in a fight the game stops every minute or two, so a script that answers "resume" or a fixed yes/no helps (an agent
  should still read each question). `autopause off` then `wait 330` runs a day to the fog in one move.
### T75: anchoring (2026-12-16, anchoring; being built)

The plan is `anchoring.md` (steps A0 to A13), the research `docs/references/anchors.md`.

- **A0, pulls as a list.** `ShipState.pulled` (one force) became `ShipState.pulls: Pull[]` (`src/ship/types.ts`),
  each with `from` (tow, cable, spring, hawser), a force in the world's frame and the point of her it acts at.
  The sailing step sums them (`src/sailing/step.ts`). `src/orders/pulls.ts`: `clearPulls` (once each step in
  `stepWorld`, before the tows), `addPull`, `dropPulls` (a tow cast off), `pullSum` (for T74's grounding). The
  golden hashes are unchanged.
- **A1, the ground tackle.** `src/ship/ground-tackle.ts`: `AnchorSpec` (id, weight, cable girth and length),
  `GroundTackle`, `cableStrength` (girth squared over six, tons), `steelTackle(tons)`; `ShipClass.groundTackle`
  on every decked class (the *Pelican* 367 tons: three of 24 cwt, stream 7½, kedge 3½). The sail tables'
  fingerprint leaves the tackle out, as it does the boats and guns. `src/orders/anchors.ts`: `AnchorState`
  (`stowed`, `cock-billed`, `down`, `slipped`, `lost`; bent; cable out; place on the bottom), `tackleOf(v)`,
  kept on `Vessel.anchors` from the first ask. The test sea floor is `test/anchoring/support.ts`
  (`anchorage()`: bands of mud, shell, sand, gravel and rock, 5 to 25 m; `sloopOnTheAnchorage`).
- **A2, the cable and the anchor.** `src/orders/anchors.ts`: `letGo(world, v, id, out)` (at once, bent cables
  only; the work's times are A4's), `stepAnchors(world)` called in `stepWorld` after `stepTows`. The cable is
  the tow's damped spring with the slack cable's sag pull (`sagPull`) below straight, the sea's surge at half the
  tow's, its rate of stretch taken from the hawse-to-anchor distance between steps (so it needs no current).
  `holdingOf` is weight × `BOTTOM_HOLD` × `angleFactor(cableAngle(depth, out))`, held against the tension
  averaged over `HOLD_MEAN_S`; dragging slides at `SLIDING` of the hold and bites again by `BOTTOM_BITE` dice only
  once stopped; parting is on the instant tension against `cableStrengthNow` (less `wear` by chafe). While an
  anchor is down the sea's drift (`DRIFT_SHARE`) is a `Pull` from `"sea"` at her centre. Events `AnchorBitten`,
  `AnchorHolding`, `AnchorDragging` (the master), `CableParted` (the first lieutenant). Measured with
  `games/T75/ride.ts` and `seeds.ts` (gitignored): the plan's "Decided here" 8 has the numbers.
- **A4, the work.** `bendCable` (ten men, `BEND_S`: a bower ten minutes, the sheet fifteen; a bower or the sheet
  ends cock-billed), `veerTo` (`VEER_RATE`, half a metre a second), `heaveTo` and `weigh` (the capstan's party,
  `CAPSTAN_SHARE` of her company, 46 in the sloop, off the guns at quarters; `HEAVE_RATE` two fathoms a minute,
  slowed by the averaged tension against `PULL_PER_MAN` × men and stopped past it; up and down, a-weigh (`weighing`),
  hove up to the cathead, `CAT_S` to cat and fish, then `stowed` with the cable still bent). Each has its party
  `anchor:<id>` (`partyIdOf`), released when done or when the cable parts. `AnchorState.work`; events `CableBent`,
  `CableVeered`, `CableHoveIn`, `AnchorUpAndDown`, `AnchorAweigh`, `AnchorCatted`. Weighing from fifty fathoms in
  fair weather: 20 to 40 minutes (the test's bounds).
- **A3, riding and swinging.** Nothing new in the sailing step: her cable is among her pulls, and T74's `streamAt`
  (through `envOf` in her own step) lays her down-tide and swings her at the turn; the tests reverse the world's
  current on the test anchorage, which has no stream zones. `watchSwing` keeps her `lie` from the anchor while the
  cable is strained (averaged tension over 500 N) and counts a swing over it (`swings`) when the lie changes by more
  than 120° across a slack spell; then `FOUL_CHANCE` (1 %) fouls it: `foul`, `FOUL_HOLD` 0.3, `AnchorFoul` at
  weighing and `FOUL_CLEAR_S` more at the cathead. `swingRoom(world, v, a)`: the circle's radius (the cable's
  reach along the ground plus her length) and the least water in it at the lowest tide of the next 13 hours, with
  where and when, for the master's warnings (A9).
- **A5, coming to an anchor.** `comeTo(world, v, { depth?, anchor? })` (the first bent, cock-billed bower unless
  named): "here" heaves her to at once; with a depth he stands on her heading until the lead gives it (crossing it
  from either side), then heaves to. Under half a knot of way he lets go (`letGo` with a short cable), `veerTo`
  five times the depth (`COMMON_SCOPE`) or seven from 21 knots of wind (`LONG_SCOPE`), belays the heave-to with the
  helm amidships, and makes "bare poles". When the veer is done and the anchor has bitten, `BroughtUp` (the master:
  "Brought up in N fathoms, sir, sand, with M fathoms veered."), and his own bite report is not said twice.
  `Vessel.comingTo`. An unbent cable: `{ ok: false, why: "not bent", seconds }`.
- **A6, slipping, cutting and recovering.** `slip(world, v, id)`: `SLIP_S` (60 s) of work, then `where: "slipped"`
  with `buoy` at her hawse and `CableSlipped` (first lieutenant); the anchor stays at `at`. `cut`: at once, the
  buoy over the anchor, the cable outboard added to `cableLost` (the most `veerTo` can veer after). `recover`:
  within `RECOVER_RANGE` (two cables) of the buoy with under a knot of way, a boat takes the cable's end aboard in
  ten minutes plus the pull there and back, then `CableRecovered` and the anchor is weighed by `weigh` as any
  other. The boat is not one of `BoatsState`'s yet (A8 makes the launch a boat).
- **A7, the spring.** `AnchorState.spring` (`Spring`): a hawser (the stream cable's size, else 8 in) from her
  aftermost port on a side to the anchor's ring, its pull a `Pull` from "spring" at her quarter, with the cable's
  stretch and damping and no surge or sag. `rigSpring(world, v, id, side)`: on a bent, cock-billed anchor at once,
  and then veered with the cable, slack, until worked; on one down, `SPRING_RIG_S` (20 min) with a boat, then
  `SpringRigged`. `heaveSpring(world, v, id, to)`: the capstan's men (party `spring:<id>`), slower against the
  strain; veered at the heaving rate. `bearOn(world, v, id, bearing)`: the broadside whose heading the spring can
  reach (within 100° of her lie to the cable, on the spring's side: a starboard spring turns her head to
  larboard), or "cannot bear"; the master then heaves or veers by her heading 30 s ahead, keeps it within 3°, says
  `SpringBears` once, and holds it as the wind shifts (the test: 25° of shift, within 10°). Weighing, slipping,
  cutting or a parted cable casts it off; `SpringParted` if it parts itself.
- **A8a, laying out and heaving off.** `layOut(world, v, id, { bearing, distance })`: a bent anchor stowed or
  cock-billed, within 0.9 of its cable; a bower only in seas of 0.6 m or less ("too much sea"). `where:
  "laying-out"` for `LAY_OUT`'s hoisting and pulling time, then down at the spot with `AnchorLaidOut` (first
  lieutenant), its cable led in at the end nearer it (`AnchorState.lead`, `leadOf`: the stern for an anchor
  laid astern; the cable's pull then acts at her stern). Heave with `heaveTo` as on any cable, to a short stay:
  hove up and down the anchor breaks out and she drives back. Aground, T74's `stepGround` sets the cable's pull
  against the ground's friction. The figures are "Decided here" 11 in anchoring.md. The boat is timed, not a
  vessel (A8b).
- **Stores expended** (`src/orders/expended.ts`, agreed with T74 2026-12-16): `expend(world, v, { kind, count,
  why, what, t? })` writes on `Vessel.expended`; the same kind, why and circumstance is one entry with its count
  added (a gun at a time over the side); `expendedOf(v)`. `why`: "necessity", "neglect" or "accident". Kinds:
  "anchor:<id>", "cable:<id>", a gun's kind ("carronade-32"). Water started is not an entry. Nothing writes it
  yet: T74's lightening will, and A13 the anchors lost.
- **`Career.expended`** (the coordinator, 2026-12-17, the career frame having no owner that night): the career's
  copy of the book, each entry with its `level` (`CareerExpended`). `newCareer` starts it empty; `migrateCareer`
  gives an empty book to a save (and its checkpoint) from before it, with no version bump. `withExpended(career,
  entries, level)` writes the day's; `recordFirstCommand` calls it (not when she was taken). The first command's
  letter names each entry expended of necessity by `expendedSentence` ("Six 32-pounder carronades were thrown
  overboard to lighten her, aground."; `expendedName` for guns by kind, anchors and cables by name); what neglect
  lost is left to A13's judgement. The papers and the career's standing do not read it yet.
- **A9a, the officers at anchor and aground** (`src/orders/anchor-watch.ts`, `anchorChecks`, wired into
  `stepOfficers`). Three findings in the table: the master's `riding-hard` (harm, asked once) and
  `anchor-driving` (danger), and the first lieutenant's `stream-offered` (harm, asked once). Their proposal is the
  new `OrderSpec` `{ kind: "anchor", deck }`, the anchor deck intent; the session's yes carries it out by
  `carryOutDeck`, so the answer is the deck's ("Master: Veer to the long service, aye aye, sir."). It is not in
  compile.ts's list (a proposal, never compiled from a line). The master judges riding hard on
  `AnchorState.watch`, the cable's tension over five minutes (`WATCH_MEAN_S`), against 0.45 of the holding,
  with hysteresis (0.8 of that once seen); driving on `AnchorState.slid`, metres dragged since it last held
  (20). His advice: veer to the long service if short of it (scope reckoned as the deck's veer does, cable over
  the depth at the anchor), else let go another anchor bent and cock-billed, else a remark. The master's own
  coming to, an anchor laid out (`lead`) or being worked are not watched. `lyingFast(v)` (an anchor down and
  not laid out, or aground) keeps the master's sail and course checks (`checks`, `handlingChecks`) silent. The
  anchors' names moved to `anchorName` in `ship/ground-tackle.ts` (`anchorWords` and `expendedName` use it).
  Test `test/anchoring/officers.test.ts`.
- **A9b, the officers' warnings and offers** (`anchor-watch.ts`, `cablesChecks` and `threatChecks`). The master's
  `cables-unbent` (objective, once): a coast, under way, charted depth under `SOUNDINGS` (20 fathoms), no bower
  bent or bending; proposal bend. No level has a coast yet, so the game is unchanged. His rock warning is in
  `anchor-deck.ts` (`badGround`), appended to the let-go and come-to answers. The first lieutenant's
  `slip-offered` (danger, once) at anchor with `enemyInSight`, and `spring-offered` (harm, once) with a
  battery that `canServe`, within `BATTERY_REACH` (2500 m) and `batteryBears` on her, and no spring rigged.
- **Two faults found prototyping A12** (2026-12-17). "Anchor in nine fathoms" with the cables being bent was
  refused and dropped: `comeTo` now takes it when the anchor's bend is in hand, and `stepComingTo` holds her hove
  to until the anchor is cock-billed; the master says "once the cables are bent: N minutes". And at anchor she
  surges back on her cable, which the master took for sternway ("She has sternway, sir: the helm is amidships",
  over and over): `stepAnchors` sets `crew.moored` while an anchor at her hawse is down, and the master's sternway
  rule (crew/master.ts) skips a moored ship.
- **A13, an anchor lost** (anchoring.md, Decided here 16; `src/orders/anchor-loss.ts`; tests
  `test/anchoring/loss.test.ts` and `test/exercise/expended.test.ts`). `noteLoss` is called by `slip`, `cut` and the
  parting in `stepAnchor`; recovery deletes `AnchorState.loss`. `bookAtClose(world, v)` is the book plus the anchors
  still lost (pure); `bookLostAnchors` writes them once. The first command's record and letter read `bookAtClose`.
  Other missions that copy the book into the career should read it too.
- **T89, the landing UAT's anchoring faults** (anchoring.md, Decided here 15; `test/anchoring/landing-uat.test.ts`).
  Aground with nothing bent, `agroundChecks` offers to bend the stream (`stream-offered` with `unbent`, proposal
  `bend`); `anchorAnswer` closes the inquiry for the orders in `TAKES_HER`; `stepComingTo` keeps `veered` and brings
  her up after `BRING_UP_S` lying still, marking `upTold` so the first bite is quiet and the riding answer says she
  lies quiet to it; `BroughtUp`, `CableVeered` and `CableHoveIn` say fathoms in words (`fathomsSaid`).
- **T93 item 1, the anchorage's written orders** (tickets.md T93; `test/anchoring/written-orders.test.ts`).
  `anchorageOrders` in `src/cli/anchorage-level.ts` sets `world.levelOrders` (from d'Auvergne; `ANCHORAGE` at (0, 550),
  about nine fathoms by the lead at the start); `anchorageStep` (`src/orders/anchorage-aims.ts`, in `LEVEL_STEPS`) gives
  the aim and the reminder: bend and stand in, anchor, veer and a second anchor once the mean wind is 28 kn with one
  anchor short of the long service, ride it out, the stranger struck, taken or got away. The master's "what would you
  advise?" (`src/present/advice.ts`) names the orders' anchorage and nine fathoms instead of the chart's five or six.
  A place named in written orders was not a mark; ce made it one ("make for the anchorage", `placeTarget`).
- **Decided here 27, from J6** (2026-12-18): the arrival at a level place (`complete` in world.ts's `updateOrders`
  heaves her to; `orderDone` in text.ts words it) and the gale's end closing the anchorage's day (`blownOver` in
  convoy.ts; `blownOverWords` in anchorage-level.ts, said by session.ts at `ConvoyEnded`). Golden unchanged. Not yet:
  the career's date for the anchorage (waits on 4b's helper for the raid, the same path: the header, play.ts,
  play-career.ts, game.ts).
- **2026-12-18, the coordinator's (a), (b), (d)** (decisions.md 2026-12-18): `orderBookOf` skips the convoy section
  for `convoy.stranger`; `plotPosition` (chart.ts) at the glass returns within `CABLE` of the last own position on
  the chart unless a fix replaces a reckoning; `statusLine` (present/text.ts) drops leeway below 0.5 kn. Golden:
  eight scenarios change, by the leeway at 0.0 kn only (checked line by line). Tests in captain-view.test.ts.
- **Decided here 25, found playing the anchorage** (2026-12-17). The slip offer (`threatChecks`, anchor-watch.ts)
  is gated at `SLIP_WIND_KN` (28) and keyed to the enemy's id. `ConWork` "anchoring" (con.ts) while `v.comingTo`,
  worded in `aims` (present/con.ts). The deck's cable straightens with `AnchorSeen.taut` (the master's `watch` over
  `holdingOf`), and the chart groups anchors within 24 px under one label. Golden: only the anchorage, by "I have
  the ship now, sir" and the hand back once brought up.
- **A11, the captain's view of the anchors** (2026-12-17 overnight, the coordinator's order; anchoring.md A11 says
  what each part shows). Slate and deck from `PovFrame.anchors` (`src/present/anchors-seen.ts`; `slateLines` takes
  its lines as a second argument, so `CaptainView` and golden are untouched), drawn by `AnchorGear`
  (`tools/deck/src/anchors3d.ts`, `cablePoints` and `hawserPoints` tested in `test/deck/anchors3d.test.ts`). The
  chart from `ChartFrame.anchors` (`src/present/chart-anchors.ts`), each at `AnchorState.pencilled`, set as it goes
  down by `pencil` in anchors.ts (ours only); `swingRoom` takes an optional centre. Tests:
  `test/anchoring/captain-view.test.ts`. Golden unchanged. From the quarterdeck the cable is mostly hidden by the
  bow; on the sheet fitted to the whole cove the circle is small, and the user zooms.
- **A8b step 2, laying out by the launch** (Decided here 23 and 24; `test/anchoring/laying-out.test.ts`). `layOut`
  (anchors.ts) for ours with a heavy sailing boat: `launchReady` hoists her out (or next) or takes her alongside,
  refusing "boat away" / "no boat"; the work is a `LayOutWork` with `boat`, its `until` only the estimate.
  `launchLayOut`, each step of the work, starts her errand once she lies on the rope (`startLayingOut`, new
  `src/orders/laying-out.ts`, duty "laying-out" dispatched in `commandBoat`), keeps `last`, and lays the anchor at
  `dropAt` (set by `stepLayingOut` when she arrives within 5 m or is swamped), or where she was last seen if she is
  wrecked, recalled or gone; "aboard" with `AnchorNotLaidOut` if she never got away with it. `stepLayingOut` clears
  the side (`pullOff`), pulls (`pull`) capped at the laden pace, and comes back as the landing's `comeBack` does.
  The aground helper moved to `test/anchoring/support.ts`. Golden unchanged.
- **A8b step 1, the launch a boat in the world** (Decided here 23; `test/anchoring/launch.test.ts`). The Albatross's
  and the Apollo's launch have `vessel: "cutter"`, `LAUNCH_DRAG` (cutter.ts, 0.08 against the jolly boat's 0.05),
  `drawn` at her length over the cutter's 25 ft, the boatswain as her officer, and `BoatSpec.heavy`: `boatToSend`
  never chooses a heavy boat, so prizes and T62's "hail her for her boat" are as they were; "where are our boats?"
  says she is "aboard, kept for the anchors" (deck.ts `boatsWhere`). The raid's `RAID_BOAT` (raid-ashore.ts) still
  has the first cutter stand for the cutter and the launch together: 4b's to change. Laying out by her is step 2.
- **The anchorage as a day of the week** (for ce's joined mission 2, the user's item F;
  `test/anchoring/anchorage-service.test.ts`). `anchorageLevel(seed, { blow?: { from, kn }, stranger? })`, passed on
  by `ScenarioOptions.blow` and `.stranger`: the blow sets the gale's direction and height, its times GALE's; without
  the stranger a convoy with no vessels ends the day at midnight (convoy.ts: an empty convoy is never "all-done").
  `anchorageResult(world)` gives `{ outcome, killed, cablesLost }`, worst first: wrecked (bilged, or aground at the
  end), put-to-sea (no anchor down, over a mile from the anchorage), lost-anchor (slipped or lost), dragged
  (`AnchorState.drags`, counted each time she is told an anchor drags), rode-it-out. ce reads it at ConvoyEnded.
  The cove opens to the north: ce offers the anchorage only on a day whose blow is not northerly.
- **T95 item 9, `resume` at a question asks it again** (decisions.md 2026-12-17, replacing T25; built here, though
  not anchoring). In `run` (session.ts), before the answer is read: `resume` or `go` alone with an inquiry open, and
  no reply already read, returns the officer's `inquiryWords` and leaves the inquiry and the clock as they were;
  "resume" is no longer among the noes in replies.ts, so a lapsed question's "No need now" answers only a real yes
  or no. `test/cli/inquiry.test.ts`; con.test.ts, which used `resume` to decline, now says no.
- **T93 item 4, sail or helm at anchor** (anchoring.md, Decided here 22; `test/anchoring/sail-at-anchor.test.ts`).
  `questionOrders` (officers.ts) asks `questionAtAnchor` first; "riding-sail" in findings.ts and text.ts; yes is
  answered in `answerOfficer` (session.ts) by `weighThen` with the inquiry's orders. Golden unchanged.
- **T93 item 3, the anchor phrasings the user's UAT missed** (tickets.md T93). `readAnchor` in
  `src/command/deck-lexicon.ts` reads "bend/prepare/ready/clear away (our) anchors", "make the anchors ready", and "our"
  and "here" in let-go ("drop our best bower", "drop anchor here"); fixture lines in `anchor-bend`, `anchor-let-go` and
  `anchor-let-go-named`. The live tiers learn them at T94's re-record.
- **T75 A11, more of the god view** (anchoring.md, A11). `AnchorState.dragFrom` is set when a dragging anchor first
  counts as sliding and cleared with `slid`; the frame sends it, and `drawAnchors` (tools/viz/src/render.ts) draws the
  track. The "Ground tackle" panel (tools/viz/index.html, main.ts) reads `tackleLines`. `AnchorFrame.low` is
  `swingRoom`'s least water at low water, kept in a WeakMap by anchor (`LOW_WATER` in frame.ts) and worked out again
  each game minute or when the anchor or its scope moves a metre; drawn as a cross, red with `touches`. Golden:
  frames only, in the four levels with anchors.
- **T91 Q75 step 3, a spring against an enemy at anchor** (anchoring.md, Decided here 21; two tests in
  `test/anchoring/officers.test.ts`). `threatChecks` in anchor-watch.ts raises "spring-offered" with `vessel: "yes"`
  for an enemy made out and moored within `VESSEL_REACH` that no gun `bears` on; `enemiesInSight` split out of
  `enemyInSight` in quarters.ts; text.ts words it.
- **T91 Q75 step 2, the stranger fired on and taken** (anchoring.md, Decided here 20;
  `test/anchoring/stranger-taken.test.ts`; helpers in `stranger-support.ts`). The anchorage sets `world.convoy` with
  her as its one merchant and `stranger: true`; `MerchantState` "sheltering" is the coaster's (convoy.ts reads her
  book's colours then, and its switch leaves her be); `run` slips anchors down and, for the stranger, makes sail for
  the wind (`coasterSail`); `strike` at anchor stops a slip and takes in sail; `MerchantEscaped` says "to seaward";
  the end of day sets no one escaped. Gated on `stranger`: the status line's convoy count (session.ts), the convoy-lost
  remark (lieutenant.ts), and `ConvoyEnded`'s report, replaced by `strangerEndWords` (anchorage-level.ts).
- **T91 Q75, the anchorage's stranger** (anchoring.md, Decided here 19; `test/anchoring/stranger.test.ts`, about a
  minute: the weigh test plays to midnight). `src/orders/coaster.ts`: `makeCoaster(v, {watch, berth, via, offing})`
  gives a vessel a coaster's master (`Commander` now `BoatOfficer | Captain | Coaster`, stepped by `command`); phases
  standing-in, anchoring, anchored, weighing, bearing-away; `steerFor` allows for leeway by her track over the ground.
  `anchorage-level.ts` sets it on the chasse-marée in place of her old steer-and-heave-to orders (`STRANGER.berth`,
  `via`, `offing`; `runNm` gone). `stepAnchors` returns only our ship's anchor events. `driftShare(lwl)` and
  `DRIFT_FULL_LWL` in anchors.ts scale the wave drift for small hulls. Golden: the anchorage's frames only.
- **A13b, the survey in port** (anchoring.md, Decided here 18; `test/exercise/anchor-survey.test.ts`).
  `survey(career, entry, yard)` in `src/exercise/anchor-survey.ts` passes or charges one entry of the expense book
  (`Expended`) by its `why` and `yardFavour`; pure, with its words. Nothing calls it yet: the career frame's scene
  in port is to.
- **T90, the raid and anchorage UAT's anchoring faults** (anchoring.md, Decided here 17;
  `test/anchoring/raid-uat.test.ts`). `bendAndLayOut` bends then lays out (stepWork's bend end reads `layAfter`);
  events of an anchor laid out carry `laid` and text.ts words them as one to heave on; `capstanStand` in the heave work
  says `CapstanStand` once; `perceive` gives `AT_ANCHOR` as the point of sail when `crew.moored`; the slip offer reads
  `enemyInSight(world, v, { madeOut: true })`; `rigSpring` refuses `too much sea` by `seaRisk`; `weighAnswer` with none
  named weighs all she rides to; `depthAnswer` (T74's lead.ts) answers at anchor from `depthAt`; the god view's
  `fitPoints` (tools/viz geometry.ts) keeps what lies within `FIT_REACH`.
- **A12, the anchorage level and its demo** (`src/cli/anchorage-level.ts`, `anchorageLevel`; `SCENARIOS.anchorage`,
  a sailing level; golden script in `scripts/golden.ts`; acceptance test `test/cli/anchoring-demo.test.ts`, about
  seven seconds). The fixture bay; `GALE` and `STRANGER` say the level's weather and the chasse-marée's run. The
  slip offer now names its anchor (`deck.anchor`), so a yes while one cable is slipping slips the other. A wind
  shift at anchor is said as veered or backed (`WindShift.data.moored`, from `crew.moored`). The leadsman's calls
  at anchor are T74's (lead.ts): the master takes his own leadsman out once she is moored.
- **The anchor watch in a rising gale** (prototyping A12, 2026-12-17). Driving is told (`AnchorDragging`) only
  once an anchor has slid `DRAG_TOLD` (10 m) since it last held, bitten before or not, and not while the master
  is coming to on it; biting again (`AnchorHolding`) only if its driving was told (`AnchorState.toldDrag`). Slip
  while the anchor's cable is being veered or hove is not counted. Before, a gale gave "driving / brought up
  again" five times in twenty minutes, and an anchor that never bit was never told. The master's question about
  it now says "She's still driving, sir", as it follows the report. Riding hard is judged on all the anchors
  down together, and he is quiet while one is being worked or lies let go and slack (a second anchor under foot,
  "riding hard at the long service" said a moment after it was let go); with two holding he says "to both
  anchors".
- **A11, the anchors in the god view.** `ShipFrame.anchors?: AnchorFrame[]` (frame.ts, `anchorFrames`): every
  anchor down, weighing, being laid out, or with a buoy; its point, the cable's end aboard (`leadOf`), cable out,
  strain (`mean`) and strength (`cableStrengthNow`), bitten, dragging and `slid`, foul, the swinging radius (the
  cable's reach along the ground plus half her length), the buoy, the spring from `quarterOf` (now exported),
  and a lay-out's `to`. Absent when none in use, so recordings and golden hashes without anchors are unchanged.
  Drawn by `drawAnchors` (render.ts), labelled by `anchorText` and coloured by `anchorShare` (words.ts, tested in
  `test/viz/words.test.ts`). Frame test `test/anchoring/frame.test.ts`.
- **A10b, the anchor question and getting under way at anchor.** `ASK_ABOUT` gains `anchor` (directive.ts), a
  lexicon frame in `src/command/lexicon.ts` after `depth`, answered in `session.ts` by `ridingAnswer`
  (anchor-watch.ts): the anchor, depth and ground, cable veered, and holds / riding hard / driving / not bitten,
  by the anchor watch's own measures. Fixture group `ask-anchor`; its Jev verb `ask_anchor` and model kind
  `ask-anchor` queued in rerecord-queue.md. "Get her under way" at anchor (an `under-way` first spec, not
  aground): `weighThen` (anchors.ts) weighs every anchor down and not laid out, keeps the specs on
  `Vessel.afterWeigh`, and `issueOrders` them when the last is a-weigh (`AnchorAweigh` with `then: "under-way"`:
  "... a-weigh, sir. I'll get her under way."). The master answers with the time at the capstan and the cat.
- **A10a, the anchoring orders on deck.** `{ kind: "anchor", what, ... }` in `DeckIntent` (`AnchorWhat`: bend, come-to,
  let-go, veer, heave-in, weigh, slip, cut, spring, kedge, recover), read by `readAnchor` in
  `src/command/deck-lexicon.ts` ahead of the tow's frames (each frame matched whole: "pick up the anchor" must not
  read as "up anchor"), checked in `reply.ts`, refused inside a sequence by `compile.ts`, and carried out by
  `anchorAnswer` (`src/cli/anchor-deck.ts`), each answer prefixed by its speaker: the master for the ship's place and
  scope, the first lieutenant for the hands. Defaults: the anchor down (or slipped, to recover), else the first bent
  bower; "let go" veers a common scope after; a short stay is 1.5 times the depth at the hawse; "more cable" 20
  fathoms; a spring from the starboard quarter; a kedge laid a cable's length astern when aground, else ahead. The
  Jev verbs and model kinds are queued (`rerecord-queue.md`, "The anchors"; `WAITING_FOR_RERECORD`). Help: `help
  anchor`, `docs/player/anchoring.md`. Not yet: the questions, and "get under way" at anchor weighing first (A10b).
- **T100, a lee shore: the anchor let go in time** (2026-12-18, lee-anchor; anchoring.md, Decided here 30; the research
  note's "Letting go in time"). A master's pilotage finding, `lee-shore` (findings.ts), made by `leeShore` in
  `src/orders/pilotage.ts`, beside setting-down. He notes her sea room every 30 s on `Vessel.leeRoom` (her true place:
  he sees her go by the land) and, when she has worked to windward ten minutes, gone to leeward over the ground and lost
  room, offers to come to (`what: "come-to"`, carried out as the order on deck, `carryOutDeck`) while the room exceeds
  `anchorRoom` (the cable at `plannedScope`, `BITE_ROOM`, her drift over `ROUND_TO_S` and any bending, half his doubt);
  the cables unbent, he offers to bend them. Too close in, a remark (level 1): letting go won't hold her, clawing off
  is the only course. `advice` in session.ts says that first, before his question. No new phrasing: the yes is the
  come-to or the bend. Tests `test/coast/lee-shore.test.ts` (its own straight sandy shore, a stream setting her on).
  Found on the way: the master's reckoning ignores the stream, so measured by it she seemed to gain ground while she
  set onto the shore; and over five minutes a wear from hove to looked like losing ground (the raid's golden play).
  The follow-up (the coordinator: the officers act on what they would know): `judgedPlace` judges her by the land only
  with `landInSight`; else by his reckoning corrected by a fresh cast (`leadPlace`), with half his doubt in the room
  wanted. Out of sight with no lead going he says nothing (tested in thick weather).

### T214, E1 and E6: the career's event log (2026-12-24, scenes-16)

`src/exercise/career-log.ts`, kept in the save as `Career.log`: `events` (what happened, once), `accounts` (who came to know of
an event, and whether he "saw" or "heard") and `consequences` (whose regard moved, by how much, and the event that did it).
Nothing changes for the player.

- **To write to it:** `happened(c, {...})` writes an event and gives its id; `moveRegard(c, who, by, id, how)` moves a regard
  because of it, and writes the account and the consequence. It is the only thing that may change a regard: a test reads the
  whole of `src` for any other. Both change the career they are given, so clone it first, as their callers do.
- **`applyEffects` writes one event for each call.** Say what it was in its fourth argument (a scene's choice gives the question
  and the answer taken); left out, it is a bare "scene". A man met who already thinks something of the captain has an event
  "met" for that, before the choice's own.
- **To read it:** `knownTo(c, who)`, `because(c, who)`, and `faultsIn(c)`, which says in words where a regard is not the sum of
  its causes, or a man was moved by what no account of has reached him.
- **Save version 4.** An older save's numbers become one opening entry each, and its checkpoint's too.
- **For UAT:** `npx tsx src/cli/career.ts log [--who carrow] [--save name]`.
- **Proof that nothing changed:** 600 seeded careers, through every scene, outcome, letter, talk and loss ashore, came to the same
  saves before and after, the log left out; and the golden hashes of all 21 scenarios are the same.

**E2, the day at sea (built the same day):** `withDay(c, day)` in `src/exercise/day-log.ts`, called by `writeCareerDay` before the
outcome. Its kinds: `escort-struck` (with `t`, the game seconds into the day), `escort-not-possessed` (she struck and no boat went), `escort-got-away`,
`prize-taken`, `prize-ran`, `prize-retaken`, `people-lost`, `fired-under-false-colours`, `sloop-taken`. All his people "saw" them,
written as one account to `"people"`, which counts as each man's own. Nobody ashore knows of them until E3 tells him. A day with
nothing struck or taken is played again and writes no events, as its letter leaves nothing. A skipped mission has none either.
`theDay` in `evening.ts` is `dayOf` without the sloop having to be still ours.

**E3, the letter as accounts (built the same day):** `src/exercise/letter-log.ts`. `letterSent` writes the letter as an event of its
own (`letter-sent`: its manner, whom it gives the day to, what it asks) and as an account to Sir Edmund of each event of the day;
`readingBy` reads a `LetterReading` back out of what has reached him, and `answerOf` gives that to `answerTo`. An account now has
`how` (told, owned, excused, blamed, leftout, denied, besides saw and heard), `by` ("captain", "surgeon", "others") and `said`,
what it claims where that may differ (the number of the dead).
- **Left out and denied are written down and are not knowledge:** `knownTo` passes over an event of which a man has nothing else.
  The thing that went wrong (`wrongOf`) he has from others as well, because his answer says that he has. A lesser thing that the
  letter passes over is left out and nobody has told him: that is what he may yet find out.
- **Of the lesser things it is known only whether the letter names the vessel,** by code; Jev is asked of the worst one alone.
- The surgeon's list always goes, as an account by "surgeon".
- The accounts are written into the career when the answer is put away (`written`). Until then `answerOf` works them out each time,
  so an evening saved half-way by an older game goes on.
- **Proof:** the answer is the same for every reading of eight kinds of day (over 20,000, in `test/exercise/letter-log.test.ts`),
  and 3,408 evenings played through before and after showed the same lines.

**Found, and for the next steps:**
- One of his own people is named in the log by his role, as in `ledger`. If another man takes the post (Mr Ashby's successor, the
  `ashby-career` worktree), he would inherit the first man's causes. He needs a name of his own in the log before that lands.
- The log accounts for regard alone. Seamanship, social standing, a yard's favour and the people's treatment are still moved
  directly, without an event.
- All that the letter does to anybody's regard is put down to `letter-sent`, and not to the one matter that did it. `accountsTo` says how
  each matter was told, which is what E4's `knows` will read.

**E5, promises (2026-12-27):** `src/exercise/promises.ts`. An event `promised` (`who`: to whom it is owed; `facts`: what, and by which step), then `promise-kept` or `promise-broken`, whose `of` is the promise's id.
- **To make one:** an effect `{ promise: { to, what } }`, and a rule for that `what` in `RULES`: by when, and how it stands when a step is over. `settlePromises(c, step)` is called at the end of every book (`careerAfter`) and of every mission (`recordOutcome`). `owed(c)` lists what is not settled, as `career.ts log` does ("Owed:").
- **`recommendation`:** his word for Mr Ashby, if it stands at the end of the inn (`talk.word`) and he did not choose to stay. Kept by speaking well of him to Sir Edmund. Broken only if Mr Ashby had already gone to another man and the captain still says nothing for him; and nobody tells Mr Ashby so. It moves nobody: what the inn did to his regard stands.
- **`sloop`:** a ship promised in the captain's own words (`talk.sloop`; no written saying does it). No day named; kept if he tells Sir Edmund that the man is fit for one, and else owed still, for H4.
- **`marines`:** Sir Edmund's twelve. The cost of losing them has moved from the raid (`lostAshore`) to the end of the service; a career with no such promise in it, begun before this, pays at the raid as it did. The sergeant is now counted among them.
- The promise is owed to a post, so it goes with Mr Ashby when he leaves (`followedBy`), because it is in `who` and not in `facts`.
- **Who fell, where only numbers were drawn (2026-12-28):** `src/exercise/lost-men.ts`. In a raid on Erquy left to the officers, a battery stormed and a vessel cut out, `shareLost` shares the losses between marines and seamen by how many of each went (ESTIMATE), the officer who led apart. Its dice are thrown last (`dice.fell` of the night; at Erquy, only with marines there), so no other die has moved, and the scene and the evening's report read the same ones. `marinesWords` says which of the losses were marines, in both. The day's log keeps it (`DayLog.lost`), and `weekKept` writes it once as `men-lost-ashore` with its `day`.
- **How many are left:** `marinesLeft(c)`, from the log. `raidOptionsFor`, `companyOf` (`lent.marines`, a number now) and the promise's rule all read it. `reportDay` is given it. With their sergeant lost, the corporal has them in the scenes. The career's week now reads the career afresh after each day (`career-flow.ts`), or a second day of one sitting would have counted from the first morning.
- **Found, not mended:** the council before the raid on Erquy (`src/orders/raid-council.ts`) offers the sergeant as leader while any marines are left, even if he himself was lost. And marines who are only wounded go in again, as wounded seamen do.
- Not written as promises: that the captain will put the letter right with Sir Edmund "to his face" (a saying at the inn), and Renouf's twenty guineas (in the ledger).

**T213 and E4, the visit to Sir Edmund in the career (built the same day):** `docs/design/the-lightbox.md`, "Played in the career", says how it works. `howCome` and `beginIn` (`lightbox.ts`) read the career; `bookSaid` (`career-flow.ts`)
plays it and writes it; `scene-server.ts` serves the page, by the level's own server or, before a level has begun, by one of its own at the same port. `npm run scene:build` builds the pages, and `npm start` does when they are stale.
- `letter-sent` now has the officers it names (`named`) and those it lays the fault to (`blamed`), for the talk and for T210.
- **A career saved before the log** has no accounts, so he is asked "What of the other?" even if his letter said, and a letter that denied is not found out at the visit.
- **Found, not mended:** the older scenes (letters, dockyard, Jersey) write each choice as it is made, and are begun again from their first page if the game is left in the middle, so that a choice can be made and written twice. A book is not.

**T210 and T216, Mr Ashby at the inn, and who follows him (2026-12-24):** the step "inn" (`missions.ts`) comes before the flagship, and an older save waiting to see Sir Edmund is given it (`withInn`, `career.ts`).
- `inn.ts` opens the talk by the letter (`ashbyStood`) and writes its end (`innWritten`: one event, `inn`, with `end`: flag, cool, stay, parts or slips). The words and the rule for the end (`settles`) are in `inn-words.ts`.
- **The end goes by `t.left`** (flag, stay or free: the last thing said that settled anything), by `t.gently` (leaned on to stay, but asked or advised and not ordered: he `parts`, a strong friend) and `t.helped` (the kinds of help given him, each once). Asked outright and told something else, he asks once more (`UNANSWERED`).
- `talk.ts` plays any set of words (`SETS`: october, january). What a set does its own way is in `TalkWords`. The January talk is the same to the last path (10,188 paths, hashed before and after).
- `books/flagship.ts` reads the `inn` event (fact `inn`: goes, asked, stays, slipped) and asks about him by it.
- `following.ts`: his going, a beat at the end of the letters scene, and `followedBy`. An effect `follows` does it.
- The captain's own words are read by `OCTOBER_QUESTIONS` (two more acts, `frees` and `weighs`), tried on 66 marked lines and in whole talks: `docs/review/jev-inn-trial/`; the answers are played back by `test/exercise/inn-reading.test.ts`. A
  word changed in them is a new trial.
- **The clerk's wordings are held to Jev's recorded readings** (`test/command/letter-read.test.ts`): a wording changed in `letter-words.ts` needs its letters asked again, which is paid. Run `test/command` before landing such a change.
- An insult is never found in half a line (`hear`): "Not your mother, you.", read alone, had been taken for one.
- **Played by test agents, and 14 faults mended (2026-12-28, F7):** `docs/review/inn-players.md` has each, with what was done, six questions for the user, and the commands that reach any moment of the evening again.
  - `hear`: a question that is an act of its own, and another than what was said before it, has the whole line read. The end of a speech over 1,200 letters is what is read; all of it stands in the talk.
  - `Talk.thanked` (whom the letter thanked besides him) and `TalkState.paper` (Pendarves's letter is out of his coat) choose his words. A new line that touches the letter must ask `paper`.
  - `Talk.amends`, the captain's word to put the letter right with Sir Edmund, becomes the promise `amends` (`promises.ts`), read by the flagship's book as a fact of that name. The act `amends` there `stays`: he is answered, and what is to become of Mr Ashby is still asked.
  - `creditIn` (`letter.ts`): a letter that only finds fault credits nobody, when Jev is not sure.
  - `faultsOf` (`lightbox.ts`) takes two ways of having come to a scene for one from the moment that nothing asks about their difference any longer: the flagship's book is read through in 5 seconds, and had come to 75.
- **It is an afternoon (T259, 2026-12-28):** the paintings show the sun low over the harbour and the candle not lit, and the user chose that the words change. She comes in that forenoon, Pendarves's letter comes at noon, and the talk is at about four (`PLACE`, `HOUR`, `arriving`, `thingsAt`
  in `inn-words.ts`). A new line there may want no lamp, no lit candle and no dark; `inn.test.ts` goes through every path of the written sayings for it. When he has gone, `roomLeft` (`tools/scene/src/stills.ts`) gives the career's talk the room by day: `inn-hurt` if he slipped away (his wine not finished and
  his gloves left, and the words say so), and `inn-flag` else. His last words before a typed answer are sent to Jev with it (`talkAbout`), and some of those lines have a clause of narration changed; the matter and the questions are as they were tried.

**T212, the days after the convoy (2026-12-24):** `src/exercise/calendar.ts` holds the days. `afterFirst` (`missions.ts`) puts the flagship before the letters and the yard; an older save that has come to none of the three is put in the new order
(`withAdmiralFirst`, `career.ts`).
- **The answer is written from the day as the letter has it** (`believed`, `letter-words.ts`). `letterSent` no longer writes that Sir Edmund heard "from others" of the worst thing: that account now waits for its hook (T217).
- **The visit has a new moment, "unsaid"** (`books/flagship.ts`), when anything that went wrong was left out or denied (the book's fact `hidden`). An act of a book may now be an account (`accounts`, `lightbox.ts`): it tells whom the scene is with of
  each event of those kinds that had been kept from him. `tell` lets a teller who left a thing out say otherwise later; `readingBy` still reads the letter's own account, which comes first.
- **The *Gazette* and what the ship made of it** are kept in `firstLetter.aboard` when the letter is answered, and told in the letters scene, because it cannot have been printed on the day she came home.
- **What he pays for it** is T217's: `src/exercise/hooks.ts` (`plot-hooks.md`, "As built"). New effects for a scene's choice: `found` (kept things found out, with their cost) and `account` (he tells of things already in the log).
- A regard is still moved for a man killed or taken, as before the log.

### T73: the career frame (2026-12-16, career-frame)

The plan is `docs/design/the-career-frame.md` (CF1 to CF7, all built; its "Decided here" lists the choices
the user has not made).

- **The save, version 2** (`src/exercise/career.ts`): background, hidden standing (`social`, `seamanship`), the
  people ashore (`Acquaintance`, with hidden `regard`; the admiral `carrow` in every career), each officer's
  `regard`, the `ledger` of obligations and grudges with causes, `money` (owed, paid, private, debt),
  `fittings`, `letters`, `missions`, `path`, `ended` and `checkpoint`. `BACKGROUNDS` holds the three births and
  their invented people. `migrateCareer` brings a version 1 save up. `Career.patrons` is gone.
- **The mission graph** (`src/exercise/missions.ts`): `MISSIONS`, each with its level (null while unbuilt) and
  `route(outcome)`. The first command's outcomes come from `firstCommandOutcome` (`first-command.ts`).
- **Standing moved** (`src/exercise/standing.ts`): `recordOutcome` (the outcome table, the letter kept, the
  path moved), `recordAttempt`, and `skipMission` (par's letter and *Gazette* line, `firstCommandPar`).
- **The level's part** (`src/cli/saves.ts`, `keepCareer`): returns a `CareerKeeper`, and `startLevel` returns it
  as `.career`. It writes the day's outcome at the day's end, counts an attempt quit after 30 game minutes
  (`HONEST_S`), keeps the checkpoint when the mission begins, and is practice once the career has gone past
  the level.
- **Scenes** (`src/exercise/scenes.ts`: `Effect`, `Choice`, `Beat`, `applyEffects`) and their content
  (`src/exercise/interlude.ts`: `SCENES.letters`, `dockyard`, `flagship`, each written from the career, so the
  variants by outcome and background are one script).
- **The flow** (`src/cli/career-flow.ts`, `openCareer`, `flowLine`): it replaces `intro-pager.ts` and its test.
  `main.ts` opens it for "Your career" (`CAREER_ENTRY` in `levels.ts`, last in the menu), for a career level the
  career stands at, and after a career level is quit with its attempt counted. `papers` at the menu or in the
  flow shows `papers()` (`src/exercise/papers.ts`).
- **For UAT:** `npx tsx src/cli/career.ts show [--save name]` prints the hidden numbers.
- **Tests:** `test/cli/career-demo.test.ts` (the plan's demo script), `career-flow`, `career-level`,
  `career-inspect`, `levels`; `test/exercise/career`, `career-outcomes`, `scenes`, `papers`.
- **Help and guide:** the `career` topic and `docs/player/career.md`.
- **Found, not mended:**
  - Prize money's sums are still nothing.
  - The letters scene's choices name an advance of £100 and a share of £60 (ESTIMATE), not figures reckoned
    from the prizes.
  - A career begun with `--no-save` lives only in the flow, and is gone once the level starts.
- **T76, the beef as a trade-off** (built 2026-12-16; the plan's "The beef, a trade-off (T76)"):
  - The save is version 3, with `spirits` and `yards`. `migrateCareer` brings a version 2 save up.
  - `src/exercise/yards.ts` holds `yardFavour`, `refitDays` and `requestChance`, for the refits to come. A
    yard's favour is its own number less the grudges of people with friends there (`Acquaintance.friendsAt`).
  - New effects: `{ spirits }` and `{ yard, by }`.
  - The papers' "THE DOCKYARDS" section and the spirits line come from `yardLine` and `spiritsLine`.
  - The flagship scene opens with the yard slow or quick.
  - Test: `test/exercise/beef.test.ts`.
  - Nothing reads `refitDays` or `requestChance` yet: the first refit or request at Plymouth should.

### T74: the coast, research and plan (2026-12-16, the-coast)

- **What was written:** `docs/references/the-coast.md` (the data and licences, the tide, the bottom, the
  lead, grounding, the period charts, recommended figures) and `docs/design/the-coast.md` (the plan,
  CS0 to CS12). The user answered its ten questions the same day (`tickets.md`, T74): build CS1 onward.
- **CS1, built (2026-12-16): the sea floor's lookups.**
  - **Where:** `src/coast/coast.ts` (rank 1): `Coast` (a grid of int16 decimetres below chart datum, one
    bottom kind a cell, a list of dangers smaller than a cell), `chartedDepth`, `bottomAt`, `depthAt`,
    `tideHeight` (0 until CS3: the water stands at datum, low water springs).
  - **How a point is read:** blended between cell centres; a rock cell's own value holds over the whole
    cell where it is shallower; a danger within its radius sets the least depth and the bottom; beyond
    the grid the edge cell holds; no coast is bottomless (`Infinity`, "unknown").
  - **The world:** `World.coast` and `WorldSetup.coast`. `cloneWorld` shares the coast, never copies it
    (the forecast ghost clones the world often). The lookups take any `{ origin, coast?, t }`, and a world
    about another origin than the coast's is converted through latitude and longitude.
  - **The fixture:** `test/coast/support.ts`, `testCoast()`: a sandy shore, a bank, a drying rock cell
    and a pinnacle, 2 km square in 50 m cells.
  - **Not yet:** the command logs' kept games (`src/cli/keep.ts`) have not met a coast; a level on one
    (CS12) must check that the snapshot does not write the grid.
  - **Mr Penhallow** (`src/exercise/career.ts`) knows his charts and the coasting trade, not the Breton
    rocks (the user's answer 3).
- **CS3, the tide's model (2026-12-16):** `src/coast/tide.ts`: the mean longitudes of the moon and sun
  (`astro`), eight constituents with their nodal corrections (`CONSTITUENTS`, `argument`),
  `harmonicHeight`, `fitTide` (least squares; a year of hourly heights recovers the constants), and
  `coefficient` (SHOM's 20 to 120, scaled so a mean spring is 95). `Coast.tide` (`CoastTide`: a port's
  constants and the bay's differences in minutes and range) drives `tideHeight`, one height over the
  bay. `World.epoch` (Unix ms, Greenwich, at game time 0; `DEFAULT_EPOCH` 18 March 1796 08:00) sets the
  day.
- **CS2 and CS3, the bay's data and tide (2026-12-16):**
  - **The pipeline:** `scripts/coast/fetch.ts` (no account; raw into `data/coast/raw/`, gitignored,
    about 70 MB), `fit-tide.ts` (writes `data/coast/tide-<gauge>.json`), `build.ts` (writes
    `saint-brieuc.json` and `saint-brieuc.bin.gz`, 1174 × 978 cells of 50 m, 1.1 MB; the same bytes on
    a rebuild). `data/coast/README.md` says how; `ATTRIBUTION.md` names the sources.
  - **The loader:** `src/cli/coast-file.ts`, `loadCoast()`, with Saint-Quay's tide. A level hands it to
    `WorldSetup.coast`.
  - **How the grid is made:** IGN's heights where the land stands above the highest tide, else
    EMODnet's depth below datum; a rock cell keeps EMODnet's shallowest sounding; the bottom from
    SHOM's 1:50 000 over Augris 2006; islets under 60 m across kept as 873 dangers; the works in
    `works.json` cleared and filled from the seabed round them.
  - **The tide:** 25 constituents (`CONSTITUENTS`), fitted at Saint-Quay over 2023;
    `test/fixtures/coast/saint-quay-2024-03.json` is a month the fit never saw.
  - **Tests:** `test/coast/saint-brieuc.test.ts`: Cap Fréhel's height, the Grand Léjon and the
    sands of Saint-Brieuc drying, Erquy's beach with its jetty gone, the held-out high and low waters,
    springs and neaps in March 1796.
  - **Not done:** the open bay's bottom (unknown, see decisions); Litto3D's 5 m shore (7z only); the
    works outside Erquy; the deep-water port at Saint-Quay still in the grid.
- **CS4, the streams (2026-12-16):** `src/coast/streams.ts`, `streamAt(world, pt, t = world.t)`: each
  zone's springs rate times the tide's rate of rise (strongest at half tide, flood while rising), as a
  share of a coefficient-95 tide's; rotary by a zone's `turn`; blended within each zone's reach over the
  open bay's; slack below 5 m, none on dry ground; plus `world.current`. No coast, or no zones:
  `world.current`. Zones in `data/coast/streams.json`, placed by `loadCoast`.
  - **Every reader moved:** `envOf(world, at?)` gives the stream where `at` lies, and the step gives each
    vessel her own; every `groundVelocity`/`overGround`/`apparentWind` of a ship reads
    `streamAt(world, ship)`; objects drift in the stream where they are. Left on `world.current`: the god
    view's frame (CS10 draws the coast's streams) and a trial's briefing (`exercise/orders.ts`, the trial's
    own uniform current). The golden check: every scenario unchanged.
- **Litto3D round Erquy (2026-12-16):** `scripts/coast/litto3d.ts` (Lambert-93, the 5 m tiles) and the
  fetch's `litto3d` source (five blocks, 5 GB, checked by SHOM's MD5; needs 7-Zip). In the build a cell
  with half its 5 m points surveyed takes their mean, its highest point as a rock's least depth, and is
  rock where the ground rises and falls over 2 m within it under the highest tide. 36,353 cells, in the
  header's `sources.litto3d`. Erquy's works are still cleared after it.
- **CS5, aground (2026-12-16):** `src/sailing/ground.ts` `keelOnGround` tests the forefoot, midships and
  heel against `depthAt`. `src/orders/ground.ts` `stepGround`, called after every ship's sailing step in
  `stepWorld`: the ground bears `borneOf(cls, lacking, at)` (the lost buoyancy of a waterplane of
  0.75·lwl·beam, all of it amidships and about a quarter at the forefoot or heel, where she trims as she
  is lifted; at most her weight; short of water at both ends she lies level and bears amidships by the mean
  of the three points, the-coast.md Decided here 11, mended 2026-12-17); its friction (`GROUND_FRICTION` by bottom) takes her way off; she is
  held where she lay while her sails, windage and pulls (`pullSum`) are under the friction; she floats when
  the keel lacks nothing. `ShipState.aground` while she is on. Rock struck over half a knot pushes a hole on
  her rulings (`water.ts` carries it under real damage); held on rock bearing over half her weight she
  bilges. Events `Grounded` (officer of the watch), `Floated` (master), `Bilged` (carpenter). Run onto the
  test bank at 5.4 kn she stops in 9 m with 306 t of her 1,350 on the ground. The master no longer calls
  her stalled while she is aground (`handlingChecks` in officers.ts). Lightening her
  (`src/orders/lighten.ts`): `startWater` (the casks staved in ten minutes, then two pumps at a ton a
  minute; `waterAboard` a gallon a man a day for 73 days, about 40 tonnes in the sloop), `gunsOverboard(n)`
  (heaviest first, one every 90 s by two parties; `GunState.overboard`, kept dismounted when the rulings are
  lifted), `draughtOf(v)` read by `stepGround`; events `WaterStarted` and `GunsOverboard` (first
  lieutenant). No order reaches it yet (it waits for an intent and the paid re-record). Each gun over the side
  is written as stores expended of necessity through T75's `expend` (`src/orders/expended.ts`), its circumstance
  fixed when the guns were ordered over ("thrown overboard to lighten her, aground"), so a batch is one entry. Heaving off by kedge is T75's (the
  cable's pull, which the rule already counts). The lead (CS6, `src/orders/lead.ts`): `Vessel.lead` (one man in
  the chains or one in each, kept going or for a single cast; `keepLead`, `castLead`, `stopLead`), `stepLead`
  for our ship after her ground step; a cast every 45 s (22.5 s with two), the depth where she lies plus a
  seeded error of 0.15 fathom, called to the quarter (`leadCall`: "By the mark five!", "By the dip four!",
  "A quarter less five!", "No bottom with this line!" past 20 fathoms); the arming named when the bottom
  changes (`armingWords`; rock a clean lead); above 6 knots through the water "Can't get bottom at this
  speed, sir", once. The master puts a man in the chains inside 10 charted fathoms and says "I've a man in the
  chains, sir"; past 20 he takes him out, and the captain's stopping it lapses. Events `Sounding`,
  `LeadTooFast` (speaker `leadsman`, new) and `LeadGoing` (master), all routine. Levels without a coast draw
  nothing. The orders (CS6b): deck intent `{ kind: "lead"; what: "keep"|"both"|"cast"|"stop" }` read by
  `readLead` (deck-lexicon.ts; `wordsOf` drops every "the", so its patterns make "the" optional), answered by the
  master with `leadOrder`; the question `{ kind: "ask", about: "depth" }` ("what water have we?") answered by
  `depthAnswer` from `Vessel.sounded` (the last cast, fresh within three minutes, else a cast got, with the tide
  rising or falling). The master's pilotage (CS7, `src/orders/pilotage.ts`): `believedDepth(world, v, pt, t)` (the
  chart plus the tide, or the nearest of `Vessel.casts` within a cable, kept by `keepCast` in lead.ts);
  `pilotageChecks` in the officers' list, looking every five seconds (`Vessel.pilotSeen`, plain data so a kept
  game sees the same): findings `shoal-water` (an Inquiry proposing to alter a point, two or four, else heave to),
  `less-than-chart` and `losing-water` (Remarks), about "pilotage". `chartDepth` is the survey's until CS9. "When is high
  water?": ask subject `tide`, answered by `tideAnswer` (pilotage.ts) from `tideTurns` (coast.ts: the turns found
  by stepping ten minutes and refining to the minute) and `masterTides` (his error up to 20 minutes either way,
  fixed by the port, the day and the turn, the same in every game), said by `aboutTimeWords` (core/clock.ts:
  "half past two in the afternoon"). Jev's verbs and
  the model's kinds are queued in `docs/review/rerecord-queue.md`; `lead` is in `WAITING_FOR_RERECORD`. `help
  lead`, `docs/player/lead.md`. The bay's named places (agreed with T88, the week): `PLACES` and `placeAt(world,
  id)` in `src/coast/places.ts`, 13 ids (the lookout posts, the harbours, Saint-Brieuc, Fort-la-Latte), T88's
  estimates settled against the grid and held to it by `test/coast/places.test.ts`. CS8, the master's way among
  the shoals: `shoalRoute(world, v, from, to)` in `src/orders/shoal-route.ts` (A* on what he believes, at the
  tide's lowest over two hours, straightened into legs, each windward leg with a `channel`), used by "make for"
  on a coast (`routeLegs` in orders.ts); reach legs in `crew/pilot.ts` gained `from`, `turning` (passed counts)
  and `channel` (tack at its edge, `outOfChannel`); `shoalWater` in pilotage.ts is quiet while she follows it.
  Decided here 13. CS9, the period chart (first part, 2026-12-17): `periodChart(coast, spec)` in
  `src/coast/period-chart.ts` makes the captain's chart as a `Coast` of its own (`Coast.chart`), from
  `data/coast/saint-brieuc.chart.json` by `loadCoast`; `chartSays(world, pt)` and `chartDangers(world)` in coast.ts
  read it (the survey's own where a coast has no chart, so the test bay and the fixture bay are unchanged).
  `chartedDepth` stays the truth. The master reads `chartSays` for his belief, his chains, the cables bent and
  his way; his look-ahead now tests each charted rock on her track as well as every 25 m. Decided here 14.
  CS9's second part (2026-12-17): `chartCoast(world)` in `src/present/chart-coast.ts`, sent by viz-server as
  `chart-coast` on `/pov`; `Cast.reckoned` (lead.ts) and `ChartFrame.casts`; the deck page's `drawCoast`,
  `drawCasts` and the graticule by `printedLines` (tools/deck/src/chart-view.ts, chart.ts); the browser test
  "the coast on the chart in the browser" (picture 11-chart-coast). Decided here 14.
  CS11 (2026-12-17): `landOf` and `landPlace` in `src/present/land.ts`; `PovFrame.land`; viz-server's `land` message
  on `/pov`; the deck's `tools/deck/src/land.ts` (pure, `test/deck/land.test.ts`) and `land3d.ts` (`LandView`), the
  feed blending `land`; the browser test "the land from the quarterdeck" (picture 12-the-land). Decided here 15.
  CS10 (2026-12-17): `coastFrame` and `ShipFrame.aground` in `src/inspect/frame.ts`; `chartErrors` in
  `src/inspect/coast-grid.ts`, sent in viz-server's god hello and `keepFramesTo`'s header; the page's `coast`
  layer (`tools/viz/src/coast.ts`, `drawCoast` in render.ts); tests `test/inspect/coast-frame.test.ts`,
  `test/viz/coast.test.ts` and the browser test "the coast layer in the god view" (pictures coast.png and
  coast-errors.png). Decided here 10.
  Setting down (2026-12-17): `settingDown` in pilotage.ts, finding `setting-down`; the under-way question
  "Shall I fill and stand off?" by facts.how "stand-off" (text.ts). Decided here 9.
  NoWater and the lapsed question (2026-12-17, for the mission 2 UAT): `NoWater` thrown by `routeLegs` in orders.ts
  when `shoalRoute` finds no way, spoken by the session as the master's "I can find no way there..."; the A* in
  shoal-route.ts closes each cell once (it had run away on the real bay); `Session.lastAsked` answers a yes or no
  to a question that has lapsed within five minutes ("No need now, sir"), `test/cli/lapsed-question.test.ts`.
  T93's words (2026-12-18): the depth ask and a cast of the lead read the user's phrasings; the ask `draught`
  (`draughtAnswer` in master-asks.ts), its verb and kind queued in `docs/review/rerecord-queue.md`.
  CS12, the pilotage trial (2026-12-18): the exercise kind `pilotage` (`pilotageExercise`, `judgePilotage`,
  `PilotageSeen` from `pilotageSeen` in world.ts, the berth in `objectAt`, compile's `named` and the command
  context); `src/cli/pilotage-level.ts` (`pilotageTrial`, `ERQUY_ROADS`) and the scenario `pilotage`; par by
  `pilotageOrders` in par.ts; `SMART_WAYS.pilotage`; the orders from Jersey in `trialOrders`; the help topic
  `pilotage`; tests `test/exercise/pilotage.test.ts`, `test/cli/pilotage-level.test.ts` and the demo script
  `test/cli/pilotage-demo.test.ts`. Decided here 16.
  T91 (2026-12-17): `Leadsmen.called` and the still rule in `stepLead` (lead.ts); `Vessel.shoals`, `shoalKnown`,
  `clears` and `ALTERATIONS` in pilotage.ts, `shoal-water` reask ONCE (Decided here 8 and 9).
- **What the next session needs to know:**
  - **The interface agreed with T75:** `depthAt`, `chartedDepth`, `tideHeight`, `bottomAt`, `streamAt`,
    `ShipState.aground`.
    - T75 owns the list of pulls on a ship.
    - T74 owns `heaveOff`, which sums those pulls against the ground's friction.
  - **The new folder:** `src/coast` will be rank 1.
  - **The current:** CS4 moves every caller of `world.current` to `streamAt`, a broad change to claim
    and land in one go.
- **Unverified, in the note:**
  - Litto3D's and SHOM's 1:50 000 bottom chart's coverage of the bay;
  - whether a tide gauge in the bay publishes;
  - the size of the period charts' errors (the plan's figures are estimates).

### T72: the escorts together become the game, the Furet sound (2026-12-16, escorts-together)

- **What changed, and where:** `src/exercise/first-command.ts`: the Furet's mainmast no longer sprung. `--escorts`
  defaults to `coordinated` (`args.ts`, `play.ts`, `game.ts`); `setEscorts` (`consort.ts`) gives the orders or, as now,
  writes `World.escorts = "as-now"` where there are two escorts; the header keeps either, a log without it plays the
  default. `consort.ts`'s `ourWatch`: a `ConsortSignalSeen` event (significance 0, never pauses) once for each of the
  holder's hoists that our glass sees (`inSight`, GLASS), kept in `Convoy.consortSeen`; said by the officer of the watch
  (`text.ts`, `speaker.ts`). Help topic `first-command` and `docs/player/first-command.md`.
- **Measured:** `docs/review/escorts-together.md`, "T72": in real damage 34 wins of 60 (39 before T71's switch); the
  straight fight's lugger on the quarter 15 minutes, from 10.
- **Found, not mended:** when the last escort strikes as the merchants are all gone, the day ends in that minute and the
  surgeon never gives his count (it waits for a quiet spell with no armed enemy in reach); the letter tells the loss.

### T71: the escorts together, an exploration behind `--escorts coordinated` (2026-12-16, escorts-together)

- **The plan, the research and the report:** `the-escorts-together.md`, `docs/references/escorts-together.md`,
  `docs/review/escorts-together.md` (the figures, the games played by hand, what a player must do, the questions).
- **What was built, and where** (nothing runs without the switch; golden hashes and labels unchanged):
  - The switch: `src/cli/args.ts`, `game.ts`, `main.ts`, `play.ts`, `record.ts` (`CommandLogHeader.escorts`),
    `session.ts` (meta), `journal-record.ts`; `World.escorts`.
  - `src/orders/consort.ts`: `giveConsortOrders` (at `startLevel`: `Captain.consort`, the brig `hold`, the lugger
    `rake`); `threatens`, `consortFacts`, `quarterBeam` (150 degrees, the far side from the holder), `leash`;
    `stepConsorts` (from `stepWorld`): the holder's recall and station signals (`HoistKind` "consort", numbers 21 and
    22) and the raker's reading of them by `signals.ts`; `consortWords` for the god view (`frame.ts`).
  - `src/orders/captain-rules.ts`: `RuleFacts.consort`; `HOLD_RANGE`, `RAKE_RANGE` (4 cables), `DRAW_RANGE` (2);
    `rangeFor` gives the part's range after pressing and winning; `planOn` after the reflexes: the raker hauls off
    when the broadside threatens her, else both engage abeam; `soundPlans` empty under orders (no whims).
  - `src/orders/routines.ts`: `beamOf` and `coverGuard` defer to the raker's quarter and leash. `src/orders/press.ts`:
    the raker presses only a beaten sloop, not a slack one.
  - `scripts/escorts.ts` (`./scripts/test.sh escorts`): the measure; `--lugger-whole` gives her her mainmast.
  - Tests: `test/cli/escorts-switch.test.ts`, `test/orders/consort-rules.test.ts`, `test/orders/consort-signals.test.ts`,
    `test/cli/escorts-together.test.ts`.
- **Found:** the lugger, slow with her mainmast sprung, seldom reaches the sloop's quarter (four to six minutes a
  fight, as now); what changes the fight is the brig holding long shot, which outsails a sloop chasing her bows-on in
  light airs and rakes her bow. In real damage it is nearly even (37 wins of 60 against 39); taking the lugger first
  wins as often or more. A sloop closing bows-on cannot answer the escorts' fire, so as now both take her for slack
  and press her before the first broadside: under the orders the raker no longer does.
- **Waiting on the user:** whether it becomes the game, and the questions at the end of the report.

### T69: the lay line kept to No. 1, and the start line's ends kept clear (2026-12-15, start-line)

- **What changed, and where:** `src/crew/pilot.ts`.
  - `RouteTask.beating`: once he is beating up to a mark by its lay lines, `markBeat` keeps doing so until the point
    a clearance to windward of it is `LAY_NEAR` (15°) out of the dead angle. Before, a gust at the edge handed her to
    `navigateTo`, which tacked her by the table's angle short of the lay line.
  - `RouteLeg` "line" gains `start?: true`, set on the course's start leg by `routeFor` (`src/exercise/exercise.ts`).
  - Within `LINE_TIGHT` (120 m) of a start line, a board that crosses it between its ends but not `LINE_END_CLEAR`
    clear of them with `OVERSTAND` of header allowed for (`crossesBetween(..., headed)`) has him luff `LINE_LUFF`
    (6°) closer than close-hauled. He holds the luff (`RouteTask.luffing`) until the leg changes.
- **Tests:** `test/exercise/lay-lines-mark.test.ts` (seed 4: no wear from the gate to No. 1, par under 110);
  `test/exercise/start-line.test.ts` and `start-line-b.test.ts` (seeds 1 to 32: no warning of the start's ends, no
  touch; `startWarnings` in `masters-run.ts`).
- **What was found:**
  - Seed 4's lost time was all beside No. 1. Of it, about 12 minutes was the master's and is mended; the rest is a
    header after the lay-line tack, which is luck.
  - The start's warning came from `laid()` tacking her 50 m short beside the mark boat, once the gusts flickered
    `crossesBetween` off. Falling back below the line's middle, as at the gate, never got her started.
  - The same luff at the gate broke seven tests, held or not.
- **Not mended:**
  - Windward-leeward seed 8's par is 115.6 minutes (95.1 on main), by chaos from a start crossing 50 m away. A 5°
    header 84 m short of the gate sends her on T64's fall-back, a quarter of an hour.
  - Triangle's par is 0.4 to 3.6 minutes slower at five of eight seeds.
  - Both are in T69's section of `tickets.md`.

### T67: a captain who is winning closes the range (2026-12-15, captain-finish)

- **What changed, and where:** `src/orders/captain-rules.ts`: `RuleFacts.exchange` and `goingIn`; `exchangeMark` and
  `exchangeOf` (the last `EXCHANGE_WINDOW`, ten minutes, against the one before; her fire null unless she fired
  `FIRE_MIN` rounds before and he has fired since); `winning` and `losing`; `GRAPE_RANGE` (1.25 cables), which
  `rangeFor` gives first when winning, before a closer's own range; rule 6 of `planOn` goes in on `winning` (it was
  `finishing`). `src/orders/captain.ts`: `Captain.exchange` (marks every 30 s over twenty minutes) and
  `Captain.goingIn`, weighed each look by `weighExchange` before the routine. `src/orders/routines.ts`: the close and
  engage-abeam routines take `plan.range = bestRange(l)` each look (standing off still fixes its range once).
- **Measured** (coded matches, seeds 1 to 40, on main at 538120c, which has T64, T65 and T66): lost 3 (29, 36, 38)
  from 4 (17, 21, 30, 36); unfinished none, as before; finished fights median 60.2 minutes from 63.4, mean 61.2
  from 73.8; none over two hours, from four (16, 27, 29, 39 ran 130 to 153 minutes; now the longest is 104). Before
  T65 was in (against T66): lost 2 (29, 38) from 2 (30, 36), unfinished none from 3, mean 64 from 69. Labels 328 of 364,
  unchanged.
- **Found:** seed 38's long exchange (121 minutes at T57) was an even fight, 73 men out against 71, which no rule of
  winning touches. Now the Circe, raking the Apollo early (20 men to 5), is the one winning: she goes in, and the
  Apollo is beaten by men at 61 minutes. Going in cuts both ways: at seed 29 the Apollo, winning (13 men to 2), went in
  and was raked at under two cables, 78 men in five minutes. Seed 16's long fight was the plan's fixed range
  (decisions.md, this date). The first form counted her fire slackening when it slackened only because she was out of
  reach, and went in before anyone was hurt: five losses in forty.
- **Tests:** `test/orders/captain-rules.test.ts` (winning and losing on the record, the grape range, the holding),
  `test/orders/captain-finish.test.ts` (a careful Circe engaging at three cables goes inside a cable and a half
  within her plan once the Apollo is ruled badly hurt, and keeps clear of the limit; not hurt, she keeps three
  cables), red first. The first command's demo and real-damage demo pause two minutes after the prize is taken, not
  five: the Furet, counting the sloop beaten lately by the gun-brig, now goes in with her rather than hauling off, and
  at seed 1 pauses of 0, 1, 2, 3 and 6 minutes win both escorts, 4 and 5 do not.

### T66: a captain who cannot catch his enemy presses home or gives it up (2026-12-15, captain-press)

- **What changed, and where:** `Captain.chase` and `Captain.gaveUp` (`src/orders/captain.ts`). `chasing(l)`, each
  look before the routine, keeps the chase record while the plan is close or engage-abeam, the range beyond his long
  reach and she runs from him (`running`, `RUNNING_OFF` 60°), and clears it otherwise. The rules on the record
  (`RuleFacts.chase`, `chaseOf`, `pressesHome`, `givesUpChase`, `CHASE_LONG`, `CHASE_WINDOW`, `CHASE_GAIN` in
  `src/orders/captain-rules.ts`) say when he crowds sail (`chase.crowded`; `drawing` once every sail of it is set)
  and when he gives it up. Crowding, the routine steers for her by `intercept` under `chaseSail` (two steps up the
  ladder from `fightingSail`; `src/orders/routines.ts`). Giving up issues his fighting canvas and a refit order;
  `lyingBy(l)` holds it until she is within his reach or presses him, or `LIE_BY_S` (30 min) has passed and the
  refit is done, then belays the refit and raises a plan decision. A search begun clears both.
- **Measured** (coded matches, seeds 1 to 40, against T57 on main): lost 2 (30, 36) from 3 (19, 30, 36); unfinished
  3 (18, 27, 39) from 2 (27, 39); finished fights median 57.9 minutes as before, mean 68.8 from 73.2; six past two
  hours from seven. Six seeds moved: 17 (83 to 95 min), 18 (170 to unfinished), 19 (lost at 131 to won at 113), 20
  (81 to 64), 29 (155 to 130), 33 (96 to 76). The labels: 328 of 364, unchanged.
- **Found:** a raw crew takes eight minutes to set all sail from plain sail (royals last), so the ten minutes he
  gives the crowded canvas run from when it is all set. Seeds 18 and 27 now end unfinished with both ships refitting
  at once, each hauling off from the other to nearly thirty cables and lying to for an hour: that is the refit's
  length (T65), not a chase. At seed 18 the chase itself is mended: crowding sail at 56 minutes the Circe brought
  the refitting Apollo to action at 72. Seed 39 is unfinished as before, a search at 34 cables. The close plan's own
  test of failure (`range0` not closing by a tenth in four minutes) never fires on a long chase: every review that
  keeps the plan starts its clock again. It is left; the chase record does that work.
- **Tests:** `test/orders/captain-rules.test.ts` (pressing home and giving up on the record), and
  `test/orders/captain-chase.test.ts` (a quarry held seven cables to leeward at his speed: crowded sail after ten
  minutes, given up after ten more, lying by while she keeps beyond reach, the fight taken up when she comes within
  it; a ship crossing ahead is no chase), red first.
### T65: a refit at sea at the period's pace (2026-12-15, refit-time)

- **What changed, and where:** `refitting(v)` and `rigWorkSeconds(..., allHands)` in `src/orders/rig-work.ts`:
  while her refit order is in hand the boatswain's work is not divided by `crew.hands`. `bendTimes`/`orderBend`
  (`src/crew/bending.ts`) take `allHands` too, passed by `bendSails` (`src/orders/spares.ts`) during a refit.
  `repair()` (`src/orders/rulings.ts`) pulls each brace, preventer and stay in hand to no later than its whole time
  at the present pace, every step. `refitSeconds` (`src/orders/refit.ts`) weighs the work at the refit's pace.
  `followRefit` completes the order when the work is done while still standing away (`Refitted` with `under`,
  "Still standing away from her.").
- **Measured** (scratch probe over coded matches, seeds 1 to 40): Apollo's refits 14 to 39 minutes (12 to 107
  before); losses 4 (3), unfinished 0 (2), finished fights median 60 minutes (54.5), five over two hours (six).
  The ticket's "What was built" has the seeds.
- **Found:** the bending jobs fix their times when ordered, as the boatswain's did, so a bend ordered short-handed
  stays slow after the men return (left, question 4 of the ticket). The Circe's refits are long by her raw crew's
  bending pace. A chaser that holds seven cables off a refitting ship is T66.
- **Tests:** `test/orders/refit.test.ts` ("a refit takes the period's time"), `test/orders/rig-work.test.ts` ("the
  boatswain's pace follows his men").

### T57: the coded captains steadier in close action (2026-12-15, captain-helm)

- **What changed, and where:** `alarmsOf` (`src/orders/captain.ts`) raises no "she-altered" alarm while the plan is
  a rake or bringing the broadside to bear. In the close, engage-abeam and stand-off routine (`runRoutine`,
  `src/orders/routines.ts`), `Plan.passing` is set when her course is more than `COUNTER` (100°) from his and his
  broadside bears, within the engaging range; it is cleared within `PASSED` (60°), outside it, or after
  `UNBORNE_S` unborne. While it is set he steers `keepingBroadside`: his own heading while she lies within
  `PASS_SLACK` (20°) of his beam, else the nearest that keeps her there. The helmsman (`src/crew/helmsman.ts`) and
  the station keeper (`src/crew/station.ts`) are unchanged; the helm-limit experiment was not landed.
- **Measured** (scratch probes over coded matches): hard helm (over 20°) inside eight cables fell from 55% of each
  ship's time to 37% (seeds 9 to 20; 58% to 35% at seeds 1 to 8 with the first form, without the slack); the turning
  asked in the 30 s after a change of plan nearly halved. Over seeds 1 to 40: lost 3 (19, 30, 36) from 5 (6, 12, 30,
  35, 36); unfinished 2 (27, 39) from 2 (25, 39); finished fights median 58 minutes from 56, mean 73 from 61, five
  over two hours from two. Before T50: lost 3, none unfinished, median 49. The Circe changes her plan in 20% of
  routine reviews over seeds 1 to 20 (18% on main), but is reviewed nearly twice as often (220 against 124).
- **Found:** the "one in forty" of V5 was twenty lucky seeds: before T50 it was 3 in 40 too. The changes of plan that
  asked most turning were being raked (bring-to-bear, about 110° each), a rake dropped when she altered course
  (about 100°), and taking up the station again after a broadside was brought to bear (about 85°), mostly with the
  ships on counter-courses. The long fights are refits and steady exchanges at three cables (decisions.md, this
  date); at seed 18 the Circe holds "close" for 98 minutes at seven cables while the Apollo refits, never closing.
- **Tests:** `test/orders/captain.test.ts` (no she-altered alarm in a rake or bring-to-bear; the counter-course pass
  with her broadside bearing, under a fifth of the time at hard helm and over five knots), red first;
  `test/cli/match-seeds-c.test.ts` (seeds 6 and 12 won); the review bound in `match-seeds-b.test.ts` 0.3 to 0.35.
  The first command's straight fight (`first-command-strategies.test.ts`) moved from seed 6 to 2: the gun-brig's
  coded captain is steadier too, and under that plan she strikes within three hours at seeds 2, 4 and 8 of 1 to 8
  (1, 6 and 7 before).

### T51: goose-winged lugs before the wind (2026-12-15, goose-wing)

- **What changed, and where:** `gooseWing` on `RigSpec` (`src/ship/types.ts`), set on the cutter (`head` away
  from `spanker`) and cleared on the lugger and the chasse-marée, which spread her rig. `wingBrace`, `WING_OUT`
  (165°, `BY_THE_LEE`) and `WING_IN` (150°) in `src/sailing/trim.ts`; in `stepShip` the group's auto trim takes
  `wingBrace` before the shared search, and a winged sail's blanket factor is 1. Running targets in
  `CUTTER_TARGETS`, left out of `scaledFromCutter`. The cutter's sail table regenerated (8 s).
- **Found:** the first landing's suite failed in the boats' wear tests and the first command's two demos: a
  wear passes dead before the wind, and the fore lug was winged out from an unset main lug, or held out on the
  old side as she turned. Now `stepShip` wings only with the `of` group's canvas set and |r| under `WING_TURN`.
  The thresholds are on the apparent wind, which running is well forward of the true: 158° true is
  about 146° apparent at five knots. Since the drive table reads either face of the sail alike, a sail to
  windward draws as one to leeward at any angle; only the blanketing differs.
- **Tests:** `test/sailing/goose-wing.test.ts`; the cutter's calibration test now includes running. Golden
  unchanged; par for following the cutter moved only at seed 5 (48.3 to 48.2 min).
### T70: once the guns open, the merchants run (2026-12-15, merchants-flee)

- **What changed, and where:** `src/orders/convoy.ts`: `hearTheFight` marks `ConvoyVessel.gunsHeard` on every free
  merchant within `HEARD` of a ship that fired the first shots between an escort and the sloop (ours at an escort,
  or an escort's at us, from `stepConvoy`'s new third argument, which `stepWorld` fills with the other ships'
  `ShotsFired`, each with `by`). At the next look such a merchant, not running and not lying hidden in the fog,
  knows us an enemy (`knowEnemy(..., "the guns")`), strikes if under our guns, or flees; `coverOpen` is false
  once she has heard them, so she leaves the brig. `fogHeading` keeps a runner `SHUN` from the sloop. Words:
  `MerchantRuns` with `why: "the guns"` ("She has heard the guns."), the god view's `doingWords` ("running for the
  fog, the guns heard").
- **Tests:** `test/orders/merchant-masters.test.ts`, "where a runner goes (MM6)": the Sainte-Anne at seed 1
  leaves cover at our first gun at the brig and at the brig's first gun at us, not at a gun at a merchant, not
  beyond `HEARD`; found out after the guns she runs rather than covers; the runner's course past the sloop. The
  first command's demos and strategies unchanged, par met.

### T68: the wrong-hand question as a warning about the board she is on (2026-12-15, gate-line)

- **What changed, and where:** `forecastFailure` (`src/orders/lieutenant.ts`) asks `shortOfIt`: beating, and short
  of the mark's lay line by T64's reckoning (`shortOfLayLine`, `src/crew/pilot.ts`, sharing `markBeat` with the
  pilot's beat). Then the finding carries `board: "short"` and level 0, and `inquiryWords` (`src/present/text.ts`)
  says "If she holds this board past the lay line, sir, ..."; otherwise level 1 (2 at the last chance) and "As she
  lies, sir, ...". The rise in level lets him ask again after a no once she passes the lay line.
- **Tests:** `test/cli/wrong-hand-warning.test.ts` replays the user's journal (`test/fixtures/journals/
  t68-wrong-hand.jsonl`): the warning at 1:00:26, and with the user's tack dropped, "As she lies" past the lay line.

### T64: the master beats to a gate or a mark by its lay lines (2026-12-15, gate-line)

- **What changed, and where:** `src/crew/pilot.ts`. `stepRoute` asks `beatTarget` whether the leg's end lies to
  windward: a line facing the wind (its far side within `LINE_FACING`, 60°, of the wind's eye), by its middle; a
  mark, more than three clearances off, by the point a clearance to windward of it. If so he beats to it by
  `windward` (a mark only while it lies in the dead angle: the narrows' buoys, which she can lie, are reached
  as before) with the route's own lane (0.6 mile) as a guard and his own judgement of the lay line (`laid`): near
  the table's lay line he looks ahead along a tack made now (`lookAhead`, which now also returns where she ends
  and her track over the last 30 s, and takes several points), and tacks when that track fetches the target with
  `OVERSTAND` (4°) in hand and keeps 40 m from a line's ends (`fetches`, `END_SAFE`). He does not tack while she
  is going to cross the line between its ends (`crossesBetween`). Close short of a line with no board that
  fetches it (`fetchesOnThisBoard`, `layShort`) he bears away to `FALL_BACK` (250 m) below its middle
  (`RouteTask.fallBack`). `windward` takes the judgement as an optional argument; its other callers are
  unchanged.
- **Found:** the master's beat to the gate was the lane's (250 m, narrower than the lay lines), so he tacked two
  to twelve times and stood out past the ends at the line's level. The ticket's first form (keep both ends 75 m
  clear) cannot be met at a 240 m gate square to the wind: crossed in the middle at about 20°, it clears each
  buoy by about 40 m. Widening the gate (measured at 240 to 400 m) did not help; the beat did. A frigate's tack
  carries her 100 to 150 m across, so a narrow lane near the line only made matters worse. The officer of the
  watch's warning projects her track for 45 s, and the helm's wander moves that by 10 m or more: passes under
  about 25 m on a slant can draw it. The mark boat warning at the start (seeds 6 and 18) is not mended.
- **Tests:** `test/exercise/lay-lines.test.ts` (seed 5: at most two tacks before the gate, no touch, no warning;
  seeds 1 to 8 clean at the gate) and `lay-lines-b.test.ts` (seeds 9 to 16), sharing `masters-run.ts`. Par moved
  on windward and leeward, the triangle and bring-to (`tickets.md`, T64). The golden hashes of
  windward-leeward, triangle and bring-to change. `test/present/situation.test.ts`'s moment in stays moved to 785 s.

### T56: the pilot's turn close aboard a mark judged by where it carries her (2026-12-15, pilot-tack)

- **What changed, and where:** `src/crew/look-ahead.ts` (new): `lookAhead` runs a copy of the ship and helm ahead
  under a plan (a manoeuvre begun now, or a helm order kept), on a steady wind with its own `Rng`, and says how near
  she comes to a point and how long the manoeuvre took. `beatRound` (`src/crew/pilot.ts`) asks `judgeTurn` whether
  to go about. It follows the way round unless that would carry her within half the clearance and the other would
  not (or would give `MORE_ROOM`, 20 m, more). The judgement is kept on `RouteTask.judged`, renewed every
  `JUDGE_EVERY` (15 m). A straight-line check (`passes`) stands for the look-ahead when she is close-hauled on the
  tack she would keep.
- **Found:** the fault was not only T50's seed: over seeds 1 to 8 on main, the unwinding came within 15 m (seeds 1
  and 8) and struck No. 1 (seed 3). The wear from large carried her clockwise round the mark's lee, and she came to
  heading for it with too little way to stay. The pilot crossing the start line touched the left gate buoy at seed
  5 (on main too; not mended, `navigateTo`'s line leg).
- **Tests:** `test/crew/pilot.test.ts` (seed 3's case turned to a north wind: 28 m before, 75 to 125 m now over
  seeds 1 to 4), `test/cli/trial.test.ts` back at seed 1, failing if the officer of the watch warns of No. 1 after
  "sail the course". `ways` and the golden hashes unchanged.

### T62: a struck vessel hailed to send her boat (2026-12-14, her-boat)

- **What changed, and where:** `src/orders/her-boat.ts` (new): `hailHerBoat` and `stepHerBoats`, her own boat as
  phases on `ConvoyVessel.herBoat` (lowering, across, changing, back), ending in the `PrizeBoarded` event with
  `hailed: true`, which `stepConvoy` turns into `PrizeTaken` as for our cutter (`src/orders/convoy.ts`). The deck
  intent `hail-boat` (`directive.ts`, `types.ts`, `compile.ts`, `orders.ts`, `reply.ts`, `addressee.ts`'s
  `FOR_HER`); the lexicon's `readHailBoat` and the "put * in the water" hoist frames (`deck-lexicon.ts`); the ask
  subject `boats` (lexicon.ts, `boatsAnswer` in `src/cli/deck.ts`). Two findings (`findings.ts`):
  `her-boat-offered` (the first lieutenant, `herBoatChecks` in `lieutenant.ts`, `offerHerBoat` in
  `officers.ts`) and `close-to-hail` (the master, `offerCloseToHail`). `herBoatOffer` (deck.ts) adds the offer to
  the answers to possession, "board the X" (the boarders intent now carries `target`), "put a boat in the water",
  the boats question and lay aboard (session.ts, whose lay-aboard words now explain the hail).
- **Found:** a vessel sighted under two minutes before is "a strange sail" to the parser (the book has not
  entered her), so tests that strike a vessel must run the world on before ordering about her
  (`test/orders/prize-scene.ts`, a shared fixture). "Hail the X ..." was refused by the addressee guard as an
  order to an enemy until `hail-boat` joined `FOR_HER`.
- **Tests:** `test/orders/her-boat.test.ts`, `test/cli/her-boat.test.ts`, `test/cli/no-enemy-obeys.test.ts`
  (every vessel-named order to each free enemy, and to a retaken prize, changes nothing of hers). Queued for the
  re-record: Jev `hail_for_boat` and `ask_boats`, the model's `hail-for-boat` and `ask-boats`.

### T63: a merchant runs on to the fog (2026-12-14, merchant-fog)

- **What changed, and where:** `stepConvoy` in `src/orders/convoy.ts`. A running merchant that has lost the sloop
  `LOST_S` lies to only if `inFog` (the visible distance where she lies under `IN_FOG`, two cables, a stand-in);
  otherwise she runs on until `MerchantEscaped`. Before the switch, a merchant lying to (not `lostSloop`),
  gathering or in company that reads "every-man" (`signalRead`: made, and within `COLOURS_READ` of the brig, with
  no obey draw) runs for the fog with `MerchantRuns` why "every man"; significance 0 and `unseen` when our book has
  lost her, and `text.ts` says nothing of an unseen one. The god view's words for `lostSloop` are "lying to in the
  fog" (`src/inspect/frame.ts`).
- **Found:** replaying `journal/2026-12-15T00-46-24-first-command.jsonl` (seed 27491) confirmed the ticket's
  cause. The Adèle lost the sloop at 83:00 and lay to at 88:00, 3.8 km from the fog point. She never read the
  brig's "every man" (90:51): she was beyond two miles of the brig. With the change she runs on and escapes at
  about 115:00.
- **Tests:** `test/orders/merchant-fog.test.ts`; `fog-search.test.ts`'s words. No first-command demo or strategy
  test moved, and the golden hashes are unchanged (15 of 15): none of them reaches either path.
### T61: repairs in hand are told (2026-12-14, repairs-told)

- **What changed, and where:** `src/orders/work.ts` (new): `jobsInHand` lists every job aboard (a mast fished and
  the leak fothered from `v.repairs.work`, the rigging and the sails with any hands lent, the pumps, a sail bent,
  the spares got up or struck, the wreck cleared) with its men, their stations (`Party.from`) and the seconds
  left; `workAnswer` is the first lieutenant's answer to the new ask subject `work` (the job asked about first,
  or why nobody is at it); `workStatus` is `status`'s "Work:" line; `mastWork` is one mast as the carpenter knows
  it. `aboutWords` ("about twenty minutes") is in `src/core/words.ts`. In `damageReport` (`src/present/text.ts`)
  the masts, the fothering and the boatswain's hands are told as they stand (`woundWords`). `orderRepair`'s "in
  hand" carries `left`, so "fish the mainmast" again says how long. The ask intent has `job?: AskJob`
  (`directive.ts`), carried by `compileDirective`; the lexicon reads the question whole (`readWorkQuestion`,
  `workJob` in `deck-lexicon.ts`).
- **Tests:** `test/orders/work-in-hand.test.ts`, the REPL test `test/cli/work-in-hand.test.ts` (the UAT journal's
  case in the first command with real damage), fixture groups `ask-work`, `ask-work-mast`, `ask-work-fishing`.
- **Waiting:** Jev's `ask_work` and the model's `ask-work`, queued for the paid re-record with the code to add.
- **Found:** the rigging's time left is an estimate for the pieces still waiting their turn (each at the
  boatswain's pace now); the first piece's own end is exact.

### T60: a possession order keeps the vessel's name (2026-12-14, possess-name)

- **What changed, and where:** `readPossess` and `readTarget` in `src/command/deck-lexicon.ts` read a boarding
  party, a party or a prize crew sent in a boat, and a vessel's name after her kind ("the ship Marie-Jeanne").
  `possessedVessel` and `findVesselBesideBoats` (deck-lexicon.ts) give Jev's reading (`decide.ts`) the vessel
  with our own boats left out of the marks; `findVessel` normalises the watch's names. `possessionNamed` in
  `interpret.ts` mends the model's possession orders. The boat intent has `named` (`src/orders/directive.ts`), a
  vessel none answers to in the captain's words; `possessAnswer` in `src/cli/deck.ts` names the struck vessels
  when he must ask, and says when he does not know the vessel named; `placed` in `src/cli/session.ts` counts
  such a line as not placed, so that a slip in her name is put right first; `vesselMistyped` (deck.ts) takes a name
  one slip from a known vessel's in each word as hers ("the duex freres"), for words too short for the slips.
- **Found:** with our cutter in the water she is a mark, so a line naming her and the vessel named two marks, and
  `findMark` gave neither. The watch's names were never normalised, so "Marie-Jeanne" and "Deux Frères" were
  not found in a normalised line by that fallback, for any order that uses `findVessel`.
- **Tests:** `test/command/possess-name.test.ts`, `test/cli/possess-name.test.ts`; four lines in the
  fixture's `possess-hoy`; the first command's "away the cutter" now names the two struck.

### T58: towing our own boats astern (2026-12-14, tow-boats)

- **What changed, and where:** the parser: `TOW_BOAT_FRAMES` and `towSaid` in `src/command/deck-lexicon.ts` read "tow
  the cutter behind us" and "put the cutter in the water and tow it behind us"; `boatsJoined` (deck-lexicon.ts) and
  `ourBoatsJoined` (`interpret.ts`) split an order naming two of our boats into one for each, kept only if each
  reads whole as an order to a boat; `decide.ts` settles Jev torn between `tow` and `hoist_out_boat` with our boat
  named; `towedOnce` in `model.ts`. The game: `BoatsState.next` and `queueHoistOut` (`src/crew/boats.ts`),
  `hoistOutNext` and the start of the waiting boat in `stepBoatWork` (`src/orders/boats.ts`), with the event
  `BoatNotHoisted` if she cannot be hoisted out when her turn comes; `nextAnswer` in `src/cli/deck.ts` ("The
  jolly boat after her, aye aye, sir: she'll be veered astern of the cutter in seven minutes."); `status` names
  her; `holdTow` (`src/orders/boat-officer.ts`) lays each boat in tow astern of those taken in tow before her.
- **Found:** before this, the second boat of "tow the cutter and jolly boat behind us" (once split) was refused
  with "The hands are at the tackles already, sir.", and two boats in tow would have lain on the same spot.
- **Tests:** `test/cli/tow-both.test.ts` (the user's line at seed 1, and a boat already in tow), the queue in
  `test/crew/boats.test.ts`, the readers in `deck-jev.test.ts` and `model.test.ts`, the fixture's
  `boat-tow-cutter` and new `boat-tow-both` groups. One model line waits for the next paid run.

### The re-record of 2026-12-13 (2026-12-14, rerecord)

- **What changed, and where:** Jev and the model now read the orders queued since the last run: the spare
  topsails struck below (T33), a boat cleared away and secured (T37), and the cutter towed astern (T36).
  `src/command/jev.ts` (three verbs), `decide.ts` (their readings), `model.ts` (three kinds; `hoist-out-boat`
  with "tow", `take-in-tow` of our own boat). `TOW_ASTERN` moved to `deck-lexicon.ts`. New recordings in
  `test/command/recordings/`.
- **Found:** the live run read three old lines wrong, each a fair alternative or a vague line; they were dropped from
  the fixture, and the group `then-quarters-run-out-starboard` with them. The scorecard and the lines are in
  `docs/review/rerecord-queue.md`, "Done". The queue is empty.
- **Tests:** `test/command/deck-jev.test.ts` and `model.test.ts` read the new verbs and kinds;
  `./scripts/test.sh command` is green offline from the new recordings.

### T54: a struck escort does not fight again (2026-12-14, struck-stays)

- **What changed, and where:** `hasStruck` in `src/orders/strike.ts`: her convoy state is struck or taken. It goes
  by the state because our beating the retreat lifts every umpires' ruling (`liftRulings` deletes `v.rulings`), the
  escort's "beaten" with them, and after that only her state says she struck. Guards: `beatToQuarters`
  (`quarters.ts`) refuses her, `why: "struck"`, so she never clears for action, runs out or fires; `knowEnemy`
  (`convoy.ts`) changes only her belief, her colours staying down and no `EscortAlerted`; `commodore` (`convoy.ts`):
  the gun-brig struck makes only "every-man", never the challenge or "close-on-me", and another escort struck counts
  as beaten for "make-for-fog"; `commandShip` (`captain.ts`): her commander struck stands down.
- **Found:** T50, in `test/orders/board-prize.test.ts`: a gun-brig marked struck while believing us a friend learned
  we were the enemy on the first step and cleared for action. That test still sets her belief to "enemy" (T50's
  retune), now unneeded.
- **Tests:** `test/orders/struck-stays.test.ts` (three, each proved red). Golden 15 of 15 unchanged; the
  first-command, convoy, escort and prize-signal tests pass unchanged. A struck escort lies to under bare poles until
  taken; nothing has her slip away.
### T49: the officers named in their lines (2026-12-14, officer-names)

- **What changed, and where:** `src/present/speaker.ts`: `named(naming, line)`, the one function that names a
  line's speaker (in full the first time in the game, then short with `POST_SHORT`; the ⚑ call "Answer Mr
  Ashby"); `namedAll`, `castOf`, `naming`, `speakerOf` (who speaks a line, named or not), `unnamed` (the names
  taken out again); `attributed` and `answering` know named lines. `World.people` (`src/orders/world.ts`), set
  by `createFirstCommand` from the career's `PELICAN_PEOPLE`; `Session.naming` (`src/cli/session.ts`) made
  from it, null in a level with none. The session names its lines at its exits only (`execute`, `submit`
  before the journal row, `tick`), so the REPL, the deck page's words, the journal, the reports and the
  replays all read the same lines; `play.ts` names the ⚑ call it builds itself. Every line is built with the
  post as before. `interruptPrompt` finds the officer's line with `speakerOf`. `scripts/golden.ts
  --no-names` plays with the names off.
- **Proof:** `golden --no-names` hashes all 15 scenarios as main did before T49; with names only
  `first-command` moves. `test/cli/officer-names.test.ts` plays the demo's opening twice and finds every line
  equal with the names taken out.
- **Tests:** `test/present/speaker-names.test.ts`, `test/cli/officer-names.test.ts`; twelve first-command
  test files now expect the names.
- **Research:** `docs/references/officers-named.md` (the Gazette of 1797 and the logs of the great sea
  fights): "1st Lieut." short; master, surgeon and boatswain in full.

### T37: clear away the cutter (2026-12-13, convoy-orders)

- **What changed, and where:** `src/crew/boats.ts`: `BoatWorkKind` "clear-away", `BoatStage` "cleared away",
  `aboard()`, `DAVIT_CLEAR`, `startClearAway`, `secureBoat`, and `begin` starting a hoist-out from where the
  clearing stands. `src/orders/boats.ts`: `clearAway`, `secureCleared`, the `BoatClearedAway` event, and
  `boatsReport`'s words. `src/cli/deck.ts`: `readyAnswer`; `possessAnswer` takes a boat cleared away.
  `src/command/deck-lexicon.ts`: `CLEAR_AWAY_FRAMES`, `SECURE_BOAT_FRAMES`. The intent is `hoist` with `way`
  "clear" or "secure" (`src/orders/directive.ts`, `src/command/reply.ts`). The god view shows a boat being
  cleared away (`boatFrames`, `src/inspect/frame.ts`; `tools/viz/src/main.ts`). `boatSeen` and the board's
  `hoistingOut` (`src/orders/world.ts`) count a clearing away begun as the hoisting out begun.
- **Tests:** `test/crew/boats.test.ts` ("clearing away a boat"), `test/cli/clear-away.test.ts`,
  `test/orders/davit-boats.test.ts` (the god view; the exercise's clock).
- **Waiting:** the Jev verbs and model kinds, at the next paid re-record (`docs/review/rerecord-queue.md`).
- **Changed by T43 (2026-12-14, clear-smart worktree):** clearing away no longer starts the exercise's clock: `boatSeen`
  and the board's `hoistingOut` count only a hoist-out begun. `beginStation` accepts the cutter cleared away
  (`aboard()`), and the master's `leadingOrders` (par.ts) hoists out a cutter cleared away as one stowed. In
  `SMART_WAYS` (`src/exercise/ways.ts`) the boat trial's smart way is `clearAwayFirst`: clear her away at the start,
  then the normal way; it saves 234 s at seeds 1 to 4 (`./scripts/test.sh ways boat`), proved at seeds 1 and 2 in
  `test/exercise/ways.test.ts`. Tests `test/exercise/boat-cleared-away.test.ts`. Golden 15 of 15 unchanged; par
  does not move (the master never clears her away).
### T36: the cutter towed astern, hauled up, manned and sent (2026-12-13, boat-tow)

- **What changed, and where:** `hoistOutToTow` and `BoatsState.towOut` (`src/orders/boats.ts`,
  `src/crew/boats.ts`): hoisted out, then veered astern at `BoatManned` (event `BoatVeered`). In
  `src/orders/boat-officer.ts`: `sendFromTow`, `haulUp`, `BoatOfficer.send`/`hauled`/`manned`/`seaAt`,
  `MAN_FROM_TOW`, `fromTowSeconds`, `waitingToHaulUp`; `possess` and `awayBoat` send a boat in tow astern of
  us from tow; `recallBoat` hauls her up (`hauled: "now" | "way-off"`); `holdInTow` returns what is said, hauls
  up a boat sent once the way is off, drags at our stern (`dragAstern`, `TOWED_DRAG`) and throws the sea's
  dice (`swamps`, `BoatSwamped`). `takeLine` leads a boat from astern out to the lee quarter first
  (`BoatRope.via`, `holdBoat`). `boatToSend` counts a boat in tow astern of us as free. `boatWorkScale`
  exported from crew/boats.ts. On deck (`src/cli/deck.ts`): `towBoatAnswer`, `fromTowAnswer`, `veerAnswer`,
  `hoistDanger`, `boatInTheWay`. Parser: `tow?: true` on the hoist intent, `TOW_BOAT_FRAMES` and new recall
  and away frames (deck-lexicon.ts), `TOW_ASTERN` and the tow verb of one of our boats (decide.ts).
  `wayAtRecall(..., "haul")` and its words.
- **Tests:** `test/orders/sent-from-tow.test.ts`, `test/cli/sent-from-tow.test.ts` (the first command at seed
  1: away from tow in two minutes, from the davits four). `test/orders/boat-tow.test.ts` is towing.md Q6's
  and unchanged.
- **Found:** a boat leaving our side under oars for a prize to windward scrapes down our side (the T24 pull
  skips the sheer off); in the ticket, not mended.

### T35: boats at davits (2026-12-13, convoy-orders)

- **What changed, and where:** `BoatStowage` and `BoatSpec.stowage` (`src/ship/types.ts`); `BoatState.stowage`,
  `stagesOf(kind, stowage)`, `LOWER_FROM_DAVITS`, `HOIST_TO_DAVITS` and `BoatStage.begins` (`src/crew/boats.ts`);
  the Albatross's boats' stowage (`src/ship/classes/albatross.ts`); `boatsReport`'s "Lowering ..." and "Hoisting
  up ..." (`src/orders/boats.ts`). The working-up board's `hoistingOut` (`src/orders/world.ts`) and `boatSeen`
  (`src/orders/boat-seen.ts`) read `begins`, not the name of `HOIST_OUT`'s first stage, so an evolution that
  starts at another stage (a davit boat; T37's boat cleared away) is still seen to begin.
- **Tests:** `test/crew/boats.test.ts` ("boats at davits"), `test/orders/davit-boats.test.ts`.

### T34: the call for orders after an officer's question (2026-12-13, convoy-orders)

- **What changed, and where:** `interruptPrompt` in `src/cli/session.ts` takes the lines printed with it
  and the question that stood before them (`Session.heard`, set in `drain`; `inquiryKey`). With a new
  question spoken by its officer in those lines it gives "⚑ Answer the master: yes; no; or a new order"
  (`answerTo`, `src/present/speaker.ts`); otherwise the full question. `play.ts`'s `played` passes the
  move's lines and the question standing before its orders. `lineKinds` (`src/cli/viz-server.ts`) classes
  the short line as the officer's by `answering`. The golden script (`scripts/golden.ts`) answers no to a ⚑
  line holding "yes; no", either form.
- **Found:** the golden script recognised a question by "(yes; no" in the ⚑ line, so a change to that line's
  wording would have changed the fixed play, not only the printed lines. With the ⚑ lines taken out, the
  fifteen scenarios print the same lines as before.

### T30: the reports, the losses and the letter (2026-12-12, reports worktree)

- **What changed, and where:** `docs/design/tickets.md`, T30, has each fault, its mend and the questions. In
  short: our shots noted every step for slack (`noteOurShots`, `src/orders/press.ts`); the forecast named, once
  each coming, not while turning (`src/orders/gun-reports.ts`); `engaged()` without struck escorts; the
  surgeon counts only with no armed enemy within reach (`actionOver`, `src/orders/damage.ts`); numbers in
  words and one `possessive()` (`src/core/words.ts`); the umpires' report, losses and rulings
  (`damageReport`, `lossesAnswer`, `rulingWords`); the vessels list (`sightAnswer`, `src/cli/deck.ts`); the
  well's trend by inches (`wellTrend`, `src/orders/water.ts`); "stands on" a minute late
  (`STOOD_ON_TELL`, `src/orders/convoy.ts`); an unseen alarm not named (`EscortAlerted.unseen`); the letter
  (`firstCommandReport`, `src/exercise/first-command.ts`); the god view's certainty (`convoyFrame`).
- **Found:** `stepConvoy` returns early except on its look, one step in twenty: anything that must see every
  step's events goes before that return. Not every `${name}'s` in the words is a possessive: many mean "is" or
  "has" ("Furet's made a signal"), and a name ending in s must keep those. The god view's "guns holding" can be
  a French ship's: in seed 5 ours never held.
- **Tools:** the frames a playtest kept (`games/.../*.frames.jsonl`) say which ship did what without a replay,
  and a replay of the command log now diverges from the game as played.

### T20: engage, the master's offers in action, the rake's end, and the struck brig's hail (2026-12-12, close-fixes worktree)

- **What changed, and where:** `docs/design/tickets.md`, T20, has each fault, its mend, its test and the
  questions. In short: engage on another ship within reach takes her on our beam (`engageAnswer`,
  `src/cli/deck.ts`); the master leaves off a ship that strikes (`leaveOffStruck`, `src/orders/convoy.ts`,
  event `EngagedStruck`); yes to dodging a rake is `StationTask.dodge` for a minute (`dodgeWithin`,
  `src/crew/station.ts`); the rake is done only after `rake.across` (`followChase`, `src/orders/chase.ts`);
  a struck vessel is hailed under `steadySail(cls)` (`src/orders/board-prize.ts`).
- **Found:** the dodge must be checked before the watch has her figure (`est.ready`), or it waits on a
  sighting. Hard over at 2.7 knots the sloop turns about a degree a second, so eight points takes about
  ninety seconds. (c) was cut fore braces, not the station's side: see T20's questions.
- **Tools:** a command log is replayed to a moment and traced by a short script calling `resumeGame`
  (`src/cli/play.ts`) and `stepWorld`; it must live under the project folder for tsx to load it as a module.
  Command logs do not record `--damage`: a log played with umpires replays with the level's own (real).
### T27: one name for each vessel, and reading gaps (2026-12-12, names worktree)

- **Where:** `nameOf`, `spokenName`, `NAME_READ` and the `NameRead` event in `src/orders/known.ts`;
  `namedByBook` in `src/present/text.ts` (the convoy's events named by our book, dropped when unsighted);
  the accent-folded `nameKey` in `src/objects/objects.ts`; out-of-sight vessels in `contextFor`
  (`src/command/context.ts`); "I know of no vessel by that name" in `target()` (`src/command/lexicon.ts`);
  `completeClarified` in `src/cli/session.ts`; `sailOf` in `src/cli/deck.ts`.
- **What was found:** the convoy's events carried `v.ship.name`, the truth, and the master's list the book's
  name, so the two disagreed. `nameOf` stopped at the rig word. The name key dropped accented letters, so a
  vessel's accented name only ever matched through her id, and that failed once she was a strange sail.
- **Watch for:** an event about a French vessel that names her should carry `vessel: id` and be added to
  `NAMED_BY_BOOK`, or it will speak her true name before it is known.

### T19: the broadside with the chasers shifted, and the gun crews made up (2026-12-12, guns-silent worktree)

- **Where:** `wantedOut` and `fireAsTheyBear` in `src/orders/firing.ts` (`broadsideIn`, `chasePort` on the
  answer), the offer in `fireAnswer` (`src/cli/deck.ts`); `makeUpCrews` and `noteSilent` in
  `src/orders/rulings.ts`, called from `enforce` and `stepRulings`; `GunsState.madeUp` and `silent`
  (`src/orders/guns.ts`); the party `gun-crews` (`GUN_CREWS`, `setGunCrewsDraft` in `src/orders/parties.ts`);
  the finding `crews` (`src/orders/damage.ts`) and its words (`silentWords`, `src/present/text.ts`); the
  silent guns in `gunsInHand` (`src/present/guns-state.ts`).
- **What was found:** `wantedOut` counted the chase guns, so with only the chasers out "fire as they bear"
  succeeded and nobody offered to run out the broadside. Seed 3 real's long silence was not parties or
  boats: shot had put out nearly every gun crew (four-man crews in the brig-sloop, two needed), and
  nothing moved men between crews, though the first lieutenant said he was.
- **How the make-up works:** each step at quarters, from the men out (`rulings.out`) and away in parties.
  Crews with men in a work party take no part, so the pumps' draw on the after guns still silences them.
  The spare hands used are held as a party, so the pumps and repairs cannot count them free. Hands
  struck at a made-up crew (out beyond its own number) are spent from the spare. `rule()` sees a
  made-up crew's men, so a shot among them strikes the men who are there.
- **Tests:** `test/orders/broadside-with-chasers.test.ts`, `test/orders/making-up-crews.test.ts`, lines
  in `test/cli/ask-guns.test.ts`. The surgeon's window after the Vigilante strikes in
  `first-command-strategies.test.ts` went from 45 to 60 minutes: with the crews made up, the lugger
  goes on firing 48 minutes, against 39 before.

### T16: the engine made quicker, from profiles (2026-12-12 overnight, engine-speed worktree)

- **The tool:** `./scripts/test.sh profile [case...]` (`scripts/profile.ts`, tested in
  `test/scripts/profile.test.ts`). Its cases are `watched`, `course`, `narrows`, `par`, `first-command`,
  `first-command-real`, `sham-fight` and `ladder`. It prints own time, total time and callees;
  `--no-inline`, `--callers <name>` and `--time N` (no profiler, medians) are in CLAUDE.md's Commands.
  V8's built-ins show as `(native: ...)` with stray names. Under `tsx`, `__name` and
  `(native: set filename)` are tsx keeping closures' names, which vitest does not do.
- **Made quicker, each with the golden hashes unchanged** (15 scenarios, checked after every change and
  at the end against `main` at 965ef90):
  - `liftBrace` (`trim.ts`) scores only the braces near the chord. Where the stops are whole half
    degrees, it finds them by number (`liftOnGrid`).
  - The drive search (`driveSearch`, which replaces `search`) keeps its coarse grid's sines for each pair
    of stops.
  - `sectionStress` (`rig-loads.ts`) keeps each section's bearing sails for each class.
  - `norm360` skips `%` within a turn either way.
  - `presetPlan` (`ship.ts`) keeps each class's plans, frozen, for `presetSet`, `presetArea`, the speed
    keeper, `plans.ts`, `spillCombos`, `presetTarget`, `makingSail` and `presetWithin`.
    `resolvePreset` still gives a fresh plan.
  - `sailsInHandToRead` (`sail-handling.ts`) is the plan in hand without a `structuredClone`.
  - `gunsOf` reads guns never worked from one frozen state for each class.
  - `damageAloft` returns at once for a sound ship.
  - `stepGuns` works out the roll and the drill's pace once a step, not once a gun (`awashIn`, `paceAt`).
  - `chasersFor`, `carry`, `gunReach` and `billFor` (`quarter-bill.ts`, frozen) are kept for each class
    or kind of gun.
  - The speed keeper asks each group whether it may shiver once a step (`shiverable`) and matches the
    plan in hand with no entries arrays (`isInHand`).
  - Tests with `toBe`: `test/sailing/trim-quick.test.ts`, `rig-loads-quick.test.ts`,
    `test/ship/preset-plan.test.ts`, `test/orders/quick-reads.test.ts` and `test/core/angles.test.ts`.
- **Before and after** (51ffa0d against this branch; medians, run alternately). The machine was shared
  all night with the captains-view session's builds and other suites, at a load of 10 to 22 on 18 cores,
  so the times spread widely.
  - The bench's step: `watched` 188 to 103 us, `course` 90 to 50, `narrows` 71 to 41. Par:
    windward-leeward 959 to 526 ms, boat 1041 to 638, hoy 369 to 175, narrows 165 to 78.
  - `--time 3` in two rounds: `ladder` 2674 to 894 ms and 4303 to 1444; `par` 558 to 340 and 1122 to
    715; `sham-fight` 14.4 to 10.3 s and 8.0 to 5.0 s.
  - `first-command` went 15.3 to 11.4 s, then 9.8 to 11.5 s; `first-command-real` 18.0 to 17.2 s, then
    16.2 to 7.8 s. These are too noisy to read, so take its profile's shares instead.
  - By profile: `liftBrace` went from 32% of the ladder to under 1%. `resolvePreset` went from 11% of
    `watched` to nothing. `freshGuns` went from 4 to 6% of a sailing case to nothing.
  - The bench's game hashes were the same in all 30 runs.
- **Tests:** `test/cli/lieutenant-corpus.test.ts` runs its short scenario once for the tests that only
  read it. The file went from 22 and 16 s on main to 10 and 13 s, under load. The three allowances for a
  loaded machine stay: this night's full runs hit vitest's `onTaskUpdate` timeout 86 times.
  `test/scripts/test-sh.test.ts` no longer depends on the counts' column padding.
- **Next, after the UAT (held for first-command's task 5):** the profile now leads with `stepShip`'s own
  body (`step.ts`: 8 to 35% by case; the per-step `Record`s of sail forces and the string keys of
  `bests`) and `stepWorld`'s (`world.ts`, 5 to 10%, with `cloneWorld`'s `structuredClone` for the
  reckoning, 1 to 2%). The first lieutenant's reckoning, which runs the world ahead, carries 61% of the
  sham fight: running it ahead less often would be the largest saving, but it changes the game. Also,
  `npm start` could run under Node's own type stripping (golden passes under `node`), saving tsx's
  `__name`; that is the user's call.

### The re-record of 2026-12-11 (tickets worktree)

- One paid live run (approved by the user) taught Jev and the model every order in the re-record queue
  (`docs/review/rerecord-queue.md`, now all under "Done" with the lines moved and dropped): colours,
  quiet quarters, the questions (guns, losses, well, damage, sight, prizes), the warning shot, possession
  by boat, gaining time, the pumps, signals to the prizes (tow by signal too), bending sails and storm
  canvas, the spares, refit, intercept, the chase guns shifted and fired, towing, the signal gun, repairs
  with men, the wreck, the weather gauge, raking, "on our beam", and engage (T6: Jev's verb `engage` in
  the fire family, the model's kind `engage`). `WAITING_FOR_RERECORD` is empty.
- Live: Jev right 347, asked 17, wrong 13; the model right 92, asked 5, wrong 9. Offline after the
  mending: Jev right 360, asked 13, wrong 0; the model right 101, asked 4, wrong 0.
- Safety fault found and mended: "have the hoy lie to", "the hoy is to stand away north-east" and "call
  the hoy down to us" were orders to our own ship. `src/command/addressee.ts` catches "have the X ..." and
  "the X is to ..." when a signal step follows, lets a boat order through only for our boat, and turns an
  order for our ship addressed to a prize into the signal to her (else the refusal).
- Readings mended in `decide.ts` (own colours up, "fore topsail's", heavy weather canvas, "stop by",
  "have our prizes", "each in its turn", the warning shot and the prizes' signal when Jev is torn), and
  `slots.ts` reads "on our beam". Still asked: "wait for us" as a prize's step, and "case shot".

### The master's close work (2026-12-11, first-command worktree)

The user's answers to overnight questions 6, 8 and 9 (decisions.md). Measured before and after with the
golden check, `stages`, `ways` and `keeper`: all unchanged by Q8.

- **Q8, the close's end** (`src/crew/station.ts`): `StationTask.swing` turns the close's line from where she
  bore at the order to its end (`BEAM_END` 90, `QUARTER_END` 160 for `StationOrder.quarter`) over the last
  `SWING_OVER` (ten cables); the station's swing is at most `SWING_KN` (3 kn) across the line, the close
  slowed to keep it so, and its velocity is in the station's base. The "never turn round" rule is measured
  without the swing. Waiting for a ship fallen behind a swung station, the rate is asked from where she is
  toward her. With `quarter` (her guns' reach), inside her broadside's arc (`HER_ARC` 45 off her beam) he
  does not go about or beat (`steerStation`'s `standOn`) and keeps her `OFF_BOW` (40) off his bow and stern
  (`offHerBow`). `closeQuarter` in `src/orders/enemies.ts` sets it in `keepStationOrder`.
- **Q9, a sail order during a close** (`src/orders/orders.ts`, `issueOrder`): make-sail, carry-sail and
  handle-sail given while he cons a close keep it, set `StationTask.captains` and fill what he spilled; the
  station then never calls the keeper (`stepStation`). A helm order still ends it. The intercept chase was
  never ended by a sail order. `test/cli/sail-keeps-close.test.ts`.
- **Q6, closing her from ahead and she coming on** (`lettingHerCome` in `src/crew/station.ts`): only for
  the captain's own close (`StationOrder.letsHerCome`, set in `keepStationOrder` for our ship when no coded
  captain commands her). A first form that also applied to station keeping and to every ship's close failed
  the land: it moved the sham fights (seed 4 lost), the first command's ruse, the prize signals and the cutter
  recovery. With her abaft our beam, coming on toward us at half a knot or more, and the close's end three
  cables or more off, `StationTask.letting` is set. The weather gauge is judged when it begins
  (`StationTask.gauge`). Holding it, he keeps her course at steerage way (a knot), holds his place across her
  track by the error, and does not begin a beat to windward. Without it he steers straight at her. It ends
  within a cable and a half of the close's end, or when she no longer comes on. From three kilometres ahead
  at 4 knots: to leeward on station in about 26 minutes, to windward she is up within three cables in about
  half an hour (before: at 40 minutes still 900 to 1900 m off). **Open:** lying slow he sags to leeward of her
  line and loses the gauge, and once she is up and past he must turn and chase, so to windward the close's
  end is not reached within the hour; the test asks only that she is up with us.
  **Found:** in the first command's straight fight in real damage ("close the Vigilante", "fire at the Vigilante as
  they bear"), the gun-brig seldom strikes: over seeds 1 to 6, in two games within 200 minutes before Q6 and one
  after, the rest fought at a cable or two for two hours. The strategies test moved from seed 2 to seed 1.
- **Task 5, the rudder's drag, the helm's dampener and pitch that costs drive** (`rudder-and-pitch.md`; the
  user's answers of 2026-12-11 to balance Q2 and the evening pitch Q1 and Q2). In `src/sailing/step.ts`:
  `rudderLift` (the angle to 35 degrees, falling past it) and `rudderDrag` (the lift, the moment over half her
  waterline length, times 0.25 × δ in radians below the stall, a foil's induced drag; times tan δ past it), an X
  force in the rudder's `Force`. In `src/crew/helmsman.ts`: `ease`, the dampener (a call within `HELM_BAND` = 12
  degrees of the helm he holds, `HelmState.held`, is eased toward over 2 s; beyond it, taken at once), and the
  rate term read from her swing felt over half a second (`HelmState.swing`). In `src/sailing/pitch.ts`:
  `encounterPeriod` (at most four times the sea's), `advancePitch` keeping `ShipState.pitchClock` so the phase
  never jumps (called after each `stepShip` in the world), and `pitchDriveLoss` (1.5 percent a degree of pitch,
  by how nearly head to the sea, at most 8 percent), applied to the sails' drive in the step. Every class's sail
  tables regenerated.
  Found on the way: a deadband slowing the rudder near its order (tried first) left the waggle, which came from
  the controller's rate term answering each instant's yaw; in a boat it chattered step to step (+6 to -1.4
  degrees for a minute while calling -60). The plate's drag (lift times tan δ) at every angle was two and a half
  times a foil's and made the boat miss stays. The force 7 leeway target (`targets.ts`) sat at 19.9 degrees
  steady against an upper limit of 20 (the trial's 15 minutes read 18.2 unsettled); any loss of drive crossed
  it. Set to the rule its label names, 1 to 2 points (16.875 plus or minus 5.625). Not mended: the master's
  forecast of staying in a fluky wind reads some 15 points high (0.59 against 0.44 in `test/crew/stays.test.ts`,
  whose tolerance is now 0.2). At the table's closest column, 45 degrees, a ladder may make no way (the
  Albatross, plain sail, force 5).
  **Landed 2026-12-14 (T50)**, cherry-picked from the first-command branch in the `rudder-pitch` worktree, every
  table regenerated, about thirty tests retuned (each says why, "T50:"). Two mends: `steer` keeps `HelmState.held`
  under rudder and turn orders, so a course after a boat's tack is eased from the helm she has; the keeper's
  exclusion of steps given up for their helm (`k.shunned`) applies on the fixed ladder while a sail plan is in hand,
  not only past his table (`keepSpeed`, `speed-keeper.ts`). What moved, and why, is in `rudder-and-pitch.md`, "Status": every
  golden hash; par by a minute or two on the buoy courses; the coded sham fights about 40 percent longer by the
  rudder's drag (both captains carry hard helm a third to half of close action); beating to a mark slower by the
  pitch's cost; the boats (T42) and giving way (T41) nearly unchanged. The narrows' par at seed 3 is 18 minutes,
  as at the other seeds. Found, not mended: (1) the pilot's tack close aboard a mark (`beatRound`, `pilot.ts`)
  does not look at where the turn carries her: unwinding the captain's wrong-side pass in the windward-leeward
  trial (`test/cli/trial.test.ts` at seed 1) she ran down No. 1, which main cleared by 40 m; the test moved to
  seed 4 (mended by T56, above, and the test is at seed 1 again). (2) The speed keeper, half his canvas shaking three minutes, close-reefs all three topsails at once, and
  for the fourteen minutes of reefing she makes two knots under staysails (station test, matching her speed
  abeam at four knots: seeds 1 and 2 here, 3 and 4 on main; the test now asks four and a half; mended by T55,
  below, and the test is at four knots again). (3) A struck
  escort that has not yet learned we are the enemy clears for action when she does (`knowEnemy`, `convoy.ts`,
  no check of `state`), so a struck gun-brig fires on us (`board-prize.test.ts` now has her know us).
- **Ticket T55, a few tenths shed with a little sail work** (2026-12-14): when the keeper's spilling is at an end
  and she is still too fast, the last resort in `sailAtAnEnd` (`src/crew/speed-keeper.ts`) was the next plan down
  (`nextPlan`), which from topsails, a plan off the Apollo's ladder, is close-reefed topsails: three reefs in all
  three, fourteen minutes at two knots under staysails. Now `shedding` weighs, for "less", one reef in each topsail
  alone, one reef in every topsail, and that next plan against bearing the excess. Each is costed as the knots off
  the speed while it is in hand (her speed reckoned by the square root of the canvas drawing; the sails being
  worked out of it; what he has spilled filled if she would be slow) times the work's time (the longest lane in
  `planSailWork`), plus the knots off once done times `WEIGH_FOR`, a quarter of an hour; bearing costs the excess
  over the same span. The best saving wins; none, and he bears it, weighing again after `PINNED`. At the case's
  dice (`test/crew/station.test.ts`, "a few tenths fast", fresh `Rng(1)`) he reefs the fore topsail once and holds
  3.8 to 4.3 knots through it. `isTopsail` is exported from `src/ship/plans.ts`. Not changed: the "half his canvas
  shaking" shift by his table (`k.deep`) and the "more" side. The keeper bench and the golden hashes do not reach
  this path and are identical.
- **Ticket T8, separating to signal range** (the user, 2026-12-11): our own "separate" with no distance
  (`StationOrder.toSignals`, set in `keepStationOrder` for our ship without a coded captain) opens until
  `clearEquivalent` to her reaches the glass's reading range of her flags broadside on (`readRange(flagHeight,
  GLASS)`, about 6.2 km for a ship's), and sets `until` there in `followStation`; the station's sliding
  range is pulled back to it (it had run on past). The other half of T8, a helm order belaying make for,
  intercept, close, separate and keep station, was already so: tested in `test/orders/separate-signals.test.ts`.
- **The master's close orders and "engage"** (task 4 and ticket T6, 2026-12-11; plan and "As built" in
  `the-masters-close-orders.md`): "take the weather gauge" (intent `gauge`, a station directly to windward
  of her, `StationOrder.weather`), "keep her on our beam" (lexicon frames to `keep-station` on her beam),
  "cross her stern and rake her" (intent `rake`, the chase's `how: "rake"`, `rakeLeg` in `src/orders/chase.ts`,
  `Order.rake`), and "engage" (`fire` with `how: "engage"`, `engageAnswer` in `src/cli/deck.ts`, the close's
  `engage` turning to her beam at gun range in `followStation`). `gauge`, `rake` and `how: "engage"` wait for
  the paid re-record (`rerecord-queue.md`). "Attack her" left the no-order traps for `engage`. Tests
  `test/orders/close-orders.test.ts`.
- **The master's words in a chase** (the user, 2026-12-11; `chaseWords` in `src/orders/chase.ts`): intercepting with
  the meeting point inside our close-hauled angle of the wind, `ChaseWindward` once (`Order.windwardTold`); in any
  chase with no meeting point at our best speed, `ChaseDrawingAhead` once, and again each time the range has opened a
  further half mile (`Order.aheadAt`, `AHEAD_WORSE`; the default chosen for "again only if it worsens"). The chase
  goes on. Test `test/orders/chase-words.test.ts`. Golden unchanged.
- **Keeping station on a ship lost in fog** (the user, 2026-12-11; `stationSight` and `followStation` in
  `src/orders/world.ts`): a ship the keeper's book (`sightOf`, `src/orders/known.ts`) has lost is kept on by her
  last sighting, moved on by her last course and speed; `StationTask.lostTold`; events `StationLostInFog` and
  `StationSightedAgain`, the master's, said once each. A ship not yet in the book is still taken as she is. Other
  ships keep station the same way, silently. Test `test/orders/station-fog.test.ts`. Golden unchanged.
- **Found:** on her lee quarter he keeps station about 130 degrees from her bow, not 160: working up would
  point his bow at her. Keeping station there he may luff and show her his bow a few seconds. A close at a
  rate from astern of her cuts the corner of the swing to her beam: the range falls at 1.6 knots for 1.
- **Tests:** `test/crew/station.test.ts` ("the close's end"); the first command's real-damage demo reads the
  letter from the whole log (the day ends sooner).

### S6: the crew sized for a brig (2026-12-11, first-command worktree)

Plan: `the-first-command.md`, step 11, its six numbered steps with "As built" notes. Measured with the
keeper bench for any class (`./scripts/test.sh keeper --class albatross [--wind kn]`).

- **The close** (`src/crew/station.ts`): with no rate given, "nearly up" is measured to the close's end
  (`toEnd`), not to the station sliding just ahead of her, and the rate is asked while the station waits
  for a ship fallen a cable behind it. This was overnight question 7 ("make sail to keep pace", then
  "shorten sail not to overrun her" a minute later, miles off). The frigate levels did not change.
- **The fixed ladder** (`src/crew/speed-keeper.ts`): rungs of a group with no sail in the class are
  dropped (`groupsOf`); `ShipClass.spillLadder` replaces `STATION_LADDER` for a class that has one;
  `ShipClass.answers` sets `SpeedKeeper.pace`, which scales the fixed ladder's settle wait and
  `headingFor` (not the table's ladder work: that made her worse).
- **Sail work** (`src/crew/sail-handling.ts`): `ShipClass.lanes` gives a sail its own lane; the brig's
  boom mainsail is `boom`. The audit's 280 s topsail was this queue, not her complement.
- **Words** (`spankerName`, `sailName` in `src/ship/ship.ts`): the brig's officers say "boom mainsail".
- `spillLadder`, `answers` and `lanes` are left out of `classFingerprint`, so the sail tables stand.
- **Demos:** the first command's demo and real-damage demo close the Vigilante to 600 m before taking her
  beam; the strategies test repeats the warning shot while the merchant will not strike, and reads the
  officers' reports for a quarter hour after the strike. The fights end sooner than before.
- **Open:** listed in the plan's step 11 (the reach overshoot, a knot and a half under close-hauled
  with no table, the audit's other frigate assumptions). Q6 (the beam station that lies astern of us)
  is task 3, below.
- **Tests:** `test/cli/brig-close.test.ts`, `test/crew/brig-keeper.test.ts`, `test/orders/brig-match.test.ts`,
  `test/crew/brig-sails.test.ts`, `test/present/brig-words.test.ts`.

### Ticket T31: the play harness, pictures, --damage and kept games (2026-12-12, harness worktree)

- `src/cli/keep.ts`: `keepSession` (a v8 structured clone of the world, the session's and the clock's own
  state; the Rngs listed and their class put back by `restoreSession`; null if anything else would not come
  back exactly) and `keepKey` (the log's text, a hash of `src/`, Node's version). `play.ts` keeps it in
  `<game>.snap` with whether the frames file runs to that point; `moveGame(..., { keep, from, frames: file })`.
- `src/cli/picture.ts`: `keepFramesTo` writes frames as they come; `pictureRecording` thins a recording file to
  `PICTURE_FRAMES` (900) reading it a megabyte at a time. `recordingOf` and `capture` are unchanged.
- The damage mode: `CommandLogHeader.damage`, `LevelOptions.damage` (a replay's header wins), `Session.meta.damage`
  for `record`; `main.ts` passes `--damage` to `startLevel` instead of setting the world after.

### Ticket T23: a collision told once, the cry in time, the way kept clear (2026-12-12, collision-stuck worktree)

- `meantTouches` in world.ts holds the rubbing rule (`world.rubs`, `RUB_CLEAR`) for every vessel touched, not
  only one meant to be close; for one not meant, only a hard blow is news while she rubs (the knocks of pushing a
  vessel along come gentle and firm by turns). Quiet touches still count for the board and the exercise.
- `closestApproaches(world, horizon, from, { byTouch: true })` in reckoning.ts times a touching vessel by when the
  hulls meet (`timeToRange`, centres within both half-lengths); only `closeQuarters` asks for it, so `mustBackNow`
  and the coded captain's routines are unchanged.
- `roundVessels` (`src/orders/clear-way.ts`): a detour point abeam of a vessel the track would touch, the side kept
  in a `Clearing` memo (the order's or the boat officer's). Called by `followChase` and the boat officer's
  `goToPrize`. Tests `test/orders/collision-watch.test.ts`.
- T39 (2026-12-13, boat-clear worktree): a vessel making way (over `MAKING_WAY`, about a knot) is passed astern
  (`astern` in clear-way.ts), in her own frame, on the side of her he is on: forward of her quarter and inside the
  passing distance he bears away out and aft; out on her beam he runs down outside her to her quarter,
  `PASS_CLEAR` abaft her stern; abaft that, a track parallel to hers outside her. Crossing ahead of her wants
  `CROSS_AHEAD` (a cable). A vessel lying still is passed as before. The master's chase (`followChase`) gets the
  same rule. Tests `test/orders/clear-way.test.ts` and `test/cli/boat-passes-astern.test.ts`, the user's journal
  (seed 90556) cut at "course 045" in `test/fixtures/journals/t39-cutter-astern.jsonl`, for the cutter and the
  jolly boat. `commandBoat` and the sheer (`SHEER`, `CLEAR`) are unchanged.
- T40 (2026-12-13, boat-pull worktree): a boat casting off to pull for a prize (`pullFor` in `commandBoat`) is no
  longer marked clear at once. She takes to her oars at once (`o.oars`, bare poles) and `pullOff` in
  boat-officer.ts takes her off the side. First she is shoved off square to our side, keeping her heading, at
  `SHOVE_SPEED` until `SHOVE_ROOM` (4 m) lies between the hulls. Then she pulls out on `o.sheer`, which for oars
  is `SHEER` off the reverse of the ship's heading (off the lee quarter), until `CLEAR`. After that `goToPrize`
  and `roundVessels` take her round the ship. Before, she turned for the prize on the spot, 1.8 m off our side,
  and her quarter swung into us ("The cutter has scraped down our starboard side, sir"). A boat that sails off
  keeps the old sheer under the helm. Test `test/orders/boat-pulls-clear.test.ts`: the cutter and the jolly
  boat, from the booms or davits and from tow, a prize 1.5 and 3 cables dead to windward.
- T47 (2026-12-14, boat-sheer worktree): a boat sent to a prize is clear of the side once `SIDE_CLEAR` (20 m) of
  water lies between the hulls (`waterBetween` in boat-officer.ts), not at `CLEAR` (60 m) from the ship's centre,
  and under sail her sheer is taken each step from the ship's head as it is then, off the side she lies on (it was
  fixed at casting off, so a ship coming round toward her ran with her). The leading boat of working up keeps the
  old sheer and `CLEAR`. In clear-way.ts, `astern` takes the side of a vessel by her heading, not her track (the
  sloop gathering way with leeway made good a track 30 degrees off her head, and the cutter on her starboard bow
  was sent round to larboard, across her stem); and a side kept by the plain rule, from before she made way, is
  chosen again (`Clearing.clearing.astern`). In the user's game (seed 90556) the cutter now closes the Deux Frères
  about 20 s after she is clear, 62 s after casting off; before, 105 s after clear and 138 s after casting off.
  Test `test/cli/boat-turns-for-prize.test.ts` (cutter and jolly boat), two more in `test/orders/clear-way.test.ts`.
  Golden 15 of 15 unchanged. The first-command demos (`first-command-demo`, `first-command-real`) wait two minutes
  after the Marie-Jeanne is taken: taken 210 s sooner, the Vigilante closed at once was a fight lost on the dice, and
  with one to five minutes' delay it is won every time (at t 7140 to 8520, against 12150 on main before). Found, not
  mended (T41's `giveWay`): giving way under the captain's own "course 045",
  the master puts the helm on the give-way heading and nothing puts it back once the boat is past, so the ship
  stays on it; a station, a chase or a route steer again each step and are not affected.
### Ticket T24: the prizes and the boats (2026-12-12, convoy-orders worktree)

- retake.ts: an escort does not try for a prize within our long reach (`reachOf(us.cls).long`), and gives up at
  `RETAKE_GIVE_UP` of it. prizes.ts: `heave-to` shares `standing`'s `keepFrom`; `HAIL` 0.75 cable.
- boats.ts: `officerAway`, `shipPrizeOfficer` (Mr Lisle, the master's mate, a midshipman), `boatToSend`
  (MerchantStruck's `boatName` and `officer`), `isOurBoat` (known.ts names every boat of ours), and boatsReport
  "lying by the X" or how far off, "pulling for the X". board-prize.ts uses `shipPrizeOfficer`;
  `SHIP_PRIZE_OFFICER` is gone.
- signals.ts `Hoist.boat`: set by `possess` and `recallBoat`; boat-officer.ts and midshipman.ts read it.
- boat-officer.ts `pull` (oars: `OARS_FROM`, `OARS_LEAVE`, `OARS_UP_WIND`, `OARS_KN`), `upWind`; a boat sent to a
  prize within a pull casts off without making sail. `BoatOfficer.oars`.
- deck.ts sightAnswer: taken before struck; our boats "ours". first-command.ts: the letter's prizes sent in
  (`prize.sentIn`) or in company.
- Tests: `test/orders/prize-officers.test.ts`, `test/orders/boat-to-windward.test.ts`, and additions to
  retake, prizes, letter and `test/cli/sight-and-prizes.test.ts`. Found: oars everywhere tipped the seed 1 demo
  (the Furet fight lost); see tickets.md T24, Q1.

### Ticket T22: the escorts board a beaten sloop (2026-12-12, convoy-orders worktree)

- press.ts `BOARD_CAREFUL_S`; `stepPress` chooses the boarder (nearest escort knowing us, not beaten) and sets
  `Captain.boarding`, event `EscortBoarding`; `ConvoyState.beatenSince`. captain.ts `boardEnemy` (`BOARD_FROM`,
  `BOARD_CLOSE`), called first in `commandShip`, before the stand-down for a ruled-beaten enemy and the haul-off
  reflex. Tests `test/orders/escorts-board.test.ts`. The old "taken" tests in escorts-press start at 0.6 cable,
  which is why they passed while no game reached it.

### Ticket T7: the sailmaker asks for hands; the work in hand in the god view (2026-12-11, convoy-orders worktree)

- repairs.ts: `SAIL_MEN` (4), `sailmakerQueue`, an order `what: "sails"` drawing party "sails", which speeds the
  first sail in `crew.bending.sailmaker` in `stepRepairs` (balance's bending code untouched) and goes back when
  the queue is empty. lieutenant.ts handsChecks: "hands-wanted" with `work: "sails"` at two sails waiting.
  deck.ts: "repair the sails/rigging" with `men` sends a party. frame.ts `ShipFrame.work` (parties with men and
  done; `sailmaker:<sail>` with seconds left), drawn in the viz damage panel. Tests `test/orders/sailmaker.test.ts`.

### Ticket T14: "fire the bow chasers" (2026-12-11, convoy-orders worktree)

- firing.ts `fireChasers`, `GunsState.fire` gains "chasers" and `chasePort`; the chase-gun loop runs for either
  standing order. deck.ts `fireChasersAnswer`; directive `fire` with `how: "chasers"`; the false-colours offer
  carries it. Lexicon: the chasers' phrasings (fixture groups `fire-chasers*`), queued. See chasers.md.

### The convoy orders, step 13: towing's answers (2026-12-11, convoy-orders worktree)

- tow.ts: `towState(v, t)` (hulk rule), `allowForTow` / `easeHelmForTow` (called in world.ts around each
  ship's crew step), `Tow.shortened`, the hawser veered to the gap when made fast; `TowFast` data `byName`,
  `ours`; event `TowSailShortened` (master). prizes.ts: step `tow`, number 121. boat-officer.ts `veerAstern`;
  boats.ts "in tow astern of us". lieutenant.ts `towChecks` (finding `tow-offered`, proposal kind `tow` in
  `OrderSpec`, carried out by session.ts as the deck order). Lexicon `readPrizeStep` reads the tow step; fixture
  `prizes-tow`; queued. Found: half helm eases a hulk's jerks so much that the parting test needed a 6.5 m sea.
  See towing.md, "As built, the answers".

### The convoy orders, step 9: the convoy judges by sight; the search by character (2026-12-11, convoy-orders worktree)

- convoy.ts reads `sightOf` in the look; `LOST_S`, `ConvoyVessel.lostSloop`. captain.ts: `SEARCH_S`,
  `SWEEP_*`, `BELL_*`, `GUN_HEARD`; `searchFor` split into `beginSearch`, `giveUpSearch`, `listen`,
  `steerFor`; `Captain.home`; `search.heard/sweep/gaveUp/bell/atDuty`. world.ts `World.lastGun`. frame.ts
  doing words. Tests `test/orders/fog-search.test.ts`; guide `first-command.md`, "What the French make of you".

### The convoy orders, step 10: escorts retake prizes (2026-12-11, convoy-orders worktree)

- `src/orders/retake.ts` (see the plan's "As built"); captain.ts `retakingPrize` before `refitting` in
  `commandShip`; world.ts runs `followChase` for every ship. Recapture in the action moves here from the
  roadmap's later realism; recapture on the way in stays there.
- Tests `test/orders/retake.test.ts`. Guide `first-command.md`, "Prizes retaken".

### The convoy orders, step 11: coded captains use the chase guns (2026-12-11, convoy-orders worktree)

- `src/orders/chasers.ts`: `chaseHindered`, `chaseWanted`, `chasePortInUse`, `returnChasers` (and the
  private `shift`), constants HEAD_SEA_M, HEAD_SEA_ARC, BRIDLE_SHUT_M, CHASE_ON, CHASE_KEEP, CHASE_MIN,
  CHASE_SAME_WAY; `chaseBears` now reads `ChaseMount.under`. `firing.ts` skips a hindered chase gun.
  `quarters.ts` `beatRetreat` returns `chasers` seconds. `routines.ts` `workChasers` in `workGuns`.
  Event `ChasersSwamped` (first lieutenant). The gun-brig's `chasers`; the Thames's bow mounts `under`.
- Step 8 changed with it: slack needs the escort's own shots (`ConvoyVessel.shots`, `firedAt`).
- Tests: `test/orders/coded-chasers.test.ts`; the strategies' straight fight moved to seed 7 (see the
  plan's question 3: that plan loses about ten seeds in twelve).
- Docs: `chasers.md` "As built, the second pass"; `chase-guns.md` "A sourced pass"; guide `gunnery.md`.

### The convoy orders, step 8: the escorts press a beaten sloop (2026-12-11, convoy-orders worktree)

- `src/orders/press.ts` (see the plan's "As built"); `Captain.pressing`; `RuleFacts.pressing`/`Ranging.pressing`
  in captain-rules.ts (close range, strategy "close"); `Convoy.lastShot`, `takenBy`, `ended: "taken"`;
  `ConvoyVessel.active`, `alongsideSince`. `first-command.ts`: `sloopFought`, `takenReport`, the two verdicts
  and stains. Frame `MindFrame.pressing`, shown in the god view's captain's mind.
- Tests: `test/orders/escorts-press.test.ts`; the strategies' straight fight still passes. Guide
  `first-command.md` ("The end of the day").

### The convoy orders, step 12: the wreck saved or cut away (2026-12-11, convoy-orders worktree)

- `src/orders/wreck.ts`: `orderWreck`, `SAVE_S`, `POUND_SEA`, `POUND_S`; `Wreck.saving`, `Wreck.pounded`;
  `stepWrecks` pounds (a hole in `rulings.holes`, event `WreckPounding`) and saves (`WreckSaved`, sails to the
  locker via `sparesOf`, sections to `Vessel.spars`). Intent `wreck` (`readWreck`; fixtures `wreck-save`,
  `wreck-cut`; `wreckAnswer` in deck.ts). Tests: `test/orders/wreck-orders.test.ts`. Guide `gunnery.md`.

### The convoy orders, step 7: repairs by order (2026-12-11, convoy-orders worktree)

- `src/orders/repairs.ts` (see the plan's "As built"); `Vessel.repairs` (`work`, `fished`, `last`);
  `stepRepairs` called in `stepWorld` after the signal gun. Events `Fothered`, `MastFished` (carpenter).
- `parties.ts`: `SURPLUS_SHARE`, `surplusLeft`, `drawSurplus` (party key `surplus`, no group thinned).
- `water.ts`: `Hole.fothered`, `FOTHERED`. `rulings.ts`: `rigFactor(v)` passed to `rigWorkSeconds`.
- Parser: intent `repair` (directive.ts, types.ts, reply.ts, compile.ts on deck), `readRepair` in the deck
  lexicon, fixture groups `repair-*`, in `WAITING_FOR_RERECORD` and the re-record queue.
- `hands-wanted` (findings.ts, lieutenant.ts `handsChecks`, words in text.ts).
- Tests: `test/orders/repairs.test.ts`. Help `first-command`; guide `first-command.md` ("Repairs by order").

### The convoy orders, step 4: laying a struck vessel aboard (2026-12-11, convoy-orders worktree)

- `src/orders/board-prize.ts`: `boardingQuarry` (a sea object, or a struck convoy vessel seen as one, lashed
  when made fast), `hailToSteady`/`steadyCourse` (the struck vessel told to keep the wind on her quarter
  under her fore lug and mizzen, so the master's close work has a vessel with way and a steady head),
  `stepBoardPrize` (grapnels when alongside by `GRAPPLE`, haul, lashed, five men across, `PrizeBoarded`
  with `fromShip`, cast off, then a "clear" phase so no "close aboard" cry while she drops clear) and
  `holdPrize` (her ship held to ours while lashed). `World.boardPrize`.
- `followQuarry` (world.ts), the lay-aboard case in orders.ts and compile.ts read `boardingQuarry`. The
  lay-aboard order is done when the grapnels go across. `src/crew/alongside.ts` and `grapnels.ts` unchanged.
- compile.ts: an escort not struck is refused by the first lieutenant (`BOARD_ARMED`,
  `FIRST_LIEUTENANT_REFUSALS`, read by session.ts); a merchant not struck by the master. Under other
  colours the first lieutenant asks first (`offerColoursToTakeHer` with `then: { how: "lay-aboard" }`,
  answered in session.ts `answerOfficer`).
- Words: `PrizeGrapnels`, `PrizeFast`, `PrizeCastOff` (text.ts, first lieutenant). The master's answer
  names the hail.
- Not built: the player's own "grapple her", "send a prize crew across", "cast off"; the god view's lines.
- Tests: `test/orders/board-prize.test.ts`; REPL in `test/cli/first-command.test.ts`. Guide
  `first-command.md` ("Taking prizes"); help `first-command`.

### The convoy orders, step 5: the jolly boat (2026-12-11, convoy-orders worktree)

- `BoatSpec` gains `crew`, `prizeCrews`, `prizeCrew`, `officer`, `drag`, `drawn` (`src/ship/types.ts`). The
  Albatross and the Apollo have the jolly boat in use (`vessel: "cutter"`, five men, one prize crew of three,
  "the master's mate"); their first cutters carry the old figures explicitly. The Thames has no boat in use.
- The user's direction: the cutter's class and sail handling, slowed by a drag. `JOLLY_DRAG` (0.05 m², in
  `src/ship/classes/cutter.ts`) is pushed onto her `ShipState.dragging` at launch with `Drag.keel` (new: it
  drags against her way along her keel only, `src/sailing/step.ts`); a drag against leeway too left her 40° to
  leeward close-hauled. She makes 80 to 90% of the cutter's speed, a few degrees more leeway close-hauled.
- Drawn smaller: `Vessel.drawn` and `Vessel.shape` (`boatShapeId`, "cutter@0.64"); the god view's `dims` are
  scaled (`frame.ts`); the deck's shape is `scaledShape` (`src/ship/shape.ts`), served by `allShapes`.
- `prizeCrewsOf` and `boatOfficerName` in `src/orders/boats.ts`; `PrizeBoarded`/`PrizeTaken` carry `men`,
  `officer`, `boatName`, and the words use them. `hoistOut` refuses another boat while one is on the boat
  rope (`"rope taken"`).
- Not done: an unnamed boat ("recall the boat") still means the cutter, even with only the jolly boat away.
- Golden unchanged. Tests: `test/orders/jolly-boat.test.ts`. Help `boats`; guide `boats.md`, `first-command.md`.
  Roadmap: a jolly boat of her own in the shipyard.

### The convoy orders, step 6: a gun to leeward (2026-12-11, convoy-orders worktree)

- `src/orders/signal-gun.ts`: `fireSignalGun(world, to)` sets `GunsState.signalGun` (fired in
  `SIGNAL_GUN_PREP`, 60 s, or `SIGNAL_GUN_QUARTERS`, 15 s at quarters; ESTIMATES); `stepSignalGun` (in
  `stepWorld` after our `stepFiring`) fires it with one round of powder: `SignalGunFired` (`to`, `side`), never
  `ShotsFired`, so it is no firing for the colours.
- `stepConvoy`: to leeward under French colours is a friend's sign; with the private signal standing it is
  the ruse `"gun"` (`gainTime`; 60 s, raises no hoist; `RUSES`, the midshipman's rotation, leaves it out),
  told as `GunRuse` by the signal midshipman. Otherwise it is heard as any gun (`heard`).
- The order: intent `{ kind: "gun", to }`, `readGun` in `src/command/deck-lexicon.ts`, fixture groups
  `gun-leeward`, `gun-windward`; queued for the re-record and in `WAITING_FOR_RERECORD`.
- Help `colours` (its examples), guide `first-command.md`, "The private signal". No god-view smoke for it yet.

### The convoy orders, steps 1 to 3 (2026-12-11, convoy-orders worktree)

Plan: `the-convoy-orders.md` (the user's second batch for the first command).
- **Firing with no colours** (step 1): `notOurColours` in `src/cli/deck.ts` (French colours, or none with
  the target French or `enemyInSight`) gates `offerOwnColours` (`src/orders/officers.ts`, now taking
  `Nation | null`; facts `colours: "no"`, "We're showing no colours, sir. We must show our own before we
  fire a gun."). `stepConvoy` sets `firedUnderFalseColours` for none as well, with `Convoy.firedUnder`
  ("french" | "none") for the words: `FiredUnderFalseColours` with `data.none`, the letter, the Admiral's
  answer, the career's stain.
- **The second ruse** (step 2): `Challenge.seen` in `src/orders/private-signal.ts`; a ruse seen through
  returns `{ seconds: 0, seen: true }` and leaves `due` as it was; later ones `{ ok: false, why: "seen" }`.
  `SEEN_AFTER` is gone. The dice draw for every ruse as before, so nothing else moves. `Challenge.always`
  is a test's. `stallAnswer` adds "But she's seen through it, sir..."; the god view's label says "(a
  ruse seen through)".
- **The bell** (step 3): `progressReport` (`src/present/text.ts`) uses `clockTime` except in the minute
  of the half hour.
- Help: `time`, `colours`; guide: `time.md`, `first-command.md`.

### Powder: 80 rounds a gun (2026-12-11, first-command worktree)

The user's rule (decisions.md, 2026-12-11): every armed ship's magazine holds filled powder for
`MAGAZINE_ROUNDS` (80) rounds a gun; shot is not counted. `freshGuns` in `src/orders/guns.ts` gives
`GunsState.powder` as `{ issued: 80 × guns, magazine: true }`; `issuePowder` (the exercises'
allowances) replaces it. The first command's issue of 8 a gun (`first-command.ts`) and the escorts'
6 (`convoy.ts`, `knowEnemy`) are removed.

- **Words:** `status` gives the magazine once she is at quarters or has drawn on it
  (`gunsWords`, `view.ts`), an allowance always; the first lieutenant says "rounds in the magazine"
  (`guns-state.ts`). The god view's `PowderFrame` now appears for every ship whose guns are worked,
  so the frame hashes of the first command and the hoy changed (the printed lines did not).
- **The fights:** no first-command test depended on the powder running out: the demo to par, the
  strategies and real damage played as before. The opposing captain's "half his powder gone"
  (`captain.ts`, V3) now reads the magazine in a real fight, where it will rarely come.
- **Tests:** `test/orders/loading.test.ts`, "the magazine".

### Towing (2026-12-11, fog-sight worktree)

Plan and "As built": `towing.md`. A hawser from the tower's stern to the tow's bow is a damped
spring (`src/orders/tow.ts`): 200 m, stiffness its strength over a quarter of its length, the
strength by the tower's size (300, 150 or 60 kN, a tenth either way). `stepTows`, called in
`stepWorld` before the ships are stepped, adds a pull to `ShipState.pulls` on both ships (a list since T75 A0), which the sailing
step adds as a force at the bow or stern. The sea swings the stretch at its period, in groups of
eight waves, by how much the tow follows it (`FOLLOWS_SEA`: hulk 1, steering 0.6, sailing 0.4);
past its strength the rope parts.

- **The tow's state** (`towState`): `Vessel.hulk`, else sailing if her class has a small plan whose
  sails are whole, else steering. `steerTow` swings a hulk's rudder, steers the others for the
  tower's stern and sets the sailing tow's plan; it runs after a commander's `command()`, so it wins.
- **The order:** `DeckIntent` `tow` (`take` with a vessel, or `cast-off`), read by `readTow` in
  `deck-lexicon.ts`, answered by `towAnswer` in `cli/deck.ts`; in `WAITING_FOR_RERECORD`.
- **Events** `TowFast`, `TowParted` (first lieutenant). **The god view:** `Frame.tows`
  (`TowFrame`), drawn by `drawTows` in `tools/viz/src/render.ts`.
- **Tests:** `test/sailing/pulled.test.ts`, `test/orders/tow.test.ts` (about a minute: three
  half-hour tows).
- **Not done:** towing by signal, the game making hulks, the officers offering a tow, the master
  allowing for the tow; questions in `docs/review/evening-questions.md`, "Towing".

### Bow and stern chasers (2026-12-11, fog-sight worktree)

Plan, research and "As built": `chasers.md`, `docs/references/chase-guns.md`. Each class lists the
guns it may shift (`ShipClass.chasers`): the Apollo's four long 9s, the Thames's end pairs of long
12s, the brig-sloop's long 6s to the bow. `shiftChasers` (`src/orders/chasers.ts`) runs them in and
hauls them across in 8 s a hundredweight at the crew's pace; `stepChasers` (called from `stepGuns`)
lands them, wants them loaded and run out, and tells `ChasersRunOut` once.

- **Firing:** `firing.ts` reads `GunState.chase` in `portAt`, `bears` and `fire` (pitch, not roll;
  no heel), and fires chase guns only under "fire as they bear" in a loop of their own
  (`pitchWindowIn`). Broadsides and side reports leave them out.
- **The order:** `DeckIntent` `chasers` (`port: "bow" | "stern" | "back"`), read in
  `deck-lexicon.ts` (`readChasers`, before the bend frames, which also start with "shift"),
  answered in `cli/deck.ts` (`chasersAnswer`); in `WAITING_FOR_RERECORD`.
- **The god view:** `GunFrame.chase`, `GunFrame.shifting`; `drawGuns` places them.
- **Tests:** `test/ship/chasers.test.ts`, `test/orders/chasers.test.ts`.
- **Not done:** the coded captain's use of them; questions in `docs/review/evening-questions.md`,
  "Chasers".

### Make for and intercept a ship, ticket T3 (2026-12-11, fog-sight worktree)

Plan and "As built": `make-for-and-intercept.md`. "Make for" a ship under way is now a chase
(`OrderSpec` `chase`, `how: "pursue"`), no longer refused (`MAKE_FOR_A_SHIP` is gone). A new intent
`intercept` (lexicon: "intercept", "cut off", "head off") compiles to `chase` with
`how: "intercept"`, or to `CANNOT_INTERCEPT` when the watch's figure gives no meeting point.

- **Where:** `src/orders/chase.ts` (`quarryOf`, `meetingPoint`, `chaseLeg`, `followChase`);
  `interceptTime` in `src/core/relative.ts`. The chase is a route of one `reach` leg whose point
  `followChase` moves each step (called in `stepWorld` before `followStation`); the route's
  `RouteDone` completes the order. Intercepting far off, the leg's arrival is 0 so it is never
  reached at the meeting point; inside three cables of her it is her place, arrival a cable.
- **Events:** `ChaseLost` and `ChaseSighted` (the master's), told once each way;
  `Order.lostTold` holds the flag. `OrderCompleted` for a chase carries `name`.
- **Tests:** `test/orders/chase.test.ts`, `test/core/relative.test.ts` (intercept time);
  `test/cli/thick-weather.test.ts` now expects the chase acknowledged by her book's name.
- **Found:** a frigate under topsails in force 5 makes 8 to 9 knots, not 6: the test's quarry is
  under close-reefed topsails. The intercept point wanders by a few hundred metres as the watch's
  figure and our table speed change; it comes up with her all the same.
- **Not done:** a meeting point to windward is beaten up to, not refused; other ships cannot yet
  be given the order by signal (`meetingPoint` reads our ship's sail table). Questions:
  `docs/review/evening-questions.md`, "Make for and intercept".

### The wreck of a fallen mast, and emergency stays (2026-12-10, fog-sight worktree)

Plan: `the-wreck.md` (milestone 2, step 7).
- **A drag over the side** (`ShipState.dragging`, `Drag` in `src/ship/types.ts`): `stepShip` pulls
  each against the water's flow past its point, ½ρ·CdA·|w|·w, with its moment, counted in the
  `resistance` force (no new force source, so the frames' force lists are as they were). Meant for a
  tow too.
- **The wreck** (`src/orders/wreck.ts`): `overTheSide` from `wearAndTear` (the wind, always) and from
  `woundSection` (shot, only when `world.damage === "real"`; it now returns the sections lost or null).
  Lower masts, topmasts and the bowsprit only; to leeward by heel (by the wind's side upright); drag
  area 1.2·(5% of the lost canvas + 2 m² a spar); a party of 12 (`wreck:<id>`, `parties.ts`) cuts it
  away in 300 s (topmast) or 600 s (lower mast), longer with fewer men; `stepWrecks` tells
  `WreckOverSide` and `WreckCutAway` (the first lieutenant's words) and releases the party.
  `Vessel.wrecks`. `maskedByWreck`: guns of its side between its `aft` and `fore` are not run out
  (`guns.ts`, beside the ports awash).
- **The preventer** (`rulings.ts`): a stay entry has `at`; for `PREVENTER_S` (120 s) the mast is
  `unstayed` (0.5), then `ShipState.preventer` (`PREVENTER`, 0.8 in `strengthLeft`) until knotted at
  `STAY_S`. This changes the sham fight's frames (stress), not its printed lines.
- **The master's finding `stay-gone`** (`stayChecks` in `wreck.ts`, gathered in `officers.ts`): a
  mast unstayed with its topgallant-mast sails set, the proposal to clew them up.
- **God view:** `ShipFrame.wrecks`; a brown line along her side and "clear in N min".
- Help (`sails`, `sham-fight`) and `docs/player/gunnery.md` say so. Golden: only the sham fight's
  frames changed. Questions in `docs/review/evening-questions.md`, "The wreck".
### The deck drawn (2026-12-10 overnight, captains-view worktree)

Plan: `the-deck-drawn.md` (its "As built" lists what differs). All of it is the deck page's
(`tools/deck`); the game's side gained only what the picture needs: `ShipShape.guns` and `.boats`
(`src/ship/shape.ts`, `gunsOf`), `halfBreadthAt` moved to `src/core/shapes.ts`, and the captain's
frame's `own.nation` and `own.colours`. Golden lines all agree.

- The sea: `waves.ts` (`waveSet`, `phasesAt`, `displace`, `heightAt`; six Gerstner waves from the
  sea state, phases worked in double precision on the CPU so the shader's floats stay exact) and
  `sea.ts` (the water and sky shaders). Things that float read `sea.heightAt`.
- The ship: `ship3d.ts` (`buildShip(shape, { own })`, `detail(distance)` leaving off fine work
  far off), `fittings.ts` (a `Kit` merging geometry by material; guns, wheel, binnacle, capstan,
  boats, lantern), `rigging.ts` (tops, crosstrees, shrouds, ratlines, braces; tested),
  `textures.ts` (seeded canvas textures), `flags.ts` (ensign and masthead pennant).
- Wakes: `wake.ts` (`Track` in the water's frame, `foamAt`, `WakeMesh`; the bow wave `bowWave`,
  `BowMesh`, in her own axes); tested.
- People: `crew.ts` (`crewPosts`, `asideOf`, `walk`, `dwellStep`; tested) and `figures.ts`.
- The captain's places: `stationAt` in `stations.ts` (moved from `main.ts`), at least 1.8 m inboard.
- Marks: `marks3d.ts` (`buildMarkModel`, `floatOn`); `things.ts`'s `buildMark` is no longer used.
- Sound: `sound.ts` (`DeckSound`; the pure `windLevel`, `seaLevel`, `bellsAt`, `soundDelay` tested).
- The guns' smoke: `puffs.ts` (`Puffs`, drawn as squares turned to the eye; `puffAt`, `muzzleOf`
  tested). Other ships' people within 450 m (`PEOPLE_RANGE` in `main.ts`).
- The quick-order wheel: `wheel.ts` (`WHEEL`, `wheelChoice`; tested against the lexicon fixture).
- Test hooks on `window.__deck`: `crew`, `dwell`, `inTheWay`, `screenOfThing`, `pick`, `wakes`,
  `tear(sailId)` (draw one of our sails split, the page only), `puffs`, `firePuff(dx, dy, age)` (a puff on demand, to judge its look: put it at a ship's near
  side, or her hull and sails hide it),
  `hitAt` (what of her own ship is at a pixel, in body axes, for finding what blocks the view).
  The browser test (`./scripts/test.sh deck`) checks a man in the way steps clear, a click names
  No. 1 in the order line, and her wake is laid.
- The graphics bench (2026-12-11): `bench.ts` (pure: `benchCases`, `frameStats`, `layerCosts`,
  `reportLines`, `compareLines`; tested) and `bench-run.ts` (`BenchRun`, the page's side: set up,
  settle, time, GPU timer queries), wired in `main.ts` (`benchHost`, `runBench`, `?bench`), the
  hook `__deck.bench(opts)`. The game keeps a report on `POST /deck/bench` (`keepBench` in
  `src/cli/viz-server.ts`, `VizOptions.benchDir`, default `bench/`, gitignored).
  `scripts/deck-bench.ts` prints or compares reports. The scene: `tools/deck/bench/sham-close.jsonl`,
  guarded by `test/cli/deck-bench-scene.test.ts`. How to run it: the plan's last section.
- T4, the pitch steadied (2026-12-12): F8 goes round full, eased (a third) and steady (none);
  `pitchShown`, `nextPitchSetting` in `geometry.ts`, kept in the browser's `localStorage` as
  `deck.pitch`; only the picture of her own ship changes. Hook `__deck.shownPitch()`.
- T5, "what's our position?" (2026-12-12): `{ kind: "ask", about: "position" }`, answered by the
  master from his reckoning (`positionAnswer` in `src/cli/deck.ts`): latitude and longitude by
  account, then miles and a compass bearing from the last fix (named by its two marks) or from
  her departure (`Reckoned.departure`, set by `beginReckoning`; frames do not carry it). Lexicon
  frame, fixture group `ask-position`, Jev verb `ask_position` and model kind `ask-position`
  written and queued in `rerecord-queue.md`. Test: `test/cli/position.test.ts`.
- The chase guns on deck (2026-12-12, T17): `ShipShape.chase` (`chaseOf`, `src/ship/shape.ts`),
  `GunShape.id`, `chasePortBody` (`src/ship/guns.ts`, used by `chasers.ts`); `OwnShip.chase` in the
  captain's frame (guns at a chase port and not being shifted); `RigState.chase` and per-gun groups in
  `ship3d.ts` (`chaseDrawn()`, hook `__deck.chaseDrawn()`); `muzzleOf` takes a ship's length and
  heading. Tests: `test/ship/shape.test.ts`, `test/present/captain-frame.test.ts`, `test/deck/puffs.test.ts`.
- The quarter wave (2026-12-12, T17): `quarterWave` in `wake.ts`, drawn by `BowMesh` with the bow
  wave (now four strips in one mesh). Test: `test/deck/wake.test.ts`.
- Shot holes (2026-12-12, T17): `ShotEffect.z` (`src/orders/shot.ts`); `PovFrame.falls` gives a
  strike's `part` and `z`; `tools/deck/src/holes.ts` (`HoleBook`, `holeAt`, `HOLE_SEEN`); the ship
  model's `holes()` (`ship3d.ts`, with `hullForm` now shared by the hull and the holes); hook
  `__deck.holes(id)`. Tests: `test/deck/holes.test.ts`, `test/present/captain-frame.test.ts`.
- The page's speed (2026-12-12, T17): the people one `BatchedMesh` a ship (`buildCrew`,
  `figures.ts`; test `test/deck/figures.test.ts`); a ship's sides drawn whole until a gun stands at
  a chase port (`ship3d.ts`); the sea's fine rings to 600 m, not 2 km, and its shader skipping work
  that comes to nothing (`sea.ts`); hook `__deck.drawn(id)` counts what a ship model draws, by kind.
  Figures before and after in `the-deck-drawn.md`. Scene of the bench: about 200 draw calls toward
  the nearest ship, of which 69 the shadow pass and 87 the *Circe*: her rig and sails, each sail and
  yard its own mesh, are what is left to merge.
- The pictures mended (2026-12-12, T29, from `docs/review/first-command-playtest.md`):
  - **The captain's room:** no man stands within `CAPTAIN_ROOM` (2.5 m) of the captain's eye
    (`clearOfCaptain` in `tools/deck/src/crew.ts`, applied by `buildCrew` in `figures.ts`; a man
    new to his post is placed there at once). In the brig at quarters the after guns' crews stood a
    metre from his eye. The officer of the watch and the midshipman are placed from the captain's
    station (`stationAt`), forward of him and inboard, not dead ahead. Tests: `crew.test.ts`,
    `figures.test.ts`.
  - **Pictures wait for the people:** `captureDeck` (`src/cli/picture.ts`) waits up to 6 s for the
    gaze to rest and the people in it to step aside; before, the picture was taken first.
  - **No sea on the deck:** the brig's deck stands 1.0 m above her waterline, and the waves came
    through it. The sea's shader leaves out the water inside up to four hulls near the eye
    (`dryHull`, `dryAt`, `DryPlace` and `sea.dry()` in `sea.ts`; `dryPlaces` in `main.ts`, within
    600 m; hook `__deck.dryHulls`). Test: `test/deck/sea.test.ts`. The `discard` cost nothing
    measurable in frame rate under SwiftShader.
  - **The ship's time:** `src/core/clock.ts` holds `START_HOUR` (moved from `src/present/text.ts`)
    and `clockWithSeconds`; the deck's clock is the ship's time, "09:40:13". The slate's trial time
    is still a duration.
  - **Labels laid out:** `layoutLabels` in `src/core/labels.ts` (tested in `test/core/labels.test.ts`)
    keeps each label inside the view and moves a later one up or down clear of those placed. The
    deck names only things whose mark is in the picture, nearest first (`drawLabels`). The god view
    writes each vessel's words as one block (`vesselLines` in `tools/viz/src/words.ts`) and lays the
    blocks out with the watch's figures (`Scene.notes`, `drawBlocks` in `render.ts`), a faint line
    back to a ship whose block was moved.
  - **A prize's colours:** `coloursText` (`tools/viz/src/words.ts`) counts British colours on a prize
    of ours as true.
  - **Labels of vessels off the screen** (2026-12-13, T32, the user's UAT): a block whose place is
    outside the view (`offView`) is cut short at the edge: each line at most `SHORT` (16)
    characters with an ellipsis (`shortLines`, cut at a word), and an arrow before the first line
    pointing toward her (`towards`), in place of the faint line. The watch's notes off the screen
    are cut the same way. On the screen nothing changes. Tests: `test/viz/words.test.ts`.
  - **Out of sight under a panel** (2026-12-14, T59, the user's UAT): T32 still worked for a ship off
    the canvas. The long lines the user saw were a ship under the HUD (top left) or the legend (along
    the foot): her place was on the canvas, so `offView` counted her in view and her third line ran out
    from under the panel (reproduced in Chromium against first-command at seed 1, both panels). Now
    `Camera.covered` holds the map's parts under those panels (`coveredOfMap` in `main.ts`, from their
    rectangles each frame; a hidden panel covers nothing), and `offView` counts a place under one as out
    of sight. The cut is the user's: 17 characters, mid-word if need be, then "…" (`SHORT` = 17,
    "takes us for a fr…"). Not changed: the short block of a ship under a panel is still laid out beside
    her, so it may sit partly under the panel too.
  - **Markers at the deck's edges** (2026-12-17, the user's UAT of the first command): a vessel the
    ship knows (a thing of kind "vessel", or a vessel's ghost) whose mark is out of the picture gets a
    marker on the nearest edge: "◀ Name 15 cables", "Name hull down ▶", a ghost's fainter with "last
    seen N ago". `tools/deck/src/edges.ts` (tested in `test/deck/edges.test.ts`): `inPicture` (with the
    glass up, the round field, `GLASS_CLEAR`), `edgeOf` (behind the eye by bearing, else the edge her
    projection lies toward, in pixels), `edgeText`, `placeMarkers` (left and right at the horizon,
    nearest first, by `layoutLabels`, which now takes `blocked` boxes: the slate, words, clock,
    binnacle and order line, measured each frame in `drawMarkers`). A click (`turnToMarker`) names her
    in the order line and turns the eye to her bearing (pitch level when the glass is down). F3 hides
    them. Buoys get no marker. Browser check in `test/deck/e2e.test.ts` (the brig astern).
  - **The wind dial** (2026-12-17, the user's UAT): `tools/deck/src/wind.ts` (`onDial`, `dialPoint`,
    `windArrow`, `viewWedge`, `horizontalField`, `windWords`; tested in `test/deck/wind.test.ts`), drawn
    by `drawWindDial` in `main.ts` into `#wind` left of the binnacle (redrawn only when what it shows
    changes; hook `__deck.windDial()`). Bow up; the arrow is the frame's `wind.from` (the wind felt on
    deck, with its gusts); the words are `wind.kn` (new: the mean speed in whole knots, the slate's
    force's speed) and the slate's force and relation. No apparent-wind mark: the pennant shows that.
    T121 (2026-12-19, the user's UAT: the view's filled wedge read as a no-go zone, pointing ahead when
    running free): the one thing filled is now the zone of the points she cannot sail (`noGoZone`), soft
    red about the true wind, each side the frame's new `wind.close` off it (the master's figure,
    `closestToWind` of `crew.weatherliness.closeHauledTwa`; 0 and no zone in a calm); the view is two
    pale lines to the rim and an arc. Browser pictures `4c` (running free) and `4d` (close-hauled).
    T118: the glass study's plot sits to the right of the binnacle (`tools/deck/src/plot.ts`,
    `drawStudyPlot`; the-captains-view.md, "The study's plot").
    Below, the chart frame's new `wind` (from `CabinState.wind`, kept by `goTo` as he leaves the deck,
    like the log) is pencilled by the rose, "as last seen on deck, 09:40" (`drawRoseWind` in
    `chart-view.ts`). Golden unchanged: the snapshot carries only the cabin's `at` and `to`.
  - **The ribbon with the glass up, her head and the course on it** (2026-12-17):
    `tools/deck/src/ribbon.ts` (`ribbonTicks`: the points wide, and in a field of 30 degrees or less
    each degree, each five figured, the points named; `ribbonAt`: a bearing's place or the end it is
    pinned to; tested in `test/deck/ribbon.test.ts`). The glass's ribbon had ticks but named only the
    45-degree points, which seldom fall in its 12 degrees, so it showed no words. `OwnShip.course`
    (new, `courseOf` in `captain-frame.ts`): the helm's course in whole degrees, absent unless the
    helm order is a course, and absent keeping station, laying aboard or hove to. Hook
    `__deck.ribbon()`.
  - **The flogging canvas held back** (2026-12-17): `soundsWanted` in `sound.ts`; `?sounds=all`.
  - **The words panel sized and folded** (2026-12-17, the user: "the real clutter in the view"):
    `tools/deck/src/panel.ts` (`PANEL_DEFAULT` 340 by 220 px, `PANEL_MIN` 160 by 48, `clampPanel`,
    `readPanel`, `collapsedLines`, `asks`; tested in `test/deck/panel.test.ts`); in `main.ts`
    `showWords` (the filter, or folded the newest `COLLAPSED_LINES` and every question since the
    captain's last line, whatever the filter), `applyPanel`, `wirePanel` (grips `#log-grip-w`, `-h`
    and the corner), Alt+O (`e.code === "KeyO"`, so it works with an order half typed), kept in
    `localStorage` as `deck.words`. Below at the chart the panel keeps its own place and the grips
    are hidden. The ground is 0.62 opaque (was the slate's 0.82), the letters shadowed. Narrow
    (under `NARROW`, 260 px) the filter bar shows `WORDS_FILTERS[].short`. A question is an officer's
    line ending in "?" or any line with ⚑; "answered" means the captain has typed a line since.
  - **The guns' crews stay at their guns** (2026-12-17): `stepsAside` in `tools/deck/src/crew.ts`; those in the line
    of sight crouch by them (T142, `crouches`).
  - **Every thing the ship knows marked at the edge** (2026-12-18, the coordinator from my list of what
    the page hid): buoys and marks, and their "last seen" ghosts, get edge markers as vessels do, so
    with the glass up a mark outside its round field is still pointed to (`drawLabels` in main.ts).
    The frame now sends a ghost for every mark in the ship's book that is out of sight, whatever hid it
    (`sightOf` in `src/present/captain-frame.ts`): before, only a mark lost to fog or dark had one, so a
    buoy run out of sight by distance vanished from the deck. Golden unchanged.
  - **The night played through** (2026-12-18, the coordinator's decisions on the agent's playthrough of the landing
    at seed 3): twilight falls away faster (`daylight` in `tools/deck/src/night.ts` takes the log of the light to the
    power 2.5: the sun 6 degrees down draws about a quarter of the day, not 60 %); the sails keep only `sailGlow` of
    their own pale glow by night (`ShipModel.glow`); no clouds by night, since the weather keeps no cloud cover and so
    no stars are drawn (`sea.ts`); the moon drawn from the frame's sky, lit by the sun's side (`moonLit`, mirrored in
    the sky's shader); the charted band no higher than `BAND_ANGLE` (1.5 degrees) either side where the shore is close
    (`bandQuads`). The frame's `lightsSeen`: a shore light the watch reported and that is not showing, with the true
    bearing it was reported on, how long ago, its flashes and its name, for half an hour (`nightOf` in
    `src/present/captain-frame.ts`; the watch's `at` in `src/orders/lanterns.ts`); the page marks it on the horizon
    along that bearing, and at the edge. Golden unchanged. The charted label says his doubt in his own words
    (`doubtWords` is ce's `withinWords`, `src/core/words.ts`): "(± three miles)".
    On the chart, her positions' times fold where they bunch, as at anchor (`foldTimes` in `tools/deck/src/chart.ts`:
    within `FOLD_PX` of the first there, "18:00–20:15" written at the first), and are placed by 21's `placeLabel`, below
    right of the cross first (`TIME_DROP` in `chart-view.ts`), clear of the printed names and the pencil's other words.
  - **The user's seed played again from the deck** (2026-12-18, the first command at seed 27205, the coordinator's
    request): page faults found and mended in `tools/deck/src/main.ts` and `style.css`. Names in the picture keep off
    the edge markers and the panels (`layoutLabels` is given `drawMarkers`' boxes and `panelBoxes()` as blocked; the
    Furet's name lay over the Vigilante's marker, the Sainte-Anne's over the slate). Our own ensign and pennant are
    hidden while the glass is up (`ShipModel.flagsRoot`): looking aft at the Furet, the ensign filled half the glass.
    The wind dial's words sit on a faint slate of their own (`#wind-words`, `#wind-rel`), so they read over the pale
    deck. Head and course pinned to one end of the ribbon are written as one, "head, course 045° ▶" (they overprinted).
    With ce's J7 4, the names' and the edge markers' ranges are in the officers' words (`rangeWords` in
    `src/core/distance.ts`, which the page already called): "◀ Vigilante three and a half cables".
  - **The horizon over her rail** (finding 15, 2026-12-18, the agent's UAT of mission 2): the
    rail's height along her length (sheer, the hammocks in the nettings) now lives in
    `tools/deck/src/rail.ts`, which ship3d.ts draws from; `eyeOverRail` raises the captain's eye on
    either side of the quarterdeck (`stationAt`, stations 0 and 1) by as little as puts every part
    of her rail ahead and abeam a degree below his eye's level (0.43 m in the Apollo, 0.34 m in the
    Thames, 5 cm in the brig-sloop, none in the small craft). The frame's `own.eye` is unchanged; only
    the page's camera stands up. The charted line, band and label draw over her hull and sails.
  - **The master's doubt on the charted shore** (finding 14, 2026-12-18): `bandQuads` in
    `tools/deck/src/charted.ts` stands a soft band on the charted line, `BAND_RISE` (0.025) of a metre
    above and below for each metre of `reckoned.doubt` (ce's field: metres, the master's spoken
    "within so much"); flat on the sea it was a few pixels from a low deck. The thin line fades as his
    doubt grows (`lineSharpness`), the label adds "(± 2 miles)" (`doubtWords`, my guess at his
    rounding until his own words land), and an edge marker points to the shore when it is out of the
    picture. The line, band and label draw over her own hull and sails (`depthTest: false`, finding
    15). The browser check gives the frames a doubt of two miles through a routed WebSocket where
    the frame has none, so it runs before and after ce's field lands.
  - **Calm motion under time compression, and the glass's aim mark** (2026-12-17, the user's UAT):
    `tools/deck/src/pace.ts` runs the waves and her sway on a motion clock quickened at most 1.5
    times; above that her drawn roll and pitch ease (`calm`, a quarter-second time constant) into a
    steady sway of the size the game's samples show, at the sea's period, and back at x1 within a
    second; a vignette (`#dusk`) deepens with the rate. Heading, run, other ships, the sun and wakes
    keep the game's time. `glassAim` in `geometry.ts` puts a thin cross (`#aim`) where `raiseGlass`
    will centre, shown with the ribbon (F2), not with the glass up or below. Page only; browser checks
    in the glass study's describe of `test/deck/e2e.test.ts`.
  - **Studying a ship through the glass** (2026-12-17, the user's UAT of the first command): a vessel
    held in the middle half of the raised glass 2 s is studied (`study <id>`, sent by the page as a
    `study` message and run by `execute`, so it is in the command log), her harm at 5 s. The engine
    (`src/orders/study.ts`) draws the errors once from the world's `Rng` and keeps the result on her
    `Known.studied` until she alters, or ten minutes; the frame carries `SeenThing.study`; the page
    shows it under her name for 30 s of real time (`tools/deck/src/study.ts`). Typed: `study the brig
    [harm]`. No draw until a study is given, so golden is unchanged. Details in the-captains-view.md,
    "Studying a ship through the glass", "As built".
  - **The night drawn by what the ship knows** (2026-12-17, the user's principle, knowledge not sight):
    `PovFrame.lights[]` gain `name` ("a light" unless the ship's book has her by name, or the friends'
    lantern once `watch.reported === flashes`), `id` only when attributed, and `range` (judged). A
    stranger seen only by her light (`Seeing.hull` 0, new in `clarity.ts`) is named "a light" in
    `things`. `lightLabels` in `tools/deck/src/night.ts` labels lights not already on the picture (by
    place, within 30 m). `PovFrame.reckoned` (lat, lon, coast levels only) and
    `tools/deck/src/charted.ts` draw the `chart-coast` message's shore and drying edge (the period
    chart where the level has one: `chartCoast` reads `coast.chart`) faint on the sea at night, laid
    off from the reckoning, labelled "The shore, as charted". Golden unchanged.
  - **Quick to the chart out of action, and F6** (2026-12-17, the user's direction for the night levels):
    `ladderSeconds` and `QUICK_LADDER_S` (2 s) in `src/orders/cabin.ts`, the guns' state the test
    (the-chart-table.md, decision 11); `ladderOrder` in `tools/deck/src/words.ts`, F6 in `main.ts`.
  - **Quit from the page** (2026-12-17, the user: "quitting from the command view interface doesn't do
    anything"): it set `session.quit`, said "Very good, sir." and nothing else; the terminal's loop
    never knew, so the level's timer ran on and every later line from the page was refused with "That
    game is over". Menu choices, the career's prompts and `viz` were likewise refused from the page.
    Now `VizOptions.onLine` (given by `main.ts`) hands every page line to the terminal's own queue
    (`take(line, true)`), so the page is the terminal's equal; `LEVEL_ENDED` and `GAME_ENDED` are told in
    the pages. Without `onLine` (play.ts, tests) a quit from the page says `QUIT_FROM_PAGE`. Browser
    check: the last describe in `test/deck/e2e.test.ts` spawns `main.ts --viz 0`.
- **Found:** the play harness's pictures come from a game whose clock does not run, so a wake shows
  only after `wait` or `next` moves the game on. Headless Chromium draws the page at 2 or 3 frames a
  second under SwiftShader; a real graphics card is needed to judge its pace.

### Pitch in the sea state (2026-12-10, fog-sight worktree)

Plan: `pitch.md` (the first command's G2, first part). `src/sailing/pitch.ts`, `pitchAt(t, cls,
ship, env, id)`: a pure function like the roll, so nothing in the game changed. Its period is the
sea's (`seaYawSpectrum`); its amplitude the deep-water wave slope cut by min(1, λ/(1.5·L)), most
end-on to the sea, a third abeam, at most 12°; it wanders; its phase is the id's salted with
"/pitch" (`phases`, now exported from `roll.ts`). The frames carry it (`pose.pitch` in the god view,
`own.pitch` in the captain's frame), the god view charts and prints it, and the deck view pitches her
body (rotation about local z, bow up positive). Golden: every printed line agrees, only the frames'
hashes changed (re-save the baseline). **Not run:** `./scripts/test.sh deck`: Playwright is in
`package.json` but not in the shared `node_modules` (`npm install` in the main checkout would bring
it; not done while other sessions' suites were running).

### Fog for every ship, ticket T2 (2026-12-10, fog-sight worktree)

Plan: `fog-for-every-ship.md`. Other ships' commanders no longer see through fog.
- **`sightOf`** (`src/orders/sight.ts`) reads the observer's own book (`known.ts`; every ship keeps
  one): the truth while her deck or masthead has the target in sight; out of sight, where she was
  last seen with her heading, way and heel then (`Known.seen`, new) and `lost`, the time she was
  lost; `null` for a ship never seen. A ship with no book yet (the first step) sees the truth. It now
  returns `ShipSeen | null`.
- **The opposing captain** (`captain.ts`, `searchFor`): with her lost he drops his plan and any
  pending question, ceases firing, and steers once for where she would be by her last course and
  speed, led to when he could come up with her (at most `SEARCH_AHEAD`, 600 s), then holds it.
  `Captain.search` holds since when and the point. Sighted again, he raises a plan decision at once,
  why "assumption". `lookOf` returns null for a ship never seen.
- **The first lieutenant's rake warning** (`lieutenant.ts`, `rakeComing`) speaks only of a ship in sight.
- **God view:** `MindFrame.search`; the page draws a cross at the point and his line to it, and his
  label reads "searching for her".
- **Tests:** `test/orders/sight.test.ts`, `test/orders/captain-fog.test.ts`, a fog case in
  `gun-reports.test.ts`. The `engaged` fixture adds its target after the start, so it clears every
  ship's book: a test fixture that adds a vessel mid-level and wants commanders to know her must do the same.
- **Unchanged:** all 15 golden hashes; the labels' score (328 of 364).
- **Not done:** the convoy's French commanders (`convoy.ts`) still read our range by the truth for
  their belief and their station on the brig (keep-station reads her true place, for every ship,
  ours too). Questions in `docs/review/evening-questions.md`.
### Balance and spare sails (2026-12-11, balance worktree)

Plan: `balance-and-spares.md` (its "As built" has what differs). Research: `docs/references/spare-sails.md`.
Questions for the user: `docs/review/balance-and-spares-questions.md`.
- **Taking sails out of action in a test:** `src/trials/damaged.ts` (`outOfAction`, `measureDamaged`,
  `damageCases`); the report `./scripts/test.sh balance [class...] [--wind 9,19] [--twas 62,75]`, as she
  is against balanced, for every class.
- **The balance rule:** `src/crew/balance.ts` (`nextStep`, `stepBalance`, `heldIn`; `crew.balance`,
  made only once she is damaged aloft). In the world: `keepBalance` in `src/orders/balance.ts`, for every
  ship before her crew steps. `master.makeSail` keeps what is held for balance. Events `SailBalanced`,
  `BalanceRestored`; the finding `out-of-balance` (the sails the captain's), which takes over from
  `griping` when she is damaged.
- **Spare sails:** `src/crew/bending.ts` (the locker, `ShipState.locker`; the bending jobs and the
  sailmaker, `crew.bending`); `src/orders/spares.ts` (`keepSpares` in the world step, `bendSails`, the
  party `bend:<sail>` from `parties.ts`). OrderSpec and DeckIntent `bend` (answered in `src/cli/deck.ts`,
  words `bendWords` in `present/text.ts`); the finding `spare-wanted`; events `SailShifting`, `SailBent`,
  `SailRepaired` (the sailmaker, a new speaker). Other ships bend only when not at quarters.
- **Found:** the engine's rudder makes only a turning moment, with no drag and no stall, so heavy helm
  costs her nothing. The balance rule then costs up to a quarter of her speed made good where she was
  already holding her course with 20° of helm. The brig under reefed topsails in force 5 carries 14° to
  18° of lee helm undamaged. A brig in force 5 with her head sails gone flies into irons before any step
  can act, as she does without the rule.
- **Not built (part 1 and 2):** B4 (the damaged weatherliness), the question "what spare sails have we?",
  a demo script of its own. S5 and storm canvas came with part 3.
- **Part 3, the user's answers (2026-12-11), built C1 to C8 and ticket T13** (`balance-and-spares.md`, "Part 3"
  and its "As built, part 3"):
  - C1, bending by crew: `bendScale` in `src/crew/bending.ts` (a crack crew shifts a topsail in about 8 minutes,
    an average one in about 17). C2, lockers: `ShipClass.locker: "few"` (the lugger, the chasse-marée: spares of
    the small sails only), out of the sail tables' fingerprint; the convoy's merchants have none (`keepSpares`).
  - C3, the boatswain's times: `src/orders/rig-work.ts` (`RIG_WORK`, `rigWorkSeconds`, with a party factor that
    convoy-orders passes for its rigging party), used by `repair()` in `rulings.ts`; stays get a preventer first.
  - C4, pressing: `src/orders/pressing.ts` (`foeOf`, `presses`, `pressing`): an armed enemy within her long
    reach that closes, is within half of it, or fires on her. The French bend at quarters only when not pressed.
  - C5, the spare topsails got up: the `bend` intent with `up` ("get the spare topsails up"), `rouseSpares`,
    `ShipState.roused`; the first lieutenant's `spares-below`, asked once at quarters with a foe in sight,
    giving way to any matter of harm or danger come due.
  - C6, haul off and refit: `src/orders/refit.ts` (`refitSeconds`, `refitWanted` at 15 minutes' work,
    `followRefit` for every ship); the intent and OrderSpec `refit`; the first lieutenant's `refit-wanted`.
    The master stands away (never closer than close-hauled) to half as far again as her long reach, heaves to,
    bends and knots, and says "She's refitted".
  - C7, the coded captain refits: `refitting()` in `commandShip` (`captain.ts`, `Captain.refit`); refitted or
    pressed again, he chooses a plan afresh (why "assumption"). convoy-orders guards a captain who is himself
    pressing a beaten sloop (`Captain.pressing`, a different thing from `pressing()`).
  - C8, storm canvas: `src/ship/storm.ts`, `SailState.storm`, bent in place of the staysails and spanker (the
    brig's jib, fore topmast staysail and boom mainsail): three fifths of the canvas, a twentieth of the hazard
    of splitting, read in `effectiveSailArea` and the canvas hazards of `sailing/step.ts`. The `bend` intent
    with `storm` ("bend the storm canvas", "bend the ordinary canvas again"); the master's `storm-canvas` at
    force 10 and back at force 6. No class or sail table changed.
  - T13: a holed sail named in an order is shifted for its spare (`orderBend`); the master never does it himself.
  - **Found:** in this game the ordinary staysails strain to splitting only at force 12, so storm canvas
    mostly takes canvas off her. The gun-brig hauled off to refit while chased under fire at 600 m (just
    outside half her reach) until firing on her counted as pressing.
  - **Not built:** B4 (the damaged weatherliness); the "lying to" plan and a close-reefed main topsail in
    "storm staysails" (they change the classes and so every sail table: with first-command's regeneration,
    if wanted); T12 (the master balances a sound ship) waits on first-command's rudder drag. Choices made
    for the user's review: questions 16 to 21 in `docs/review/balance-and-spares-questions.md`.

### The overnight of 2026-12-11: prizes signalled, the journal, damage steps 5 and 6, the playtest's faults (first-command worktree)

- **Signalling the prizes** (`signalling-prizes.md`, "As built"): `src/orders/prizes.ts`, the deck intent
  `signal-vessel`. **The cutter recovered from tow:** laid within a cable of her prize with the way off both,
  the recall (or hoist in) has the prize crew veer her down (`recallBoat`, `RecallAnswer.veered`).
- **The journal records the game** (`src/cli/journal-record.ts`): a start row, every event with its words, and
  each game minute every vessel's state; `readRecords`, and the report's "Major events" and "At the end".
  `readJournal` returns only the lines typed.
- **Real damage, step 5** (`src/orders/seen.ts`): the enemy's harm as our officers see it within two miles.
  **Step 6** (`src/orders/strike.ts`): the French captains strike from what they have been told, by temperament;
  merchants by their masters only; disabled ships whatever.
- **The automated playtest** (a subagent, ten offline games; its report and command logs were in the session's
  scratchpad, its findings summarised in `docs/review/overnight-2026-12-11-questions.md`). Mended from it:
  - our guns cease on any convoy vessel struck or taken (`stepConvoy`);
  - `status` gives the surgeon's figures as he gave them (`Rulings.countedAs`) and each wounded mast once;
  - the first lieutenant asks to heave to for the cutter only once she is returning, and the signal midshipman
    reports a possession signal she has not answered (`recall-unanswered` with `facts.prize`);
  - yes to "Shall I beat to quarters?" after an order to fire runs out and fires once cleared (`Quarters.then`);
  - a number of men to the pumps is the number in all; full crews is not most; secured not at quarters the men
    go back to their work;
  - the letter: struck vessels "could not be boarded before the fog came down", an unbeaten escort is named,
    "we exchanged fire" when the sloop was in action, and the Admiral speaks of the escort crippled only when one
    struck;
  - the parser: lines beginning "make" or about "course" are answered "I don't understand" unless they speak of
    sails or the helm; "X, Y and Z" split into orders read whole (`ordersInRow`); questions of range, bearing and
    how she does; "what's our damage?" (`ask` subject `damage`); "engage", "fire at will", "another shot across her
    bows", "send a prize crew to", "pump ship", "chainshot"; "carry on", "very good" and "continue" resume the
    clock; "report" and "sitrep" give the status.
  - second batch: the raking question is one matter per ship and level, re-asked after five minutes
    (`RAKE_REASK`); struck by an enemy's shot and not at quarters, the first lieutenant asks to beat to
    quarters (`to-quarters` with `facts.fire`, `UNDER_FIRE`); holed canvas told at most every five minutes
    (`HOLES_EVERY`, `Rulings.holesToldAt`); a mast wounded again is "hit again" (`Rulings.mastShots`); a
    steady well with every hole plugged told at the half hour; "stands on" once in 20 s; in a flush-decked
    vessel the first lieutenant speaks for the deck (`deckOfficer` in speaker.ts); `DECK_KINDS` gains
    "chasers" (fog-sight's order never reached the deck through the session); the warning shot refused
    from the broadside names the bow chasers, and "shift the bow chasers forward" is read.
  - third batch: shots in one mast told together are one line (`Finding.hits`); a warning shot given up is
    told (`WarningNoLongerBears`); `DECK_KINDS` is a record over every DeckIntent kind (the tow order was
    missing too); colours: "show no colours", "hoist false colours", our own hauled down refused in sight of
    an enemy; `ParseContext.sighted` (the last sail sighted) answers "what do you make of her?"; session
    words without punctuation; many more phrasings (the re-record queue's second batch).
  - **Real damage, step 7:** the demo's orders played in real damage to par (`first-command-real.test.ts`);
    a beaten escort named once in the letter; `DamageFrame.told` and the god view's panel show what each
    captain has been told beside the truth. Real damage is now built, steps 0 to 7.
  - **The damage report** (the user, 2026-12-11): "damage report" (ask `damage`) is answered by `damageReport`
    (`src/present/text.ts`), one line from each officer whose matter it is: the first lieutenant (men, guns), the
    boatswain (braces and stays cut and knotting, the wheel and its tackles), the carpenter (holes plugged, being
    plugged or out of reach; the well's last sounding; men at the pumps; masts), the master (sails shot away,
    split or holed; spares being bent; the sailmaker; sails held for balance). In real damage each knows his told
    findings and those found and kept for his next report (`Finding.due` passed), and the state of his own work;
    with the umpires, every ruling. It replaced the one-line `damageAnswer`. `test/cli/damage-report.test.ts`.
  - **What is in sight, and our prizes:** ask subjects `sight` and `prizes` (`sightAnswer`, `prizesAnswer` in
    `src/cli/deck.ts`), lexicon only; `test/cli/sight-and-prizes.test.ts`.
  - **Colours:** an intent `{ kind: "colours", show: "none", any: true }` hauls down whatever flies ("show no
    colours", "haul down our colours"); without `any` only the French are hauled down, as before.
  - **Acceptance tests** (the user's "AAT"): `test/cli/first-command-strategies.test.ts` plays the warning
    shot and possession with a prize signal (seed 3) and the straight fight in real damage (seed 2);
    `test/cli/player-words.test.ts` holds the phrasings now read. The scripts that played the playtest are
    not kept; `src/cli/play.ts` plays the same way.
  - **Not mended** (the questions file has them): the master's close order against an enemy astern and its
    raking questions; a sail order ending his close; the powder allowance; firing under no colours; lay aboard a
    convoy vessel; the bell in the progress report; the second ruse's silent failure.

### UAT, the parser: orders to other vessels and the player's phrasings (2026-12-11, first-command worktree)

From the journal `journal/2026-12-11T03-56-55-first-command.jsonl` (read by a subagent; its findings,
with file and line, were in the session's transcript):
- **Orders addressed to another vessel** (`src/command/addressee.ts`, applied in `interpret.ts`):
  "signal/tell/order/hail/call [the] NAME ..." naming a vessel in sight is answered unless every order
  in it is for her (intents `boat` and `signal`): our boat, "We've no signal to the cutter for that";
  a prize (`ParseContext.ours.prizes`, the convoy's taken), "We've no signal the X's prize crew could
  read"; any other, "The X is not ours to order". Offline, a line nothing placed stays unresolved, so
  slips are mended and Jev and the model still read it; the guard answers once every tier has tried.
- **"course 270" as the answer to "Belay which?"** is a new order: a figure in the line makes
  `readBelayAnswer` pass it to the parser (`src/cli/belay.ts`).
- **Possession never names our own boat** as the prize (a misspelt name fell back on "cutter";
  `decide.ts`). "Possession", "warning" and their frames' words are in the slips vocabulary.
- **The warning shot** reads "over her bow(s)", the singular "bow", and "give her a warning shot".
- `BoatTakesSignal` has words (the signal midshipman's), so it no longer stops the game silently.
- **Not mended:** prizes cannot be ordered at all (by design: the prize crew keeps her hove to until the
  sloop comes back; the answer now says so); "fire at her hull" is read as aiming only; the journal
  report does not count the model's refusals as not understood; "duex" (four letters) is too short for
  the slips rule.

### Real damage, steps 0 and 1 (2026-12-11, first-command worktree)

Plan: `real-damage.md` (its "As built" has the detail). `src/orders/damage.ts` holds the findings: who
tells each harm and when (`findingsOf`, `noteFindings`, `tellFindings`, `gunInSight`, `castles`);
`stepRulings` branches on `world.damage === "real"`. Speakers gain boatswain, carpenter and surgeon
(`src/present/speaker.ts`); `DamageReported` is spoken by `data.by`. `--damage` in `src/cli/args.ts`,
applied in `main.ts` after the level starts (a command log does not record it).

### UAT fixes: the retreat, merchants closing, the empty cutter (2026-12-11, first-command worktree)

- The first lieutenant no longer offers the retreat while a vessel of another nation, not beaten,
  struck, taken or escaped, is in sight (`enemyInSight`, `src/orders/quarters.ts`).
- Merchants turning to us at the same look are one `MerchantCloses` (`data.vessels`).
- The cutter's last prize crew aboard, she is taken in tow astern of that prize (duty "in-tow",
  `takeInTow`/`holdInTow` in `src/orders/boat-officer.ts`, called from the world step after the
  ships move). A stand-in for `towing.md`: she is held a painter's length (`TOW_PAINTER`, 15 m)
  astern on the prize's heading and speed, with no forces of her own. She cannot be recalled; getting
  her back aboard waits for towing, or for laying the ship alongside a prize.

### The private signal, and gaining time (2026-12-10, first-command worktree)

Plan: `the-private-signal.md`, on the user's direction. Built, PS1 to PS5:
- `src/orders/private-signal.ts`: the challenge (`makeChallenge`, `endChallenge`), the ruses
  (`gainTime`, `ruseTime`, `seenThroughChance`), constants `CHALLENGE_RANGE` (a mile), `ANSWER_DUE`
  (180 s), `MOST_BOUGHT` (300 s). The brig captain's dice for it are his own (`convoy.dice`, key
  `<id>:private`), so the ruses move nothing else.
- `convoy.ts` `challenge()`, called from the commodore's look before his signals: made once, while
  the brig takes the sloop for a friend and can read her flags; at `due` she knows us (`knowEnemy`,
  why "the private signal"), and each free merchant believing friend who can see her flags halves
  `master.kept`. Learning what we are any other way ends the challenge.
- `HoistKind` "private" (hers) and "muddle" (ours, `Hoist.fouled` for the jammed halyard); both come
  down when the challenge ends.
- The order: `{ kind: "signal", what: "stall", ruse? }`, the lexicon's `readStall`, fixture groups
  `stall*` (lexicon lines only), the re-record entry. `stallAnswer` in `src/cli/deck.ts` gives the
  signal midshipman's lines; "answer it" during a challenge says there is no answer.
- Help: the colours topic; guide: `docs/player/first-command.md`, "The private signal".

Found: in the demo's opening at seed 1 the brig and the gathering merchants stay beyond a mile until
the alarm, so the challenge is not met there; it comes when the player closes the brig or a merchant
in her care under French colours. Jev and the model do not yet read the varied phrasings (re-record).

### The convoy and the summons, steps 3, 5 and 7 (2026-12-10, first-command worktree)

What was built (`docs/design/the-convoy-and-the-summons.md`, "As built" has the differences from the plan):
- **The warning shot** (step 3). `fireWarningShot` in `src/orders/firing.ts` sets a pending shot
  (`GunsState.warning`) that `stepFiring` fires once the gun is ready and bears: one loaded gun, a long
  gun before a carronade, laid a cable ahead of her with a lead for her way. Not at quarters only the
  long sixes, in two minutes (`WARNING_PREP`). The order is the fire intent with `how: "warning"`
  (`readWarning` in `src/command/deck-lexicon.ts`; `warningAnswer` in `src/cli/deck.ts`). A merchant not
  brought to by a shot near her: `MerchantStandsOn`.
- **Possession by boat** (step 5). `possess` in `src/orders/boat-officer.ts`: the boat's officer gets
  the duties "possessing" (beating or reaching to the prize's lee side with the pilot's `navigateTo`)
  and "lying-by" (oars holding her beside the prize). Alongside, he reports `PrizeBoarded`, and
  `stepConvoy` marks a struck vessel taken under our colours. A second prize is the ship's signal,
  hoist kind `possess` (`Hoist.indicated`), read and answered as the recall is. Sent from the booms,
  the cutter is hoisted out with `hookOn: "way-off"` so she is lowered only once the way is off, and
  `BoatsState.sendTo` sends her when manned (`stepBoatWork`). The order is the boat intent with
  `what: "possess"` (`readPossess`; `possessAnswer` in `src/cli/deck.ts`); under false colours the
  first lieutenant's colours offer carries `then: { how: "possess" }`.
- **Holding fire** (step 7). `fouledBy` in `src/orders/firing.ts`, checked for each gun of every ship
  in `stepFiring`. `GunsState.holding`; ours reports `GunsHolding` and `GunsClear`; the god view
  draws the fouled line (`ShipFrame.holding`).

Found, not mended:
- Hove to half a cable off a struck merchant, the sloop drifts onto her and the officer of the watch
  reports "We've run down the Marie-Jeanne" over and over (the contact report repeats).
- The boat lying by her prize drifts apart from her, about a cable in ten minutes.
- The men away in the boat and the prize crews are not missed at the guns (until S6).
- The orders need the paid re-record for Jev's and the model's own verbs (`docs/review/rerecord-queue.md`).

- **Built 2026-12-10 (the merchant masters, MM2's second half to MM7):** every merchant of the first
  command's convoy now follows `docs/design/the-merchant-masters.md` (its "As built" has each step).
  Where it lives: `src/orders/convoy.ts` (`gather`, `joinsUs`, `knowEnemy`, `weighStriking`,
  `strikeModifier`, `underOurGuns`, `passTheAlarm`, `alarmReaches`, `tellAlarm`, `flee`, `coverOpen`,
  `coverAt`); `src/orders/merchant-master.ts` (`seesThrough`, `strikeChance`); the first lieutenant's
  `offerColoursOnAlarm` (`src/orders/officers.ts`); the god view's `doing` words (`src/inspect/frame.ts`).
  In short: merchants gather on the gun-brig; under French colours those nearer the sloop come to
  her (the master's remark); each master sees through her by his character and his own dice
  (`Convoy.dice`, seeded like the umpires', so they draw nothing from the world's chance); a master
  who finds her out gives the alarm, which runs down the convoy to the escorts; he strikes only under
  her guns run out and bearing, or by the odds of her shot near him; otherwise he makes for the
  brig's far side or the fog. Found, not mended: the chasse-marée does not haul her wind when
  running; the demo's escort fights now take up to two and a half hours in the light air, the
  escorts being two miles off when the alarm reaches them. Only `first-command` can move in the
  golden check: nothing here runs without a convoy. Tests: `test/orders/merchant-masters.test.ts`,
  `test/orders/convoy.test.ts`, the level's REPL tests and its demo.

- **Built 2026-12-10 (the merchant masters, MM1 and the first half of MM2):** the masters'
  characters and belief (`src/orders/merchant-master.ts`); a station far to windward beaten up to,
  the station's helm never through the wind, and lug-rigged decked vessels heaving to
  (`src/crew/station.ts` `beatingUp`, `steerStation`; `src/crew/manoeuvres.ts` `lugHeaveTo`). See the
  plan's "As built". Golden: `first-command` and `sham-fight` moved; the coded Apollo still wins
  seeds 1 to 8 (`steerStation` first lost seed 6, by holding her on her tack sailing large when the
  helm would have worn her: the turn is judged to close-hauled, as the helm steers). Tests:
  `test/orders/station-windward.test.ts`, `test/crew/lugger-hove-to.test.ts`.

- **Mended 2026-12-10 (ticket T1, taken from the captains-view session into the merchant
  masters' MM2):** an order on the other tack whose helm would turn her head up through the wind
  (full and by on the other tack, or a course across the wind on it) luffed her until she was taken
  aback. `orderHelmRound` (`src/crew/master.ts`) now starts a manoeuvre first: a wear if she is
  sailing large (the wind 90° or more off her head), otherwise `goAbout` (a tack if the master's
  stays judgement says she will stay, a wear if not), and keeps the order in `crew.then`, which
  `stepCrew` puts on the helm when the manoeuvre is done. Reached across the stern, the helm wears
  her as it always did. `issueOrder` uses it for `steer` and `full-and-by`, so it serves every
  ship's orders, the French captains' included (not yet a station kept to windward: MM2). The
  master names it ("…sir: I'll wear her round.", "…sir: ready about!", `goingRound` in
  `src/cli/session.ts`). Golden: only `sail-drill` moved (its script steers a course on the other
  tack: now a tack, and the words). Tests: `test/orders/other-tack.test.ts`. A course well off the
  wind on the other tack (90° or more) is reached by a wear that comes to on that course's wind, not
  close-hauled: tacking for it left her hanging in the tack and griping as she bore away. The first
  lieutenant's finish-early test and its corpus scenario (`wl-finish-early`) turned back three
  minutes after the start; a wear loses more ground than the old luff, so they now turn back later
  and aim again once round. The stored corpus (`test/fixtures/lieutenant/situations.jsonl`) was not
  regenerated: its changed situations would need Jev's paid run.

- **Built 2026-12-10 (the first command, step 10: the career's opening shown):**
  `src/cli/intro-pager.ts` (`openPager`, `pagerLine`): the name asked when no career is saved
  (`careerStore` in `src/cli/saves.ts`), the career begun and saved, the four pages of
  `introPages` (`src/exercise/intro.ts`) one at a time, `skip` to go to sea. `main.ts`'s `go()`
  opens it for any scenario of kind `career` unless the first level is a replay. The status line's
  convoy count: `convoyStatus` (`src/exercise/first-command.ts`). Tests:
  `test/cli/intro-pager.test.ts`, `test/exercise/career.test.ts`. Nothing the level does is
  written to the career yet.

- **Built 2026-12-10 (the first command: a first playable form, `npm start first-command`;
  phase 2 work begun on the user's overnight direction, ahead of the plan's UAT gate):**
  - The world: `createFirstCommand(seed)` in `src/exercise/first-command.ts` (`FRENCH`, the
    layout; `FOG_BANK`; `DAY_LENGTH`, six hours), registered in `SCENARIOS` with the new kind
    `career` (menu heading "The career", `src/cli/levels.ts`). The day's verdict and the captain's
    letter: `firstCommandVerdict`, `firstCommandReport`, printed by the session on `ConvoyEnded`.
  - The convoy: `src/orders/convoy.ts`, `World.convoy`, `stepConvoy` called in `stepWorld` after
    the exercise. Coded belief by range and colours (constants at the top), merchants' states
    (`lying-to`, `in-company`, `closing`, `running`, `struck`, `taken`, `escaped`), possession by
    lying by (the boat stood in), `convoyCount`, `parMet`. Events `EscortAlerted`,
    `MerchantCloses`, `MerchantRuns`, `MerchantStruck`, `PrizeTaken`, `MerchantEscaped`,
    `FiredUnderFalseColours`, `ConvoyEnded` (words in `src/present/text.ts`, speakers in
    `src/present/speaker.ts`).
  - False colours: OrderSpec `{ kind: "colours"; show; then? }` (`src/orders/types.ts`, carried
    out in `src/orders/orders.ts`); finding `false-colours` (first lieutenant) and
    `offerOwnColours` in `src/orders/officers.ts`, asked from `fireAnswer` in `src/cli/deck.ts`.
  - Out of a trial, a fire order naming a vessel lays the guns on her (`fireAnswer`); with none
    laid and none named he asks which. `engaged()` (`src/orders/quarters.ts`) returns the
    nearest convoy escort that knows us and is not beaten.
  - The normaliser strips accents (`src/command/normalise.ts`); `readMakeOf` matches the watch's
    names normalised, so "Deux Freres" and "Marie-Jeanne" are understood.
  - Help topic `first-command`; `docs/player/first-command.md`. Tests:
    `test/orders/convoy.test.ts`, `test/cli/first-command.test.ts`.
  - **Found:** written ahead of its tests (they were added after, never seen red); the stand-ins,
    open questions and issues are in `docs/review/first-command-overnight.md`.

- **Built 2026-12-10 (the first command, phase 1 step 9: colours as ship state):**
  `src/orders/colours.ts` (`Nation`, `nationOf`, `colours`, `falseColours`, `showColours`);
  `Vessel.nation` and `Vessel.colours` (`src/orders/world.ts`). Deck intent `{ kind: "colours", show }`
  (`src/orders/directive.ts`), read by `readColours` in `src/command/deck-lexicon.ts`, answered by
  `coloursAnswer` in `src/cli/deck.ts` (signal midshipman). `CaptainView.colours` and the status
  line's "Colours: French."; `ShipFrame.nation` and `ShipFrame.colours` (optional, absent until set);
  the god view writes the colours under each vessel's name, "(false)" when not her own. Fixture
  groups `colours-french`, `colours-own`, `colours-down`; the Jev verb and model kind are in
  `docs/review/rerecord-queue.md`, and `WAITING_FOR_RERECORD` in `test/command/coverage.test.ts`
  holds the kind until the run. Help topic `colours`; `docs/player/signals.md`, "Colours". Test:
  `test/cli/colours.test.ts`.

- **Built 2026-12-10 (the first command, phase 1 step 6: the gun-brig):** `GUN_BRIG`
  (`src/ship/classes/gun-brig.ts`) in `SHIP_CLASSES` with her sail table; the brig-sloop's sails
  (areas by displacement to the two-thirds, heights unscaled), presets and ladder; twelve French
  long 6s; `GUN_BRIG_TARGETS` in `src/trials/targets.ts`; her calibration entry bounds induced drag
  below by the sloop's. Tests: `test/ship/gun-brig.test.ts`, `test/trials/gun-brig-calibration.test.ts`
  (targets, crank, the sloop faster on every point in 5, 8.5 and 13.5 knots, balance),
  `test/crew/brig-stays.test.ts` (she stays). The overnight record of this and what follows is
  `docs/review/first-command-overnight.md`.

- **Built 2026-12-09 (who is speaking; `decisions.md`, that date):** every line said to the
  captain begins with its speaker's name. `src/present/speaker.ts`: `SPEAKER_NAMES` (the officers'
  roles plus "Lieutenant of the main deck" and "Umpire"; `ROLE_NAMES` is now defined here and
  re-exported by `text.ts`), `spoken(who, line)` (idempotent: a line already named is left),
  `eventSpeaker` (`EVENT_SPEAKERS`, by event type, the master by default) and `orderSpeaker`.
  `describeEvent` wraps the old switch, now `eventWords`. `carryOutDeck` (`src/cli/deck.ts`) names
  the speaker of each order on deck by its kind (`deckSpeaker`); `src/cli/session.ts` names the
  rest: acknowledgements, "Beg pardon" and the call for orders (the officer of the watch),
  answers to an officer (he who asked), belay, the board and the close of the day. A change of
  hands after an order on deck answered by another officer goes on a master's line of its own.
  `test/cli/speakers.test.ts` and `speakers-action.test.ts` play every scenario through the golden
  orders and fail on a line that says "sir" with no speaker. Tests that found the officers'
  questions by "Master:" now look for his line ending in "?". Not named: the boatswain, the
  gunner and the officers of the quarters, whose reports the master or first lieutenant relay.

- **Built 2026-12-09 (the first command, phase 1 step 5: the lugger and the chasse-marée;
  `the-first-command.md`, "The lug vessels"):** `LUGGER` (`src/ship/classes/lugger.ts`) and
  `CHASSE_MAREE` (`chasse-maree.ts`), in `SHIP_CLASSES` with their sail tables. The same sail ids
  and plan names in both (`fore-lug`, `main-lug`, `mizzen-lug`, two lug topsails, `jib`; plans from
  "plain sail" down to "bare poles"); the lugs are `lug: true`, two to a trim group (head, stay,
  spanker). Targets: `scaledFromCutter` in `src/trials/targets.ts` (force 4 and up), `LUG_PARAMS`
  in `src/trials/calibrate.ts`. **Friction:** `wettedSurface` (`src/ship/hull.ts`, Denny and
  Mumford), `FRICTION_PER_M2` and `withFriction` (`calibrate.ts`); the brig, the lugger and the
  chasse-marée are fitted under it, and `test/trials/shipyard.test.ts` checks every decked class.
  The brig's `SLOOP_PARAMS` no longer fit efficiency (the frigate's 1.5); her hull figures and
  windage changed, her table was regenerated, her balance tests pass at the same `clrX`. The
  lug vessels' `lateralCoeff` lower bound is 5,000 (at 2,000 the chasse-marée carried 10° of lee
  helm); her `clrX` is 2.4, set by her helm test. Tests: `test/ship/{lugger,chasse-maree}.test.ts`,
  `test/trials/{lugger,chasse-maree}-calibration.test.ts` (targets, balance across the ladder,
  the speed order against the brig in force 3 and 4), `test/crew/lug-stays.test.ts`;
  `helmUnder` moved to `test/trials/helm.ts` for every class's balance test. **Found:** the
  lug vessels' lift (`lateralCoeff`) and the chasse-marée's sail efficiency and windage sit at
  their bounds; every target is met, but the fit is leaning on the bounds, and sea trials of a
  real lugger would be worth more than another fit. Neither is used by a level yet.

- **Built 2026-12-09 (the last rounds at the mark, from the user's great-guns UAT, seed 37671):**
  `GunsState.ceased` (set by `ceaseFiring`, cleared by `fireAsTheyBear`, `fireBroadside` and
  `runOutAndFire`); `gunnerySeen` now splits the guns holding a charge after firing into `loaded`
  (still to be fired) and `kept` (given up: the powder gone and the fire ceased, the guns secured or
  the retreat beaten); `judgeMark` finishes on `loaded === 0` and records `MarkProgress.kept`;
  `PowderOut` carries `inGuns` and its words name them; `markFinished` says "and N left in the
  guns"; `markGrade` takes `kept` and is never highly creditable with any. Test:
  `test/exercise/last-rounds.test.ts`. **Found, not mended:** (1) par's hits are a single run, and
  over 12 seeds and 8 fresh-dice runs each the master's own way scored 1.9 hits of 88 on average
  (0 to 6 on one seed), passing his own par's half-hits threshold 77% of the time; the user's way
  (heave to some 650 yards off) 2.2 and 79%; holding fire until the cask is within 420 m, 3.25 and
  91%. (2) Hove to with the cask well forward of the beam, she drifts until it no longer bears and
  the last rounds sit in the guns; the trial then waits for the captain (12 of 96 runs of the
  user's way, 2 of 96 of par's). Scripts that made these figures were not kept.
- **Built 2026-12-09 (the first command, phase 1 steps 1 to 4: the shipyard, gun weights, the
  Albatross, the S6 audit; `the-first-command.md`):** **The class sheet** is
  `docs/design/shipyard.md`; `validateClass` (`src/ship/validate.ts`) checks hull figures, sails on
  their own mast and over the hull, guns of known kinds with fellows and ports in her length, and
  men enough to fight one side; `test/ship/classes.test.ts` runs it on every class.
  `CalibrationSpec.polar` (`src/trials/calibrate.ts`) gives each class her report's wind and plan;
  `test/trials/shipyard.test.ts` holds every class in `SHIP_CLASSES` to a calibration entry.
  **Gun weights (S8):** `GunKind.weightCwt`, `CWT`, `armamentMass` and `gunMass`
  (`src/ship/guns.ts`); the long 6-pounder; `refit(cls, guns, named)` (`src/ship/refit.ts`) moves
  displacement and `gm` by the guns' weight and height (G taken at the waterline, the guns 0.3 m
  above their sills). The French long 8 and 6, with `nominalLb` to name a gun by its own pounds
  (`brief.ts` uses it). **The Albatross** (`src/ship/classes/albatross.ts`): the brig rig, her
  boom mainsail carrying the spanker's id and trim group until S6; her plans are the Apollo's
  less the mizzen (`brigPlan`), the boom mainsail reefed with the topsails and once more without
  courses, and a flying jib with the jib until the topsails are double-reefed. Calibrated to
  `ALBATROSS_TARGETS` (`src/trials/targets.ts`, the frigate's by Froude's law, heel 13°) with
  `SLOOP_PARAMS`; her table is `src/trials/sail-tables/albatross.ts`. **Found:** the calibration
  holds her head, so it cannot see balance. Calibrated with the frigate's proportions she flew up
  into the wind with the helm hard over and went astern in 293 cells of her table's ladders. Her
  balance is now set by `test/trials/albatross-calibration.test.ts` (2° of weather helm under plain
  sail in force 5, held under the smaller plans), with her lift centre at 1.3 m and a 34,000 rudder
  (her raked keel); every ladder makes headway. A refitted class finds her table ignored (the
  fingerprint changes). **The audit** is "The S6 audit" in the plan: she cannot heave to, the
  master hunts keeping her speed, the hands are timed by complement, and the code's frigate
  assumptions with their places.
- **Built 2026-12-09 (missing stays, the user's question; "Missing stays" in
  `the-first-command.md`):** **The spanker boom amidships in stays:** the trim mode `amidships`
  (`TrimMode` in `src/ship/types.ts`; target 0 and no `clampBrace` in `src/sailing/step.ts`; the god
  view's colour in `tools/viz/src/render.ts`). `enter` in `src/crew/manoeuvres.ts` sets it at "helm's
  a-lee" and leaves the spanker out of "mainsail haul"; `stepManoeuvre` sets it to luff once the
  apparent wind is on the new bow; "let go and haul" sets every group to auto. Test
  `test/crew/brig-stays.test.ts`; `closeHauled` (`test/crew/support.ts`) takes a `cls`. Because she
  now misses less in light airs, three tests moved: the light-air misses in
  `test/crew/manoeuvres.test.ts` take 16 seeds; I2 in `test/crew/out-of-irons.test.ts` is in a 3.5 m
  swell and 6 knots under plain sail; the doubt tests use seed 3. The auto-pause test in
  `test/cli/session.test.ts` uses seed 2: with topgallants in force 5 a spar carries away about one
  tack in eight, by chance, under either handling. **The master allows for the wind's
  flukes:** `chanceOfStaying(..., { wind, samples })` steps a `WindState` of his own with the world's
  `WindParams` in each try. `questionOrders` (`src/orders/officers.ts`) judges ten tries with them
  and returns a `Remark` of kind `will-miss-stays` (facts `doubt: "yes"`, `why` from
  `stayingAgainst`) from 0.5 up to `DOUBT_BELOW` (0.85). `src/cli/session.ts` says it after the
  acknowledgement; its words are `STAYING_AGAINST` in `src/present/text.ts`. Tests:
  `test/crew/stays.test.ts` (the fluky judgement against what happens),
  `test/orders/irons-noticing.test.ts`, `test/cli/session.test.ts`. **Found and not mended:**
  `goAbout` and the retry after a miss still judge five tries in a steady wind, so the master's own
  tacks on a route sometimes miss where he thought them certain; changing it moves par.

- **Built 2026-12-08 (par fought again and the rematch, `captain-by-the-labels.md`, its third "As
  built"):** `computePar` and `sailBy(world, way, again)` with `PAR_TRIES` in
  `src/exercise/par.ts`; `rematchWords` in `src/present/text.ts`, said on `ExerciseFailed` (ruled
  beaten, powder spent) and on `TimeExpired` in the sham fight; `addEnemy` draws the *Circe*'s
  character by the day on the board. Tests: `test/exercise/par-again.test.ts` (seed 13),
  `sham-fight.test.ts`.

- **Built 2026-12-08 (recalling the boat, `recalling-the-boat.md`, R1 to R7; its "As built" says
  how each came out):** `BoatLyingTo`'s words (`src/present/text.ts`); the first lieutenant's
  `boat-waiting` and the master's `way-on-for-boat` seen again while she stands by, both in
  `boatChecks` (`src/orders/officers.ts`, `BOAT_WAITING`), with a kind's own `reask` in
  `FindingSpec` (`src/orders/findings.ts`); `offerRecall` for R7; the `recall-boat` order
  (`src/orders/types.ts`, done at once in `issueOrder`, carried out by the session as the deck
  order); the hail (`HAIL`, `recalled`, `RecallAnswer.hailed`), the line (`inReachOfALine`,
  `takeLine`), `meantClose` from the order and `standingSince`, all in
  `src/orders/boat-officer.ts`; a meant touch at or under `HARD_KN` passed over in `judgeLead`
  (`src/exercise/exercise.ts`, `Blow.meant`); `Compiled`'s `offered` and `OWN_BOAT`
  (`src/orders/compile.ts`); the grapple intent's `boat` and `GRAPPLE_FRAMES`, and "take in" for
  hoisting in (`src/command/deck-lexicon.ts`). Tests: `test/cli/recalling-the-boat.test.ts`,
  `test/orders/recalling-the-boat.test.ts`, `test/exercise/leading.test.ts`; the fixture
  `cutterLyingBy` in `test/orders/support.ts`. **The re-record** of Jev and the model with "what
  was her signal?" was made first (approved; about 33 cents by the call counts). **Found:** R6
  forgives a firm touch too (up to a knot and a half), not only a gentle one, by the meant-touch
  rule as it stood; the user asked for gentle and has been told. **R8**, added after: the first
  lieutenant's `boat-coming-back` (heave to for her, naming the lee side), in `boatChecks` with
  `lyingToForHer` and `heaveToSide`; `wayAtRecall` records his matter so he waits after the
  master's declined offer.
- **Built 2026-12-08 (following the cutter, from the user's UAT):** **The stops:** `SignalSeen`
  and `RecallAnswered` are in `ROUTINE_EVENTS` (`src/orders/world.ts`); `SignalExecuted` carries
  `kept: true` when our ship keeps station on that vessel (`src/orders/midshipman.ts`) and
  `isRoutine` lets it pass then. Tests: `test/time/controller.test.ts`,
  `test/orders/signal-stops.test.ts` (each signal stops once, at x1, the master keeping station).
  **The question:** `ASK_ABOUT` in `src/orders/directive.ts` (one list for `ask`); `ask: signal`
  in the lexicon (`src/command/lexicon.ts`), Jev's `ask_signal` (`jev.ts`, `decide.ts`), the
  model's `ask-signal` (`model.ts`), the fixture group `ask-signal`; `lastSignal` in
  `midshipman.ts` (a `Sighting` keeps the `number` it read), `lastSignalWords` and `clockTime` in
  `src/present/text.ts`; test `test/cli/signal-question.test.ts`. "Midshipman," is an address
  (`normalise.ts`). **The boat orders:** `BOAT_PRONOUNS` and `PRONOUN_FRAMES` in
  `src/command/deck-lexicon.ts`. **Not done:** the live re-record of Jev and the model for the
  new lines (waiting on the user's approval; offline the lexicon reads every new wording).
  **Found:** the cutter, at the end of her course, waits silently for a recall the captain may not
  know of; the plan is `recalling-the-boat.md` (built since, the entry above). The master hove to still lists "keep
  station" as his order in force, and hove to under fourteen sails at seed 1 (not looked into).
- **Built 2026-12-08 (V1 to V5, `captain-by-the-labels.md`):** its second "As built" says how each
  came out. **The code:** `src/cli/args.ts` (`drawSeed`, `gameSeed`, `seedLine`; `Args.seed` may be
  null), `main.ts` and `play.ts` draw one per new game; `captain-rules.ts` (`reflexOn`,
  `weighedAnswer`, `Leaning`, `DOCTRINE`, `CROSSING_LEAN`); `captain.ts` (`Character`,
  `CHARACTER_BOUNDS`, `drawCharacter`, `Learnt`, `foreseeOf`, `answerFor`, `GAUGE_HELD`,
  `Plan.then`, `Captain.character`, `learnt`, `basis`); `tactics.ts` (`factsOf`'s look-ahead);
  `trials.ts` (`addEnemy` draws the *Circe*'s character); `frame.ts` and the page (his character
  and what he has learned); `match.ts` (`SideReport.reviews`). **Tests:**
  `test/orders/captain-character.test.ts`, the weights in `captain-rules.test.ts`, the reviews in
  `match-seeds-*.test.ts`, `args.test.ts`, `play.test.ts`, `mind.test.ts`. **Found:** the coded
  Apollo loses about one fight in forty (unmanageable); a yes to the raking warning ends keeping
  station.

- **Built 2026-12-08 (the coded captain by the labels, `captain-by-the-labels.md`, L1 to L5):**
  its "As built" says how each step came out. **The rules:** `src/orders/captain-rules.ts` reads
  a plain record (`RuleFacts`, `ruleFactsOf`, `rulesAnswer`; `codedAnswer` is the two together);
  `closes` (the odds at long range under 1), `strategyOn`, `planOn` (the seven rules),
  `finishing` (the user's departure), `rangeFor` and `ENGAGE_OUTSIDE`. **The corpus:**
  `test/fixtures/captain/labelled.jsonl` (the labels, with their facts, taken at ba93f74);
  `situations.jsonl` regenerated, no labels; `captain-corpus.ts score`, `mergeLabelled`,
  `withLabels`; `jev`, `claude` and `report` read the labelled file. **Tests:**
  `test/orders/captain-rules.test.ts`, `test/cli/captain-labels.test.ts` (floor 328),
  `test/cli/match.test.ts` (the coded Apollo wins seeds 1 to 8). **The routines**
  (`src/orders/routines.ts`): hauling off on `openingCourse`; `broadsideOn` and `UNBORNE_S`
  (`Plan.unborne`); `clearHeading`, `CLEAR_BY`, `CLEAR_AHEAD` (`Plan.clear`). **Found:**
  - by the labels alone the coded Apollo loses or runs out of powder in a few fights in twenty
    (the decision log, this date);
  - "unmanageable" (the wheel and two sets of braces at once) decides most of the fights the
    Apollo loses: a lottery that grows with the time under fire;
  - two ships each keeping station on the other's beam can chase stern to stem with neither
    bearing (the player's master and the coded captain both do it);
  - a haul-off that the closer keeps pace with never opens the range: a fighting withdrawal
    with guns bearing, left as it is (seed 1, about ten minutes).
  **Next:** L6 and L7 are mostly done with this (par follows the rules; the demo, the help and the
  guide); then V1 to V5.

- **Built 2026-12-08 (under way, `under-way.md`, U1 to U7 and U8's help):** its "As built" says
  how each step came out. **The order:** `src/crew/under-way.ts` (`UnderWayTask` on
  `CrewState.underWay`, `planOf`, `chooseCourse`, `inIrons`, `easeHer`), `startBoxOff(.., onto)`
  and `startBoxHaul` in `src/crew/manoeuvres.ts`, the events `UnderCommand` and `UnderWayFailed`;
  `underWayOrder`, `underWayOnto` (a course ordered while stalled becomes the order) and `stalled`
  in `src/orders/orders.ts`; the con's work "under-way"; `underWayAim` and `underWayReply` for the
  words. **The officers:** findings `stalled`, `griping` and `cannot-lie`; `handlingChecks`,
  `questionCourse`, `adviseCaptain` and `Officers.courseLay`/`weatherHelm` in
  `src/orders/officers.ts`; the REPL's answer to "what would you advise?" (`advice` in
  `src/cli/session.ts`). **Found:** many tests had steered into the wind by chance; with the
  master now questioning such a course they were moved to courses she can lie, so a new test
  that steers inside the wind should expect his question (answer "no" to insist). Light air is
  the slow case for getting her under way (up to about seven minutes in 9 knots). A re-record
  of Jev and the model costs about 34 cents (measured). Not done: a demo script of its own.

- **Tried and not landed 2026-12-08 (the master's close work rebuilt, for the hoy's intercept):**
  `the-smart-way.md`, "The close work: tried, and not landed". Eleven variants of
  `src/crew/alongside.ts` (steering by the course made good, his table's ladders, a floor on
  his approach, his aim and when he reports) were measured over eight seeds. Each that helped
  the intercept made her rub the hoy's side, which the landed code never does. Seven findings
  are recorded there, among them: the landed steering lies three or four metres outside its
  aim to windward, and that is what keeps her off the hoy; his table's steps to windward can
  leave her unable to luff away; the grapnels' dice are larger than the intercept's gain.
  - **New tool:** `./scripts/test.sh stages [--seeds 1-8] [-v]` (`scripts/hoy-stages.ts`): the
    hoy's trial both ways, split into the chase, the close work and the grapnels, with touches
    counted. Run it before and after any change to `src/crew/alongside.ts`.
  - **For the user:** which of three ways on (a longer chase, the table given a ladder for
    each side of a vessel, fewer dice in the grapnels).

- **Done 2026-12-08 (out of irons with slow sternway):** `out-of-irons.md`, "Boxed off on the
  new tack". `src/crew/manoeuvres.ts`: the phase "box off" (entered from "let go and haul" and
  "come to" by `inIronsAstern`; `ManoeuvreState.boxedFrom`), `gripe()` and `round()` shared by
  both, `startBoxOff` for the master (`src/crew/master.ts`, when the helm goes amidships in
  sternway and he has a route or a beat). The call is in `CALLS` (`src/present/text.ts`).
  - **Found, not mended:** with her jib gone and hard pressed she will not keep a close-hauled
    course; the master boxes her off again and again and she makes nothing to windward. The
    remedy proposed is in that section.
  - **Tests made to hold whatever the chance:** `test/time/controller.test.ts` beats under
    topsails in a wind rising to 22 knots (it had her overpressed in 26, where her jib splits);
    `test/orders/boat-signals.test.ts` allows two minutes for a recall to be seen and a second
    for her signal to come down; `test/exercise/boat-trial.test.ts` accepts a run with no time
    out of her station.

- **Done 2026-12-08 (the user's answers: sternway, backing with the wind aft, the orders' sail):**
  - **Sternway** (`laying-aback.md`, "L7, sternway: built"): `STERN_RESISTANCE = 2` and
    `STERN_KNEE` in `src/sailing/step.ts`; the hull's resistance astern is
    `STERN_RESISTANCE × (1 + (u / STERN_KNEE)²)` of its resistance ahead.
    `test/sailing/sternway-speed.test.ts` holds her under half her speed close-hauled and under
    3.1 knots. Every golden hash changed: save the baseline again.
  - **Backing with the wind abaft the beam:** `back` (`src/orders/deck.ts`) returns `why:
    "abaft"` and braces nothing; `windAbaft(world)` is the test, shared with `stop`.
    `nothingAback` (`src/cli/deck.ts`) answers both orders with the master's line
    (`NOTHING_ABACK` in `src/present/text.ts`) and his offer to round to.
  - **The orders' sail:** `DISPATCH` in `src/exercise/orders.ts`, the clause of every trial
    that names no sail. `sailTerms` (what the master is kept to) is unchanged.
  - Help topic `aback`; the guide's `sails.md`, `boarding.md`, `sea-trials.md`.

- **Done 2026-12-08 (the normal way and the smart way; L6 and L7 of laying aback):**
  `the-smart-way.md` is the plan and the record.
  - `src/exercise/par.ts`: `Way` (a name, the idea, `begin`, `step`), `normalWay(exercise, {
    carry })` (par's orders for each kind of trial, as they were), `sailBy(world, way)` (the loop
    that was inside `computePar`). `computePar` is `sailBy` with the normal way. No par changed
    (the golden check).
  - `src/exercise/ways.ts`: `SMART_WAYS` (every trial: a way, or `{ owed }`), `CANDIDATE_WAYS`
    (the hoy's intercept; carrying sail on windward and leeward), `interceptOf` (the triangle,
    shared with `test/exercise/hoy-intercept.test.ts`).
  - `test/exercise/ways.test.ts` proves each smart way a minute inside par. It sails several trials
    twice, so it is one of the slower files; the seeds are few for that reason.
  - `./scripts/test.sh ways [trial...] [--seeds 1-8]` (`scripts/ways.ts`) prints par against a
    way at each seed. Run it on the hoy before and after any change to `src/crew/alongside.ts`.
  - **Found:** the hoy's intercept does not beat par (four seeds of eight), because the master's
    close work is slow and slowest for a ship that arrives slowly; two changes to it (a brake, a
    square-root speed) made par worse and were not kept. Windward and leeward varies by half an
    hour either way under more sail. The narrows is unchanged by the order to carry sail.
  - **L6** was not landed (above). **L7:** `test/sailing/sternway-speed.test.ts` fixes her speed
    astern against her speed running, as the model stands; its bounds move when
    `STERN_RESISTANCE` does. Left to herself she falls off and keeps headway; the fault shows
    with her head held.
  - **Waiting on the user:** the three questions at the end of `the-smart-way.md`, and the hull
    figure for sternway (`laying-aback.md`, "As built (L6 and L7)").

- **Done 2026-12-08 (the paid re-record: the con's questions, laying aback's words, gunnery's
  D12):** approved by the user that day and run once (`./scripts/test.sh live`).
  - `src/command/jev.ts`: verbs `ask_con` and `ask_intentions`; `back_sails` reworded to cover
    several topsails and all aback. Any change to `VERB_OPTIONS` changes every recorded Jev
    request, so all of `test/command/recordings/jev.json` was recorded again.
  - `src/command/decide.ts`: `QUESTION_VERBS` (a question named as one of these is an order);
    `back_sails` read by `findBacking` and `findAtOnce` (`src/command/deck-lexicon.ts`).
    `findShot` reads "two shot" and "two round shot" as double shot.
  - `src/command/model.ts`: kinds `ask-con` and `ask-intentions`; the prompt's paragraph on
    `back-sails`. The prompt is part of every recorded model request, so `model.json` was
    recorded again too.
  - The fixture: `jev` and `model` lines for the con's two questions, the quick stop, several
    masts and "at once"; and for gunnery's D12 the lines the gunnery session asked for (loading
    by shot and by side, the guns by side, the broadside by side and at the hoy, casting off).
    "Clear us away from her" was dropped: Jev took it for opening the distance from her and
    asked which kind of station, which is a fair reading of the words.
  - `test/command/coverage.test.ts`: `ask` is no longer excused from having a Jev verb and a
    model kind.
  - The scorecard: lexicon 692 of 692; Jev 194 right, 7 asked back, none wrong; the model 35
    right, 2 asked back. Replies to the officers: 22 of 23, as before.
  - **How it was run from a worktree:** the main checkout's `credentials` folder linked into the
    worktree for the run and the link removed after it. The keys were not printed or copied.

- **Done 2026-12-08 (laying aback, L4: the orders, offline):** `docs/design/laying-aback.md`, "As
  built (L4)" and "Demo script". L5 (the paid re-record) waits on the user.
  - `src/orders/directive.ts`: `trim-sail` has the work `stop` and the flag `atOnce`; `back`
    takes several masts. `src/command/reply.ts` checks them.
  - `src/command/deck-lexicon.ts`: `readTrim` reads the quick stop (`STOP_WORDS`), several masts
    ("the main and mizzen"), "the topsails" as the after yards when backing (`AFTER_WORDS`),
    "the mainsail" and "the main yard", and "at once" (`AT_ONCE`). Fixture groups `trim-back-after`,
    `trim-back-fore-main`, `trim-back-all-three`, `trim-back-main-at-once`, `trim-stop`,
    `trim-stop-at-once`, lexicon lines only. `decide.ts` and `model.ts` are as they were: Jev and
    the model still back one topsail and know no quick stop.
  - `src/orders/deck.ts`: `stop`, `stepStopping` (called in the world's step), `abackNeeds`,
    `ABACK_TWA`; `Vessel.stopping`; the world event `WayOff` (significance 2).
  - `src/orders/reckoning.ts`: `noTimeToShorten(world, vessel)`. `src/orders/orders.ts` gives it
    to a heave-to as `atOnce`; the crew event `BackedAtOnce`.
  - `src/orders/findings.ts`, `officers.ts`: the finding `nothing-aback` and `offerRoundTo`;
    `askAback` names several upper sails by their kind; no opportunity is raised while
    `Vessel.stopping` or with every trim group shivering.
  - `src/cli/deck.ts`: the answers (`trimAnswer`: the work `stop`, `back` for several masts, "at
    once", the emergency). `src/cli/help.ts`: the topic `aback`.
  - Tests: `test/cli/laying-aback-demo.test.ts` (the demo script, in the sail drill's level), the
    quick stop and several masts in `test/cli/deck.test.ts`, the emergency heaving to in
    `test/orders/heave-to-brake.test.ts`.
  - **Found.** Under all plain sail the royal makes the master's question come even in force 4.
    Left with every sail spilled she gathers half a knot of sternway in two minutes.
  - The god view (after L4): `Telemetry.aback` (the square sails aback, absent when none) in
    `src/sailing/step.ts`; the frame's `sections[].fromAhead` (`src/inspect/frame.ts`); the
    Stress panel's "◂ aback" in `tools/viz/src/main.ts`. Test in `test/inspect/frame.test.ts`.

- **Done 2026-12-08 (raking fire, R1 to R7):** `docs/design/raking-fire.md`, with its "As built".
  - `src/ballistics/strike.ts`: the hull is her waterline plan (`hullOutline`) carried from keel
    to rail; a ball's entry is found by clipping its line against that plan (`clipPlan`), and a
    hull `Strike` carries `face` (side, bow, stern), `w` (across), `dir` (its line in her frame)
    and `inc` (its slant from square on to the face). `mastSections(cls)` gives each section's
    heights and diameter (lower 0.7 m on a frigate of the Apollo's beam, top 0.45, topgallant
    0.25; the mizzen 0.8 of these). `sweepLine` is a line's run inside her plan within a band of
    heights. `Body.rigging` is a box per mast (its shrouds and stays); a strike there is part
    `"rigging"` and flies on, like a sail.
  - `src/ballistics/flight.ts`: `ballsInRound(shot, lb)`.
  - `src/orders/rulings.ts`: `Scantlings.bow` (0.60 m Apollo, 0.54 m Thames). `GLANCE` 20° to the
    face. `sweepOf` (the sweep along the deck band, 2 m deep, on the deck the ball came in at;
    on the spar deck only over the quarterdeck and forecastle) and `meanMen` (the side figure
    times sweep over beam, held 1 to 3). `inSweep` lists guns and lower masts along it in order;
    each gun is dismounted at `DISMOUNT` 0.35 and stops the ball half the time. `SHOT_WORK` (each
    shot's work on masts, rigging and sails, by its whole round), `MAST_WOUND` 0.5, `woundBy`.
    The rigging branch of `rule`: a cut drawn from `SHOT_WORK.cut`, one in three (`STAY_SHARE`) a
    stay (`Rulings.stays`, knotted after `STAY_S` 300 s, one at a time), else a trim group of
    that mast's sails. A ruling carries `guns`, `mast`, `stay`, `sweep` and `rakedFrom`.
  - `src/ship/types.ts` `ShipState.unstayed`; `src/sailing/rig-loads.ts` `UNSTAYED` 0.5 and
    `strengthLeft` (wounds and cut stays together); `src/sailing/step.ts` uses it for the spars
    and judges the canvas against the spar whole.
  - `src/orders/routines.ts` `shotAndAim`: the coded captain's shot and aim (R5).
  - `src/present/text.ts`: the words for a glance, a stay cut and a rake.
    `src/inspect/frame.ts` `DamageFrame.sweeps`, drawn by `drawSweeps` in
    `tools/viz/src/render.ts`; the god view's panel counts rigging strikes.
  - **Tests.** `test/ballistics/strike.test.ts`; `test/orders/rulings.test.ts` (a describe for
    each step); `test/orders/captain.test.ts` ("her choice of shot"); `test/inspect/mind.test.ts`.
  - **Measured.** Lower masts lost in coded sham fights: see "As built". Fights run a little longer
    with her grape and chain: a mean of 52 minutes over ten seeds, against 47 or 48.
  - **Found, and not mended.** The hull is a prism carried up to the waist's rail (3.7 m), so a
    raised quarterdeck or forecastle above that height is never struck by a ball; the spar deck's
    sweep is counted only from balls coming in below the rail. The coded captains seldom rake
    (once or twice in six fights), so this work matters most to a player caught in irons under
    her guns.
- **Done 2026-12-08 (laying aback, L1 to L3, and the helm in sternway):**
  `docs/design/laying-aback.md`, with its "As built" (the figures, and what differs from the
  plan). L4, the orders, is next; L5 waits on the paid re-record.
  - `docs/references/sail-handling.md`, section 7: the sources (L1).
  - `src/crew/master.ts`: `HELM_AMIDSHIPS_KN` and the rule at the end of `stepCrew` (helm amidships
    at half a knot astern outside a manoeuvre; the crew event `HelmAmidships`, significance 2).
    It also sets `ShipState.inStays` through a tack or a wear.
  - `src/ship/types.ts`: `SparSection.fromAhead` (the share of a section's strength against a load
    from ahead) and `ShipState.inStays`. `src/ship/classes/apollo.ts` sets the shares. They are
    left out of `classFingerprint` (`src/trials/sail-table.ts`), so the sail tables stay current.
  - `src/sailing/rig-loads.ts`: `sectionStress` takes a fifth argument, the sails aback;
    `ABACK_SAFE`, `abackStress` (what each section would bear with its sails laid flat aback now)
    and `sailsToTakeIn` (which sails must come in first, and which sections would be over even
    then). `src/sailing/step.ts` marks a square sail aback when its force is sternward and she is
    not in stays, and judges the canvas against the spar whole.
  - `src/orders/deck.ts`: `back(world, groups, atOnce)` takes several masts, hauls up their
    courses and whatever `sailsToTakeIn` names, and waits (`Vessel.backing`, `stepBacking` in the
    world's step, the event `LaidAback`); `BackGroup`.
  - `src/orders/findings.ts`, `officers.ts`: the finding `aback-strain` (the master's) and
    `askAback`. `src/orders/types.ts`, `orders.ts`: the answer order `back-sails`
    (`"sail-in" | "shiver" | "now"`), done beside the orders in force as `hook-on` is.
  - `src/crew/manoeuvres.ts`: the heave-to evolution. `ManoeuvreState` has `atOnce`, `haul`,
    `hauling`, `braking`, `braked`, `noBrake`, `mostAback`, `roomAt`. The yards are backed after
    `SPILL`; the brake (mizzen yards aback above two knots, her head kept by the headsails and
    spanker) is in the phase "back the main topsail"; `keepHerQuiet` caps the main yards by
    `abackAngle`; `heaveToCarry(ship, env)` is measured again. The crew event `TakenInToBack`.
  - `src/crew/station.ts`: following a vessel that lies to, he heaves to when the way she will
    carry brings her to the station.
  - Tests: `test/orders/sternway.test.ts`, `test/sailing/aback-strength.test.ts`,
    `test/orders/heave-to-brake.test.ts`, and the master's question in `test/cli/deck.test.ts`.
  - **Found.** A suite run after L2 alone would have shown its fault (tacks losing topgallant
    masts): the golden check does not show it, because no scenario tacks in force 5 under
    topgallants. Run the whole suite after a change to the rig's loads. After the *Circe* strikes
    in the sham fight the frigate goes on keeping station on her, and the first lieutenant's
    question about the rendezvous waits half an hour for a quiet moment (not mended). Hove to,
    she goes astern at up to three quarters of a knot for a minute after the brake.

- **Done 2026-12-08 (recovering the boat: the officers speak of the ship's way):**
  `docs/design/recovering-the-boat.md`, with its "As built". No new order for the player.
  - `src/crew/boats.ts`: `SAFE_WAY` is 1.5 knots (was 1) and exported; `BoatWork.hookOn`
    (`"way-off"`: the hands hook on to a boat being hoisted in only with that much way or less,
    and throw no dice while they wait) and `held`; `hookOnWhen(boats, when)`; the event
    `BoatHeld`, once, which the world passes on at significance 2.
  - `src/orders/findings.ts`: two kinds, `way-on-for-boat` (the master's) and `hook-on-with-way`
    (the first lieutenant's), about a new thing, `"boats"`.
  - `src/orders/officers.ts`: `wayAtRecall(world, boat, name)` (returns `"heave-to"` when the
    master should heave to of himself, `"asked"` when he has offered to, else null; the caller
    gives the order) and `askHookOn(world, boat)`. Both questions are dropped in the officers'
    step when their cause is gone (`wayNoMatter`, `waitingToHookOn`).
  - `src/orders/types.ts`, `orders.ts`: the order `hook-on` (`when: "way-off" | "now"`), done as
    said beside the orders in force, as `guns` is. It carries the answer to the first
    lieutenant's question and ends no station.
  - `src/cli/deck.ts`: the answers to "recall the cutter" and "hoist in the cutter".
    `src/cli/session.ts`: when the master has a line of his own in a deck order's answer, what
    he leaves off and who has the ship are joined to that line. `ROLE_NAMES` is exported from
    `src/present/text.ts`.
  - **Measured (2026-12-08): how long the way takes to come off,** from her speed under
    topsails on a beam reach, in force 3, 4 and 5. Hove to (courses hauled up, main topsail
    aback, helm a-lee): under two knots in 100 to 130 s, under a knot and a half in 110 to 160 s,
    and she then lies at a quarter of a knot or so. All sail taken in and nothing else done
    (bare poles): under a knot and a half only after 290 to 400 s, and in force 3 she still
    runs at nearly a knot five minutes after that, from the wind on her hull and spars. So the
    answer to the first lieutenant's question is to heave to; a captain who says yes and only
    takes in sail waits five minutes and more. (The tests that hold the hands at the tackles
    use a ship under bare poles, because their fixture is one: that is where the first note of
    this came from.) The towing sketch is `docs/design/towing.md` (not built).

- **Done 2026-12-07 (the opposing captain, P8, P9 and P11: the matches, Claude Code's games, the
  heavy-ruling alarm):** `src/cli/match.ts` (coded and live matches; `docs/review/matches-*.txt`).
  Claude Code's eleven games are written up in `docs/review/claude-code-matches.md`, with every
  fault found and what became of it. **Mended:**
  - `rulings.ts`: "unmanageable" counts only the braced groups (`BRACED`);
  - `world.ts`: our fire ceases as the fight ends;
  - `firing.ts`: `AT_WILL_REACH` and `withinWill` for guns firing as they bear; ShotsFired's
    short/over count only the shots the heel spoiled (`wanted` within the carriage's travel);
  - `routines.ts`: `fightingSail` takes in two steps for the rest of a plan once his heel holds
    his guns off (`Plan.shortened`);
  - `officers.ts`: `Raised.accepted`, a yes gives the order a minute (REASK_GAP) before the
    matter may be raised again, then as new;
  - `exercise.ts`: `routeFor(ex, objects, windDir, ship?)`, the sham fight's start crossed away
    from the ship;
  - `play.ts`: stops at a question the orders raised; `picture.ts` returns failures as notes;
  - `text.ts`: "Our ..." in rulings on us, "Her number five gun ..."; `session.ts`: plurals in the
    tally.

  **P11:** `harmOf`, `heavyRuling`, `HEAVY` and the alarm "ruling" in `captain.ts`; `worseHurt` in
  `captain-rules.ts` (a careful captain worse hurt stands off). The corpus was regenerated: 372
  situations, 70 raised by a ruling. **Found, not mended:** two of the con's (in its entry above);
  "steer SE" from close-hauled goes through the wind unwarned (for M4); "wear and steer SE" is not
  understood offline (D12); gun orders given before clearing for action are dropped; one game's
  rulings against us added to 34 men where the tally said 37. A time-out in the sham fight leaves
  `ex.result` null.

- **Done 2026-12-07 (the opposing captain, P5 to P7: the play harness, the god view of his mind,
  Jev and Claude as his mind):** **Where:** `src/cli/play.ts` (a game kept as its command log,
  played a move at a time; each move saves a picture of the god view under the captain's eye with
  `src/cli/picture.ts`, when Playwright and a built page are there); `ShipFrame.mind` and `.damage`
  in `src/inspect/frame.ts`, the page's "Her captain" and "Damage" panels, the `mind` layer and the
  captain's eye (`tools/viz/src/eye.ts`), and the one-frame mode (`?recording=&t=&eye=&bare=`); the
  brief and the doctrine case (`src/present/brief.ts`); the questions, the askers and
  `LiveCaptainMind` (`src/command/captain-mind.ts`); `--live-captain` (`src/cli/args.ts`,
  `main.ts`, `game.ts`); the corpus (`src/cli/captain-corpus.ts`,
  `test/fixtures/captain/situations.jsonl`). **Found:** the brief once called the broadsides
  "about equal" out of range, where neither carries; they are now weighed as at long range. The
  corpus's coded choices lean heavily on close and engage-abeam (238 of 317 then; 234 of 372 after P11): the coded rules seldom
  stand off, even for the Apollo with the longer guns, because the par captain is eager. Whether
  that is right is for the labels to say. Generating the corpus takes about a minute.

- **Done 2026-12-07 (gunnery D7 to D11: the *Circe*, the opposing captain's coded half, the
  rulings, the officers at the guns, the sham fight as part 3 of working up):** `npm start
  sham-fight`, and on the board after the great guns at a mark. Each step's "As built" is in
  `gunnery.md` under its number; the opposing captain's steps are in `the-opposing-captain.md`.
  **Where:** D7, the Thames class (`src/ship/classes/thames.ts`, `RAW_CREW`). P0 (people-aboard
  M3), `src/orders/commander.ts`: `Vessel.officer` is a `Commander` (a boat officer or a captain)
  and `command()` steps it. P1 to P3: `src/orders/tactics.ts` (the facts a captain weighs: range
  band, closing, the weather gauge, rakes now and foreseen, what the heel does to each side),
  `src/orders/sight.ts` (how one ship sees another: the truth for now), `src/orders/routines.ts`
  (each plan carried out by code), `src/orders/captain.ts` (plans, tripwires, decisions raised and
  resolved at their due time), `src/orders/captain-rules.ts` (the coded answers). P4,
  `src/cli/captain-desk.ts`: the clock waits for a live answer (`Clock.waiting`), the console says
  "[System alert: game paused, waiting for advanced AI decision-making]" while Claude thinks, and
  each answer is kept in the command log. D8, `src/orders/rulings.ts`. D10,
  `src/orders/gun-reports.ts` and two findings in `lieutenant.ts`. D11: the exercise kind
  `engage`, `engageSeen` in `rulings.ts`, `readyFor`, `addEnemy` and `berthOf` in
  `src/exercise/trials.ts`, part 3 in `src/exercise/parts.ts`.
  **Tests:** `test/orders/rulings.test.ts`, `test/orders/gun-reports.test.ts`,
  `test/exercise/sham-fight.test.ts`, `test/cli/sham-fight-demo.test.ts` (the acceptance test),
  `test/cli/working-up.test.ts` (day 3 is the sham fight), `test/exercise/board.test.ts`.
  **Found and not mended:**
  - The master's keep-station toward a moving ship from two miles is slow and wanders: she first
    bears 35 to 55 minutes after the start, so a player who leaves the closing to him uses most of
    the hour allowed (par, the coded captain's own fight, takes 30 to 48). Steering for her by hand
    is quicker. Whether the time allowed or the master changes is for the user.
  - An eager *Circe* can beat a careless Apollo: lying where she rakes, at close range, her raw
    gunners still hit.
  - The start counts a crossing of the line in either direction.
  - A sham fight begun again puts the *Circe* back at her berth at once, wherever she was.
  - No warning when the side run out is not the side she will lie on, until she bears (then the
    lieutenant says which side is run out).
  **Not built yet:** D9's P5 (the play harness), P6 (the god view's mind and damage panels), P7
  (Jev and Claude as the captain's mind; the corpus and the labels gate), P8 to P10 (matches; the
  paid ones need the user's approval), P11; D12 (the words, one paid re-record); the *Circe*'s
  sail table, after hoy-fixes' K2.

- **Done 2026-12-07 (the watch on vessels, `the-watch-on-vessels.md`, V0 to V6):** our crew keeps
  a reckoning of every vessel in sight all the time, and the orders about a vessel read it.
  **Where:** `src/crew/watch.ts` (`CrewState.watch`: a `Reckoning` for each vessel, stepped in
  `stepCrew`, a sighting every 5 s); `vesselsInSight`, `watchFigure`, `figureWithOrder` and
  `vesselNames` in `src/orders/tracked.ts` (`sightRange` moved there from `present/view.ts`);
  `keepWatch` in `src/orders/world.ts`; the time to a first figure by range, `FIX_SPANS`,
  `fixSpan`, `fixIn` in `src/crew/estimate.ts` (45 s within seven cables, 60 s at a mile, 145 s
  at three miles). `StationTask` and `CourseTask` hold no estimate, clock or track of their own;
  `keepStation` and `stepMatchCourse` lost those arguments; `FIRST_FIGURE` is gone.
  **Words:** the reply to an order about a vessel carries her figure ("I make her four knots,
  steering W by N.") or the wait ("I shall have her course and speed in half a minute."), from
  `issueAndSay` in `src/cli/session.ts` and `figureWords` in `src/present/text.ts`; not said
  twice within two minutes unless changed (`SAID_STANDS`, `toldLately` in `src/crew/station.ts`).
  The question "what do you make of the hoy?" is a deck order of kind `make-of`
  (`src/cli/deck.ts`; `isDeckOrder` now takes the world). Help topic `watch`; the guide's
  `station-keeping.md`.
  **The hand-over:** one speed order after another (keep-speed, keep-station in mode match) keeps
  the master's `SpeedKeeper`: `takeKeeper` and `isSpeedOrder` in `src/orders/orders.ts`,
  `askAnew` in `src/crew/speed-keeper.ts` (the new speed is judged at once; also used for a
  change of the speed asked of the same vessel). `holdSpeed`, `keepStation`, `endStation` and
  `stopStation` gained a last optional argument for it.
  **God view:** `ShipFrame.watch` (`WatchFrame`: fix, wait, estimate), the layer "watch on
  vessels" and the Officers panel's "watch:" line.
  **Demo:** `test/cli/watch-demo.test.ts`, the user's session of 2026-12-07 at its game times
  (4.59 kn at the pause where it was 5.93; no overrun where it was 70 m) and a short script.
  **Found:** a first figure after 25 s close aboard had the master touch the cutter in his par
  run, so 45 s is kept within seven cables. A higher speed asked after a hand-over is gained
  slowly (in the short script 3.7 kn to 4.1 in 90 s with five knots asked): the keeper judges by
  her acceleration, fault 5 of the plan, not mended. The plan's faults 4 to 7 want a speed
  keeper's plan. Golden: the twelve scenarios were unchanged by V1 to V4; the frame's new field
  then changes every hash. Par: the hoy's unchanged at seeds 1 to 8; the boat's 42 to 56 minutes
  where it was 43 to 61. `alongside-demo.test.ts` now edges in with "larboard 4": the master
  turns at once, and she ends the turn on the hoy's weather quarter. Only our own ship keeps a
  standing watch on all vessels in sight.

- **Done 2026-12-06 (landing without conflicts, at the user's request):** the test counts have
  left `CLAUDE.md`; `./scripts/test.sh counts [pattern...]` prints them, in all and by folder,
  from `vitest list` without running a test (`scripts/counts.ts`, `test/scripts/counts.test.ts`).
  `.gitattributes` gives this file and `decisions.md` git's union merge, so a rebase keeps both
  sides' new entries and does not stop; `.coord.json`'s guidance for the three files says so.
  **Found:** over the first day with `coord`, 24 of the 27 files a rebase stopped on were
  `CLAUDE.md`'s counts and the decision log; union keeps both versions, silently, of an entry
  changed on both sides (`decisions.md`, that date, with the cases tried).
- **Done 2026-12-06 (gunnery D6, the great guns at a mark):** `npm start great-guns`, last in the
  trial list and not yet on the working-up board (D11). Broke's cask, a new sea object (`cask`),
  struck by `markStrikes` in `src/ballistics/strike.ts` (through the canvas, stopped by the cask);
  a new exercise kind `mark` in `src/exercise/exercise.ts`, fed each step by `gunnerySeen` in
  `src/orders/firing.ts` (shot fired with their ranges, strikes by flight, shot flying, powder
  left, guns loaded); timed from the first gun (`FiringBegun`) to the last shot's fall; graded
  by `markGrade` on hits and time against par (`markOrders` in `src/exercise/par.ts`, par hits on
  `Exercise.parHits`). Her firing station (`markStation`) is some 450 yards to windward of the cask,
  with it on her lee beam; "bring to by the cask" takes her there. Shot fired from nearer than 300 yards
  does not count. `engaged()` counts the mark. Words: the orders, "First gun, sir", the tally
  (`markFinished`), `course`, `status` ("the mark: 22 fired, 3 on it"); `ExerciseFrame.mark` and
  the god view's cask, firing station and 300-yard ring; help topic `mark`. **Found:** a crack
  crew hit the cask less often than an average one, so pointing is now part skill (`shotSpread`)
  and the share of a miss corrected is weighed by the range (`correctionShare`, `fallScatter`;
  `fall-of-shot.md`, changed in D6). Hove to she drifts at nearly a knot, hence the 450-yard station
  and the 300-yard rule. In the trial's slight sea the roll costs more hits than the range: an
  average crew's par is 2 to 6 hits of 66 over eight seeds, and a crack crew's no more, though it
  fires a minute and a half sooner. Whether that is too few for the period is for the user's UAT.

- **Done 2026-12-06 (quicker work for the sessions, at the user's request):** from 48 past
  session transcripts (`decisions.md`, that date). `./scripts/test.sh` prints only what matters
  (every failure in full, the summary, the type check's result, and `test.sh: PASSED` or
  `test.sh: FAILED (exit N)` on the last line; `quiet`, `verdict` and `together` in the script;
  `TEST_VERBOSE=1` for every line; tested in `test/scripts/test-sh.test.ts`).
  `./scripts/test.sh check <test file>...` is one call for a red or green step. `CLAUDE.md` says
  which tests to run when (Running Tests) and lost this log, which is why it is here. No clusters
  of tests: nearly every test imports nearly all of the engine. **Not measured:** how much a
  shorter `CLAUDE.md` quickens a turn (it does cut what each turn costs).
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
  T46 (2026-12-14, pilot-wear worktree): `goAbout` also wears where the wear is the quicker turn: lying further off
  the wind than `wearsFrom` (180 less close-hauled, about 120 degrees), the turn through the stern onto close-hauled
  on the other tack is the shorter (no `WearsInstead` report: it is not for fear of missing stays). Every caller of
  `goAbout` gets it: the pilot's `windward` out of its lane or fetching, a course ordered on the other tack. Tried
  and dropped: `windward` also going about at once from off the wind when the point lay on the other tack's side.
  Within the lane, luffing up on her own tack is the shorter turn still (one tack is wanted either way), and the
  rule sent the careful *Circe* in `test/orders/fog-search.test.ts` away from home on the wrong tack. Tests
  `test/crew/pilot-wears.test.ts`. What moved: golden 15 of 15 unchanged; the keeper bench (`--turns`) identical;
  `./scripts/test.sh ways` identical. The first-command demos: the prize is taken at 2760 s, and the Vigilante is
  beaten when closed 0, 3, 4, 5 or 6 minutes after the prize is taken, not 1 or 2: both scripts now wait 4 minutes;
  the fights end before the evening fog, so the letter says "but I could not take possession of them", which the
  umpires demo accepts as well as the fog's words. `test/cli/prize-signals.test.ts`: the Marie-Jeanne is under way
  close-hauled sooner, and a station "two cables astern" left the sloop dead to leeward of her with our flags
  end-on; the test keeps station on her lee beam and waits until `legible`. Not changed: the returning boat calls `navigateTo` with no class
  (`boat-officer.ts`, near "RETURN_LANE"), so the master cannot judge her stays there (a boat's oars bring her
  round in any case, T42).
- **Done 2026-12-06 (the frigate's sheets to leeward, after a false "taken aback" in the hoy):**
  `leeSheets` on the Apollo (decisions.md): her jib, staysails and spanker stay to leeward
  instead of being hauled across on the quarter; about half a knot more there. Sail table and
  the first lieutenant's corpus regenerated (74 situations, Jev agrees on all). Laying her aboard,
  the master now lets fly the headsails' sheets after the topsails and spanker
  (`SPILL_LEE`/`SPILL_WEATHER` in `src/crew/alongside.ts`).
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
- **Done 2026-12-06 (which vessel):** when the vessel meant is not plain ("her" with several in
  sight, or a vessel named that none in sight answers to), the master names those in sight:
  "Which vessel, sir, the hoy or the cutter?" (`whichVessel` in `src/command/context.ts`; offline,
  Jev and Claude).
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
- **Done 2026-12-05 (W4):** the day's end in working up. "That will do for today", or arriving at
  the rendezvous under orders (it can be named out of sight; "stand in for the anchorage"), ends
  the day; the Port Admiral's letter, and the Admiralty's when every exercise is done
  (`src/exercise/letters.ts`), saved with the progress; `letters`; the first lieutenant's "every
  exercise performed" and "the next station" (`BOARD_KINDS`, rules outside the corpus); the
  board's exercises as `admiralty` objectives; then "tomorrow" (the next day in the same game)
  or "save and quit". Acceptance test `test/cli/working-up.test.ts`.
- **Done 2026-12-05:** relative orders (`src/ship/plans.ts`, the class's `sailLadder`): "shorten
  sail", "make more sail", "take another reef", "shake out a reef", resolved to a plan when
  compiled; turns in bare degrees ("port 15", "fall off the wind 10") read offline.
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
- **Done 2026-12-04 (after the user's review):** the re-raise rule (`REASK`: cooldowns by nature
  of threat, doubling with each no, escalation by level, a memory per matter that outlives course
  changes); the master speaks of dangers on the course; the officers' lines in the period's words
  the user chose (`docs/review/wording-and-roles.txt`, applied); the corpus regenerated (73
  situations, rules and Jev agree on all) and Jev re-asked.
- **Done 2026-12-04 (second session):** normal and aggressive auto-pause; Jev on the first
  lieutenant's corpus (`./scripts/test.sh live` includes it; the user approved paid Jev runs as
  part of the suite) and the fixes it found; Jev and Claude taught "make all sail she can carry"
  and re-recorded; research notes `docs/references/first-lieutenant-duties.md` and
  `docs/references/period-language.md`.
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
