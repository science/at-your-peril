# Out of irons: the master's recovery when she misses stays

**Status:** proposed, for the user's approval (2026-12-06). Nothing here is built.

## The problem

A ship that misses stays lies head to wind, stopped, "in irons". The master's job is to get her
out: pay her head off onto the old tack, then either try again or wear round.

The master in `src/crew/manoeuvres.ts` does this in one phase, "pay off":

- the head yards and headsails are backed, to push her head off the wind;
- the main topsail and the main staysails are left to draw;
- the mizzen topsail and spanker are shivered, so the after canvas does not hold her head up;
- the helm is put to bring the wind well onto the old side;
- when she lies 10° further off the wind than close-hauled on the old tack, he wears her round.
  If instead she falls round onto the new tack, he finishes the tack.

That works with a whole rig. It fails when the canvas forward is gone. In the milestone 1 demo
(decisions.md, 2026-12-06) a gale splits the fore topsail and jib, and the light-air tack after it
misses stays. "Back the head yards" then backs only the fore topmast staysail, and the main
topsail, drawing, balances it. She lies hove to in irons, 0.2 knots astern with the helm hard
over, for more than four hours of game time. Nobody says anything.

Two things are wrong:

1. **The pay-off is not the period's.** The master leaves the main topsail drawing. The sources
   square the after yards.
2. **There is no next step.** When paying off does not work, the master waits for ever, and the
   captain is not told.

A first try (backing the main topsail during the pay-off) got her paying off and the master
began to wear, but at half a knot with no fore topsail she never got round: the wear stalled
in the same way. So the fix needs the whole sequence below, not one trim change.

## What the sources say

All in `docs/references/sources/`.

- **Dana, *Seaman's Friend* (1841), "Missing stays":** if she refuses to go round and falls off
  on the old tack, "haul up the mainsail and spanker, square the after yards, shift your helm
  again a-lee, so as to assist her in falling off, and brace round the head yards so as to box
  her off. As she fills on her former tack, brace up the after yards, brace round the head yards,
  sharp up all, board tacks, haul out and haul aft." Then, with headway again, "try it again".
- **Dana, "Wearing":** in a light breeze "keep the mizzen topsail lifting, and the main topsail
  full. This will keep sufficient headway on her, and at the same time enable her to fall off."
- **Hutchinson, *Practical Seamanship* (1777):** "if a ship will not stay, you must ware her; and
  if she will not ware, you must box haul her; and if you cannot box haul her, you must club haul
  her". Box-hauling, for a ship that stops coming to before the wind is ahead: helm hard a-lee,
  "haul off all", every sail braced aback, the mizzen taken in and the after staysails hauled
  down. Aback, she makes a sternboard, and the water on the rudder boxes her round on her keel
  with her stern to the wind. When the sternway ceases the helm goes hard a-weather and the
  after sails are filled, and with the wind aft she comes round on the other tack. He calls it
  the surest way to get a ship under command when she refuses stays.
- **Brady, *Kedge Anchor* (1848):** square aback, with a sternboard, "put the helm hard
  a-weather" (the helm reversed under sternway).

Club-hauling needs an anchor and soundings: out of scope.

## Proposed behaviour

Each step is a phase of the manoeuvre, with its own test.

- **I1. Pay off as Dana says.** On missing stays: the after yards squared (the main topsail
  aback, the mizzen topsail shivering), the spanker shivered (brailed up, in effect), the head
  yards and headsails boxed aback, the helm a-lee and shifted if she gathers sternway. This is
  the change tried above.
- **I2. Fill on the old tack.** When she lies close-hauled or further off on the old tack, every
  sail is trimmed to draw ("sharp up all") and she gathers headway. Then the master either tries
  the tack again or wears, by the rule in question 1 below.
- **I3. Box-haul when she will not pay off.** If she has made no progress toward the old tack
  for a set time (proposed: two minutes), the master box-hauls her: everything aback, the
  spanker and mizzen in, the helm reversed for the sternboard; when the sternway ceases, the helm
  hard a-weather and the after sails filled; she comes round on the new tack with the wind aft.
  This is also the period's answer to a wear that stalls for lack of headway.
- **I4. Tell the captain.** If none of it has her under command after a set time (proposed:
  ten minutes from missing stays), the master says so once and proposes the next step:
  "She won't pay off, sir. Shall I box-haul her?", or, after a box-haul that failed, that she
  cannot be got round under the canvas she has. This goes through the officers' findings and the
  re-raise rule, like his other warnings, so the captain is never left watching her lie still.
- **I5. The demo and the god view.** The milestone 1 demo's step 5 asserts the recovery again
  (the `todo` in `test/cli/demo.test.ts`). The god view's manoeuvre label shows the new phases.

User input: I'd also add that a request to tack where the ship is unlikely to succeed is something our "perfect" master should notice. Later maybe less effective masters won't notice, but a good master should tell the captain, "I think we'll end up in irons if we tack now" or something similar. So the master should know how to get the ship out of irons with various sails ripped or furled, but he should also notice if a maneuver will put the ship into irons.

## Tests

- A frigate in irons with her fore topsail and jib split, in light air and a swell: she is got
  round, or the master reports she cannot be, within the time limit. Never silent for hours.
- With a whole rig, the existing cases in `test/crew/manoeuvres.test.ts` still pass:
  she misses stays now and then in light air and recovers by wearing or falling round.
- Box-hauling alone: from head to wind and stopped, she comes round on the new tack, with
  sternway on the way and the helm reversed.
- The golden hashes will change wherever a tack misses stays; the golden check is run before
  and after.

## Questions for the user

1. **After she fills on the old tack (I2): try the tack again, or wear?** Dana says try again;
   the master wears today. Recommended: try once more if there is room and the wind has not
   fallen, otherwise wear.
2. **Box-hauling (I3): in now, or later?** Recommended: now. Without it, the damaged-rig case
   has no way out, and the wear fails in the same conditions.
3. **The time limits:** two minutes without progress before box-hauling, ten minutes before he
   tells the captain. Recommended as proposed; they are the master's skill hooks for later
   (`ships-company.md`).
