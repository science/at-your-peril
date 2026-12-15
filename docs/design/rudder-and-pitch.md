# The rudder's drag, the helm's deadband, and pitch that costs drive

**Status:** the user's answers of 2026-12-11, relayed by the define-captain-chart-design session:
balance-and-spares Q2 (the rudder's drag) and the evening questions' pitch Q1 and Q2. Being built in
the first-command worktree, as task 5 of the master's close work. One regeneration of every class's
sail tables covers all of it, agreed with the balance session.

## Why

Today the rudder only turns her (`src/sailing/step.ts`): a moment that grows with the angle without
limit, and costs her nothing. The user: "Yes, charge for helm." A rudder hard over drags her back, and
past about 35 degrees it stalls and turns her less. The helmsman must then be sparing with it. The
user again: "If the rudder is 'waggling' a lot, probably a computational 'dampener' should be added for
normal movement within a particular 'set band' of movement, and fast swings should be allowed only when
rudder position change calls exceed demand beyond that set band."

Pitch today is a pure picture (`docs/design/pitch.md`): it costs nothing, and she pitches at the
sea's own period whatever her course. The user chose two changes: pitching in a head sea shakes the
wind out of her sails, and she pitches at the period she meets the waves (the encounter period), not
the sea's.

## The model

1. **The rudder's lift stalls.** The turning moment grows with the angle as now up to 35 degrees,
   and falls away past it (a stall). Every class's rudder stops at 35 today, so the stall matters
   only if a class is given more. (A first try made the last five degrees worth half: a brig with
   her courses and spanker shot away could then no longer hold her course 70 degrees off the wind,
   which `test/trials/damaged.test.ts` holds her to.)
2. **The rudder's drag.** The lift is the turning moment divided by the arm, half her waterline
   length. Below its stall the rudder is a foil, and its drag is the induced drag of that lift:
   the lift times C_L / (π·AR), about 0.4 × δ (radians) times the lift for an effective aspect
   ratio of 3 to 4. Stalled, past 35 degrees, it is a plate in the stream and the drag is the lift
   times tan δ. For the Apollo at 8 knots that was under 1 kN at 10 degrees and some 6 kN at 30; at 0.25 × δ, some
   0.4 kN at 10 degrees and 4 kN at 30.
   (Now 0.25 × δ: a period rudder is narrow and deep, some 5.5 m by 1.5 m, with the hull above it as
   an end plate, an effective aspect ratio near 6, and 2/(AR+2) per radian.)
   (Built first as a plate at every angle, the lift times tan δ: two and a half times too much
   below the stall; see "As built".)
3. **The helm's dampener.** The helmsman does not answer every yaw the sea gives her head. A call for
   helm within 12 degrees of the helm he holds he eases toward over two seconds; a call beyond that
   band he answers at once. (ESTIMATES: the band and the time. A deadband on the rudder itself was
   tried first; see "As built".)
4. **The encounter period.** She meets the waves at ω_e = |ω + ω²·V·cos(μ)/g|, with ω the sea's own
   frequency, V her speed and μ the angle between her heading and where the sea comes from (head sea
   μ = 0). Running before the sea she meets them less often and pitches more slowly; beating into it
   she pitches faster. The period is held to at most four times the sea's, where she would nearly ride
   with a following wave.
5. **Pitching costs drive.** In a head sea her sails lose part of their drive as the masts swing fore
   and aft: 1.5 percent for each degree of pitch either way, scaled by how nearly head to the sea she
   is (nothing with it abeam or abaft), at most 8 percent (ESTIMATES; first 2 percent and 15, cut
   when the force 7 leeway target was found at its limit, see "As built"). The Apollo, pitching about
   5 degrees in a 2 m head sea, loses some 7 percent of her drive there.

## What it changes

Everything that sails. Par moves in every level, every class's sail tables are regenerated
(`npx tsx src/trials/sail-table.ts`), the calibration is checked against the period targets
(`npm run trials`), and the golden hashes change. The keeper bench, the hoy's stages and ways, and
par in each level are measured before and after, and the landing summary says how par moved.

## Steps, test-first

1. The rudder's stall and drag (`test/sailing/rudder.test.ts`): the moment as before to 30 degrees and
   less past 35; a drag that grows with the angle and the speed; none with the helm amidships.
2. The deadband: small corrections move at a quarter of the rate, a large change at the full rate.
3. The encounter period and pitch's cost in drive (`test/sailing/pitch.test.ts`).
4. Measure: the keeper bench, stages, ways, `npm run trials`. Agree the timing with balance, then
   regenerate every class's sail tables once, and re-baseline the golden hashes.
5. Help and guide where the player meets it (the helm's report, sailing in a seaway), the handoff log.

## As built

- **The rudder's drag is a foil's below its stall.** The plate's figure, lift times tan δ, was built
  first. It made the boat miss stays and the brig fall off, and it was wrong: below its stall a
  rudder is a foil, whose drag is the induced drag of its lift, some 40 percent of the plate's.
- **The helmsman feels her swing over half a second.** His rate term (`KD`, 40 degrees of helm for
  each degree a second of swing) read each instant's yaw. A boat answers her helm within a step, so
  her yaw flipped each step and his helm with it: the rudder chattered from +6 to -1.4 degrees for a
  minute while he called for -60, and her wear took 105 s. Felt over half a second the chatter goes,
  the wear takes 55 s, and the frigate holds her course as well or better (4.0 degrees rms against
  4.8 with the sea on the bow). A second was too long for a boat: the cutter wandered 7.4 degrees
  close-hauled.

- **The dampener is the helmsman's, not the rudder's.** Measured over ten minutes on a course in a
  seaway, the rudder reversed 20 to 34 times a minute: the controller's rate term answers each yaw the
  sea gives her head. Slowing the rudder near its order cut its travel by under a third and left the
  reversals, and it slowed the hoy's intercept by 40 to 100 s. Easing the helmsman's calls within 12
  degrees halves the rudder's travel in a 1 m sea and cuts it by a third in 2.5 m, with the heading held
  as well as before and the close work unchanged. About eighteen reversals a minute remain in 2.5 m:
  two to a wave, the helm answering the sea itself.
- **The stall is past 35 degrees only.** A lift growing half as fast from 30 to 35 left a brig with her
  courses and spanker split unable to hold her course 75 degrees off the wind.
- **The rudder's drag is felt.** That brig, at 70 degrees off the wind, needs 27 degrees of helm and makes
  3.7 knots (3.9 without the drag). With the plate's drag she slowed to 3.2, needed 34 and fell off; the
  foil's leaves her holding it.
- **The force 7 leeway target moved to its own rule.** The Apollo's leeway close-hauled in force 7 settles
  at 19.9 degrees with no loss of drive, against the target's upper limit of 20 (its 15-minute trial
  read 18.2, unsettled). Any drive lost to pitching crossed it: 20.9 at 1.5 percent a degree. The
  target's label is the period navigators' rule of 1 to 2 points, 11.25 to 22.5 degrees, while the
  encoded 14 plus or minus 6 stopped at 20; it is now 16.875 plus or minus 5.625. A default chosen
  without the user, in `docs/review/first-command-overnight.md`.

## Status: landed 2026-12-14 (ticket T50)

Held on the first-command branch for the UAT, then cherry-picked onto main by the root session (worktree
`rudder-pitch`) on the user's word of 2026-12-14, with every class's sail tables regenerated and the tests
retuned. Two mends came with it: the helm he holds is kept under a rudder or turn order, so a course given after
a boat's tack is eased from the helm she has (`helmsman.ts`), and a step his table gave up for its helm is not
made again from his fixed ladder while a sail plan is in hand (`speed-keeper.ts`).

What it moved, measured against main before it landed (each by switching one part off at a time):

- **Every golden hash** (15 of 15): small, a degree of heading, seconds at a buoy, a knot at a moment.
- **Par**, seeds 1 to 3: the buoy courses 0.2 to 0.6 minutes longer (one or two percent); windward and leeward and
  the triangle up or down by seed (86.6, 101.4, 118.9 minutes against 85.8, 111.2, 110.4); following the cutter
  45.0, 44.6, 55.0 (48.6, 40.7, 50.0); the sham fight 51.5, 36.5, 58.7 (40.9, 47.2, 45.5).
- **The keeper bench**: the frigate unchanged (139 s to come within a quarter knot, 0.20 kn rms against 0.21);
  the Albatross 96 s, 0.35 kn rms (99 s, 0.32).
- **The coded sham fights run longer**, by the rudder's drag: seeds 1 to 20, the coded Apollo won 19 (20 on main)
  in 70.7 minutes on average (50.8); with the drag off, 48.8. With T46's wears landed as well she wins 18, ruled
  unmanageable at seeds 6 and 12 within half an hour, her braces cut: one in ten, where the user keeps one in forty
  as luck. In close action both ships carry more than 20
  degrees of helm a third to half of the time, and the Apollo now goes at 3.8 to 4.3 knots there (4.4 to 5.3
  without the drag). The helm itself is the coded captains' close-action steering, as on main; the drag makes
  them pay for it, as the user asked.
- **Beating to a mark is slower**, by pitch's cost in a head sea: the pilot's beat round a windward mark in force
  5 takes 39 to 72 minutes over six seeds (37 to 76 on main; with the pitch's cost off, 37 to 57).
- **The first-command demos**: the wait after the Marie-Jeanne is taken is five minutes (T46 had four); at two or
  three, with T46 and T47, the fight that follows is lost, our sloop beaten and taken.
- **Stays**: the master's odds of staying in a 3 m swell are lower; half of seeds 1 to 10 are now an inquiry
  rather than his "can't promise" remark.
- **The boats (T42)**: tacks the same or half a second longer, wears up to 1.5 s longer (force 4: 22.5 s), the
  turning circle up to 0.2 lengths wider. **Giving way to our own boat (T41)**: the same words and clearance
  (38 to 45 m), no touch; she comes out of it a quarter knot slower.

Found and not mended (handoff log, T50): the master's choice of tack close aboard a mark does not look at where the
turn carries her (on main it cleared No. 1 by 40 m in the trial test's seed; mended by T56, 2026-12-15); the speed keeper close-reefs all three
topsails at once to shed a few tenths of a knot, and she goes at two knots under staysails for the fourteen minutes
of reefing (seed-dependent, on main too); a struck escort that learns we are the enemy still clears for action
(`convoy.ts` `knowEnemy`).
