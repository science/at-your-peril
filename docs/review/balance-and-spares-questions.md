# Balance and spare sails: questions for the user

Answered by the user on 2026-12-11 (through the interviewing session); the answers follow each question, and part 3 of the plan builds them. For review on 2026-12-11. The plan is `docs/design/balance-and-spares.md` (its "As built" says what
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
   **Answer (2026-12-11):** Not asked this round; kept as built.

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
   **Answer (2026-12-11):** Yes, charge for the helm. The first-command session builds it after its close work (it changes the speed keeper's tables).

3. **The thresholds.** He acts after 15 degrees of helm held for a minute, or 28 degrees (hard over)
   held for five seconds. The period thought lee helm dangerous and wanted a little weather helm; the
   rule treats them alike. Should each have its own threshold?
   **Answer (2026-12-11):** Not asked; kept as built.

4. **When he overshoots.** If the next step he wants is on the other side, he undoes the last one
   and stops there until the damage or her course changes. That keeps him from taking sail in and
   out over and over. The cost: a few cases end with more helm than a finer step would leave. Is
   that right?
   **Answer (2026-12-11):** Not asked; kept as built.

## Spares

5. **Light, regular and storm suits.** You guessed each sail had light-air, regular and storm
   versions, perhaps two of each. The research found the Royal Navy carried two complete suits: one
   bent, one spare in the sail room on the orlop. Storm canvas was separate and smaller: storm
   staysails, a storm mizzen, and a trysail and storm jib in a brig or cutter. No source says the RN
   kept old sails for fine weather and its best suit for bad weather; merchant and American practice
   did.
   Built: one spare of every sail but the royals and studding sails. Storm sails are not in the
   classes yet. Should they be added, with their own sail plans for a gale?
   **Answer (2026-12-11):** Yes: storm staysails, a storm mizzen, and a trysail and storm jib in a brig, with their own sail plans for a gale (C8).

6. **Hove to: twice as fast?** You guessed bending goes twice as fast hove to. No source measures
   it. The 1794 logs show topsails shifted both under way in the line and hove to after the action.
   The research estimates 20 per cent faster hove to, and safer. Built: the work aloft takes 0.8 of
   the time hove to or under two knots. Should it be twice as fast instead?
   **Answer (2026-12-11):** Keep 0.8.

7. **The times.** A topsail takes about 17 minutes for an average crew in a moderate breeze (15 for
   the *Apollo*'s crew), with the spare roused up from the sail room in that time. The period's crack
   crews did it in 5 to 9 minutes (with toggles, later in the century). A course takes about 28
   minutes, a jib about 13, a topgallant sail 9. A strong wind slows all of it. Too slow, too quick?
   **Answer (2026-12-11):** Faster for good crews: a crack crew about 8 minutes for a topsail, an average one about 17 (C1).

8. **Who decides.** Built: with the sails the master's (carry sail, a speed, a station) and not at
   quarters, he has a split sail shifted himself and tells you. With the sails yours, or at quarters,
   he asks, naming the men who will come off the sails. Should he always ask?
   **Answer (2026-12-11):** Not asked; kept as built.

9. **The French vessels' lockers.** A privateer lugger or a coaster probably carried fewer spares
   than a King's ship. Built: the same rule (one of each) for every decked class. Should the lugger
   and chasse-marée carry fewer, and the merchants none?
   **Answer (2026-12-11):** Fewer spares in the lugger and chasse-marée, none in the merchants (C2).

10. **Other ships under fire.** Built: every other ship's crew bends a new sail as soon as one splits,
    but not at quarters. The 1794 logs show sails shifted in the line under fire, and at first the
    *Circe* did so too. Her sails came back within a quarter of an hour, and she then changed her plan
    more often than her test allows. Should the French shift sails in action, perhaps by the opposing
    captain's judgement (out of gunshot, or with the enemy not pressing)?
   **Answer (2026-12-11):** Yes, by the captain's own judgement: out of gunshot, or the enemy not pressing (C4).

11. **The sham fight now asks.** The golden check changed in one scenario only: in the sham fight's
    demo, at 09:16 the umpires rule our main course split, and the master asks to bend the spare
    (the fight then ends 16 seconds sooner). Is a question in the middle of a fight welcome, or should
    he wait until the guns are quiet?
   **Answer (2026-12-11):** Ask at once, as built.

12. **A holed sail.** Only a split sail is shifted. A sail full of shot holes keeps drawing at a loss.
    The research says holed sails were left bent until they split, and patched after the action.
    Should the captain be able to order a holed sail shifted too?
   **Answer (2026-12-11):** Not asked; kept as built.

13. **A spare topsail got up before action.** Careful captains had a spare topsail got up into the
    gangway or the top before an action, saving the 5 to 10 minutes of rousing it up from the orlop
    (a note on HMS *Astraea*, 1814). Should there be an order for it ("get the spare topsails up"),
    with the first lieutenant offering it when clearing for action? Not built.
   **Answer (2026-12-11):** Yes: "get the spare topsails up", offered by the first lieutenant when clearing for action (C5).

14. **Hauling off to refit.** Every period case found took about an hour (*Constitution* after
    *Java*, *Endymion*, *Indefatigable* and *Amazon*), or half an hour for running rigging only. For
    you it is a tactic of your own. Should the first lieutenant suggest it when the rig is badly cut
    and the enemy is not pressing? Should the coded French captain do it? Not built.
   **Answer (2026-12-11):** Yes: the first lieutenant suggests it when the rig is badly cut and the enemy is not pressing, and the coded French captain does it too (C6, C7).

15. **The rigging (S5).** Knotting braces and stays keeps the times real damage gave it; the
    research's figures (a stopper 2 to 5 minutes, a shroud knotted 15 to 30, a brace rove anew 5 to
    10) were not applied, nor the hove-to saving. Should they be?
   **Answer (2026-12-11):** Yes: the research's times and the saving hove to (C3).

## Part 3: choices made while building (2026-12-11), each built as said, for the user to review

The user was away and asked that questions with a reasonable period default be answered by choosing
it, building it and writing it here. None blocks anything; each is cheap to change.

16. **Storm canvas is bent in place, not new sails (C8).** The plan said new sails beside the
    ordinary ones. Built instead: storm canvas is bent *in place of* the fore topmast staysail, main
    staysail and spanker (a brig: jib, fore topmast staysail, boom mainsail), as the period bent storm
    staysails on the same stays and the storm mizzen or trysail on the same gaff. A storm sail spreads
    three fifths of the staysail's canvas (under half the spanker's) and its hazard of splitting is a
    twentieth. So no class changed and no sail table needed regenerating. **Choice:** in place.
17. **The gale plans (C8).** The "storm staysails" plan is unchanged (the staysails alone); with the
    storm canvas bent, it sets the storm sails. The plan's "lying to" (storm staysails and storm
    mizzen only) and a close-reefed main topsail added to "storm staysails" were not built, because
    they would change the classes and so every sail table. **Choice:** not yet; first-command's
    regeneration of every table for the rudder's drag is the time to add them, if wanted.
18. **When the master offers storm canvas (C8).** At a mean wind of force 10 (a whole gale) and
    over, and the ordinary canvas again at force 6 and under. In this game the ordinary staysails
    begin to strain to splitting only at force 12, so the storm canvas mostly takes canvas off her
    and saves the staysails for a worse wind. **Choice:** force 10 and force 6.
19. **What presses a ship (C7).** "Not pressing" in the user's answer to Q14 is read as: no armed
    enemy within her long guns' reach that is closing, within half that reach, or firing on her.
    Firing was added when the gun-brig hauled off to refit while chased under fire just outside half
    her reach. **Choice:** firing on her counts as pressing.
20. **A refitted French captain (C7).** He puts away his plan while refitting; refitted, or pressed
    again and so belaying it, he chooses a plan afresh at once, as when a lost ship is sighted again.
    **Choice:** as said.
21. **A holed sail named in an order (T13).** It is shifted for its spare. Named in general ("bend
    new topsails"), the split and the holed are shifted; with no sail named, only the split ones.
    **Choice:** as said.
