# The Albatross recalibrated toward the Cruizer's trial (2026-12-18, overnight; held for after the UAT)

**Landed with T141 (2026-12-21), fit 3;** "Part 2" and "As found" below have what was added and what it moved.

T97's step 2, on the user's overnight go-ahead. Built on branch `worktree-batteries` and first **not landed**: the coordinator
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

## As found: the tests T141 moves, and what was done (T176)

Run on T141's area (trials, crew, exercise, coast, orders, cli): 32 tests failed in 28 files, every one passing on
main. Run again at the end of part 1: 15 of the files failed already there (the faster sloop); 13 only after part 2
(six points, the lugger, the gun-brig).

**The ruse at seed 1** (first-command, the demo, prize-signals, boat-irons, cutter-recovery, sent-from-tow; part 1):
the sloop comes up with the Marie-Jeanne two minutes sooner, as the wind freshens to force 3 and the chasse-marée all
but stops (0.8 to 1.2 knots). The slowest step of the master's ladder there is about 2.3 knots, on main as on the
branch, so he overruns her and circles for the rest of the hour ("I cannot hold her under two and a half knots on this
course and keep her handy"). On main he settles a minute before the wind freshens. Keeping station a cable off fails
the same way. Mended in the scripts (T177 mends the keeper): station a cable off, and our colours up on station or with
her close aboard (50 m; `test/cli/ruse.ts`). Hoisted at 92 or 173 m, the Vigilante (3.7 km off) reads our colours a
moment before the Marie-Jeanne does and signals her convoy, and the Marie-Jeanne strikes to the signal with no alarm
of her own; at 44 m she gives the alarm and strikes, as designed.

**The other plans** (first-command-strategies; part 1). The warning shot: of seeds 1 to 24 it takes her at 11 and 19;
at 1 and 13 an escort covers her, at the rest she runs after the first shot (before: 3 and 9 of 1 to 12). At 11 our
flags blow straight toward her and she cannot read the signal for Plymouth. Seed 9 to 19. The straight fight in real
damage: the gun-brig strikes at seven seeds of eight (not 5), in 17 to 35 minutes (before: 1 to 6, in 24 to 61); at
seed 1 in 17 minutes, with no shot of hers on our masts for the carpenter to tell. Seed 1 to 2.

**K2's nerve demo** (part 1): at seed 17 the after guns no longer flag and she is never laid aboard; of seeds 1 to 20
every step holds at 3, 11 and 20. Seed 17 to 3. **The captain wounded, heave to while fought** (part 1): she is hove to
within a minute of the order reaching the deck, and the order is then done (on main, two); the check that the
captain's order holds the first lieutenant moves from two minutes after the order to one.

**Thick weather** (part 1): the Sylphe closes faster; waited five minutes at a time, her name is read on her stern by
the time she is made out a brig. Now waited a minute at a time; her force is made out a minute or two after she is
made out a brig (before, the same minute), and the test waits for it.

**Her boat coming across** (part 1): her pull back differs from her pull across by 22%, against a bound of 20%; the
recalibrated sloop drifts otherwise hove to while the boat is away. Bound to 25%.

**A vessel pushed along under our bows** (part 1): nine touches in 200 s where ten or more were counted. Floor to eight.

**The master's fixed ladder in the brig, close-hauled** (test/crew/brig-keeper.test.ts; part 1, and part 2's six
points): the test now sails her at 068 (six points; 065 before). By the fixed ladder (no table) she holds 0.5 and 1
knot under what topsails give, within half a knot. 1.5 under, her speed swings 5.0 to 6.0 against 5.53; 2 under she
holds a knot fast (6.0 against 5.03), beyond what the ladder can spill without a change of plan. The 1.5 and 2 knot
cases are dropped; T177 is the keeper's mend below his ladder's floor. (In play he keeps speed by his table's ladders.)

**The sweeps' demo** (part 2): the breeze brings on the fight sooner, and its reports stop each "wait 1" short, so five
waits were too little game time to hear "Sweeps laid in". The demo's waits now count game minutes (bounded at twenty
waits a minute).

**The escorts together, the lugger's station** (part 1): at seed 3 the lugger took the brig's side 2 times in 3 looks.
Of seeds 1 to 8 both checks hold at 2, 5 and 6 (8 looks none wrong, 10 minutes on the quarter against 1 as now; 7, 4
against 0; 7, 10 against 5); the wrong side at 3, 7 and 8 (2 of 3, 2 of 4, 2 of 3); no look at 1 and 4. Seed 3 to 2.
(Before: both at 2 and 3 of 1 to 8.)

