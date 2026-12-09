# Out of irons: the master's recovery when she misses stays

**Status:** built (2026-12-06), with the recommendation on each question below, and the master
noticing a tack she will not stay through (the user's input). What was built, and where it
differs from the proposal, is in [As built](#as-built) at the end.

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

## As built

The user approved the plan with every recommendation (2026-12-06) and added that the master
should notice a tack she will not stay through. All of it is in `src/crew/manoeuvres.ts`, except
the question and the report, which are the officers' (`src/orders/officers.ts`).

- **I1, the pay-off.** On missing stays the head yards and headsails are backed, the main topsail
  squared aback, the mizzen topsail, spanker and staysails lifted. A boat's pay-off is unchanged.
  In a good breeze the pay-off drives her astern at three or four knots before she lies on her
  old tack; the helmsman's helm, reversed under sternway, then helps her fall off.
- **I2, fill away.** Lying on her old tack again, everything is trimmed to draw and she is sailed
  close-hauled ("sharp up all"). Close-hauled with most of her former way (80% of it, or two
  knots), the master judges whether she would stay (below) every ten seconds. If so, he tries
  the tack once more; never a third time. Otherwise he wears with the way she has. With no
  headway at all after a minute he box-hauls her instead.
- **I3, box-hauling.** After two minutes in which she has paid off no further (either way off
  the wind counts), or a wear that has turned her less than ten degrees in two minutes twice
  (the second time with the main topsail lifted too), she is box-hauled: every yard aback, the
  spanker and staysails in, the helm hard a-lee. When her sternway ceases she is worn the rest
  of the way; with the wind aft she gybes at once. A ship being got out of irons keeps her
  mizzen topsail and spanker lifting through the gybe (Dana, "Wearing") and lifts them again if
  she gripes up inside her course coming to. An ordinary wear is unchanged, so par and the
  trials are too.
- **The master's judgement** (`chanceOfStaying`): he sails a copy of the ship and her helm
  through the tack five times, in the mean wind and the sea, each on its own random stream, and
  the share in which she stayed is her chance. In a fresh breeze, and with her canvas forward
  gone, he is always right. In a marginal light air and a three-metre sea he is right about
  two times in three, because the sea decides there.
- **Noticing** (`questionOrders`): when the captain orders a tack and her chance is under a
  half, the master asks instead of calling the hands: "She hasn't the way on her to stay, sir.
  I think we'll end up in irons if we tack now. Shall I wear her instead?" (or "She'll not stay
  in this", or "I doubt she'll stay" when some tries stayed). Yes wears; any other answer tacks
  regardless ("We'll try her, sir. Ready about!"); "don't trouble me with such things" stops the
  question until "speak freely". The question keeps any orders given after the tack in the same
  line. It is the first question about the captain's own orders, so it belongs to no finding:
  only an answer or another order closes it.
- **I4, telling the captain.** Ten minutes after she missed stays, not yet round, the master
  says what he is doing ("She's lain ten minutes in irons, sir, and won't pay off. I'm
  box-hauling her: all aback, and a sternboard to bring her head round."). It is a remark, with
  no proposal: getting her out is his work in hand. He says it again as the re-raise rule allows
  for harm (after ten minutes, then twenty).
- **I5.** The milestone 1 demo plays it: the captain orders the tack after the gale, the master
  doubts it, the captain insists, she misses stays, the master reports at ten and twenty
  minutes, and she is round on the other tack 29 minutes after the order. The god view shows
  the new phases ("fill away", "box-haul") as it shows every phase.

**The master's own tacks** (the user's decision, 2026-12-06: "the par time for a course should
not be perfection but careful, moderate speed seamanship with no mistakes"). On a route (beat
to, sail the course, round a mark) the master judges each tack he means to make, as he judges
the captain's (`goAbout` in `manoeuvres.ts`, called from `pilot.ts`), and where he thinks she
will not stay he wears instead and says so: "She'll not stay in this, sir: I'll wear her round."
Par is his run, so par never contains a missed tack. In the wind and sea of every trial and
the board (force 4 or more) he judges every tack will succeed, so no par and no golden hash
changed. He judges in the wind of the moment, gust and all, since the crew layer does not know
the mean; the captain's tack is judged in the mean wind by the officers.

## Boxed off on the new tack (added 2026-12-08, with slow sternway)

When sternway was made slow (`laying-aback.md`, L7: three knots at most), three faults showed
that her old, fast sternway had hidden. At four or five knots astern the shifted helm threw her
round whatever the sails were doing. At a knot or two it does not.

1. **A tack had no way out of its last phase.** Through the wind and braced round ("let go and
   haul"), with her jib gone or hard pressed, she came up into the wind again with sternway and
   swung to and fro across it for as long as the game ran. **Now she is boxed off on the new
   tack** (the phase "box off", the call "Back the head yards! Brail up the spanker! Box her
   off!"): the head yards braced sharp up as for the other tack, so that aback they throw her bow
   the right way; the headsails aback; the main topsail kept drawing, to take the sternway off
   her; the spanker, mizzen topsail and staysails lifting. It begins when she lies within 35° of
   the wind with sternway and her head is no longer falling off. It ends when she has fallen off
   to her course, or as far as the backed yards will take her (beyond 40° and no further for
   twenty seconds): then she is filled, and the after sails stay lifting until she is on her
   course (the rule for griping, below). Thrown back onto her old tack, she has missed stays
   after all, and is paid off as before. The same serves a wear that flies up into the wind as
   she comes to.
   - Tried and rejected: the main topsail aback as well, as Dana has it for paying off (she
     kept her sternway and came up again when filled, round and round); the head yards squared
     (head to wind they throw her neither way, and she lay so for three hours).
2. **A manoeuvre could end with the after sails still lifting.** Coming to after lying in irons
   they are lifted while she gripes inside her course. She could be judged round in that state,
   and they were left so: she then carried the helm hard over and made nothing to windward. Now
   they are filled when she is round. The rule for griping (lift them more than 8° inside her
   course, fill them within 2°) is one function, used coming to and after "let go and haul".
3. **Taken aback outside a manoeuvre, nobody got her out.** The helm goes amidships in sternway
   and the captain is told (the rule of `laying-aback.md`, L3). With the work the master's (a
   route, or a beat to a mark) he now boxes her off onto the tack she lies on (`startBoxOff`).
   When the captain is conning her himself nothing is done for him.

Measured with her jib gone, eight seeds each, a tack from close-hauled: under topsails in 22 to
30 knots of wind, where five to eight of eight hung, every one ends, in 2 to 8 minutes; under
plain sail and under reefed topsails and topgallants in 13 to 30 knots every one ends in 1 to 8
minutes (before: up to 16). With her jib whole nothing changed that was measured.

Tests: `test/crew/out-of-irons.test.ts` ("thrown back through the wind", "round at last, her
sails are left drawing") and `test/orders/sternway.test.ts` ("taken aback with sternway while
the master has the work").

**Mended 2026-12-08 under the master (`under-way.md`, U5):** while he has the ship he eases her
by her helm, and with the sails the captain's he asks to brail up the spanker (the finding
`griping`). The note below is as it was found.

**Found: with her jib gone and hard pressed she will not keep a close-hauled
course.** In force 6 under topsails, her jib split, the helm hard a-weather does not hold her:
she flies up into the wind within a minute of coming to, is taken aback, is boxed off, and does
it again. She is never stuck, and she makes nothing to windward. Before, her fast sternboard
threw her far enough off that she made ground between times. The remedy is the master easing
her by the helm he sees: the spanker brailed up while she carries much weather helm, the mizzen
topsail lifted after it, and filled again when the helm comes back. He already does this for a
speed he is keeping (`byLadder`). It is not built. A captain can do it now by hand: `shiver the
spanker`, or less sail.
