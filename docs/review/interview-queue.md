# Interview queue

The consultant's own list of questions for the user's next interview (`docs/design/the-consultant.md`), kept while
the user is away. Not a questions file for the user to read: the consultant asks these by interview, a few at a
time, with the recommended answer first, and moves each answer to `tickets.md` or the plan it belongs to. Each
question names the session and the plan's "Decided here" item that took the recommended answer meanwhile.

## Answered (2026-12-17, 18:00)

A to G were asked and answered: `tickets.md` T95. Items 1 to 32 below are settled by it (G: the defaults as built), except item 10, reversed (T95.9), and item 3, settled by T95.7.

## The interview's order (2026-12-17, 17:30)

Directional first, the rest as one "keep the defaults as built?" with exceptions. The UAT plan is
`docs/review/mission-2-uat-2026-12-17.md`.
- A. The paid re-record (item 1): every order and question added since 12-15 waits on it (`rerecord-queue.md`).
- B. The raid: should the captain lead a raid ashore himself (now: he stays aboard; `batteries.md` Decided here 4)?
  Par by night: spiking, or destroying (twice the men lost)? (item 32)
- C. The launch: make it a real boat everywhere (slower, carries the most), or leave laying out an anchor a timer?
  (T75 A8b; changes the first command and the raid too.)
- D. The week (item 26): six days or three; a day left to the officers told in a paragraph or a line; the French
  attention ever put in words; the corvette avoidable by report.
- E. Difficulty: honest colours in the first command (item 16); the anchorage's stranger (item 30: she runs at the
  first gun unless our guns already bear within two cables; struck at anchor she lies to it; firing under French
  colours or none is perfidy).
- E2. The landing (ce): should the master's reckoning be enough to find the cove in the dark, or should a good
  landing need the captain's own pilotage (the lead, the chart, the land's shape)? A night too heavy to land (about
  one in six): the passengers wait for the next night at a day's cost to the week, or the player may risk the surf
  at a cost in men and boats?
- F. After the UAT: what the user found, and whether mission 2's pieces should now be joined into one mission (phase
  5) or the week (phase 4) finished first.
- G. Everything else below: keep the defaults as built, naming any exceptions.

## Open (2026-12-16, evening)

1. **The paid re-record** (session at-your-peril-48, worktree rerecord-1215): still waiting on the user's go-ahead
   for the spend in 48's own window. The queue in `docs/review/rerecord-queue.md`.
2. **The tide's gauge** (T74, at-your-peril-21): fitted from Saint-Quay-Portrieux's own gauge, inside the bay, with
   Saint-Malo as the check. Taken meanwhile; told to the user, not yet confirmed.
3. **The open bay's bottom is "unknown"** (T74 CS2, at-your-peril-21). The open maps of the bottom's kind cover only
   the Bréhat side and part of the bay (SHOM 1:50 000, Ifremer's Augris 2006). SHOM's 1:150 000 chart of the bottom
   is under a non-commercial share-alike licence, so it was kept out. Anchoring treats "unknown" as sand meanwhile.
   Recommended: keep it so, and draw the bottom by hand from period sources where the mission anchors.
4. **The fight's middle** (T81, item 11; the agent's UAT of the first command). The brig takes 40 to 60 minutes, the
   game stops nearly every minute for offers, and almost nothing is said of her harm until she strikes. Default taken:
   the first lieutenant says how she looks every ten minutes or so; an offer declined is not made again unless things
   get worse; the brig's signals to the lugger at most once in five minutes.
5. **A struck escort holds the day open** (T79). Default taken: up to an hour while she lies within two miles.
6. **Men to the guns** (T82): "send the marines to man the guns" becomes an order, since the first lieutenant himself
   offers it. It needs a paid re-record with the rest of the queue.