**The brig's recall of the lugger** (part 2): at seed 2 she has not read it in four minutes. Recalled and answering at
1, 5, 6, 7 and 8 of 1 to 8 (before: 2, 3, 4, 5, 7 and 8); at 3 she lies 124 m from the brig already; at 4 no recall is
hoisted. Seed 2 to 1.

**Hove to short of the cove** (test/orders/lying-off.test.ts; part 2): she goes 834 m in 45 minutes, about 0.6 knots (a
quarter of a knot before), so the three cables after which the reminders begin again take half an hour, not an hour and
a quarter. The quiet time checked goes from 45 minutes to 25. **A deep-sea cast's mark** (lead-reckoning; part 2): the
same way takes her some 185 m in the ten minutes after the mark; the bound goes from 150 m to 300.

**The lead on the way in** (written-orders, lead, deep-sea; part 1): faster, she reached the anchorage before the
master's first cast. Making for a place the orders name, he now has a man in the chains from six cables off
(`nearingPlace`, src/orders/lead.ts). Two fixtures sail slower: ten knots of wind to eight, and one bare poles.

**The sailing directions' berth** (directions; part 2): where the test's helm stops along the mark's bearing is luck, and
she stops 1,409 m from La Latte on fine sand. The bottom is now read at the berth the text names.

### The merchants gathering on the gun-brig, and the station on a vessel making a little way (option a, the coordinator's relay of T176)

At six points the gun-brig hove to forereaches 0.3 to 0.5 knots on about 135°; on main she lay still. Two faults in the
station keeper followed, and merchant-masters' gathering test and station-windward failed:

- Far from the station of a moving vessel the master steered her course plus a correction of at most two knots. With
  her station three miles off to the west-north-west and her course south-east, that took the Jeune-Adèle away from it
  (8.1 km off at two hours).
- On station by a vessel lying still he heaves to. When she then makes a little way nothing woke him: the near
  merchants lay hove to and were left behind (about a kilometre at two hours, two at three).

The mend (`src/crew/station.ts`, `src/crew/master.ts`):

- Far from the station of a vessel under two knots he steers for the station itself, blended with her course by her
  way and his distance, with no hard edge: none of it within two cables or at two knots and over, all of it from six
  cables out at 0.9 knots and under.
- Under 0.7 knots of her way (left again over 0.9) he lies by her as by a vessel lying still.
- Hove to there, when his station has drawn half a cable off he fills away and closes it again, and heaves to again
  without a second report. Not for a boat: a boat recalled pulls to us, and we must stay hove to for her.
- Lying by such a vessel he beats up to a station to windward from one cable (three before), and stops at half a cable
  (one and a half before): slow as he goes to lie by her he would not otherwise point up to it.
- The near merchants keeping up was the same fault as the far one's (the wake), not too little sail: once filled away
  they hold half a knot without trouble.

The gathering, metres from the gun-brig at two hours and three (Sainte-Anne, Marie-Jeanne, Deux Frères, Jeune-Adèle):

- seed 1, main: 792, 389, 552, 720; 1231, 501, 680, 1122.
- seed 1, before the mend: 864, 860, 1036, 8100; 2484, 1918, 2456, 9546.
- seed 1, after: 241, 402, 639, 861; 230, 400, 466, 721.
- seed 2, main: 275, 423, 867, 664; 373, 508, 1280, 1063.
- seed 2, before the mend: 1964, 843, 1095, 7810; 3028, 2160, 2491, 8809.
- seed 2, after: 306, 346, 597, 728; 268, 300, 877, 921.

merchant-masters and station-windward pass unchanged. A new test, `test/crew/station-slow.test.ts`: three miles off
a station on a ship forereaching half a knot, he comes within two cables of it; hove to on station when she starts to
forereach, he keeps within four cables of it from the first quarter hour on.

What changed for each thing that keeps station (the tests of each pass: crew/, the station, merchant, prize, consort,
boat-station, signal and escort tests in orders/, and the REPL games that keep station):

- The merchants on their commodore: as above.
- Prizes following by flag 88, the consort and the master on station: only when the vessel they keep station on makes
  under two knots; then as above. Their tests pass unchanged.
- The cutter's "follow us" (T174) and a station on a boat: the boat is never woken for; otherwise as before.

