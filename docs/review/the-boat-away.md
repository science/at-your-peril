# The two hours with the boat away: three candidates (A is built, as a prototype)

When a captain who knew nothing played the landing at seed 4, the last 116 game minutes held no decision. I timed the boat's errand on four nights
(seeds 1, 4, 5 and 7): 12 minutes to get the passengers into her, 50 to 71 pulling in, about a quarter of an hour on the sand, and 31 to 44 coming back.

Two things you have already are candidates too, and mine are to be judged beside them:

- **The patrol lugger** gives the *ship* something to decide, against a mind. It is built as a level. By its own maker's account the ship's berth settles the night.
- **The cutter game** gives the *boat* something to do, by hand, for about five minutes. It is built as a page by itself. It does nothing for the other hundred minutes.

**A. Lanterns on the cliff path.** While the boat lies on the sand, the lookout sees lanterns coming along the top of the beach.

- *What the captain decides:* call her off now, with some of the passengers still in her; leave her to finish and trust to their passing by; or draw the soldiers away, by a gun and
  a light shown farther along the shore, or by the other boat sent there with lanterns.
- *What it hangs on:* how many are over the bow (each takes three minutes), how far off the lanterns are, and whether he will let the coast know that a ship is there. Calling her off
  costs a night. Drawing them away rouses the coast for the raid and the pickup.
- *What it uses:* the soldiers are in the game already (`soldiersComeDown`, `landing.ts`), on one night only: the beach watched after the friends were left with no word. One throw of the dice settles them, as the last
  passenger lands, and the captain is told "Musketry on the beach, sir" when it is over. This would show them to him while he can still act. The lights to the boat (three, lie close; one, come off) are the lugger level's
  (`warnBoat`, `patrol-boat.ts`), and the gun is `signal-gun.ts`. New: the soldiers' walk, what draws them, and the boat's officer leaving with half his people landed.
- *Beside the other two:* it needs no other ship, and it is the only one of the five that puts a decision at the beach into the captain's hands. In the cutter game the same lanterns could be seen from the boat.

**A is built (`npm start cliff-path -- --seed 3`, by name only, not in the career; `help cliff`; `docs/design/the-cliff-path.md`).** It begins at seven with the ship at an anchor off the cove and the friends' light due at a quarter past. Your watch tell you
how many lanterns there are, how fast they come, and when they go out, and never whose they are. You may leave her, call her off (`show one light`), or draw them away (`draw them off`, best with the jolly boat sent off the point beforehand).
I played three nights by hand and had a script play eight plans over 24 nights.

- *Is it tense, dull or unfair?* Tense on the nights when somebody besides the coast's own round comes while she is in, which is something over a third of them. On the rest it is one easy judgement, and the waits are as long as they were. It was unfair in three places as I first built it, and those are mended.
- *Is one answer always best?* Not once she has gone in: leaving her was best on 14 nights, drawing them off on 4, calling her off on 5, and on one nobody could have landed. **But the best plan is made before that: wait an hour, or till a lantern has gone by, before you send her.** That landed all four on 17 nights
  of 24, against 14 for leaving her, and nobody was taken; it lost two nights that going at once would have won. It costs nothing but the clock, so as it stands it is nearly always right.
- *What stands in:* the figures are all estimates, and one of them (soldiers setting out within the hour after the light) I chose so that a prompt captain would meet them. The jolly boat is a point and not a vessel. A roused coast costs nothing yet, which makes drawing them off too cheap.

