# The mark scored: shot close enough to be called effective, and par on the cask

**Status:** proposed (2026-12-09), waiting on the user's answers at the end. It changes how the
great guns at a mark (`npm start great-guns`, gunnery.md D6) is judged. The fault that kept the
trial from ending is already mended (decisions.md, 2026-12-09, "the last rounds at the mark").

## What the user saw, and asked

From the user's UAT of the mark (2026-12-09, seed 37671): one ball through the canvas in 66 rounds,
graded "too few hits" against the master's 3. The user's direction:

> I'd say we should increase par to striking a certain number of balls within a range of the cask.
> Basically overlay a frigate's outline centered on top of the cask (invisible to the player) and
> expect a significant number of balls to hit the frigate. If that happens the level is passed as
> successful (but below par). Par could be 90th percentile of hits to the cask or sail. [...] above
> par could be exceeding some higher number of cask hits, mainly due to drifting in close and firing
> from there, possibly ceasing fire and setting sails to move back into position and drifting down
> again "the smart way" since there's not statement that all the firing has to be done in sequence.

And two questions: is a ship hove to more accurate than one under way, and is firing as they bear
more accurate than firing broadsides?

The period agrees with the user's idea. Broke's surprise exercise at a cask (docs/references/
gunnery.md, pp. 149-50): "It was, in most instances, sunk; but the shot always went close enough to
be called effective." A ball that would have struck a ship lying where the cask lies is what the
exercise was training for.

## What the game does today, measured

- **Pass or fail is mostly luck.** Par's hits are one run of the master's on the same seed, and the
  player needs half of them. Over 12 seeds and 8 runs each with fresh dice (96 runs), the master's
  own way put 1.9 balls of 88 through the canvas or into the cask on average, and from 0 to 6 on a
  single seed. He passes his own par 77% of the time.