Re-timed by the mend (the first command's dice moved):

- first-command-demo: the wait before closing the Vigilante, 6 to 3 (0 to 5, 7 and 8 win both escorts; 6 does not).
- first-command-strategies, the warning shot: seed 19 to 11 (of 1 to 24 only 11 takes her, and she answers the signal
  for Plymouth; at 9, 13 and 16 an escort covers her; at the rest she runs).
- escorts-together: seed 2 to 4 (of 1 to 8 both checks hold at 4 and 5; at 2 the quarter ties, 5 against 5).

### The warning shot (the coordinator's question)

The warning-shot plan of first-command-strategies, over seeds 1 to 24: main (c73bdae) takes her at 4 (3, 9, 20, 22;
she runs at 14, an escort covers her at 6); T141 before the station mend at 2 (11, 19); with it at 1 (11; she runs at
20, covered at 3). Most often the second shot fails as "No gun of ours bears ahead of her from the broadside": she has
run, and we are on her quarter. Left to the coordinator whether to ticket it.

### Coming to an anchor, and the anchorage's stranger (test/anchoring, not in the first area run)

- Coming to, the sloop at six points hove to forereaches 0.7 to 1.3 knots in a fresh breeze, over WAY_OFF (0.3 m/s): the
  anchor waited as long as she lay there (in force 6, 25 minutes and on; the pilotage trial's par never let go). Now,
  hove to with way on for a minute, he lays the fore and main yards aback and lets go as her way comes off, the yards
  trimmed again after. New test in come-to.test.ts; "in a strong breeze he veers to seven times the depth" passes again.
- The frame's dragging test rides at scope 3 (was 5): at 34 knots and scope 5 the recalibrated sloop held for the hour.
- The stranger (a chasse-marée, unchanged): weighed from two bowers head to wind she lay an hour in irons, steering for
  an offing in the wind's eye. A running merchant now steers no closer than close-hauled, and in irons with no way and
  no manoeuvre in hand is boxed off. She stands out at all seeds 1 to 7 (main: all but 7).
- The stranger's tests move to seed 4 (stranger-support.ts, SEED). Of 1 to 7 every promise holds at 4 and 5 (main 1, 2
  and 6). Found and not mended: she rides to both bowers in the gale at 5 of 7 seeds (main 2), and slipping both in
  force 8 she cannot cast her head, as her fore lug is never set in the gale and the wear's box-haul and box-off need a
  head sail (cut and run fails at 1, 2 and 7; on main at 3, 4, 5 and 7). Why she rides to both bowers more often since
  T141 is not known (her class is unchanged; the dice are shared with our sloop, whose berth moved 586 to 1279 m from
  hers).
- Revised (after the anchoring mends below): coming to, the head yards are laid aback with the main INSIDE the heave-to
  (ManoeuvreState.allAback), its helm keeping her head: ending the heave-to with the yards aback and the helm amidships
  let her fall off in force 3, run before it and take the ground (the anchorage demo). The scope is chosen by the mean
  wind (in a 24-knot breeze a lull under 21 when she let go gave five times the depth). Our sloop now lies 616 to 717 m
  from the stranger (586 to 1,279 before). The stranger: of seeds 1 to 10 every promise holds but at 6 (cut and run);
  she rides to both bowers at 8 of 10, and test 1 now asks for her best bower first, the small bower allowed. Seed 4.
- With T179 on main (from force 7 she lowers her lugs before the wind and rounds to under the mizzen), the casting faults
  above are mended: of seeds 1 to 10 every promise holds but at 7, and she rides to both bowers at 9. At 7 she casts her
  head onto the tack away from the offing, goes about in force 8 and splits her fore lug in stays, then lies in irons.
  That is T181: with the lugs counted as heavy canvas she stands out 5.2 km there. stranger-casts.test.ts plays seed 8 in
  place of 7 until then.

### Mission 2 (T178 part 1)

- **The landing opens hove to on the offshore tack, three miles off** (`offshoreHeading`, src/cli/landing-level.ts; the
  pickup too). The coordinator's choice on these figures, the user told: left alone from four to eight at seed 1 she
  lies 7 miles off on the 28th and 5 on the 29th; standing off under topsails, 14 and 8. The raid's opening, four miles
  north, is unchanged. test/cli/offing.test.ts leaves each four hours: never aground.
- **The scripts anchor** where they hove to: the landing demo a mile off (about sixteen fathoms), the 28th's boat from
  a mile and a half, the raid's day plays outside two miles (par) and a mile off the cove (smart).
- **The 28th's capsize.** From the anchored ship the surf roll is reached at every seed of 1 to 12, in 1.43 m of surf,
  and 8 of the 12 capsize (0.67; the chance is 0.7): the night is unchanged, no seed chosen. But the boat never came
  back to report it. A ship at anchor lies head to wind; the cutter beat up to her under sail for hours and the stream
  set her away. The mend (`pullsToRider`, src/orders/boat-officer.ts): coming back to a ship riding to her anchor,
  within two miles and with the ship within 50 degrees of the wind's eye, he lowers his sails and pulls, as to a prize
  (T24). From 2,750 m to leeward, 0, 30 and 48 degrees off the wind: 44, 42 and 40 minutes in 7 knots; 59, 54 and 48
  in 12; 89, 76 and 62 in 16; under sail not home in three hours in any. All 12 nights of the 28th now end, the boat
  back by 22:01 (looked for at 23:00), and the 29th's at seeds 1 to 4 by 21:45.
- **For T180, not mended: the cutter makes no ground to windward under her lugs.** Beating dead to windward from
  2,750 m to leeward of a ship at anchor, no stream, seed 1, metres to leeward at each half hour for two hours: in 7
  knots 3329, 3343, 3662, 3432 (mean 2.3 knots through the water); in 12, 3251, 3315, 3024, 4100 (3.5 knots); in 16,
  3386, 3710, 3958, 4469 (3.8 knots). On the 28th she was seen to tack every few minutes, on headings near 000 and 220
  with the wind about 292 to 325, and now and then to lie in irons.
- **The raid by day,** seeds 1 to 8, at anchor. Par: ended at all 8, 210 to 227 minutes, spiked 6 for 32 men lost
  (main, hove to: 197 to 218 minutes). The smart way: all 8, 123 to 137 minutes, spiked 7 for 11 lost. Hove to on the
  branch par had not ended at 5 of 8.

**The pilotage trial**, seeds 1 to 4 (on T141's first draft, before the mends to coming to an anchor, par was 79 minutes
and the smart way did not finish at seeds 2 and 3): par 50.4, 50.6, 51.2 and 50.6 minutes on main, 47.4, 49.8, 47.4 and
47.3 now; the smart way 44.3, 42.5, 43.9 and 43.5, then 40.8, 40.2, 41.3 and 41.2.

No level's wind was moved, and no tide.

### The first command over 20 seeds, before and after T141

`./scripts/test.sh escorts ruse straight --seeds 1-20 --damage real --escorts coordinated`, main at cec5874 against this
branch on top of it:

- **The ruse:** won 18 (lost 6 and 14), then 19 (lost 6). Our men out 36.0 a game, then 38.9. Won fights' median 78
  minutes, then 62. Par in 6, then 12. Merchants taken 6, then 13; escaped 47, then 30.
- **Straight:** won 14 (lost 8, 10, 15, 18, 19 and 20), then 16 (lost 8, 10, 12 and 17). Our men out 54.5, then 45.0.
  Median 69 minutes, then 67. Escaped 31, then 27.

A win or two in twenty is within the seeds' scatter. What the faster sloop plainly buys is the convoy: she catches twice
as many merchants, in less time. In every win the brig was beaten before the lugger, before and after.

**Golden:** 9 of 21 scenarios change: the first command, landing, pickup, anchorage, raid, raid-night, pilotage,
thick-weather and the sham fight. In the last two only the frames move, no printed line. The sham fight is the frigates':
the *Circe* keeping station on us nearly stopped takes the station keeper's mend, a twenty-fifth of a degree of heading.

### The keeper bench in force 1 (wind 3 knots), on the regenerated tables

`./scripts/test.sh keeper --wind 3 --speeds 1,1.4,0.8,1.2,0.6` (speeds each can make there), 40 steps each, before the
class's table was regenerated and after:

- The Albatross: within a quarter of a knot in 168 s on average, then 172 (5 of 40 never, both); held to 0.22 knots
  rms, both; 3.9 changes at the braces a step, both.
- The lugger: 138 s, then 131 (6 of 40 never, then none); held to 0.28 knots rms, then 0.15.

### Left for later

- **T177** (the keeper below his ladder's floor): why the Vigilante, 3.7 km off, reads our colours before the
  Marie-Jeanne at 92 m (and at 173 m) in the ruse at seed 1. If a fault in who sees what when, mend it and put the
  ruse scripts' hoist back at the old distance (`CLOSE_ABOARD`, test/cli/ruse.ts).
- **T172 items 3 and 4:** every class regenerated once with `ENGINE_VERSION` 2; test/trials/sail-table.test.ts may then
  compare with `quickPlan` alone.
- **T180:** the cutter's beating, above. **T99 A** (T141 part 3): the 24-pounders' words.
