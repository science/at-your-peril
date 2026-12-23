# What she can lie: the master's knowledge of her close-hauled, and taking way off her

**Status: a plan, for the user's decision** (T136 item 2; asked for by the coordinator, 2026-12-21). Of what is here only
piece 1 is built, in part, as it says; the user said yes to it, and to the true windage as its own project (T202 and
T203, 2026-12-22). Four pieces, in the order they would be done. The first is a fault in the ship herself and comes before the rest.

## What was found

The master does not know which courses she can lie under which sail. A real master knew it well and would say so: "She
won't lie that close under close-reefed topsails, sir."

His table (`src/trials/sail-tables/`) gives a speed for every sail plan, in every force of wind, on every point of
sail. It says nothing about whether she can hold that course. Under short sail in force 5 to 7 she often cannot: with
the wheel hard over her head falls off, and she sails another course faster than the one asked for. The table holds both
figures and calls neither of them wrong:

- **The plan's own speed** is measured with her head held on the course by the trial. It is a speed she never makes.
- **The top of the ladder** is measured with a helmsman. It is the speed she does make, but on the other course.

So a master asked to keep a station at 62 degrees off the wind believes he can, and she goes off at 90. The figures are
in the handoff log, "Audit of the found-and-not-mended list", (b).

## Is it real, or is our balance wrong?

Some of it is real. For the brigs, most of it is our balance.

**What a real ship did.** Falconer (1780, TRYING) has the helm "hard-a-lee" for a ship lying to in a storm, "to prevent
her as much as possible from falling off". Her sails no longer balance, so her head swings slowly through three or four
points. In his example she comes up to 39 degrees off the wind and falls off to 96: the middle is about 67. Hutchinson
(1777) has a ship badly laid to falling off "four or five points". So the wheel hard over is real, and so is falling off
past the beam for a moment. Lying there is not.

**What ours do.** Each ship was asked to lie 67.5 degrees off the wind and left for half an hour. Her mean heading over
the last twenty minutes, in degrees off the wind:

- Apollo, storm staysails: 69 in force 6, 72 in force 7. Close-reefed topsails: 72 and 74. This is right.
- Albatross, storm staysails: 92 and 99. Close-reefed topsails: 89 and 99. Wheel hard over throughout.
- Gun-brig, storm staysails: 94 and 100. Close-reefed topsails: 92 and 103. Wheel hard over throughout.

**Why.** The brigs' plans are the frigate's with the mizzen struck out (`brigPlan` in `src/ship/classes/albatross.ts`).
The frigate's short plans keep canvas aft: the mizzen staysail, or the mizzen topsail. The brig's storm staysails are one
sail right forward and one just forward of her middle. Under close-reefed topsails she also has nothing on her boom. Most
of what the books recommend keeps something aft. Hutchinson wants the lower staysails "with the mizen reefed, and ballanced"; Dana a
close-reefed main topsail with three lower staysails, or with a reefed spanker; Lever says the mizzen staysail, "so far
aft", is what keeps her to the wind.

**Against that:** Lever and Dana both say that a ship "much by the stern" (drawing much more water aft) lies best to under
the foresail, because after sail brings her up into the wind. The *Pelican* drew 11 feet aft and 5 feet 4 inches forward.
So a brig of her build may have needed less after sail than the frigate, and perhaps ours is not held up by her deep heel
as a real one was. The step puts her side force a fixed distance before her middle (`clrX`, 1.3 m). That was set in her
calibration, and has not been looked at for this.

**The size of sail that balances her is the one the books give.** Steel (1794, "A Brig's Mainsail", page 119): "This sail
has three reef-bands ... The upper one is nearly half way up the fore-leech ... it also sometimes has a balance-reef from
the nock to the upper reef-cringle on the after-leech." (The nock is the forward upper corner, at the mast; the
after-leech is the sail's after edge.) The balance reef is a diagonal: with it in, a three-cornered sail is left under the
gaff. Worked out from Steel's proportions and the spar sizes in `first-command-ships.md`:

- All three reefs in: half the sail, 95 m² of the Albatross's 190. Our last reef leaves 85.
- Balance-reefed: 27 to 29% of the sail, **51 to 54 m²**, its centre a metre further aft.

The brigs sailed with it, half an hour at three seeds. Mean degrees off the wind, in forces 6, 7 and 8:

