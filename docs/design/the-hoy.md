# The Hoy: Chase Her, Lay Her Aboard and Board

Status: **building** (2026-12-05). This replaces `the-hulk.md`, which planned a drifting hulk,
because the user proposed a quarry under sail (decision log, 2026-12-05). Where this file,
`the-hulk.md` and `working-up.md` (model 5) differ, this file holds. Research:
`docs/references/hulk-drift-and-boarding.md` (laying a ship alongside, grapnels, contact speeds)
and `docs/references/boarding-under-way.md` (the hoy, matching speed, boarding a ship under way).

## The user's proposal, and what changed

The user proposed: a hulk lies tied to an anchored buoy until the frigate crosses the start line.
She then slips the buoy and sets sail at 3 knots in some direction. The frigate must catch her,
lay up alongside at equal speed, and grapple.

Kept:

- **A quarry under way is the typical boarding.** Steel's *Seamanship* (1794, pp. 340–342)
  describes laying a ship aboard under way: come up in her wake, range up on her quarter, and
  close side to side. Boarding a ship at rest, the drifting-hulk plan, was the rarer case (a ship
  at anchor, p. 344). The proposal is the better exercise.
- **Slipping the buoy when the frigate starts.** "Slip" is the period word for letting go a
  mooring without weighing it. Starting her at the start line gives every run the same chase.
- **Equal speed at the moment of grappling.** The grapnels are thrown by hand across a gap of a
  few metres, and they hold only if the two hulls are nearly at rest relative to each other: a
  relative speed of 0.5 knot or less (research). That is "equal speed" in practice.

Amended:

- **Not a hulk.** A hulk is a hull without masts, so she cannot sail. The quarry is a dockyard
  **hoy**: a small single-masted vessel that carried stores, water and powder round Plymouth
  Sound. The game calls her "the hoy".
- **Not any direction.** Her course is drawn from 80 to 150 degrees off the wind, on either
  tack: a reach or a broad reach. A quarry close-hauled makes the exercise a long beat in her
  wake; a dead run leaves no room to range up on a quarter. (The plan first said 60 degrees.
  Built, the master could not lay her aboard at 60: the frigate sails no closer than about 67
  degrees off the wind, so she could neither keep the hoy's course nor climb up to her side,
  and the chase ran past the hour. From 80 degrees she can.) The course is drawn when the board
  is laid, from the board's own seed (as the day's wind is), so par can sail the same chase. The
  captain does not know it until she slips.
- **4 knots, not 3.** Measured in the simulation in force 4, the Apollo under topsails makes 5.0
  to 6.4 knots on a reach. With the main topsail shivered she makes 4.4 to 5.5; with fore, main
  and mizzen topsails shivered, 3.6 to 4.3; with the spanker spilled as well, 3.0 to 3.7. At 3
  knots she can barely slow to the hoy's speed with every sail spilling, so the last of the
  approach is out of the captain's hands. At 4 knots the hoy's speed sits in the middle of that
  range: shiver a topsail to drop back, fill it to range up. The speed is one number on the
  station, easily changed.
