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

## Part 2: the brig to six points, the lugger raised (T141, the user's choice 2026-12-20)

On fit 3 the brig lay 56° off the wind and made good more to windward than the lugger: 1.85 knots against 1.62 in
force 3, 2.48 against 2.43 in force 4. The research has a brig at about six points (67½°) and a war lugger at five
to five and a half. The user chose to change the brig, keep her other speeds as near as the fit allows, and raise the
lugger as proposed.

### The brig: why not a fit

Where a ship lies close-hauled is where her polar makes most ground to windward (`estimateWeatherliness`, on half
points from 50.6° to 84.4°). For that best to be at 67½°, her speed must fall steeply inside it. On fit 3 it falls
evenly from 80° down to 50°: her boom mainsail, jibs and staysails, two fifths of her plain sail, keep driving her
where her square sails barely draw. Tried on her alone, each with her targets re-measured:

- Her fore-and-aft sails sheeted less close (18° or 22°, from 12°): no change; they never reach the limit.
- Their lift scaled down to 80%, 65% or 50%: she still lies 56°, and misses her close-hauled and reach targets.
- Her grip down a quarter, or her induced drag doubled: 56° to 62°, and slower close-hauled.
- Her yards braced 4° or 6° less sharp (38°, 40°): 58° to 60°, every target met; with lift at 65% as well, 62° and
  three targets missed.

No lever reached 67½° within her targets. The model's square sail draws at a smaller angle of attack than canvas
did, and changing that moves every square-rigged ship.

**What was done:** `ShipClass.fullAndBy`, the closest her crew sail her full and by. `estimateWeatherliness` takes
her best ground to windward at or outside it. The Albatross's is 67.5. Her speeds on every point are fit 3's
unchanged. A course the captain orders inside six points the master questions, as he does inside any ship's closest.
No other class sets it.

### The lugger

- Lugs sheeted to 18° of the centreline (the cutter's open boat's 22°).
- Grip 15,000, 1.3 times the 2026-12-09 fit's 11,540, held through the fit ("fine lines ... able to sail close to the
  wind", the NMM's model).
- Sails 480 m² (435 before), each in the same proportion, within the research's 400 to 600.
- Fitted again with her grip held, score 0.15 (0.28 before), every target met: stability 0.90 to 1.38, induced drag
  0.34 to 1.0, crossflow 56,260 to 97,440, wave drag 31 to 42, windage to its floor.
- She lies 52° to 54° in forces 3 to 5 (was 56° to 59°) and makes good 1.80 knots to windward in force 3 and 2.65 in
  force 4, where the brig at six points makes 1.59 and 2.15.
- At 68° in force 3 the brig under all plain sail is a tenth of a knot faster through the water than the lugger; the
  test that compared them there now compares what each makes good from where she lies.

### The gun-brig six points too (the user, 2026-12-21)

The gun-brig is brig-rigged and lay 56° as well. With the Pelican held to six points she made more ground to
windward than the Pelican in force 2 (1.03 knots to 1.02) and nearly as much in force 3. The user: hold her to six
points too, so that the lugger is the weatherly one of the escort, which speaks to the order the escorts are fought
in (taken first, the lugger will not run while the brig is near; left till last, she may fight a weatherly battle the
Pelican must break off). `fullAndBy` on the gun-brig, 67.5. The sail tables do not read it (`classFingerprint`
leaves it out), so hers stands.

### What it costs in a chase to windward

Ground made good to windward (knots), each ship lying where her crew sails her close-hauled under plain sail, leeway
counted:

- Force 2: the Pelican 1.02 (1.20 before); the lugger 1.10, the chasse-marée 0.87, the gun-brig 0.89.
- Force 3: the Pelican 1.59 (1.85); the lugger 1.79, the chasse-marée 1.40, the gun-brig 1.34.
- Force 4: the Pelican 2.15 (2.48); the lugger 2.63, the chasse-marée 2.03, the gun-brig 1.72.

The Pelican loses about a seventh of her ground to windward. In force 3 she gained a mile to windward on a
chasse-marée in about 2¼ hours; now about 5¼. The lugger, which she weathered by a little before, now weathers
her by a fifth of a knot in force 3 and half a knot in force 4.

FIGURES-PART2
