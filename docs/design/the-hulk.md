# The Hulk: Lay Her Alongside and Grapple

Status: **proposed** (2026-12-05), for the user's approval before any of it is built. This is
the detailed plan for steps B2 to B5 of `working-up.md` (model 5). Step B1, the research, is
done: `docs/references/hulk-drift-and-boarding.md`. Where this file and `working-up.md` differ,
this file holds.

## Target

A new station on the working-up board. A dismasted hulk drifts in open water. The captain must
lay the frigate alongside her, larboard side to, gently enough to do no damage. He must then
grapple her, hold fast for two minutes, send a boarding party across, and have it report. There
is no fighting, and no firing at derelicts.

The station teaches two things the buoy courses cannot:

- **Two bodies that both move.** The hulk drifts, and she gives when struck. The frigate must
  match her drift, not just reach a point.
- **Speed control at close quarters.** The buoy courses reward speed. This station rewards
  coming alongside at half a knot or less.

The period method is the one Steel gives (*Seamanship*, 1794, p. 344): "bring-to to windward of
the ship ... then drift on board of her", with the two broadsides parallel. The game checked
that it works with our own figures. Hove to, the Apollo drifts at about 5.5 % of the wind's
speed, measured in the simulation in forces 3 to 5 (0.5 to 0.95 knots). The hulk drifts at about
3 %, from the research. A frigate hove to a cable or two to windward therefore closes on the
hulk at 0.3 to 0.5 knots, the gentle range. Hove to, she also slides across the wind at about
0.4 knots in force 4, about 0.8 knots over the ground in all, which the master must allow for
when he places her. (Measured once she has settled, ten minutes after heaving to. The bring-to
UAT of 2026-12-05 saw 1 to 1.4 knots over the ground, which includes the way she carries while
the courses are clewed up; the master's placing must allow for both.)

## Demo script (the acceptance test)

1. `npm start working-up -- --station hulk`. The hulk lies about seven cables to leeward of the
   station's start line, beam-on to the wind and drifting.
2. `begin the hulk` (or cross the start line), then "lay her alongside the hulk, larboard side
   to". The master works her up to windward of the hulk, heaves to a cable and a half off,
   abreast of her, and lets her drift down. The officer of the watch does not cry "close
   aboard" at a deliberate approach.
3. She touches at about 0.4 knots: "Alongside, sir, larboard side to." It counts as gentle and
   costs nothing.
4. "Grapple her." Grapnels go across, a few miss, and two hold: "Fast, sir, fore and aft."
5. "Boarders away." The party crosses, looks her over and returns: "Boarders back aboard, sir.
   She's an empty hull." Two minutes held fast and the report finish the exercise. The master
   remarks on the time against his own.
6. "Cast off." The lines are let go and she fills away.
7. A second run gives the order "make for the hulk" and comes down on her at 2 knots. That is a
   hard blow: "We've struck her hard, sir. The larboard fore channel is carried away." The
   grade drops. Grappling with way on parts the lines: "The grapnel lines have parted, sir."

## Components

New and changed modules, with their layer rank (`test/architecture.test.ts`):

- **`objects/objects.ts` (rank 1):** a `hulk` kind with a ship-shaped footprint, plus optional
  `body` data on a sea object: mass, added mass, windage, draught, and the state that moves
  (velocity and yaw rate).
- **`objects/drift.ts` (rank 1, new):** steps a free object's drift. It uses the wind, the
  current and the object's own hydrodynamic resistance; draws nothing from the random stream.
- **`contact/contact.ts`, `contact/impulse.ts` (rank 2):** contact measured relative to a moving
  object, with a contact normal, and an impulse exchanged between two bodies with mass.
- **`sailing/step.ts` (rank 2):** an optional external force in `Env`, so the grapnel lines can
  pull on the ship. Its `ForceSource` is `"lines"`, so the god view's force arrows show it.
- **`crew/grapnels.ts` (rank 3, new):** the grapnels, the lines as springs, the boarding party.
- **`crew/pilot.ts` (rank 3):** a route leg that follows a moving target: lay her alongside.
- **`orders/` (rank 4):** the orders "lay her alongside", "grapple her", "boarders away" and
  "cast off"; the officers' words; close quarters allowing for a deliberate approach.
- **`exercise/` (rank 4):** a third exercise kind, `alongside`, its judging, par and station.
- **`command/` (rank 7):** the lexicon frames and fixture groups.
- **`inspect`, `present`, `tools/viz`:** the hulk drawn as a hull, her drift vector, the
  grapnel lines and their tension, and contact speed.

## The models

### 1. The hulk and her drift (B2)

- **Her figures** (estimates from the research, an old sixth rate cut down to a hulk):
  - waterline length 33 m, beam 9.5 m, draught 3.3 m, freeboard 3.5 m;
  - displacement 550 t, sway added mass 0.7;
  - windage: 115 m² beam-on and 35 m² end-on, centred about 2 m above the water.
- **Drift as a force balance, not a fixed percentage.** The wind's drag on her windage is
  balanced against the water's resistance to her moving sideways, with a crossflow coefficient
  of about 67 000 N per (m/s)². This gives about 3.2 % of the wind, inside the research's
  2.5 to 4 %. A force balance stays consistent when any figure is tuned, and it gives her
  momentum, so a frigate that strikes her makes her move.
- **How she lies.** She settles 75 to 105° off the wind; the angle is fixed by the station's
  seeded layout. After a disturbance she returns to it with a time constant of a few minutes,
  and she wanders by about ±5°. She has yaw dynamics rather than a fixed heading, so a frigate
  pressing on one end swings her.
- **The current** carries her as it carries the ship: the stream is added to her velocity over
  the ground.
- **Stepping.** Free objects are stepped after `stepShip` and before contact
  (`world.ts:160–166`), from `currentWind` and `world.current`. Moored objects (buoys, mark
  boats) are unchanged and never stepped. Drift draws nothing from the random stream, so every
  existing game, par run and replay is unchanged.

### 2. Two hulls meeting (B3)

- **Relative contact.** The swept contact test today moves only the ship
  (`contact.ts:45–93`). It is changed to sweep the ship's motion relative to the object, and
  `speedKn` becomes the speed of the hull point relative to the object.
- **A contact normal.** The closest points of the hull polygon and the object's footprint give
  the normal; the shape helpers are in `core/shapes.ts`.
- **The impulse.** Along the normal, with a restitution of 0.15 (tunable 0.1 to 0.25). Each
  body's effective mass at the contact point includes its added mass and its yaw inertia. The
  Apollo's `addedMassSway: 0.8` already matches the research's figure. The impulse changes
  `ship.u`, `ship.v` and `ship.r` through the mass and inertia terms in `step.ts:172`, and the
  hulk's velocity and yaw rate the same way.
- **Penetration** is corrected by pushing the bodies apart along the normal, in proportion to
  their inverse masses, so hulls never sink into each other.
- **How hard.** The normal closing speed at first contact decides it, and the energy, ½ μ v², is
  recorded:
  - **gentle:** 0.5 knot or less (about 20 kJ). No fault.
  - **firm:** 0.5 to 1.5 knots. Reported, with no damage.
  - **hard:** 1.5 knots or more (about 200 kJ; the threshold is tunable from 1.0 to 2.0). A
    fault, reported by what it carries away: a channel, chain plates, a quarter gallery, a boat
    or a port lid. Which part follows from where the hulls met (`hullRegion`).
  - Bow first, with headings more than 30° apart, the jib-boom or bowsprit may foul her, as
    Steel warns. That is reported, but it does not carry the spar away in this step.
- **Touches and penalties.** A touch of the hulk is never the 15-minute buoy penalty. Only a
  hard blow costs grade (model 5).

### 3. Grapnels, lines and boarders (B4)

The research changes one point of `working-up.md`. A dismasted hulk has no yards or rigging for
yard-arm grapnels to catch, so the grapnels are thrown by hand, from the forecastle, the
gangways and the quarterdeck.

- **"Grapple her"** may be given only when she lies alongside:
  - rail to rail 6 m or less (tunable 4 to 10);
  - headings within 30°;
  - relative speed 0.5 knot or less (tunable 0.3 to 1.0).
  Otherwise the first lieutenant says why not: "She's not alongside yet, sir", or "We've too
  much way on her for the grapnels, sir".
- **Throwing.** Five grapnels. Each throw takes 15 to 30 s, and holds with a probability of 0.6
  (tunable 0.4 to 0.8). The chance falls with the gap and with the relative speed. A grapnel
  that misses is hauled back and thrown again.
- **Fast.** When at least two hold, one forward and one aft of amidships, the lines are hauled
  taut and lashed, which takes 30 to 60 s: "Fast, sir, fore and aft."
- **The lines as springs.** Each line is a spring of about 30 kN/m, damped at 0.3 to 0.7 of
  critical. It is slack until stretched, and it parts at about 30 kN (about 1 m of stretch). The
  pull goes into `stepShip` through the new external force, and into the hulk's step the other
  way. With four lines, she parts them if she gathers about half a knot: "The grapnel lines have
  parted, sir" (Steel's "shoot a-head ... and drag the boarder"). Lines on the hulk's lee side
  carry load whenever the frigate out-drifts her, and lines on the weather side stay slack. That
  is a real reason to choose a side.
- **"Boarders away"** only when fast. The party crosses (30 to 90 s), looks her over (2 to 4
  minutes) and returns (30 to 90 s): "Boarders back aboard, sir. She's an empty hull." The first
  lieutenant speaks for the party; a boatswain becomes a speaker of his own with the crew RPG
  (decision 5 of `working-up.md`).
- **"Cast off"** lets go every line. Casting off with boarders still across is refused: "The
  boarders are still aboard her, sir."
- **The random stream.** Each throw draws from a stream derived by hashing the world's seed, the
  step and the throw's number, as `reckoningSeed` does in `orders/reckoning.ts`. The world's
  main stream is never drawn from, so par runs and forecasts are not disturbed.
- **Not the helm order.** "Grapple her", "boarders away" and "cast off" run alongside the order
  in force, as sail orders do, and never replace it. A helm order resets the hove-to trim
  (`orders.ts:51–73`), and she must stay hove to while she is fast.
- **Sea state** (estimate, after Falconer's warning): from force 5 the grapnels hold less often.
  From force 6, or a swell over about 2 m: "Too much sea to lie alongside, sir." The station's
  own wind is never that strong; this guards free play.

### 4. The master lays her alongside (B5)

- **The order.** "Lay her alongside the hulk, larboard side to." Starboard side to is allowed;
  with no side given, the master chooses the weather side, as the research recommends, and says
  so.
- **His method (Steel's).**
  1. Work up to a point a cable and a half to windward of the hulk, abreast of her, allowing for
     the sideways drift he will make when hove to. The point is worked out afresh each step from
     where the hulk is now.
  2. Heave to there, on the tack that puts the chosen side toward her.
  3. Drift down onto her. He steers the closing speed by shivering or filling the main topsail:
     fill to close faster, shiver to slow. He aims to touch at no more than 0.4 knots.
  4. "Alongside, sir, larboard side to." The order is done.
- **If the frigate drifts no faster than the hulk** (a lighter wind, a different class), he
  heaves to to leeward and lets the hulk come down on her. The research recommends keeping this
  branch. The station's wind is chosen so it is not needed, but the master must not fail
  silently.
- **A route leg that follows a moving target.** Route legs copy fixed points today
  (`pilot.ts:22–29`). A new leg, `alongside`, holds the hulk's id and the side, and re-reads
  her position every step.
- **Close quarters.** `closestApproaches` and `closeQuarters` (`reckoning.ts:107–122`,
  `world.ts:255–265`) assume objects stand still. The prediction is changed to use the object's
  velocity. The officer of the watch's cry is held while an order to lay her alongside, or to
  grapple, is in force for that object, because the approach is deliberate. A closing speed above
  the firm limit still brings the cry: "We're coming down on her too fast, sir!"
- **The first lieutenant.**
  - The objective is the station, as `keep-station` is today: alongside and fast.
  - His next-station proposal (`lieutenant.ts:201`, which proposes `bring-to` for a station
    exercise today) proposes the alongside order for the hulk.
  - He warns of a fast approach, a new finding that is a rule rather than a judgement call,
    kept out of the corpus like the board findings.

### 5. The exercise, judging and par (B5)

- **A third exercise kind, `alongside`:** the hulk's id, the side, the hold time (two minutes)
  and the start line. Every place that branches on `ex.kind` gains a case: objectives,
  lieutenant, orders, frame, session, result, board, exercise, and the god view.
- **The start.** Crossing the start line, about seven cables to windward of where the hulk lies
  at the start, starts the clock. The hulk drifts from the moment the day begins, so the station
  is laid where she will be, about when a frigate from the rendezvous arrives. Exactness does not
  matter: the start line is fixed and the hulk is not.
- **Finished** when she has been held fast for two minutes and the boarders have reported back.
  The time runs from the start line to the boarders' report.
- **Judging.**
  - A hard blow costs grade: one step down per hard blow (highly creditable to creditable, and
    so on), and three hard blows mean not accomplished.
  - Firm contacts cost nothing, but the Port Admiral's letter mentions them.
  - Lines parted cost time, not grade.
  - Grades against par are as for every exercise (`exercise/result.ts`).
- **Par.** `computePar` gains a third branch. It issues the alongside order, then "grapple her"
  when the master reports alongside, then "boarders away" when fast, and steps until finished.
  The master's own run must touch at a gentle speed and part no lines. A test holds that for
  every wind the board can draw.
- **On the board.** A new entry in `BOARD_STATIONS`, across the wind from the rendezvous. Its
  hulk and course must keep clear of every other station's buoys for all eight test winds,
  allowing for the hulk's drift over a day (about 0.4 knots, or 3 miles in 8 hours; the station
  is laid with that much sea room to leeward). The letters name it "laying her alongside the
  hulk".

### 6. Presentation

- **The text game.** The officers' lines above. `marks` lists the hulk with her bearing and
  distance, and her drift ("drifting to the SW"). The status line shows "alongside" and "fast"
  when they apply.
- **The god view.** The hulk drawn as a hull (`drawHull`, scaled from her figures), her drift
  vector, the grapnel lines coloured by tension, the contact point and speed at a touch, and the
  station's progress in the Working up panel. The frame gains optional fields only.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle and ends with a green `./scripts/test.sh` and a push.
Each brings its god-view layer, its help topic and player-guide page, and the test counts.

1. **B2, the hulk drifts.**
   - Tests: she drifts at 2.5 to 4 % of the wind in forces 2 to 6, at most 8° off downwind; she
     settles at her angle to the wind after a push; the current carries her; buoys never move;
     a replay with a hulk in the world reproduces every frame hash; the old games are unchanged
     (their hashes do not depend on drift).
   - The god view draws her and her drift vector.
2. **B3, two hulls meet.**
   - Tests: contact against a moving object is measured relative to it; momentum is conserved in
     a collision; restitution is as set; a gentle, a firm and a hard contact are told apart at
     the thresholds; a hard blow names a part from where they met; hulls never interpenetrate; a
     buoy is still never pushed (moored objects are fixed).
3. **B4, grapnels, lines and boarders.**
   - Tests: "grapple her" is refused when she is not alongside, and why; with a fixed seed,
     throws hold and miss reproducibly, from the derived stream, without drawing from the main
     one; the lines hold her hove to against the difference in drift; gathering half a knot
     parts them; boarders cross and return in their times; cast off; refusals with boarders
     across.
   - The god view draws the lines and their tension.
4. **B5, the master, the station and par.**
   - Tests: the master lays her alongside, larboard and starboard side to, in each board wind,
     touching at a gentle speed; the leeward branch when the frigate drifts slower; close
     quarters holds its cry for a deliberate approach but cries at a fast one; the exercise
     finishes on two minutes fast plus the boarders' report; hard blows step the grade down;
     par is computed for the station; the station keeps clear of the others; a demo test plays
     the demo script above (`test/cli/hulk-demo.test.ts`).
   - The orders reach the lexicon with fixture groups. The model's `KINDS` and Jev's verbs stay
     untouched, so no paid re-recording is needed.

## Decisions (taken as recommended unless the user says otherwise)

1. **Grapnels are thrown by hand,** not from the yard-arms, because a hulk has no rigging to
   catch. Yard-arm grapnels wait for a rigged target in milestone 2.
2. **Drift is a force balance** with the hulk's own figures, not a fixed percentage of the wind.
3. **Thresholds:** gentle up to 0.5 knot, hard from 1.5 knots, restitution 0.15. All are
   tunable and recorded in one place.
4. **The master chooses the weather side** when no side is given.
5. **Hard blows step the grade down;** three mean not accomplished. Firm contacts appear only in
   the letter.
6. **Fenders are out** of this step. They could later lower the restitution and raise the gentle
   limit, as part of "prepare to grapple".
7. **No damage model yet.** A hard blow names what it carried away, for the report and the
   letter. The ship's own damage model arrives with gunnery (Part D).

## Out of scope

Fighting aboard the hulk, taking her in tow, the frigate's own boats, damage that changes how
she sails, fenders, sea too heavy to lie alongside (beyond the refusal), and a hulk with
rigging.
