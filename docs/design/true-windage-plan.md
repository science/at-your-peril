# The wind on hull, masts and rigging, and speeds in light winds: the plan

**Status: a plan, for the user's decision** (T136, 2026-12-22). No code. It follows a trial on three ships that was
measured and not landed: the branch `worktree-true-windage`, whose report is `docs/review/true-windage.md` on that branch.
Windage is the force of the wind on everything that is not a sail.

## What is wrong today

1. **Windage is far too small.** The game gives the Albatross 15 square metres of drag area from every direction. By her
   parts it is about 209 with the wind abeam and 109 from ahead. So the brigs fall off the wind under short sail, and the
   period's own way of lying to, a close-reefed main topsail alone, puts every ship we tried in irons.
2. **The sails' force curve has no source.** It is weak at the small angles used close-hauled, and a multiplier of 1.5 to
   1.8 on every sail makes up for it. Broadside to the wind it is about twice what a flat plate gives.
3. **Every ship measured is too fast in light winds.** This is new, and is the larger finding. It is true of main as it
   stands, whatever is decided about windage.

## Speeds in light winds

### What the sources give

- **Beaufort's own scale, 1831.** He defined the light forces by a ship's speed: "that in which a man-of-war with all sail
  set and clean full would go in smooth water". Force 2, 1 to 2 knots. Force 3, 3 to 4 knots. Force 4, 5 to 6 knots in one
  modern copy and 4 to 5 in another. "Clean full" is close to the wind with every sail well filled. Two web copies were
  read ([Mailasail](https://weather.mailasail.com/Franks-Weather/Historical-And-Contemporay-Versions-Of-Beaufort-Scales),
  [Fatbadgers](https://www.fatbadgers.co.uk/beaufort.htm)); no scan of the original was seen.
- **Royal Navy logbooks, 1750 to 1827** (Kelly and Ó Gráda, [Speed under
  Sail](https://researchrepository.ucd.ie/server/api/core/bitstreams/7f63e245-022b-4088-899c-04f59cba9832/content), table
  1). Taking their fitted line at 1796, before their allowance for wartime convoys, the average is about 1.5 knots in
  forces 1 to 3, 3.8 in force 4 and 5.2 in force 5. These are distances made good from noon to noon, on all points of
  sailing, by ships that were often in company or in no hurry. They are a floor, not what a ship could do. The authors
  think forces 2 and 3 were partly confused with each other. Larger ships were not faster.
- **For a sloop or a gun-brig alone: nothing found.** The Admiralty's sailing reports (ADM 95, at Kew) should have them,
  and the *Cruizer*'s trial letter of 1799 (ADM 1/2689/70) might. Neither has been read, and a web search gave no figures.

### What the game gives

All plain sail, smooth water, 73 degrees off the wind, one seed, in winds of 5, 8.5 and 13.5 knots, the middles of forces
2, 3 and 4:

- Beaufort's man-of-war: 1 to 2, 3 to 4, and 5 to 6 knots.
- Apollo: 2.6, 4.5, 7.0.
- Albatross: 3.0, 5.2, 8.1. In the trial with the true windage: 3.4, 5.7, 8.8.
- Gun-brig: 3.1, 5.2, 7.9. In the trial: 3.0, 5.0, 7.7.
- Lugger: 3.1, 5.3, 7.9.

So ours go at 0.5 to 0.6 of the wind's speed in light winds, and Beaufort's at about 0.3 to 0.4. In force 5 our own target
for the frigate, 7 knots in 19, is 0.37, which agrees with him. The likely reason is that all the targets are in forces 5
and 7. There the sea's resistance is large, so a fit can have too much drive and hide it. In a light wind and smooth water
nothing hides it. That is my reading and has not been tested.

**The weak point in this:** the knots of wind for each of Beaufort's forces were settled long after him. If his "gentle
breeze" was less wind than our force 3, the gap is smaller. It would have to be a quarter less to bring the
Apollo within his figures, and a third less for the sloop.

### The targets I propose

- **Apollo:** 1.5 knots in force 2, 3.5 in force 3 and 5.5 in force 4, each within 0.5. All plain sail, smooth water,
  clean full. This is Beaufort as he wrote it.
- **The other decked classes:** the same figures. In light winds a hull is held back by friction on her bottom and hardly at
  all by the waves she makes, so length gives little, and the logbooks agree that size did not matter.
- **Between classes,** let the speeds follow from each ship's canvas and wetted surface. Do not set them by hand.

## Had the Pelican the edge over such a gun-brig in light winds?

**No source says so, and I would not claim it.**

- The record of the gun-brig we modelled (gunboat no. 93) says "crank and over-rigged". It does not say she was slow. "A
  slow sailer" is our own reading, in `the-first-command.md`.
- What drives a ship in light winds is canvas against wetted surface. In the game the two have the same canvas for their
  size (18.6 and 18.7 by the usual ratio). Physics then gives them nearly the same speed.
- "Over-rigged" would even favour her in light winds. It hurts her in a fresh breeze, when she heels and must shorten sail
  first.
- On main today, in smooth water, the two are within 0.1 of a knot in winds of 3.5 to 10 knots. In the ordinary sea and
  close-hauled at 7 knots of wind the Pelican is half a knot faster (3.92 to 3.39). That margin comes out of the fit, not
  out of a source.
- **Where the Pelican should be better:** in a fresh breeze, by her length and by standing up to her canvas; at sweeps, by
  her men; and at the guns. A clean coppered bottom against a foul one would be a real edge in light winds. Whether French
  gun vessels were coppered has not been looked up.

So if the true windage makes the first fight harder in light winds, that is not in itself a fault. If the user wants the
Pelican to have an edge there, the honest ways are a foul bottom for the gun-brig, if a source bears it out, or more wind.

## The rigging from ahead

It is the figure that decides whether ships tack. In the trial, rigging was over half the drag from ahead (59 of 109 square
metres in the Albatross). In 19 knots of wind the gun-brig missed three tacks of six and the Apollo one. With the whole area
from ahead halved, the Apollo missed none and the gun-brig one.

- **Do it first, on paper.** Count the ropes from Steel's tables for each mast: shrouds, backstays, stays, ratlines and
  running rigging, with their lengths and slopes. Take the drag of a sloping rope and of ropes in line from published
  measurements, with the reference written down.
- **Look for a check outside the sums:** wind tunnel or full-size figures for a square-rigger under bare poles. Deakin's
  trials of the barque *Tenacious* say windage was higher than assumed and give no area. A first search found nothing
  better.
- **Fix the figure before any ship is tacked with it.** In the trial I corrected it after seeing the ships miss stays. This
  time tacking is the test of it and must not set it.

## Heaving to

The period stopped a ship with a topsail aback balancing the sails that draw. In the trial the Apollo hove to went ahead at
1.2 knots in 13.5 of wind, where on main she lies still.

- Measure drift and headway hove to for every class in forces 3 to 6.
- The master may then choose what he backs, and how far he braces it, by how she lies, as a real one would. This is work on
  the crew (`src/crew/manoeuvres.ts`), and comes after the ships themselves are settled.
- The boat trial, coming to an anchor, lying off a lee shore and boarding prizes all count on her stopping.

## Order of work, and what is measured at each step

All of it on one branch. **Nothing lands until step 6,** because half of it would leave some classes on the old footing and
others on the new. The lugger gained on both brigs in the trial for just that reason.

1. **The figures on paper:** areas for all seven classes by their parts, the light-wind targets, the bounds each fitted
   figure must stay within. *Measured:* nothing. The user sees the figures before any code.
2. **The step:** windage by angle and its turning moment, and the measured sail curve. Reuse the trial's code and tests.
   *Measured:* the bench, for the cost of a step.
3. **The fits, with the light-wind targets added.** Apollo first, then the Thames, the two brigs, the lugger, the
   chasse-marée and the cutter. *Measured:* every target; and that no figure sits at its bound. In the trial the gun-brig's
   side force came out larger than the frigate's, and both brigs' stability rose by half. If that happens again, stop and
   find out why.
4. **How they behave, for each class:** lying to under each gale plan and under a main topsail alone; bare poles; tacking,
   wearing and missing stays in 8.5, 13.5, 19 and 24 knots; hove to. The balance reef goes under the storm staysails here,
   if the ships then lie well with it. *Measured:* twelve seeds each, main beside the branch.
5. **The crew:** heaving to; the helmsman and the master where the ships' new habits ask for it. Then the tables of all
   seven classes, and `ENGINE_VERSION` raised by one. *Measured:* the keeper bench.
6. **The game:** the whole suite, golden, par for every trial, the first command's 20 seeds by both plans, the sham fight,
   and mission 2's landing. *Measured:* the clock as well as the fights. Slower ships in light winds make every approach
   longer. The first command is fought in 5 to 9 knots of wind, and its convoy, its fog and its evening were laid out for
   the present speeds. No words change, so no paid re-record is needed.

Each step ends in a commit and a short report. Steps 1, 3 and 4 are the places to stop if the figures do not hold.

**What it costs in machine time:** the two brigs' tables took about 12 minutes on one worker on a busy machine. Seven
classes would be under an hour. The fits have not been timed.

## For the user

1. **Should the ships be slowed in light winds to Beaufort's figures?** Recommended. It is the better sourced half of this
   plan. It changes how long every light-wind mission takes.
2. **The true windage for every ship, by the order above?** Recommended, with the first, so that every class is fitted once
   and the tables are made once.
3. **May the first command be laid out again to suit** (distances, wind or hours), if slower ships make it drag? It would be
   shown to you before it was changed.