- Albatross, close-reefed topsails and 51 m²: 67, 67 and 67, for 89, 99 and 108 now. In force 8 she went into irons at
  one seed of the three.
- Albatross, courses and close-reefed topsails, and 51 m²: 68, 73 and 82, for 85, 94 and 108 now.
- Gun-brig, close-reefed topsails and 36 m²: 67, 68 and 73, for 92, 103 and 111 now.
- Gun-brig, courses and close-reefed topsails, and 36 m²: 72, 78 and 93, for 87, 102 and 112 now.
- Both, **storm staysails** and the same sail: into irons at every seed. There it is too much. With 38 m² the Albatross
  lay at 68 in forces 6 and 7 (one seed, at the whole sail's centre).

**What is not explained.** The window is narrow. At 54 m² the Albatross under close-reefed topsails went into irons at two
seeds of three in force 6 and at all three in force 7. A real ship was more forgiving, and her master trimmed her: the
trial has a helmsman and nobody at the braces or sheets.

**The wind on her hull, masts and rigging** turns her not at all in the step (`windage` has no turning moment), and its size
is far too small. See "The cause" below.

**What a brig really set in a gale.** The one brig's record found so far is Dana's, in *Two Years Before the Mast*: the
*Pilgrim*, a merchant brig, off Cape Horn in November 1834. She is forty years late, and not a man-of-war. Her
"trysail" is taken here for her gaff mainsail, the sail this page calls the boom mainsail.

- **Beating to windward** (6 November): "under close-reefed top-sails, balance-reefed trysail, and fore top-mast
  stay-sail". This is the plan recommended below, from a second source. Tried on ours at two seeds: the Albatross lies at
  67 in forces 6 and 7, the gun-brig at 67 and 68.
- **Hove to** (5 November): "close-reefed the fore-topsail, and furled the main, and hove her to". So a fore topsail
  alone, and nothing aft. Another small brig, hove to off California, lay under a double-reefed fore topsail.
- He also names "the storm-sails", and does not say which they were. No source found has a brig lying to under two storm
  staysails and nothing else, which is what our plan sets.

**Ours will not lie to under a fore topsail alone.** Both brigs fall off past 120 degrees in force 6 and run nearly before
the wind in force 8, the wheel hard over. Holding the yards braced sharp up does not cure it.

Other plans tried, in forces 6 to 9: the balanced boom mainsail alone, and with the fore topmast staysail, both end in
irons. Under bare poles both brigs lie between 65 and 77 degrees off the wind. A reefed foresail alone was not tried.

## The cause: too little wind on her hull and masts, in every ship

Looked for on 2026-12-21, in trials only. **It is not the brigs' fault alone.** The Apollo falls off to 167 degrees under a
fore topsail alone in force 7. Under a close-reefed main topsail alone she sits at 42 degrees going slowly astern. Real
ships lay to under exactly that sail: Lever has it "generally" used for "a heavy rolling Ship", and the *Alert* lay "under a close-reefed main topsail,
drifting bodily off to leeward" (Dana, 1836).

**The windage is far too small.** Reckoned from each ship's topsides, masts, yards and rigging by one rule (ESTIMATES: a
bluff side, round spars, as much again for the rigging as for the masts), as an area of full drag:

- Albatross: about 163 m² with the wind abeam. The game has 15.
- Gun-brig: about 140, scaled from hers. The game has 15.
- Apollo: about 387. The game has 103.5.

The game's figure is one area for every direction of the wind, and it has no turning moment.

**Why it is so small.** The calibration fits speeds, and windage costs speed to windward. It went to its lower bound in the
brigs' first fits, on 9 December; T141's speeds came later and did not put it there. The Thames and the lugger are at
theirs too. Given its true size, plain sail in force 5 at 67.5 degrees off the wind makes 5.6 knots for 6.0 (Albatross), 4.3 for
4.5 (gun-brig) and 5.6 for 6.7 (Apollo). So the fit has probably been making up for a lack of drive close-hauled by taking
the wind off the hull.

**With the windage at its true size**, turning her about a point a little before her middle that moves toward the weather
end as the wind draws ahead (that movement is an ESTIMATE, 0.15 of her length at most):

- A close-reefed main topsail alone, force 7: the Albatross lies at 68 degrees for 34 in irons now, the gun-brig at 78, and
  the Apollo at 80, all making a knot or two ahead.