7. **Every class's anchors by one rule** (T75 A1, "Decided here" 7, not urgent): 6½ cwt of heavy anchor for every
   100 tons burthen (Steel's 300- and 400-ton columns), cable girth by the square root of the anchor's weight, a
   stream anchor from 300 tons, two bowers and a kedge under 100 tons; the French gun-brig taken at 180 tons. The
   Pelican: three anchors of 24 cwt, a stream of 7½, a kedge of 3½.
8. **The career's standing after a day** (T83, from the agent's career UAT; defaults built meanwhile): a gazetted day
   or the skip raises seamanship stature by one, distinguished by two (S1); paying the people from his own purse lifts
   the company's spirits too (S2); losing the sloop lowers spirits (S3).
9. **Smaller rules taken meanwhile** (T83): an abandoned boat or a prize crew taken is told in the letter and the boat
   lost as a fitting (Q5); a struck merchant heaves to (Q6); boarders muster two or three minutes before they board, with an offer to call the
   boarders and pikemen (Q8). Repelling them (T82's order) makes the boarders need three times as long alongside if
   mustered in good time, twice if late; no dice yet, a fuller fight on deck later.
10. **`resume` at an officer's question: NOT built, it reverses the user's rule** (T83 Q7). The user decided on
    2026-12-12 that `resume` at a question means no (decisions.md, T25). The career UAT agent found it answers no
    silently and recommends that `resume` ask the question again, with only "no" declining. Held for the user; the
    rule stands meanwhile.
16. **How hard is honest colours?** (T72's figures, and T83's side effect.) Fighting the escorts from the start
    under British colours wins 11 of 20 seeds with real damage and 5 of 20 under the umpires in the escorts harness
    (T72). The scripted straight fight in `first-command-strategies` now wins at seeds 12 and 14 only of 1 to 16. The
    ruse wins 13 of 20, and par in 8. Is that the difficulty wanted?
17. **Rock inferred from the survey** (T74, `the-coast.md` "Decided here" 5): round Erquy, ground that rises and
    falls more than 2 m within one 50 m cell, below the highest tide, is taken for rock. Recommended: keep it.
18. **A foul anchor** (T75 A3, "Decided here" 9): swinging right over her anchor with the cable slack fouls it on a
    1-in-100 seeded chance (the watch sheers her clear); a foul anchor holds 0.3 of its hold and takes ten minutes more
    at the cathead. Recommended: keep it.
19. **How hard to get off** (T74 CS5, `the-coast.md` "Decided here" 6): every grounding figure is an estimate (the
    share of her weight the ground takes, the friction of each bottom, the size of rock holes). On sand the sloop's
    capstan heaving on a kedge frees her only while she lacks under about 7 cm of water; deeper, she waits for the
    rising tide or must be lightened. Period groundings took 5 to 14 hours to get off. Is kedging that weak the right
    feel, or should the capstan, the kedge and lightening together free her from a moderate grounding without waiting
    for the tide? Recommended: let the kedge plus lightening (guns shifted, water started) free her from about 30 cm on
    sand, so the period drill is worth doing. **Done by the physics, not by tuning** (T74, later): a ship touching at
    one end pivots, so the ground bears about a quarter of the buoyancy she loses. The sloop on sand at the forefoot:
    the capstan alone frees her from about 15 cm, lightening by some 40 t raises her about 21 cm, and both together
    free her from about 35 cm. Hard on amidships, or on rock, she waits for the tide. **Reconciled with anchoring**
    (T74 and T75, later): the stream anchor holds about 11 kN in sand, so alone it frees her from about 6 cm; with her
    water started (about 40 t, 21 cm) from about 27 cm; with the sixteen carronades over the side too (14 t, 7 cm more)
    from about 34 cm. The period's drill works, and its cost is time while the tide falls. Guns thrown over are lost
    to the career as stores lost of necessity (the 1731 custom: no charge). T75 checked the anchors' holding against
    the logs (the stream or kedge carried out first often came home in sand) and keeps sand at about 3 times the
    anchor's weight sustained, the low end of modern figures. To make the stream anchor work alone is one figure, but
    a bower at long scope would then no longer drive in a gale (item 12). A ship lying level (short of water fore and
    aft) is much harder: the ground takes all her lost buoyancy, so anchors alone barely move her (a bower at the
    capstan frees her from about 3.6 cm) and lightening does the work (the stream and the water from about 22 cm, with
    the carronades about 30 cm). Run up a slope bow first, the figures above stand.
20. **Mission 2's opening scenes** (T84, at-your-peril-4b; built with these defaults): the Jersey pilot sails at the
    King's charge (the alternative: twenty guineas from the captain's purse); choosing the half moon against
    d'Auvergne's advice costs nothing (the dark raises his regard by one, the half moon the master's by one); the
    invented names: the Comte de Kerhallec, his nephew the Chevalier Armand, the Abbé Le Moal, Mademoiselle Jeanne
    Corlay, and the pilot Jean Renouf of Gorey. Keep?
21. **Batteries** (T85, `batteries.md`, at-your-peril-4b; each built with the default shown):
    - Spiking counts as destroyed for par (Smith's Erquy raid was gazetted for spiking); destroying the guns counts
      better and stops the battery for good; spiked guns are restored in 2 to 5 hours.
    - Under French colours a battery holds its fire until she is within three cables, fires, or lands boats.
    - A fire nobody fights reaches the magazine in about twenty minutes; at quarters the firemen fight it unordered.
    - The captain stays aboard in this phase; the beats are resolved and reported. The first lieutenant may lead the
      party, and the guns are worked about 10% worse while he is away.
    - Erquy as Smith found it: two batteries on the heights with three 24-pounders between them, and an exposed gun on
      its point (its calibre not in Smith's letter: taken as a 24).
    - The officers advise in Smith's words ("their commanding situation gives them a decided advantage"), since "a
      ship's a fool to fight a fort" could not be sourced.
    - The troops in the village are a clock that starts when the alarm is raised, not men on a map.
    - A battery left standing fires on the boats at the pickup in phase 5.
    - One raid level, by day (17 March 1796, 13:00), with a night variant (29 November, 18:00).
    - (Later) A battery alarmed by our party fires on our ship even under French colours: an alarmed garrison
      suspects every sail. Recommended: keep.
    - Found: a garrison's 24-pounders hit a sloop lying still at 800 m with about half their shot (some 45 hull hits
      in 80 minutes); BA9 will keep the sloop moving or look at the garrison's skill. Smith's raid by day: discovered
      1 in 3, the battery carried 3 in 4. A lodged heated ball sets a fire 0.15 of the time; an hour under a furnace
      gave 0 to 4 fires, all put out at quarters.
22. **"Answer the signal" at night** (T77 NB4, "Decided here"): it already means answering a flag signal; when a light
    ashore has been seen and not yet answered, it shows one light toward the shore instead. "Answer with one light"
    or "show a light toward the shore" always mean the lantern. Recommended: keep it.
23. **The boat at the beach at night** (T77 NB7, "Decided here" 10 and 11): in surf over 1.5 m the boat lies off ten
    minutes to see if it eases, then pulls back to the ship with the party still aboard (no orders reach her in the
    dark). Nothing of her work on the beach is told from the ship while it happens (dark and a mile off); her
    officer's report is passed on deck by the first lieutenant when she is alongside. Recommended: keep both.
24. **The landing level's night** (T77 NB8, "Decided here" 13): the plan asked for a dark-of-the-moon night with high
    water at 20:00, but at Erquy every night from 25 November to 3 December has high water between 18:00 and 20:00.
    Kept 29 November, so the tide falls while the boat is in; the other choice is a later hour on the flood, with the
    boat on the beach after midnight. The level starts at 16:00 to see the light go, opens hove to, and has a west
    wind. Recommended: keep it.
25. **The anchor watch** (T75 A9, `anchoring.md` "Decided here" 12): the master says "She's riding hard, sir" when the
    cable's strain over five minutes passes 0.45 of the anchor's hold, which at five times the depth in sand is force 6
    (force 5 stays quiet); "She's driving" when she has dragged 20 m. He asks once to bend the cables when she comes
    into soundings, proposed as under 20 charted fathoms. Recommended: keep both. Also (A9b, "Decided here" 13): only
    rock draws the master's warning when told to anchor; at anchor with an enemy in sight the first lieutenant offers
    to slip and buoy, and with a battery bearing within 2500 m offers a spring. Should an enemy that is herself at
    anchor draw a spring offer rather than a slip? Left for a fight at anchor.
26. **The week** (T88, `the-week.md`, at-your-peril-ce). Built with: six districts (Bréhat, Saint-Quay,
    Saint-Brieuc, Erquy, Fréhel, Saint-Cast) and the offing; a raid far from the cove draws troops away from it, a raid
    at Erquy raises it most; the alarm passes post to post (10 to 25 min a hop by day, 20 to 45 by night, an hour per
    10 km in thick weather); a corvette sails from Saint-Malo past a summed attention of 1.5, a frigate from Brest two
    days after 2.5; the week's weather drawn at its start, west-south-west, one lee-shore blow in about half the
    weeks; the morning's choice a scene's numbered choice, then "I'll take her in myself" or "Carry on, Mr Ashby".
    Questions:
    - A day left to the officers: a paragraph of report each evening, or a line?
    - Should the French attention ever be put into words ("the coast is roused in the west"), or only shown through
      fishermen, prizes and smoke?
    - With the corvette out, may the officers avoid her by a report, or must meeting her always be played?
    - Six days, or three?
27. **The landing level after the agent's UAT** (T87, T89; `docs/review/landing-agent-uat-2026-12-17.md`). Its
    verdict: atmospheric and well told, but games were lost because the player could not find the cove. Defaults
    being built: the master answers "where is the cove?" from his reckoning and the land is reported when made out;
    answering the light matters (unanswered, the friends do not come down to the beach); a seeded surf and a stay long
    enough to dry out, so there is a risk the player sees coming; a boat lost on her way back is reported; the
    officers quieter at night. Is that the level you want?
28. **The anchorage level** (T75 A12, `npm start anchorage`, `anchoring.md` "Decided here" 14): the brig-sloop
    stands into the test bay's cove with her cables unbent, anchors in nine fathoms, rides hard in a gale that rises
    over two hours (the strain comes from the sea, not the wind: in flat water she pulls only about 5 kN even in force
    8), veers and lets go the small bower, then slips both when a French chasse-marée comes in sight. Are the gale's
    pace and the stranger's timing right? Also: the master reports her brought up once she has lain five minutes to
    her cable without dragging, and the anchoring orders that take the ship in hand answer any question standing.
29. **An anchor lost: necessity, neglect or accident** (T75 A13, `anchoring.md` "Decided here" 16), judged as it goes:
    lost with the enemy in sight or while getting her off the ground is necessity; parted after the master's advice
    was refused, or on rock against his word, is neglect; parted in force 8 or more is necessity, otherwise an
    accident; slipped or cut in moderate weather with no enemy in sight is neglect. Your answer was that the person in
    port judging would know the captain's friends and enemies. Being built as A13b: the yard's officer reads the facts
    and the yard's favour (T76's yardFavour, one step against for each enemy with friends there). Necessity passes;
    neglect is charged unless the favour is 2 or more; an accident leans by interest (passed above 0 and at 0, the
    captain vouching for the boatswain's account; charged below 0). The scene in port that tells the captain is left
    to the career work.
30. **The raid and the anchorage after the agent's UAT** (T90, `docs/review/raid-anchorage-agent-uat-2026-12-17.md`,
    eight questions with a recommended answer each). Verdicts: the raid by day is fun once you know where things
    are, but nothing showed where the batteries or the cape lie, and fighting a battery with the ship's guns could not
    be played (being mended: batteries as marks); the raid by night has the right mood but both games were lost to the
    returning cutter bilging on the cape unreported (being mended); the anchorage is clear and sound but not much of a
    game, because the stranger never matters. What should the anchorage's stranger do? (Being built as the default:
    she stands in and anchors or looks into the cove.) Also (T85, `batteries.md` "Decided here" 10): the raid's boats.
    The first cutter stands for the cutter and the launch together and carries forty; any other boat carries two men
    a foot over eleven (the second cutter 14, the jolly boat 10); trips for more men are not built.
    The anchorage's stranger as being built (T75, `anchoring.md` "Decided here" 19): a French coaster running for
    shelter. Under no colours or French ones she takes the brig for French, anchors about three cables off where a
    spring is needed to bear, and weighs when the gale eases, so a spring by boat gives about twenty minutes to fight
    her at anchor; with our colours read she looks in and bears away, or cuts and runs if anchored. Under fire she
    strikes by the merchant masters' own decision, and is taken as a prize by boat as in the first command. Right?
    As built: she anchors about 13:50 and weighs about 20:30, when the sea is down enough for her five men to heave,
    so the window for a spring runs from about 15:00 to dark. Firing on her without our colours hoisted counts as
    firing under false colours, as in the first command.
