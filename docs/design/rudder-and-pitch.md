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

1. **The rudder's lift stalls.** The turning moment grows with the angle as now up to 30 degrees,
   half as fast from 30 to 35, and falls away past 35 (a stall). Every class's rudder stops at 35
   today, so the stall matters only if a class is given more.
2. **The rudder's drag.** A rudder at an angle δ is a plate in the stream: the force on it is square
   to it, so its lift across the ship comes with a drag along her of the lift times tan δ. The lift is
   the turning moment divided by the arm, half her waterline length. At 10 degrees the drag is under a
   fifth of the lift; at 30 it is more than half. For the Apollo at 8 knots that is some 1.7 kN at
   10 degrees and 17 kN at 30: a few percent of her resistance at small helm, a good deal hard over.
3. **The helm's deadband.** When the rudder is within 3 degrees of the angle ordered, it moves at a
   quarter of its rate: small corrections are made slowly and smoothly. A change of order beyond that
   band swings it at the full rate, as now. (ESTIMATES: the band and the quarter.)
4. **The encounter period.** She meets the waves at ω_e = |ω + ω²·V·cos(μ)/g|, with ω the sea's own
   frequency, V her speed and μ the angle between her heading and where the sea comes from (head sea
   μ = 0). Running before the sea she meets them less often and pitches more slowly; beating into it
   she pitches faster. The period is held to at most four times the sea's, where she would nearly ride
   with a following wave.
5. **Pitching costs drive.** In a head sea her sails lose part of their drive as the masts swing fore
   and aft: 2 percent for each degree of pitch either way, scaled by how nearly head to the sea she
   is (nothing with it abeam or abaft), at most 15 percent (ESTIMATES). The Apollo, pitching about 5
   degrees in a 2 m head sea, loses some 10 percent of her drive there.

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