- **Steel's balance reef works under all three gale plans.** The Albatross in forces 6, 7 and 8: storm staysails 71, 76 and
  82; close-reefed topsails 74, 81 and 89; with the courses 76, 83 and 96. She goes into irons in none of them; today she
  does in four of the nine. The gun-brig falls off further, 83 to 108.
- Without the balance reef the brigs still fall off to between 90 and 112. The two mends answer different faults.
- The Apollo's own gale plans get worse, 79 to 88 degrees for 69 to 77 now, so she would need looking at again.

**Not cured by anything tried: the fore topsail alone.** At best the Albatross lies at 127 in force 7. Dana does not say how
far off the wind the *Pilgrim* lay, so how wrong this is cannot be said.

**Tried and set aside:**

- *Where the side force of the hull acts* (`clrX`). The brigs have it 0.05 of their length before the middle, the Apollo
  0.12. A published rule for ships' hulls (Inoue and others, 1981, read from a poor scan) gives the Albatross about 0.19 for
  her draught and her trim by the stern. Alone it does not cure her. Moved without moving her sails' centres too, it puts
  her in irons under plain sail in forces 4 and 5. So it is probably wrong, but it cannot be mended by itself.
- *Her resistance to going sideways* (`crossflowCoeff`), 4.4 times what her underwater profile gives (the Apollo's is
  right). It changes how fast she drifts, hardly how she lies.