31. **The port's survey of a lost anchor** (T75 A13b, `anchoring.md` "Decided here" 18): built as a rule, called by
    nothing yet; the scene in port, what a charge costs him and the Navy Board's letter wait for the career frame.
32. **The raid's par and smart way** (T85 BA9i, `batteries.md` "Decided here" 11). Over seeds 1 to 8, par (the
    normal way) spiked the guns in 7 of 8 and lost 64 men; the smart way, lying a mile off the cove under French
    colours, spiked 7 of 8 and lost 26. Found: by night the troops always arrived before the 35 minutes of destroying
    the guns were done, so "spike or destroy" was no choice. Being tuned so that destroying succeeds in about a third
    to a half of undiscovered night raids. Is that the balance you want? As tuned (`batteries.md` "Decided here" 12):
    the assault had always raised the alarm; now, by night against a surprised guard, the village hears it half the
    time, and otherwise learns of the raid only when the carriages burn halfway through. From the cove by night 0.87
    of raids go unseen and 0.44 of those destroy the guns (5.4 men lost on average, against 2.6 for spiking); from the
    strand the troops are always up first. Day raids are unchanged. Sources: Fort Dunkirk 1803, Cochrane in
    Languedoc 1808.
11. **The tide's streams** (T74 CS4, `the-coast.md` "Decided here"): every stream strongest at half tide, the bay
    filling and emptying as one (hours estimated; SHOM's stream atlas is not open); rates of a knot in the open bay at
    mean springs, 2 to 2½ off the capes, half a knot in the inner bay (estimates), the Ferlas 4 and the Kerpont 3
    (sourced); the stream slackening below 5 m and stopping on dry ground; the 5 m survey used only around Erquy for
    now.
12. **A gale drives one bower** (T75 A2, "Decided here" 8). A ship at anchor feels the sea's steady drift as well as
    the wind (about 9 kN in a 2 m sea, 70 kN in 6 m), since the sailing model's windage is small head to wind. So one
    bower on sand at seven times the depth holds the sloop through force 6 on every seed, is at its limit in force 7,
    and drives in a gale; at three times the depth it drags in force 5. The player must veer to a long scope or let
    go a second anchor. Recommended: keep it.
13. **How dark is night** (T77, `night-and-boats.md` question 1). Set: a ship seen at about 6 cables on a moonless
    night, 1¼ miles under a quarter moon, 2½ under a full moon; a lantern at 2½ miles; a darkened ship shows nothing,
    and a light shows nothing of the ship behind it. Darker, so the sloop can creep close unseen, or lighter?
14. **Surf** (T77, question 2). Set: the boat's officer runs in through surf up to 1.5 m, with a seeded chance of
    broaching (about 10% at 1 m), and lies off above 1.5 m. Allow heavy surf at its risk, or have him refuse it?
15. **The landing alone as a level** (T77, question 3). Set: no enemy at night in phase 2; the coast-guard boat comes
    with phase 4's patrols. Is a landing with no patrol enough of a level, or bring the coast-guard boat forward?
    (Also taken: the signal of three flashes repeated every ten minutes until answered; the night of the landing at the
    dark of the moon, 29 November 1796, or its neighbour with the tide rising at 20:00; Erquy's beach on the real bay.)
