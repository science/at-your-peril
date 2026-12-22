# What she can lie: the master's knowledge of her close-hauled, and taking way off her

**Status: a plan, for the user's decision** (T136 item 2; asked for by the coordinator, 2026-12-21). Nothing here is
built. Four pieces, in the order they would be done. The first is a fault in the ship herself and comes before the rest.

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

**The wind on her hull, masts and rigging** turns her not at all in the step (`windage` has no turning moment). Tried in a
copy of the step:

- Centred three metres before her middle, about where a brig's two masts put it, at its present size: a slightly wider
  window. The Albatross at 51 m² lies to in force 8 at every seed; at 54 m² she still goes into irons in force 7.
- The same, five times as large broadside on: wider again, but the Apollo then falls off from 69 to 93 under storm
  staysails, and hers is right now. So it is not five times as large.
- Centred three metres abaft her middle: worse, into irons.

It is a real effect, a small one, and not the cure. A ship of three masts has its centre near her middle, so it would move
the frigates hardly at all.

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
the wind in force 8, the wheel hard over. Holding the yards braced sharp up does not cure it. So something in our brigs'
balance is wrong besides the missing sail, and the balance reef hides it rather than mends it. Where the fault lies is not
known. Two figures to look at first: the centre of her side force (`clrX`, above), and the wind on her hull and masts
(`windageArea`), which is 15 m² for both brigs, at the lower bound of the calibration, against the frigate's 103.5. Under
bare poles in force 8 ours moves through the water at a third of a knot, which looks too little.

Other plans tried, in forces 6 to 9: the balanced boom mainsail alone, and with the fore topmast staysail, both end in
irons. Under bare poles both brigs lie between 65 and 77 degrees off the wind. A reefed foresail alone was not tried.

## 1. The brigs' short sail (first)

- **Close-reefed topsails, with and without the courses:** add the boom mainsail, balance-reefed. It wants a fourth reef
  of 27% and its own centre, since the sail that is left lies further aft.
- **Three reefs** to leave 50% and not 45, by Steel. A small change to plans that are right now; it can be left.
- **Storm staysails:** leave this plan as it is for now. The books' plan for the same weather is a close-reefed fore
  topsail alone, and ours cannot lie to under it until the balance above is understood. A trysail of about 38 m² does
  balance the staysails, but that size was found by trial and has no source. The storm main trysail the game already has
  (`src/ship/storm.ts`) is 85 m², too large, and no short plan of a brig sets it.
- **The windage's turning moment:** a figure for each class, nought unless given, and given to the brigs alone.

The lugger, the chasse-marée and the cutter need the same look at their short sail; they were not measured.

**For the user:** the balance-reefed mainsail under close-reefed topsails is recommended, on the word of Steel, Falconer
and Dana. The brigs' balance under a fore topsail alone is a second question: whether to look for that fault first. Mending
it may change how both brigs sail at all times, and so their calibration, which the reef does not.

**Cost.** The step: one term, nought for the other classes. The keeper: nothing. The words: a "balance reef" in the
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
