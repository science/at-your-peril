# Balance and spare sails: questions for the user

For review on 2026-12-11. The plan is `docs/design/balance-and-spares.md` (its "As built" says what
was built and what differs). The research is `docs/references/spare-sails.md`. Each question says
what was built in its place, so nothing waits on the answer.

To see it: `./scripts/test.sh balance` prints every class, as she is and balanced, with sails out of
action. In a game, the first command with real damage (`npm start first-command -- --damage real`)
splits sails by shot. With "make all sail she can carry" in force the master balances her and bends
new sails himself. With the sails yours he asks.

## Balance

1. **Only with damage aloft?** The master's balance rule acts only once a sail is split or carried
   away, or a spar lost. That keeps every level without damage exactly as it was. A sound ship
   carrying much helm is left alone: the brig under reefed topsails in force 5 carries 14 to 18
   degrees of lee helm when sound. Built: damage only. Should he also balance a sound ship whose sail
   plan leaves her out of balance?

2. **The rudder costs nothing in the engine.** The rudder makes only a turning moment
   (`src/sailing/step.ts`): no drag and no stall. So a ship held on her course with 25 degrees of helm
   loses no speed for it. The balance rule takes sail in to bring the helm down, so it can look slower
   than leaving her alone. The *Apollo* with her spanker split, close-hauled in force 3, makes 1.25 kn
   to windward with 20 degrees of lee helm, and 1.21 kn balanced. A real rudder hard over is a brake,
   and leaves no helm in hand for a gust.
   Should the engine charge for the helm she carries: drag growing with the rudder angle, and a
   stall near 35 degrees? That would change every level a little and need the sail tables
   regenerated, so it was not done. It also bears on B4, the damaged weatherliness ("full and by"
   steering the angle she can hold when damaged), which was not built. With the rule, she holds the
   undamaged angle in nearly every case measured.

3. **The thresholds.** He acts after 15 degrees of helm held for a minute, or 28 degrees (hard over)
   held for five seconds. The period thought lee helm dangerous and wanted a little weather helm; the
   rule treats them alike. Should each have its own threshold?

4. **When he overshoots.** If the next step he wants is on the other side, he undoes the last one
   and stops there until the damage or her course changes. That keeps him from taking sail in and
   out over and over. The cost: a few cases end with more helm than a finer step would leave. Is
   that right?

## Spares

5. **Light, regular and storm suits.** You guessed each sail had light-air, regular and storm
   versions, perhaps two of each. The research found the Royal Navy carried two complete suits: one
   bent, one spare in the sail room on the orlop. Storm canvas was separate and smaller: storm
   staysails, a storm mizzen, and a trysail and storm jib in a brig or cutter. No source says the RN
   kept old sails for fine weather and its best suit for bad weather; merchant and American practice
   did.
   Built: one spare of every sail but the royals and studding sails. Storm sails are not in the
   classes yet. Should they be added, with their own sail plans for a gale?

6. **Hove to: twice as fast?** You guessed bending goes twice as fast hove to. No source measures
   it. The 1794 logs show topsails shifted both under way in the line and hove to after the action.
   The research estimates 20 per cent faster hove to, and safer. Built: the work aloft takes 0.8 of
   the time hove to or under two knots. Should it be twice as fast instead?

7. **The times.** A topsail takes about 17 minutes for an average crew in a moderate breeze (15 for
   the *Apollo*'s crew), with the spare roused up from the sail room in that time. The period's crack
   crews did it in 5 to 9 minutes (with toggles, later in the century). A course takes about 28
   minutes, a jib about 13, a topgallant sail 9. A strong wind slows all of it. Too slow, too quick?

8. **Who decides.** Built: with the sails the master's (carry sail, a speed, a station) and not at
   quarters, he has a split sail shifted himself and tells you. With the sails yours, or at quarters,
   he asks, naming the men who will come off the sails. Should he always ask?

9. **The French vessels' lockers.** A privateer lugger or a coaster probably carried fewer spares
   than a King's ship. Built: the same rule (one of each) for every decked class. Should the lugger
   and chasse-marée carry fewer, and the merchants none?

10. **Other ships under fire.** Built: every other ship's crew bends a new sail as soon as one splits,
    but not at quarters. The 1794 logs show sails shifted in the line under fire, and at first the
    *Circe* did so too. Her sails came back within a quarter of an hour, and she then changed her plan
    more often than her test allows. Should the French shift sails in action, perhaps by the opposing
    captain's judgement (out of gunshot, or with the enemy not pressing)?

11. **The sham fight now asks.** The golden check changed in one scenario only: in the sham fight's
    demo, at 09:16 the umpires rule our main course split, and the master asks to bend the spare
    (the fight then ends 16 seconds sooner). Is a question in the middle of a fight welcome, or should
    he wait until the guns are quiet?

12. **A holed sail.** Only a split sail is shifted. A sail full of shot holes keeps drawing at a loss.
    The research says holed sails were left bent until they split, and patched after the action.
    Should the captain be able to order a holed sail shifted too?

13. **A spare topsail got up before action.** Careful captains had a spare topsail got up into the
    gangway or the top before an action, saving the 5 to 10 minutes of rousing it up from the orlop
    (a note on HMS *Astraea*, 1814). Should there be an order for it ("get the spare topsails up"),
    with the first lieutenant offering it when clearing for action? Not built.

14. **Hauling off to refit.** Every period case found took about an hour (*Constitution* after
    *Java*, *Endymion*, *Indefatigable* and *Amazon*), or half an hour for running rigging only. For
    you it is a tactic of your own. Should the first lieutenant suggest it when the rig is badly cut
    and the enemy is not pressing? Should the coded French captain do it? Not built.

15. **The rigging (S5).** Knotting braces and stays keeps the times real damage gave it; the
    research's figures (a stopper 2 to 5 minutes, a shroud knotted 15 to 30, a brace rove anew 5 to
    10) were not applied, nor the hove-to saving. Should they be?
