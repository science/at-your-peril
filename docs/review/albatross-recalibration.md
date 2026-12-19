# The Albatross recalibrated toward the Cruizer's trial (2026-12-18, overnight; held for after the UAT)

T97's step 2, on the user's overnight go-ahead. Built on branch `worktree-batteries` and **not landed**: the coordinator
held it until after the morning's UAT (2026-12-18), because mission 2's pilotage, raid and landing were tuned and
agent-UATed on the sloop as she was, and the UAT guide describes her.

## The source and the targets

- **The trial** (docs/references/first-command-ships.md, 1.7; **Unverified**, a catalogue summary of Commander
  Wollaston's letter, ADM 1/2689/70): the Cruizer, lightly laden, beat the ship-rigged Victor on the same hull on every
  point of sailing, most of all close-hauled, "almost seven knots" to five; the margin smaller before the wind. The
  wind's strength is not given.
- **Before:** the frigate's speeds scaled to her by Froude's law, 0.81 of them: 5.27 knots close-hauled in force 5.
- **Now** (src/trials/targets.ts): close-hauled and on the beam at `CRUIZER_SPEED` 0.93 of the frigate's (6.5 knots
  close-hauled in force 5, ± 0.65); broad reaching and running at `CRUIZER_OFF_WIND` 0.88, for the smaller margin
  before the wind. The gun-brig's targets are held where they were (`FROUDE_SLOOP_TARGETS`).
- 6.8 close-hauled with the reaches left at Froude's was tried three ways and took her coefficients to their bounds:
  her square sails are the frigate's in the model and keep the frigate's proportion between points of sailing.

## Three fits

Each meets every target. They differ in what of her hull moves.

1. **Hull free** (crossflow and windage held): score 1.84. Grip 71,920 to 67,700, seaway 684 to 358, induced drag 2.0
   to 3.1. 20 tests failed in 17 files of the 229 that sail her (with one factor on every point; the off-wind factor
   came after).
2. **Grip, seaway, crossflow and stability held:** score 2.02. Resistance to its floor (1266 to 1078), wave drag 6.3
   to 7.5, induced drag 2.0 to 2.1, the rig's efficiency 1.5 to 1.675. 18 tests failed in 14 files.
3. **Resistance held too** (the branch's now): score 2.77. Wave drag 6.3 to 1 (its floor), induced drag 2.0 to 1.17,
   the rig's efficiency 1.5 to 1.8 (its bound; the cutter's and the luggers' figure). Force 5: close-hauled 5.99 knots
   (was 5.27), beam 8.6 (7.95), broad 9.3 (8.7), running 7.5 (7.1); heel 15.5° (13.2). 12 tests failed in 11 files.

**The coordinator's question, whether the fit must move her grip and seaway:** no. Fits 2 and 3 hold them, and her
stability, so she rolls as before (the roll's period reads `gm`). But no fit leaves mission 2 alone: her speed comes
from the sails, and the sails drive her hove to and lying to as well, so the hove-to approaches, the landing and the
lead's casts with no way on move whatever of the hull is held. Fit 1, with the hull free, moved them most.

## The failures on fit 3, triaged

A **moved timing** is a script or threshold timed to the old sloop, mended by re-timing it. A **changed outcome**
changes what the player meets; it is written down here, not loosened, for the user's choice.

- **Design conflict, the lugger** (test/trials/lugger-calibration.test.ts, two tests): the lugger's plan has her
  outsail the brig close-hauled and on a reach in force 3 and 4. With the drive raised the brig is the faster
  close-hauled: force 3 at 68°, 4.91 knots against the lugger's 4.73; force 4 at 62°, 6.36 against 6.30. The period's
  luggers were the more weatherly. **For the user:** raise the lugger with her (her own targets), or hold the
  Albatross's close-hauled figure lower, or accept it. In fit 1 (hull free, one factor) she lost on the broad reach
  instead, which the off-wind factor mended.
- **Changed outcome, the raid's smart way** (test/cli/raid-demo.test.ts): under French colours, hove to a mile off the
  cove, the party sent unseen spiked 1 gun over seeds 5 to 8 against at least 4 by the normal way. In fit 2 it was the
  loss that moved instead (55 against under 28). The smart way depends on where she lies hove to.
- **Changed outcome, the landing** (test/orders/landing.test.ts, T87): sent from beyond the east point at low water,
  the boat beached 780 m from the cove where under 150 is expected. Not in fit 2; in fits 1 and 3.
- **Moved timing, the lead** (test/coast/lead.test.ts, test/coast/deep-sea.test.ts): fewer casts in the half hour
  (5 against more than 15), and the deep-sea lead "with no way on her" called in thirty fathoms where twenty was
  expected: she drifts further hove to while the line goes down.
- **Moved timing, the anchorage** (test/anchoring/written-orders.test.ts): "We're at the anchorage, sir" now comes
  before the lead's first cast there, so without the depth and ground.
- **Moved, the anchor's drag** (test/anchoring/frame.test.ts): the frame test's anchor no longer drags in its set-up,
  so no drag track. Fails in every fit, so it is the drive, not the resistance: to read.
- **Moved timing, the first command's demo** (test/cli/first-command-demo.test.ts): at the Furet's summons she is a
  cable off, beyond hail ("We're a cable from her, sir. Shall I close her?"). Re-time, as at 7 minutes before.
- **Moved, the escorts together** (test/cli/escorts-together.test.ts, seed 6): the lugger never reaches our quarter in
  the first forty minutes (0 sides), because the sloop is faster. Move the seed or the measure's window.
- **Moved, the master's fixed ladder** (test/crew/brig-keeper.test.ts): keeping a speed 2 knots under what her sail
  gives close-hauled, her speed swings 0.73 knots where half a knot is the test's bound. Her sail table's ladders are
  new; to read.
- **Moved timing, collision watch** (test/orders/collision-watch.test.ts): 9 reports where 10 are counted.

Not failing on fit 3 that failed on fit 2: the sweeps' push and turn, the prize master's hail, the escort pressing,
the master in action, the warning shot and the straight fight of the strategies, the raid by day, the slip offers.

## The first command, 20 seeds, on the faster sloop

- **Fit 1 (the hull free):** with the 32s, 20 of 20 by either plan; with the 24s, 18 and 17.
- **Fit 3 (the branch's):** with the 32s, 19 by the ruse (one unfinished) and 18 straight; with the 24s, 20 and 19.
- **Before:** the 32s won 18 by the ruse and 19 straight.

On fit 3 neither the recalibration nor the battery moves the result beyond the seeds' scatter. Fit 1 took the faster
sloop over the user's 85 to 95% ceiling. Figures in full: docs/review/fight-measure-2026-12-18.md, the last section.
