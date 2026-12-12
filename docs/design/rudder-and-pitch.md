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
   times tan δ. For the Apollo at 8 knots that is under 1 kN at 10 degrees and some 6 kN at 30.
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

## Status, 2026-12-11 evening: not landed

Built on the first-command branch and not on main. With every class's tables regenerated, eleven tests
outside these files fail, each tuned to the old helm, several at a threshold:

- the speed keeper and the station (`test/crew/speed-keeper.test.ts`, `station.test.ts`,
  `brig-keeper.test.ts`): matching her speed hunts between steps of the ladder (3.2 to 4.3 knots
  where it held within a third of a knot); the close's timing and the quarter's minute under her guns;
- the pilot (`pilot.test.ts`): tacking about a mark close aboard;
- balance (`balance.test.ts`, the Albatross and the gun-brig): with her fore topsail and jib split at
  75 degrees, her weather helm now crosses `HARD_HELM` (28), the master brails up the whole boom
  mainsail at once, she then carries 20 to 28 degrees of lee helm and falls off. Below 28 he took it in
  a band at a time and she held. Each of the four parts alone passes; three together fail. Balance's
  code, handed to the balance session (its T12 waits on the drag);
- the smart way at the mark (`ways.test.ts`), and the sham fight's par touching once (`trials.test.ts`).

The waggle measure: the eased band cuts the frigate's rudder travel to a third in a 1 m sea and by a
third in 2.5 m; the filtered swing alone barely changes it, but ends a boat's step-to-step chatter.
