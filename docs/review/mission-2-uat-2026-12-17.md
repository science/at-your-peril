# Mission 2's pieces: the user's UAT, 2026-12-17

Mission 2, *A particular service* (`docs/design/a-particular-service.md`), is not yet one game. Its phases are built as
separate levels. The pieces to play are below, shortest first. Every one runs offline. Add `--viz` and open
http://localhost:5174 to watch the truth in the god view (the "night" and "coast" layers are new); `/deck/` is the
captain's view. A typed order the game does not understand may be one queued for the paid re-record
(`docs/review/rerecord-queue.md`); say so if it is not.

## 1. The landing (about 20 minutes): `npm start landing -- --seed 6 --viz`

HMS *Pelican* hove to off a cove at 16:00 on 29 November 1796, four French passengers aboard. The friends ashore
show a lantern from 20:00. Seed 6 is the demo's; seed 1 is a night with too much surf.
- "darken ship"; wait to about 19:00; ask "where is the cove?" and steer by his bearing (she drifts east while hove
  to); "heave to" about a mile off. Watch the light go, the moon, the lookout reporting the land.
- When the light shows: "answer with one light". Then "hoist out the cutter" and "Mr Lisle, land the passengers at
  the cove" (try it while she is still being hoisted out: it is kept).
- The cutter goes in under muffled oars and her officer reports when she is back alongside.
- Try: not answering the light; standing in too close (the lead, the master's shoal warnings, grounding).

## 2. The anchorage (about 30 minutes): `npm start anchorage -- --viz`

The brig-sloop stands into a cove with her cables unbent; a gale rises over two hours; a French coaster comes in.
- The master asks to bend the cables; "anchor in nine fathoms".
- Ask "how is she riding?". Veer to the long service, let go the small bower as the gale rises.
- The coaster: under no colours she takes you for French and anchors three cables off. "Put a spring on the cable"
  (once a boat can live, from about 15:00) to bring the broadside to bear; hoist British colours before firing.
  Struck, she is taken by boat. Or slip and buoy both cables and chase.

## 3. The raid (about 40 minutes each)

By day: `npm start raid -- --seed 1 --viz`.
- "steer southwest by south" until well west of the cape (a reef lies north of it), then "steer south".
- "heave to" two miles or more off the batteries; "hoist out the cutter"; "land the party to spike the battery".
- The council: answer by number (who leads, how many, where: the cove under the cape is out of the guns' arcs; now or
  after dark), then "carry on".
- While they climb, stand in and "engage the gun on the point" to draw the batteries' fire. "What work is in hand?"
- The smart way: "hoist french colours" first and heave to about a mile off the cove (best at seeds 5 to 8).

By night: `npm start raid-night -- --seed 3 --viz` (the guns burst and the magazine blows at 21:04; seeds 1 and 2
the troops come first).
- "darken ship"; "have the cables bent"; "steer southwest by south" until west of the cape; "steer south" to about a
  mile north of the gun on the point; "come to an anchor"; "hoist out the cutter"; "land the party to destroy the
  battery"; answer "3" then "2" (the cove); "carry on".
- Mended (a1d508d): a yes or no to a question that lapsed a moment before now gets the officer's own answer ("No
  need now, sir: she's clear of it."), not "I don't understand". Told to make for a place with no way a fathom deep
  on this tide, the master says so instead of laying a line onto the rocks.

## 4. Jersey (about 10 minutes): `npm start`, then "Your career"

Play or skip mission 1. After the flagship scene come Jersey (d'Auvergne at Mont Orgueil), the passengers aboard at
night, and the council: the pilot or the chart, and the dark of the moon or the half moon. Mission 2 is then a
placeholder. `npx tsx src/cli/career.ts show` shows what was written.

## After playing

`npx tsx src/cli/journal.ts` reports on the session's parse journal: lines not understood and what came next.