**A newcomer played both night levels** (a fresh agent, 2026-12-26, that had read only the help and the player's guide): `cliff-path` at seeds 3 and 19, `landing-patrol` at seed 43. All three nights ended with the four landed and the boat back.

- *It would play the patrol lugger again, and not the cliff path as it stands.* With the lugger, "I chose where to go, was surprised, and got out of it by nerve. The enemy moved, and so did I." Its best moment of the three nights was answering her hail in the count's French.
- *The cliff path:* "The first twenty minutes of lanterns are good." After that it pressed `next`. Both its nights had the same three lanterns, the same right answer (call her off before she takes the sand) and the same letter. At seed 19 it was bored for four hours and a half of the clock.
  It never used the jolly boat, because "calling off was plainly safer": "If calling off is safe and free, there is no dilemma." It made 3 or 4 real decisions a night, in 25 to 35 moves; with the lugger, 5 in 45.
- *Where the lugger lost it:* half an hour of tacking calls and soundings after she had been satisfied, with nothing to threaten the ship or the boat any more; and no warning when she turned back toward the ship.
- *What each needs most, by its word:* the cliff path, a cost for waiting; the lugger, the watch to call out when she turns back.
- *My view:* it agrees with the figures, and is harder on the cliff path than I was. If you take one, take the lugger. The lanterns are better as something that happens on a night with her in it than as a night of their own.

Mended in the cliff path since: the first lieutenant urging the boat in on a light shown before the soldiers reached the beach; his counsel about the round with soldiers nearer; what the friends do once soldiers have come; the watch too sure of a pace; `any lanterns on the cliff?` and `what would you advise?` answered. No odds or times were touched.

Its questions:

- **Should each showing of the friends' light that we leave unanswered add to the chance of soldiers?** Recommended: yes. It is the honest cause, for soldiers come because somebody saw the light. The other true cost of waiting is in the level already: the ebb widens the sand, and each passenger is longer crossing it. An hour adds about two minutes, which is too little to matter.
- **What should a roused coast cost?** Recommended: what noise costs already in mission 2's week, where each district keeps its own alarm and noise at Erquy counts against the pickup. The level would add to that if it joined. Not built.
- **Should it join the landing in mission 2?** Recommended: not before you have played a night or two, and then on some nights, not all. **Or should the lanterns come on the lugger's night?** The newcomer was gripped by the first twenty minutes of lanterns here, and bored on the lugger's night once she had been satisfied and nothing threatened the boat, which is when a lantern on the cliff would come. Recommended: yes, there first.
- **Is the letter afterwards right,** that tells you who they were? Recommended: keep it, or you could never learn to judge.

**B. Where the boat shall find us.** Today her officer knows where the ship is, wherever she has gone.

- *What the captain decides:* before she goes, where he will lie for her: here at anchor, or a mile nearer in, or down the stream where it will carry her. Then, when the stream or the wind upsets it, whether to hold to
  what he told them, or move and show a light to tell her so.
- *What it hangs on:* the pull is the longest part of the night, so lying nearer in could save most of an hour. But the water is shoaler, the ship is easier to see from the shore, and in the dark the master may be a mile or two
  out in his place. A light shown to seaward of the beach may be seen by others.
- *What it uses:* the boat's officer who knows only where he left the ship is built for the lugger's level (`BoatNight.home`, `patrol-boat.ts`). The rest is the master's reckoning and its doubt, his keeping her off the cove
  (`keep-off.ts`), the anchor, and the stream. New: the question before she goes, and the boat's officer giving his opinion of it. The smallest to build of the three.
- *Beside the other two:* it answers the fourth question under the patrol lugger, above. The lugger needs it, because without it moving the ship costs nothing. Alone it is one good decision and an anxious wait, and not a game.

**C. The tide on the sand.** A boat left dry by the ebb is hauled down after the water, or waits hours for the flood.

- *What the captain decides:* when to send her: now, on a falling tide, or at low water, when the beach is wide and the people have far to walk, or on the flood, when she cannot be left, but the surf breaks nearer the rocks.
- *What it hangs on:* the hour of the friends' light, the length of the night, and the master's tide tables.
- *What it uses:* all of it is built (`hauling`, `waiting-flood`, `HAUL_RATE` in `landing.ts`). New: the officers saying it before she goes.
- *Beside the other two:* the weakest. On the four nights that I timed, the ebb cost her a few minutes at the most. It is worth a line of advice, and not a decision.

**Questions:**

1. **A is built. What next?** Recommended: the lugger before anything else here, with the lanterns coming on her night, and then B with her. When I wrote these candidates I put A first, as the only one that gives the captain something to decide while the boat is on the beach. That is still so, but played by itself it did not hold the newcomer.
2. **Should the soldiers come on any night, or only on the watched one?** Recommended: on any night, seldom; and more often as the coast is roused.
3. **Does calling the boat off with half of them landed count as landing them?** Recommended: no. Those landed go on, those brought back are to be landed tomorrow, and the two halves are in different danger.

**Found by the newcomer in the patrol lugger (seed 43), and mended since.** Her odds and times are as they were.

- *Nobody said that she had turned.* She went about at 18:24, in plain sight, and the next word of her was at 18:35: "she'll be right on top of us, sir, in four minutes." Now the watch says it once she is steady on her new course, and the clock stops: on that same night, at 18:25, with her about a mile and a half off.
  Beside it, "she's heading straight for us" was said when her bow only swept past us in a turn. She must hold her head on us now.
- *`what would you advise?` gave the speech on the three berths with her coming straight at the ship.* The master now answers for what the deck can see of her: her challenge, her hail, her lights out and coming (do not run), or her lights up and her road over us (get out of it, by a course the ship can lie).
- *Two ranges at one moment.* The watch's was a guess in the dark and the master's was the true one, rounded. Everybody aboard, and the page, now has the watch's guess.
- *"Landed unseen", after she had hailed us.* The end now says that she stopped us and took our answer, or challenged us and lost us.
- *Not mended:* "can the lugger see us?", "where is the lugger?" before she is sighted, "topsails only" and "reduce sail to topsails" are still not understood. The dull last half hour is left to you: see question 1 under the patrol lugger, and the third question under the cliff path.

**A second newcomer, on the mended lugger (seeds 43 and 5).** "Once more, to try the inner berth. Working out what her lights mean is good. But most of the night is waiting, the advice usually misleads, and I had little to do for the boat."
And: "Biggest improvement: make the boat's fate something I witness and can affect." Seed 5 ended with the passengers landed and the boat back. On seed 43 it refused the anchor, drifted ten miles from the cove with nobody saying so, and
the boat was taken eight miles off, out of sight. The faults in that night (the drift not told, a night that could not be ended) were being mended when this was written.
