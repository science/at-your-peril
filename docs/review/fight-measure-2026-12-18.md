# The fight measured with T98 and T105 items 4 to 6 (2026-12-18)

For the user, through the coordinator. The user's answers are under "Decided" at the end. What T98 (French crews drawn, not perfect) and T105 items 4 to 6 (sails holed
by size, the careful French captain by the French manual, grape over a low rail) do to the first command's fight and
to the sham fight. Each item was taken out in turn from the full set, by reversing its commit in a scratch worktree.

## The first command

20 seeds, real damage, the escorts fighting together under the commodore (`scripts/escorts.ts ruse|straight --seeds
1-20 --damage real --escorts coordinated`). "Won" is both escorts beaten. Men out are our sloop's and the gun-brig's
(the Vigilante's) on average.

- **The full set** (T97, T98, items 4, 5, 6):
  - ruse: won 18 (at par 12); our men out 28, the brig's 43; a won fight 57 min; not won at seeds 13 and 16.
  - straight: won 19; our men out 30, the brig's 43; a won fight 52 min; not won at seed 17.
- **Without T98** (perfect French crews):
  - ruse: won 17; our men out 44, the brig's 42; 62 min.
  - straight: won 20; our men out 36; 63 min.
- **Without item 4** (sails holed by a fixed share):
  - ruse: won 20; our men out 26.
  - straight: won 18; our men out 35.
- **Without item 5** (the careful captain at our rigging from four cables):
  - ruse: won 18; our men out 32.
  - straight: won 19; our men out 25.
- **Without item 6** (grape passing over our rail harmless):
  - ruse: won 20; our men out 24.
  - straight: won 20; our men out 27.
- For comparison, earlier the same day:
  - before the wounded-mast rule: ruse 13, straight 7;
  - all of T97: ruse 19, straight 19.

What it says:

- None of the four moves the number of fights won beyond the noise. One seed in twenty is five points, and every
  configuration wins 17 to 20.
- T98 is the one that matters, and it matters for our losses, not for the result. With French crews drawn, our men out
  fall from 44 to 28 on the ruse and from 36 to 30 straight, and the fights are shorter (57 and 52 minutes against 62
  and 63), because their guns are slower and wilder.
- Item 6 costs us a few men (24 to 28, 27 to 30): the French escorts load grape close, and now it strikes our people
  over our low rail.
- Items 4 and 5 move our losses by a few men each way, within the noise.

## The sham fight (the coded Apollo against the coded Circe)

20 seeds, umpires' rulings (`src/cli/match.ts --pairing coded --seeds 1-20`).

- The full set: the Apollo wins 18; she is beaten at seeds 2 and 11, both "unmanageable" (the wheel shot away and two
  sets of braces cut) with 6 to 9 men out. Men out on average: ours 33, the Circe's 60.
- Without item 6: wins 17; beaten at 2, 7 and 11.
- Without items 6 and 4: wins 20. **Item 4 is what moved the match.** The Circe's sails now take 30 to 90 hits and
  stand (a round shot holes a topsail by about 0.3% of its canvas, against 3% before), so the Apollo's fire at her
  rigging no longer cripples her and the fights run longer. Seeds 2 and 11 are the unmanageable ruling, the luck the
  user has chosen to keep (about one fight in forty before; two in twenty here, a small sample).
- Without items 6 and 5: wins 17, at the same seeds as with item 5. **Item 5 is not the cause.**

What the careful Circe hits now (item 5), over the ten seeds where she is careful:

- With item 5: about 38 strikes on our hull and 21 on our sails and rigging a fight; 22.5 of our men out a fight.
- Without it: 20 on our hull and 39 on our sails and rigging; 11.6 men out.
- The Apollo wins all ten either way.
- The eager Circe, for comparison: 58 hull strikes and 42 men out a fight.

So the careful Circe now fights by the manual, at our hull and men, and is still the weaker of the two tempers: about
half the eager captain's harm. Firing as her side rises does not land every ball; she strikes our hull less often than
the eager captain, who fires on either crossing. It does not read as too strong.

The smoke set's coded match tests (`test/cli/match-seeds-a.test.ts`, `match-seeds-b.test.ts`) fail with the full set:
the Apollo beaten at seeds 2 and 11; seed 8 won two minutes past the two hours (7,258 s); and only 8 routine reviews of
the Circe's plan over its three seeds, where the test wants more than 10 to judge how seldom she changes it (the
fights are shorter). Moved on the user's word (see Decided): 2 and 11
became 9 and 13, and 8 became 14.

## Levers toward 50%, if the fair fight should come back there

The shelf for after the user's playtest (see Decided). None built. The estimates are mine, from the measures above and the day's earlier ones, not measured.

- **The French gunners at an average British crew's figure** (gunnery 0.5 instead of 0.05 to 0.35): T98's effect
  reversed and more. Our men out back to about 44; fights won perhaps 15 to 17 of 20. A small lever on the result.
