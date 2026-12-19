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