- **Matching speed needs new orders.** The game had no order to shiver a topsail. "Shiver the
  main topsail" (brace it to the wind so it spills) and "fill the main topsail" are added, for
  the fore, main and mizzen topsails and the spanker. These are period words (Steel's "shivers
  her sails").

## Demo script (the acceptance test, `test/cli/hoy-demo.test.ts`)

1. `npm start working-up -- --station hoy`. The hoy lies moored to her buoy about four cables
   beyond the start line.
2. Topsails set, she crosses the start line. "The hoy has slipped her buoy, sir, and is making
   sail." A minute later she stands away at 4 knots.
3. "Lay her aboard." The master chases, comes up on her lee quarter, shivers topsails to match
   her speed and edges in: "Alongside, sir, larboard side to."
4. "Grapple her." Grapnels go across; some miss; two hold, fore and aft: "Fast, sir, fore and
   aft." The hoy's people let fly her sheets, and she lies lashed alongside.
5. "Boarders away." A minute later: "Boarders aboard her, sir. The hoy is ours." The exercise
   is finished, and the master remarks on the time against his own.
6. "Cast off." The lines are let go. The hoy lies where she is.
7. Free play: run aboard her at two knots and it is a hard blow, 15 minutes added, as for a buoy.
   Grapple and then let the gap open, or the speeds differ, and the lines part.

## The models

### 1. The hoy and her motion

- **Her figures** (estimates until the research confirms them): 20 m long, 6 m in the beam,
  about 80 tons. Footprint: a capsule 7 m half-length, 3 m radius. Seen from 2 miles (mast about
  12 m).
- **Kinematic, not sailed.** She is a sea object with a motion state: moored, slipping, under
  way, lashed or lying to. Under way she holds her course and gathers speed to 4 knots over about
  a minute (time to make sail); she is not sailed by the physics. A second sailed ship arrives
  with `world.ships[]` (C1). The current carries her as it carries the ship.
- **She draws nothing from the random stream,** so every existing game, par run and replay is
  unchanged.

### 2. Two hulls meeting

- **Relative speed.** A contact's speed is the hull point's speed relative to the hoy.
- **She gives.** The frigate is about ten times her mass. While they overlap, the hoy is pushed
  clear along the contact normal by most of the overlap and the frigate by the rest, so hulls do
  not pass through each other.
- **How hard:** gentle up to 0.5 knot, firm to 1.5 knots, hard beyond (research). A hard blow
  adds 15 minutes during the exercise, as a buoy touch does; firm and gentle cost nothing. The
  speed graded is the **closing speed**: the relative speed resolved along the line from the
  point of contact to the hoy's centre line. Two hulls sliding past each other at two knots while
  closing at a quarter knot only touch. (Built first on the whole relative speed, every graze
  while ranging up counted as a hard blow.)
- **One contact while pressed.** She is pushed out until she lies just touching the side, not
  clear of it, so a hull held against her is one contact, not a new one every step.

### 3. Grapnels and boarders

- **"Grapple her"** is accepted when she lies alongside: rail to rail 8 m or less, headings
  within 30 degrees, relative speed 1 knot or less. Otherwise the first lieutenant says why not.
- **Throwing.** Five grapnels, a throw every 15 s or so, each holding with a probability of 0.6,
  less with the gap and the relative speed. Draws come from a stream derived from the world's
  seed and the throw (as `reckoningSeed` does), never from the main stream.
- **Fast** when two hold, one forward and one aft of amidships, after 30 s to haul taut and
  lash: "Fast, sir, fore and aft." The hoy is then lashed alongside: she moves with the frigate.
- **Lines part** before she is fast if the gap opens past 12 m or the relative speed passes 1
  knot: "The grapnel lines have parted, sir."
- **"Boarders away"** only when fast. They are aboard her in 60 s: "The hoy is ours, sir."
- **"Cast off"** lets her go. She lies to where she is.

### 4. The master lays her aboard (built: `src/crew/alongside.ts`)

"Lay her aboard" (or "lay her alongside", "range up alongside her", "lay the hoy aboard";
"starboard side to" names the frigate's side). "Her" is the quarry of the boarding in hand, from a
new optional `quarry` in the parse context. It is absent from the commands fixture's context, so
the recorded Jev and Claude answers keep their hashes. The order is `lay-aboard`; it completes on
the crew's `Alongside` event. The world gives the crew task the hoy's place each step, because
the crew layer cannot see sea objects.

- **The chase** (more than 400 m from his place): every sail drawing, steering for a point on
  her quarter, 80 m astern and 40 m out on the side he means to lie, carried ahead by her run
  until he gets there. Built first as an intercept on her track, he arrived on either side of
  her wake and crossed close under her stern.
- **Ranging up:** her course, edged toward his place: 2 m rail to rail, his middle 3 m abaft
  hers ("exactly a-breast or a little abaft", Steel p. 340). The edge is proportional to the
  lateral error, less a term for the speed across her course. Toward her it is limited to 3
  degrees plus 2 per metre of error; at four knots, 7 degrees closes her at half a knot. Away
  from her it is limited only to 25 degrees.
  - While he is more than 6 m from abreast, he keeps half a metre further out for each metre,
    up to 15 m, so the bow never meets her quarter.
  - On the wrong side of her wake, his place becomes a point 60 m astern of her on the right
    side: he drops back and crosses well clear of her.
  - In her wake (the hulls overlapping athwartships), he keeps out to the side and does not gain
    on her.
- **Speed:** hers, plus a knot for every 40 m he is astern of his place (at most 1.5 knots over
  hers, 1.5 under). He spills sails to get it, one step for every 0.6 knot he is off, waiting
  25 s each time for her to answer. On her lee side the order is main, mizzen, fore topsail,
  spanker, then the mizzen topsail backed; on her weather side the fore topsail goes first, so
  the frigate tends to luff away from her rather than fall off onto her.
- **The side:** her **lee side** when the captain names none (smoother water, Falconer). There
  the frigate's leeway and her falling off as the after sails are spilled both carry her clear.
  Built first with the weather side whenever the hoy sailed within 100 degrees of the wind, the
  frigate was set down onto her and struck her firmly at ±90 degrees.
- **Alongside:** within 10 m of abreast, 4 m of his place athwartships, and half a knot of her
  speed: "Alongside, sir, starboard side to. She's at our speed: ready for the grapnels." He
  holds her there until she is lashed, or another helm order is given. Either way every sail he
  spilled is filled again.
- **Measured** (`test/orders/lay-aboard.test.ts`, and a sweep of ten seeds by twelve courses
  from 80 to 150 degrees on either tack): 120 of 120 alongside without a firm or hard blow. From
  the order to alongside the median was 16 minutes; the slowest, 56 minutes, was topsails alone
  at 80 degrees in the lightest wind. At 60 degrees he could not lay her aboard at all, and at 70
  only just: hence her course from 80 degrees.

### 5. The exercise

- A third exercise kind, `board`: the hoy, her buoy, the start line, her course and speed.
- Starts when she crosses the start line; the hoy slips at the same moment.
- Finished when the boarders report her taken. Time from the start line.
- Par: the master's own run, under topsails: lay her aboard, grapple when alongside, boarders
  away when fast.
- The officer of the watch's "close aboard" is held for the hoy while the master is laying her
  aboard or she is grappled. Nobody cries "taken aback" while a sail is shivered or backed on
  purpose (any trim group not left to the crew).

## Work breakdown

1. **H1** the shiver and fill orders.
2. **H2** the hoy as a moving object; the station on the board; she slips at the start.
3. **H3** contact relative to a moving object; she gives; hard blows.
4. **H4** grapnels, boarders, cast off; the exercise finishes.
5. **H5** the master lays her aboard; par (built). Par is the master's run under topsails, with
   the captain's part played by `boardingOrders` in `src/exercise/par.ts`: lay her aboard once
   across the line, grapple when he reports her alongside, again if the lines part, boarders away
   when fast. The demo script is `test/cli/hoy-demo.test.ts`.
6. **H6** presentation: the god view draws her as a hull with her heading, the lines; help, the
   player guide, the demo test.

## Out of scope

A hoy sailed by the physics (C1), firing, resistance by her people, damage beyond the report,
yard-arm grapnels, fenders, and towing her.