- **A frigate's hull would take about half the shot.** The same 96 runs, with a frigate's hull
  (39 m long, 5.5 m above the water: the *Circe*'s size, ESTIMATES) set broadside on to each shot's
  line and centred on the cask: 44 balls of 88 on average would have passed through it, never fewer
  than 28, and 38 or more in nine runs of ten. Ricochets count, as the flight already grazes and
  skips. Hull or rigging (up to 30 m): 66.
- **The user's way** (heave to some 650 yards off, fire as they bear): 2.1 on the mark, 40 through
  the hull (33 or more in nine runs of ten).
- **Holding fire until the cask is within 420 m** (some 460 yards): 3.0 on the mark, 47 through the
  hull. Fewer rounds are fired from far enough to count before she drifts too close, so the spread
  is wider (some runs fire none from far enough).
- **Par on the cask, the 90th percentile of the master's runs, is 4 hits.** His median is 2.

### The user's two questions, answered from the code and measured

- **Hove to or under way.** The roll is the same either way: it depends on the sea's height and how
  it meets her, not on her way. The ball carries her own way, and the gun captains make no allowance
  for it, which should cost a ship under way some accuracy. Measured per shot, from 300 to 710 yards
  (8 seeds, 4 runs each): hove to as they bear 2.3% on the mark and 52% through a hull; running past
  at 6 knots as they bear, 2.8% and 54%. No difference worth the name: the shot's own spread and the
  roll swamp her way. Hove to is easier because the range changes slowly and she lies with the mark
  on her beam for minutes, not because each shot is better. The sources point the other way on the
  roll: James blames "the heavy rolling of the ship for the want of sails to steady her" (docs/
  references/gunnery.md, the *Droits de l'Homme*). Sails steady a ship, and a ship hove to still has
  her topsails set.
- **As they bear or by broadsides.** In the code each gun firing as they bear chooses its own moment
  in the roll and has its own error in timing it, and its captain corrects from his own shot's fall.
  A broadside fires every ready gun at one moment with one error for them all, and the officer of
  each deck corrects all its guns by the middle of their misses. Per shot it comes to the same:
  2.4% on the mark and 51% through a hull by broadsides. A broadside's shot hits or misses together.
  The repo's sources describe both ways of firing (section 5.2) and say nothing on which was the more
  accurate. Making one better would need a source first; I propose none here (question 5).

## The plan

- **K1. Effective shot.** The judges count each ball fired at the cask from at least 300 yards
  that passes through a frigate's outline set on the cask: her hull, 39 m long and 5.5 m above the
  water, broadside on to the ball's line (ESTIMATES, the *Circe*'s size). It is counted where the
  ball crosses the line through the cask square to its flight, so it is the same for every bearing.
  The outline is not drawn for the player. The god view draws it, dashed, with the 300-yard ring.
  `MarkProgress` gains `effective`; `status` and `course` give it ("the mark: 44 fired, 2 on it, 23
  close enough to be called effective").
- **K2. The grades** (the user's order, ESTIMATE figures):
  - not accomplished: fewer than 22 effective (a quarter of the rounds), or outside the time allowed;
  - satisfactory: 22 effective or more;
  - creditable: and 2 or more on the mark (the master's median);
  - highly creditable: and par's hits on the mark or more.
  Rounds left in the guns still rule out highly creditable (already built). The time no longer
  grades, only the time allowed (question 3).
- **K3. Par on the cask is a number for the trial, not a run for the day:** 4 hits, the 90th
  percentile of the master's own way over many runs. It is kept in the code with the trial, and a
  test fires the master's way over seeds and fresh dice and fails if the 90th percentile has moved
  from it. That makes par the same every day, takes the luck out of it, and costs nothing when the
  level starts. Par's time is still the master's run on the day, for the time allowed.
- **K4. The words.** The first lieutenant's tally: "The last shot's fallen, sir: 88 rounds in 6
  minutes; 41 close enough to be called effective; 2 on the mark, 1 through the canvas and 1 in the
  cask." The orders tell the captain he is to put his shot close enough to be called effective, and
  that Captain Broke's people cut the canvas to pieces. Par's figure stays undisclosed (the user,
  2026-12-08), so "The gunner and I made 3" goes.
- **K5. The smart way,** as the user describes it: hold fire until the cask is within 400 yards,
  fire as they bear while she drifts down to 300, then cease fire, fill and stand off to windward,
  and come down again while the powder lasts. `SMART_WAYS["great-guns"]` gets it, and its test proves
  it beats par on the cask more often than the master's way does.
- **K6. A cask that no longer bears.** With rounds in the guns and the cask out of every run-out gun's
  arc for a minute, the first lieutenant says so: "The cask no longer bears, sir: twenty-two guns have
  a round in them." (In 12 of 96 runs of the user's way she drifted until it did not bear, and the
  trial waited.)
- **Help and the guide:** the `mark` topic and "Firing at a mark" in `docs/player/gunnery.md`.

Each step is built test-first, the scoring (K1 to K3) first and landed alone.

## Questions for the user

1. **The pass mark: 22 effective (a quarter of the rounds)?** The master never made fewer than 28,
   and the user's way fell under 22 only when she drifted out of the guns' arc. A third (30) would
   fail about one run in ten of the master's.
2. **The outline: hull only, or hull and rigging?** Hull only (proposed) counts what would hole her.
   With the rigging the count rises from about half the shot to three quarters, and the pass mark
   would rise with it.
3. **Does time still grade?** Proposed: no, only the time allowed, so that the smart way's second
   approach costs nothing but the allowance. The allowance is half as long again as par's time,
   rounded up to the half hour (half an hour today), which a second approach would not fit; K5
   measures how long one takes, and the allowance is set to fit two.
4. **Par of 4 on the cask, the same every day?** Or a par worked out for each day's wind, from
   several runs (it would cost some seconds when the level starts).
5. **Hove to against under way, as they bear against broadsides:** leave the gunnery as it is (my
   recommendation: the sources do not say which was the more accurate, and both ways measure the
   same), or look for sources first and plan a change after?