- **A stronger escort**: the gun-brig with half again her weight of metal (a corvette of 16 to 20 guns, or a second
  brig in the lugger's place). Our losses now run at about two thirds of the brig's (28 against 43), and a ship is
  beaten at a third of her men. Half again the French fire brings the exchange near even, so perhaps 9 to 12 of 20.
  The strongest lever, and historically sound: convoys of 1796 were often escorted by a corvette.
- **Prize crews taken from the guns**: each prize manned leaves the guns short. A period-true lever that makes the ruse
  (prizes first) cost something in the fight. Perhaps 2 to 4 fights fewer on the ruse, none on the straight plan.
- **A fresher wind** (force 4 to 5 instead of 2 to 3): it shortens the approach and makes the sloop's carronades
  count sooner. I expect it to help the sloop rather than the French, so it is not a lever toward 50%. Its direction
  is uncertain.
- **The alarm reaching the escorts sooner**, so that they come together before the sloop is among the convoy: perhaps
  1 to 3 fewer on the ruse.

## The open question: targets for the coded Pelican or for a human from the captain's view?

My view: for a human from the captain's view, and the coded Pelican should not be the measure of that.

- The coded Pelican sees the whole truth, answers every question at once, never misjudges a range, and is never late
  with an order. It is a ceiling, not a player.
- The user's own fight went wrong in ways the coded captain cannot reproduce. A human from the captain's view will win
  fewer than the 18 or 19 of 20 measured here, by an amount this measure cannot give.
- So I would keep the coded Pelican's figure as a check that the fight can be won by sound handling, high, around
  85 to 95%, which also matches the period: British sloops usually beat French escorts of like force. I would set the
  target for a human by playtests, or by a coded player that acts only on `perceive()` with a captain's delays,
  before turning any of the levers above.

## Decided (the user, through the coordinator, 2026-12-18)

- **The sham fight's 18 of 20 is fair,** its losses by the unmanageable rule. The coded match tests moved: seeds 2 and
  11 became 9 and 13 (`test/cli/match-seeds-a.test.ts`), and 8 became 14 (`match-seeds-b.test.ts`; 14 holds her plan
  at ten of eleven reviews, where 20 changed it at three of six), because item 4, sails holed by size, moved them.
- **The targets are set by the user's playtest.** No lever is turned now; the coded Pelican stays a ceiling, at 85 to
  95%. The levers above are the shelf for after the playtest, and the stronger escort is the first to reach for. The
  player who acts only on `perceive()` is not built yet.

## The recalibrated sloop, and the 32s against the 24s (overnight, 2026-12-18 to 19)

The Albatross recalibrated toward the Cruizer's trial of 1799, on branch `worktree-batteries` and held off main until
after the UAT (the coordinator): close-hauled and on the beam the frigate's speeds at 0.93, off the wind at 0.88, in
place of Froude's law's 0.81. Three fits were tried (docs/review/albatross-recalibration.md); the branch keeps the one
that moves the fewest tests that sail her, with her hull's resistance, grip, seaway and stability as before and the
speed from her rig's drive: in force 5, 5.99 knots close-hauled (was 5.27), 8.6 on the beam (7.95), 9.3 on the broad
reach (8.7). The trial's figure is Unverified (a catalogue summary of ADM 1/2689/70), and its wind is not known.

The 24-pounder carronades (T99) are the class refitted by src/ship/refit.ts, with their shot weighed too (80 rounds a
gun, in the shot lockers low in her hold; kept as a patch until the user chooses). By the model they buy nothing at
sea: the guns alone make her 0.01 knots faster at most; with the lighter shot taken from low down she is a little less
stiff, half a degree to nine tenths more heel in force 5 and 7 and a few hundredths of a knot slower. The 24 reloads
about 7% quicker with the same four men.

The first command, 20 seeds, real damage, escorts together, on the branch's fit:

- **Ruse, the 32s:** won 19, one unfinished; our men out 28.4; won fights median 42 minutes; par 14.
- **Ruse, the 24s:** won 20; our men out 25.8; median 50 minutes; par 14.
- **Straight, the 32s:** won 18 (lost seeds 5 and 17); our men out 31.9; median 52.5 minutes.
- **Straight, the 24s:** won 19 (lost seed 19); our men out 30.5; median 54 minutes.

Before the recalibration the 32s won 18 by the ruse (par 12, men out 28) and 19 straight (men out 30). A game or two in
twenty is within the seeds' scatter: on this fit neither the recalibration nor the battery changes the result much.
The first fit (the hull free, one factor on every point) won 20 of 20 with the 32s, 18 and 17 with the 24s: there the
faster sloop went above the 85 to 95% the user set as the coded Pelican's ceiling. So what the 24s are worth in this
fight depends on the fit more than on the guns. Why the period gave sloops 24s, by the two sources found, was the
hull's strength, not her sailing (docs/references/first-command-ships.md, 1.3): T99's choice is the user's, A (the
officers say what the 24s truly buy), B (the hull's strain over a commission) or C (no choice).
