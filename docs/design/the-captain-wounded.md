# The captain wounded and carried below

Ticket T111 (the user's go-ahead, 2026-12-18 night), the part given to ce. It is built behind `--nerve`, which is off
by default, so nothing the user plays changes and the golden runs hold.

## The user's direction, verbatim

"The captain is effectively immortal: can be injured and taken out of a fight but always recovers before the next
mission (just like Aubrey in the books)."

The plan it belongs to is `the-ships-company-plan.md` (21's). Its question 4 recommended "wounded and carried below,
the first lieutenant fighting her by his skill, the player giving orders 'from below' through him". A mortal wound is
later, on the roadmap (T111), and not built here.

## What is there now

- **No officer is struck down by name in a fight.** Real damage puts men out of action by quarter-bill group: the gun
  crews, the sail trimmers, the marines, and "officers and idlers" (11½ % of the complement, `quarter-bill.ts`).
- **The officers' group is weighted only on a spar deck, aft** (`groupsNear` in `rulings.ts`). A flush-decked ship
  like the Albatross has no spar deck, so her officers are never hit.
- **Below today means the cabin and the chart table** (`cabin.ts`). Orders given there are shouted up through the
  skylight and heard at once. The officer of the watch cons her under the orders in force.
- **A coded captain can fight our own ship.** Par's sham fight does it (`engageOrders` in `exercise/par.ts`): our
  vessel is given a `Captain`, and the world step commands her by his rules.

## The model

1. **Struck.** With `--nerve` on, each man put out of action on her open deck aft of amidships may be the captain.
   The open deck is the spar deck, or the upper deck of a flush-decked ship. The chance is `CAPTAIN_SHARE` per man
   (ESTIMATE). It is set so that the coded captain is hit in about one first-command fight in five, and measured
   over 20 seeds.
   - The draw comes from the ship's own umpire dice.
   - It is made only with `--nerve` on, so the umpires' game with it off is unchanged.
2. **Carried below.** He is wounded and taken down to the cockpit, out of the fight for the rest of the mission.
   - The first lieutenant says so: "The captain's hit! Carry him below. I have the ship, sir."
   - He cannot go on deck again ("The surgeon will not hear of it, sir.").
   - In the cockpit he has no chart: the deck page shows the cockpit, and he hears the reports sent down to him.
3. **The first lieutenant fights her.** He takes her as a coded captain fights a ship, by the rules the French
   captains and par's Apollo use, against the enemy nearest who is fighting us. Event `CaptainWounded`, and
   `captainDown(world)` for anyone to ask. Once 21's K2 is on main, the wound also calls
   `nerveShock(world, v, "captain-down")` (agreed with 21, 2026-12-18), the worst shock of all.
4. **Orders from below.** An order typed in the cockpit is carried up by a midshipman and acted on `RUNNER_S` later
   (ESTIMATE: a minute, up three ladders in action).
   - The first lieutenant answers it ("Mr Ashby's compliments, sir: ...").
   - An order of the ship's own (her course, her sail, her guns, closing a ship) sets aside his own fighting until
     "fight her as you see fit" gives it back.
   - The game's own controls (status, help, time) are not delayed.
5. **Back by the next mission.** Nothing of the wound is kept in the career save yet. K5's ledger may record it.

## Steps

- **W0.** The `--nerve` switch: `world.nerve`, kept in the log's header and the journal (with 21, T111).
- **W1.** Struck and carried below: the chance, the event and its words, the captain's station, the cockpit in the
  captain's frame and the deck page.
- **W2.** The first lieutenant fights her.
- **W3.** Orders from below: the runner's delay, his answer, "fight her as you see fit".
- **W4.** The measure: the first command over 20 seeds with `--nerve`, how often the captain is hit, and how the
  fight goes after it. Reported, not tuned toward a result.

## Decided here (overnight, for the user to overrule)

1. **How often he is hit:** about one first-command fight in five. No period figure was found (the research notes give
   cases, not rates).
2. **Out for the rest of the mission once hit.** A slight wound that lets him back on deck in the same fight is not
   built.
3. **No chart in the cockpit:** he has the reports only.
4. **His orders override the first lieutenant's fighting** until he hands it back. The first lieutenant has no
   judgement of his own over them yet. K6 (the officers' skills) can give him one.
5. **The French captains are never struck down by name** yet. K4 may want it.

## As built (2026-12-18 night)

W0 to W4 are built; W4's measure is at the end.
- **W0, the switch:** `world.nerve`, set by `--nerve` (`npm start`, `startLevel`'s `nerve`, `play.ts new --nerve`), kept
  in the command log's header and the journal's start record (`test/cli/nerve-switch.test.ts`).
- **W1, struck and carried below** (`src/orders/wounded.ts`):
  - With `world.nerve`, `rule()` notes on each ruling the stretch of deck its men were struck along (`Ruling.swept`).
  - `stepRulings` passes our ship's to `strikeCaptain`, which draws for each man struck: `CAPTAIN_SHARE` (0.065, set by W4's measure) at
    his place, `CAPTAIN_AT` (0.35 of her length aft of midships), falling to nothing `CAPTAIN_REACH` (5 m) away.
  - Only on his deck: the quarterdeck where she has one, else the upper deck.
  - The draw is by `casualtyDice["<ship>:captain"]`, so the umpires' dice and the men struck are the same as with it
    off (a test holds it).
  - `world.wounded`; event `CaptainWounded` (significance 3): "(You are struck down.)" and the first lieutenant's
    "The captain's hit! Carry him below, handsomely there. I have the ship, sir."
  - Carried to the cockpit over `CARRY_S` (60 s): the station stays `below`, with `wounded` beside it.
  - In the cockpit: "go on deck" is refused ("the surgeon will not hear of it"); the chart, the eraser and the
    directions answer that there is no chart there; the status and the stop line say "In the cockpit, wounded" with
    no compass. The captain's frame carries `captain.wounded`, and the deck page shows the cockpit in place of the
    chart (`tools/deck/src/main.ts`, `showStation`).
- **W2, the first lieutenant fights her:**
  - `stepWounded`, called in `stepWorld` just before our ship's commander, makes our ship's `officer` a coded
    `Captain` (eager, believing the smart way, as par's Apollo) against the nearest ship whose captain is fighting
    us, has not struck and is not beaten.
  - His enemy done with, he turns to the next ("The Vigilante has struck, sir. I'm engaging the Furet."), event
    `LieutenantEngages`.
  - With none left, he clears the coded captain ("There's none fighting us now. I await your orders, sir."). The
    coded captain never stands her down, which would beat the retreat.
- **W3, orders from below** (`src/cli/session.ts`):
  - In the cockpit, an order understood as a directive is queued (`Session.runner`) with the reply it was
    understood by, and answered "(You send a midshipman up to the first lieutenant with the order: ...)".
  - `RUNNER_S` (60 s) later, `carryUp` (from `onStep`) carries it out as if given on deck, with that reply. So
    nothing is understood twice, and nothing is logged again: the log keeps the line at the time it was given, and a
    replay sends it up again.
  - The first lieutenant says "Your order, sir: ...", the officer carrying it out answers, and the clock stops
    unless auto-pause is off.
  - An order with any step that is not a question holds the first lieutenant's own fighting (`Wound.held`), so the
    coded captain's next look does not undo it.
  - "Fight her as you see fit" (intent `discretion`; the lexicon's frames, with Jev's verb and the model's kind
    queued for the paid re-record) hands the fight back. On deck, with the captain well: "You have her yourself,
    sir."
  - Status, help and the clock are answered at once. Questions go up and come back like orders.
- Help topic `wounded`; the guide's "Struck down (with `--nerve`)" in `docs/player/first-command.md`.
- **Not built:** nerve's shock at his fall (21's `nerveShock(world, v, "captain-down")`, to be called from
  `strikeCaptain` once K2 is on main); anything kept in the career; the French captains struck down by name; a
  wound so slight that he goes on deck again.
- **Found in the measure, and mended:** the con changing hands between the master and the first lieutenant's coded
  captain was told to the captain in the cockpit every minute or two ("You have the ship, sir", "I have the ship now,
  sir"), and the master put his questions to him ("Shall we alter course six points to starboard, sir?"). With the
  captain down, no change of the con is told (`world.ts`), no officer's proposal is put as a question
  (`officers.ts`; his remarks still come), and a question open when he falls is closed.

## W4, the measure (2026-12-18 night)

`./scripts/test.sh escorts ruse straight --seeds 1-20 --damage real --escorts coordinated --nerve`: the first command's
scripted plans, which give no more orders once the captain is down, so that the first lieutenant fights her alone.
Raw output: kept in the session's scratchpad only; the figures are these.
- **`CAPTAIN_SHARE` 0.04:** the captain struck down in 5 of 40 games (ruse 4, straight 1), about one in eight. All five
  won. Every outcome was as without `--nerve` (ruse 18 won, 2 lost; straight 19 won, 1 lost).
- **`CAPTAIN_SHARE` 0.065** (kept): struck down in 8 of 40 (ruse 5, straight 3), one in five, between 8 and 49 minutes
  into the fight. Seven of the eight won. Ruse 18 won, 2 lost (13, 16, the captain not struck in either); straight 19
  won, 1 lost.
- **The loss after the wound,** straight seed 20: struck down 10 minutes in, the first lieutenant fought the Furet; the
  wheel was shot away, and both escorts bore down to board as the Furet struck. Taken, with 14 of our men out and the
  brig untouched. Without `--nerve` that seed was won.
- **A win the wound changed,** straight seed 17: lost without `--nerve`, won with it, the first lieutenant beating the
  Furet first.
- No tuning toward a result: the share was set for how often he falls, not for who wins.

## T139 part 2, the captain's fall (2026-12-20, the user's interview; session ce)

**The user chose both levers.**
- **He is struck about half as often.** `CAPTAIN_SHARE` is 0.0325, from 0.065. That aims at about one first command in
  ten, where it was one in five. It is an ESTIMATE.
- **The first lieutenant takes the deck for all to hear.** He says "The captain's hit! Carry him below, handsomely
  there. I have the ship! Stand to your guns!" Each crew's odds of breaking at the shock are then halved
  (`FIRST_TAKES_DECK`, 0.5, an ESTIMATE). They are not halved if a third of the officers have fallen already (the
  "officers-down" shock): then there is no one to steady them.

**The measure.** `./scripts/test.sh escorts ruse straight --seeds 1-20 --damage real --escorts coordinated --nerve
--quality -2`, before and after the change, on the same code otherwise:
- **The captain fell** in 9 of 40 games before (ruse 2, 8, 11, 18, 19; straight 13, 15, 16, 17), and in 5 of 40 after
  (ruse 2, 11, 18, 19; straight 13).
- **Won** 34 of 40 before (ruse 16, straight 18), and 36 after (ruse 17, straight 19).
- **Every loss came with the captain down,** before (ruse 2, 8, 11, 19; straight 15, 17) and after (ruse 2, 11, 19;
  straight 13).
- **The softer shock saved none of the games where he still fell.** In ruse 2 six crews broke where ten had, and the
  game was still lost. In ruse 11 and 19 the same crews broke (5 and 10). Straight 13 was won before, with 2 crews
  broken; after, it was lost with 8 broken. The dice ran differently after the fall, so this is chance, not the change.
- **What this says:** with a poor crew the captain's fall still decides the fight when it comes. It now comes about
  half as often. Halving the shock is not enough to hold a poor crew through it. A steadier crew, which breaks at
  lower odds to begin with, gains more from it.