- *The force of her canvas* (`efficiency` 1.8, against 1 for the sail's own curve). Lowered, she lies a little better under
  the fore topsail and worse under the main.

**What a mend would change in ordinary winds,** before any new calibration, plain sail, forces 3 to 5:

- Close-hauled: slower by 0.3 to 0.4 knots (Albatross), 0.2 to 0.4 (gun-brig), 0.4 to 1.1 (Apollo).
- Wind abeam: slower by 0.2 to 0.4. Wind on the quarter or astern: the same, within 0.1.
- More lee helm close-hauled in force 5: 10 degrees for 2 (Albatross), 22 for 9 (gun-brig). The Apollo's 5 of weather helm
  goes.
- Hove to or bare of sail, every ship drifts faster.

**What it costs.** The step gains an area abeam and a turning moment. Every decked class wants its two areas reckoned from
her dimensions and held there, then its other figures fitted again to the same target speeds. Every sail table is made again,
`ENGINE_VERSION` goes up, and the measures are run again: the first command's 20 seeds, the boat trial, the hoy, the sham
fight. The seven tables take something under an hour on a busy machine. The fits were not timed. The labour is in the tests
that hold balance, drift and par. It would go in with the balance reef, for one regeneration.

**Limits.** One seed for each figure here, a steady wind, and nobody at the braces.

## 1. The brigs' short sail (first)

**Built under the two close-reefed topsail plans only** (the handoff log, "T136: a brig's boom mainsail balance-reefed").
The three ordinary reefs and the storm staysails are left as they were.

- **Close-reefed topsails, with and without the courses:** add the boom mainsail, balance-reefed. It wants a fourth reef
  of 27% and its own centre, since the sail that is left lies further aft.
- **Three reefs** to leave 50% and not 45, by Steel. A small change to plans that are right now; it can be left.
- **Storm staysails:** with the true windage, the same balance-reefed mainsail serves here too. Without it she goes into
  irons, and the plan is best left as it is: a trysail of about 38 m² balances her, but that size was found by trial and has
  no source. The storm main trysail the game already has (`src/ship/storm.ts`) is 85 m², too large, and no short plan of a
  brig sets it.
- **The windage:** as "The cause" above, for every decked ship, if the user takes the second choice below.

The lugger, the chasse-marée and the cutter need the same look at their short sail; they were not measured.

The second choice below has its own plan now, `true-windage-plan.md` (2026-12-22), which also finds our ships too fast in
light winds.

**For the user,** two choices (both answered yes, 2026-12-22):

1. The balance-reefed mainsail for the brigs, on the word of Steel, Falconer and Dana. Recommended.
2. The true windage for every ship. Recommended too, and together with the first, since the reef balances her far better
   with it. It is much the larger work, and it touches how every ship sails to windward. The reef can go in alone, under
   close-reefed topsails only.

**Cost of the sail alone.** The step: nothing. The keeper: nothing. The words: a "balance reef" in the
master's reports and the help. The god view and the deck: the reefed sail drawn as three-cornered, which can wait. The
two brigs' tables regenerated. The other classes' tables stay good, as a class's own figures are in its fingerprint.

## 2. The table marks where she cannot lie

For each plan, force and point of sail, the ladder's trial already knows whether she held her course. It would keep two
more facts: **that she did not**, and **the course she makes instead** (her mean heading, in degrees off the wind). The
speed at the ladder's top is then an honest speed on a named course.

The mark must come from her mean heading. The trial's present test, `offCourse`, also looks at the last instant, and so
calls a ship running in force 8 off her course for one yaw in the sea.

**Cost.** The step: nothing. The table: a new field, and every class regenerated once, with piece 1's. The keeper:
nothing until piece 3. The god view: nothing.

## 3. The master reads it, and says it

- **Asked for a course** she cannot lie under the sail she has: he says so before she falls off, and names the sail that
  would do it, or the nearest course she will lie. "She won't lie that close under close-reefed topsails, sir. She'd do
  it with the mainsail reefed and set." He already questions a course too near the wind for any sail (`under-way.md`).
- **Asked for a sail plan** that will not hold the course she is on: the same, before the hands go aloft.
- **Keeping a speed or a station, or advising sail:** a plan that cannot hold the course is not among his choices, unless
  no plan can. Then he takes the one that falls off least, and says so.

**Cost.** The step: nothing. The keeper: one more test where he picks a plan (`tabledPlans`, `src/orders/judgement.ts`);
his choices change close-hauled in a breeze, so the keeper bench, golden and par are measured again. No new order. The
help and the player guide gain his words. The god view: a line in his mind, "cannot lie: makes 90 for 62".

This piece could be built before piece 1, but he would then often say of the brigs what is only our fault.

## 4. Ways to take way off her close-hauled

The ticket asked for a ladder that eases sheets. **No source in the repo has a square-rigger easing her sheets to keep a
speed.** What the books give:

- **Shorten sail.** The first resort everywhere (Falconer, Glascock; `docs/references/station-keeping.md`).
- **Back the mizzen topsail,** for hours if need be (*Culloden*, 1794; Luce 1868). Our ladders have it.
- **Shiver the mizzen topsail.** Ours have it. (The source, Willis 2004, was not checked.)
- **Haul up a clew of a course,** the mainsail first, then the foresail (Molloy, by the same unchecked source; Dana has
  the mainsail hauled up to lose way). **Ours do not have it.** Half a course is the fine step between "all drawing" and
  "a topsail shivered" that the ladders lack.
- **Luff and shake her.** Dana, for sounding: "either luff up and keep all shaking, or brace aback the main or mizzen
  topsail". It is quick, and it costs her course for a minute. **Ours do not have it.**
- **The helm itself** slows her (Dana). The step has had that since T50.

Recommended: the clew of the mainsail, then of the foresail, as a new step of the ladder. Luffing would be for a moment's
check, on a station, and not for holding a speed.

**Cost.** The step: a course half hauled up is a new state between set and in its gear, with its drive, its strain and
whether it flogs. The keeper: new steps in his ladder, and the hands at the clew-garnets, not the braces, so each step
takes longer. The ladder's text: a new letter. The words: "haul up the weather clew of the mainsail" needs the parser and
a paid re-record of Jev. The god view and the deck: the sail drawn half up. The tables: every square-rigged class again,
with more states to try, so a longer run. This is the largest of the four.

Whether it is worth it is best judged after pieces 1 to 3. Part of the brigs' want of ladders close-hauled may be the
same want of balance: a state that needs more than ten degrees of helm is thrown out.

## Sources

In `docs/references/sources/`: Steel 1794, volume 1, "A Brig's Mainsail" and "Balance-reef"; Falconer 1780 (BALANCE,
LYING-TO, TRYING); Hutchinson 1777, "On laying a Ship to in a
Storm"; Lever 1827, pages 89 and 90; Dana 1841, "Lying-to", "Counter-bracing" and sounding; Luce 1868; Smyth 1867 (BRIG).
Notes: `docs/references/station-keeping.md`, `docs/references/sail-handling.md`, section 5. Two web searches for how a
brig-sloop of the 1790s lay to found nothing usable; a brig's log in a gale would settle piece 1.

**Not checked:** the measurements are trials in a steady wind, with no master at the sails. Only the three classes named were tried.
How much of the sail Steel's balance reef leaves is our geometry from his words, not a figure of his.
