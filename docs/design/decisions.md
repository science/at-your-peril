# Decision Log

Newest first. Each entry records what was decided and why, so later sessions don't reopen
settled questions.

## 2027-01-02: level 3's fleet is run down to, and not given (the user)

- **The count is earned (T324).** "The fleet must be run down to be realistic, and presumably the frigate will not like that, and will want to pursue to prevent it (unlikely to matter given the weather gauge)." It was the larger of two mends. The smaller, which kept the count and only put the frigate's report first, was not taken.
- **Somebody says that there is more to be seen.** "someone should suggest that there's more intel to be gained to the south, if the captain wants to make way to the north with the prize immediately - probably the first LT. Something like, "I struggle to believe that corvette would have made such a racket to alert a single frigate downwind of us. Possibly we might take a peek further over the horizon without risking engagement with the frigate, sir?""
- **And the boarding leaves a clue.** "maybe orders recovered from the boarded ship in french, saying "picket duty to guard the fleet" -- that might be a little buried in orders - and Lisle might hand a "fair copy translated to english sir, that I made myself at the french captain's table when I saw these papers" or similar".
- **The French captain may carry out what he has decided, and board.** "Yes, put it in", with the figures seen.
- **The captain struck down: the first lieutenant fights her by his own judgement,** whether the captain had ordered him to lie off or to close. It stays as it was. An order to lay her aboard already given still stands.
- **The council's sketches go in** ("All good, put them in"), on a scrap drawn after a torn sheet that the user gave. That sheet is a stock photograph and stays out of the repository.
- **Pages are designed for 1920 by 1080 and larger,** "for now". A page whose picture has no room there is made two: the picture with its first paragraph, and then the rest.
## 2027-01-02: in level 3 her captain may board us (the user, having seen the figures)

- **"Yes, put it in."** The French captain's own order to lay us aboard is no longer taken from him by the rule for a beaten sloop (`stepPress`, `press.ts`). It was a fault, and not a choice. The fight joined to mission 1 goes by the same line.
- **What the user saw.** He is fast to us in 8 fights of 128, and carried us in none. No plan's cost moves by more than chance would move it (`level-3-the-fight.md`, "When her captain's own order to board stands").
- **Left till the user has played it:** he sets only plain sail when he means to board.

## 2027-01-01: the two corrections to the gunnery go in (the user, having seen the figures)

- **"yes, put both corrections in".** A ball that skips keeps the more of its speed the flatter it meets the water (`SKIP_LOSES`, `flight.ts`). This takes the place of the six tenths it kept at any angle. And the three brigs' sides at the guns are as the builder's contract for an English brig has them, 8.3, 7.6 and 6.8 inches (`BRIG_TOPSIDE`, `rulings.ts`).
- **French and English sides are alike:** "I think we should assume that hull strength is comparable between french and english vessels." The frigates and the small craft keep what they had.
- **What the user saw.** The first mission, a hundred games by five plans: our men down 39 where they were 32, and 12 games lost where 9 were. The sham fight is won as before, and is four minutes shorter. Level 3: straight in costs about half as many men again as the other two plans, where it was twice. The rest is in `docs/review/shot-through-the-side.md`.
- **Nothing was tuned to win the men back.** Men struck by the weight of the ball is left alone, and how high a ball rises from the water is T320.
## 2027-01-01: the quick tests are run first on staging (the user)

- **The suite on staging runs its quick tests first, and stops if one fails.** In two days 22 of 65 rounds ended in an ejection, each found when the slowest test was done, and 14 of them show in a test of three seconds or less (`docs/review/test-throughput.md`, "The quick tests first").
- The user's words: "set up the development protocol so that we run more quick tests earlier, and only run the full tests when we are landing a major release". The second half is not built: it has been put to the user what it would let through.
- **Par at the mark is 5 hits,** where it was 4: what the master and the gunner reach in about one run of ten, measured again (`the-mark-scored.md`). The pass of 22 and creditable at 2 hits are the user's, and are left.
## 2027-01-01: the council is held on the chart (T321)

The user's: the officers' talk stays as it is, and what each of them speaks of is seen on the chart while he speaks; what he says is pencilled there as it is shared; something of the period, such as a brass ring, is laid round each place; the speaker's face is in an upper corner; and the compass rose on every chart should look more of the period.

The worker's choices, open to the user:

- **A reading glass, and not a plain ring.** It is a real tool of the time, it makes the small names larger, and its handle says what it is.
- **Five lines at a place, and the rest read by pointing at it.** All the notes in full would cover the bay.
- **The rose moves to the lower right while they sit,** so that the wind can be read through the whole council.
- **The glass is laid aside for a man who speaks of no place,** and stays where it is while something is only told.
- **The painting of the table still opens and ends it.** The chart comes up with the first line that anybody speaks.

The user when he had seen it: "All good with the imagery, and maps/tools/rose." He asked that the speaker be a sketch on a torn scrap of paper, as if somebody had drawn him and laid it on the table. Paintings keep their ovals; drawings in pencil and watercolour have the scrap. All the men change together, when he has approved the set.
- The user's words: "set up the development protocol so that we run more quick tests earlier, and only run the full tests when we are landing a major release".
- **The second half (T323): `main` moves on the quick tests and on the slower ones nearest the change, and every test is run in the background.** Told that some faults would then reach `main`, and offered a whole run before each release and twice a day, the user: "It's fine to run them periodically, but where possible, full tests should be pipelined -- so agents are working on other stuff while the tests run. If test are finding faults faster than agents are fixing and developing new ones, then I guess rebalance more workers/cores on fixing until we catch back up. (That should be systemized and ideally documented whether in coord-agent or here in this project - I'm neutral on that)."
- **Why 900 s of slower tests, forty landings, and two, three and six faults:** the week's record played again (`docs/review/test-throughput.md`, "What moves main").
- **A test that fails on `main` is held against no landing.** Otherwise coord would eject the first landing of every batch that ran it.
- **A release** needs a whole run green at its commit, or one whose faults are all mended, with only documents landed since (`./scripts/test.sh release`). With somebody waiting, `whole --now` runs only the tests that the landings since the last whole run can have broken, ahead of everything else. The browser tests are in no whole run: `release` names them.
- **A consequence, of which the user has been told:** coord pushes `main` to the public repository each time it moves, so what is pushed has passed the quick tests and the nearest, and not every test. The site is published only on a release.

## 2027-01-01: how level 3's corvette is best taken (the user, by interview)

- **Guns first, and then board when Mr Ashby says that she is ready.** Running straight in stays possible and dear. In twenty mornings it cost 56 men against 24 (`level-3-the-fight.md`). Since the gunnery was mended, later the same day, it is 60 against 41.

## 2027-01-01: going home, and the questions of mission 1's newcomer

The user's:

- **"Head to port" and "head out to sea" both end the mission,** in every level that has an end to be asked for. They are one order, with every plain way of saying the same.
- **"The evening fog" is "the fog" everywhere.**
- **The letter has one sentence on vessels that struck and were left.**
- **When everything is lost to sight he may go home,** and the day is judged as it would be at the fog.
- **`next` with nothing to wait for asks once in a day,** and after that runs on until something happens.

The worker's choices, open to the user:

- **The first lieutenant asks once, always,** and the order given again is a yes. "Make for port" used to end the day at once when no struck escort lay near. Working up's own "that will do for today" still ends the day with no question.
- **"Head to port" is for home; "go to port", "steer to port" and "turn to port" stay the helm's,** and are asked how far.
- **On the French coast both are the order to take her out to sea.** The night ends only as the level has it: nothing ends it with boats or people on the beach.
- **A trial, the sham fight and a lesson are not ended by it.** He says that `quit` leaves them.
- **`quit` does not count everything lost to sight as an end.** The day is left unfinished, as before.

The user's answers to the three questions of this work, the same day ("yes, he should offer once, and keep the letter as is. Fine to fix the slip to reflect the correct amount of time."):

- **With nothing in sight the first lieutenant offers once to give up the search and go home.** The worker's choices, open to the user: he offers after an hour and a half with nothing seen, half an hour after he has said where to look for them, and not in the last half hour before the fog.
  A no is kept for the day, and so is a no to the same question when the captain's own order raised it. It is offered again only if one of them has been in sight for five minutes or more since, and then nothing for another hour and a half.
- **The sentence on vessels that struck and were left stays in every wording that the clerk offers.**
- **"I had not commanded them two months" is "a fortnight".** The commission is dated the 4th of October and the fight was on the 18th: fourteen days. He read it aboard some days after its date, and before his orders of the 8th, so "not a fortnight" is true by either day. In the January talk at the inn "nine months to think" since the same letter is now "three months".

## 2027-01-01: M. de Kergoat left in France (the user: "Scenes without him"; what follows is the worker's, open to the user)

- **The doctor speaks for the soldiers.** He is aboard already, and was with them in the wood. He has no English, commands nobody, and sits at the council to say what the men have asked him to say.
- **On shore they go under our own officer, and a raid's chances do not change.** What the game gives them in a raid is their number, the ground that they know and their French. It has never given anything for their leader, so nothing is taken off.
- **Captain d'Auvergne asks where he is, once, and the captain answers.** Neither answer moves his regard: what the night cost was counted on the night.
- **Nobody says what became of him,** for nobody aboard can know it. The fishing boat that brings news of the others had heard nothing of him.
- **Refused twice, he took all his men back:** then none are aboard, and Jersey stands as it was written for that.
## 2027-01-01: the user's interview of the afternoon

- **Level 3, the clever way is the guns first,** and then boarding when Mr Ashby says that she is ready. Running straight in stays possible and dear: 56 killed and wounded, the middle of twenty fights, against 24. This takes the place of the evening's answer of 31 December ("running in close is the clever way"), which was given on a figure of mine that did not hold in this level.
- **The gunnery is mended by the sources** (`docs/review/shot-through-the-side.md`): a ball that skips off the water keeps nearly all its speed, and a brig's side is as thick as her contract made it. Each is measured by itself. The user sees mission 1's figures before either goes into the game. Men struck by weight of ball is left. The contract is an English brig's and no French figure had been read; the user the same evening: "I think we should assume that hull strength is comparable between french and english vessels." So a French vessel's side is as thick as an English one's of her size and kind.
- **M. de Kergoat left on the beach is left there.** The scenes at Jersey and in the week go on without him, somebody else speaks for the soldiers, and his absence is felt.
- **Nobody sits in an idle boat under fire.** Her people stay in the ship till the captain wants the boat or the gun has stopped.
- **Jersey's advantage in level 3 is enough as measured:** close for a sound ship, plain for a hurt one.
- **A fast enemy coming up from astern on our own course is let come up,** when the captain has ordered the master to close her or to keep her on the beam. This takes the place of the rule of 2026-12-11, by which he turned to meet her unless he had the wind of her.
- **A player's key on the public site is kept in his browser by default,** with a box which, when it is unticked, has it forgotten as the browser closes. The user's words are in T303's place in `tickets.md`, T317.
- **Mission 1:** "the fog" and no longer "the evening fog"; a sentence in the letter on vessels that struck and were left; leave to go home when everything is lost to sight; `next` asks once a day. And "head to port" or "head out to sea" ends the mission, "a term that can have general use".
- **The licence is GPLv3:** "fully open and drag-along right with somewhat infectious licensing". The program is under version 3 or later; the pictures and the words of the story are under CC BY-SA 4.0, which drags along in the same way and asks for no source (a painting's source holds figures of Epic's that may not be given away). The owner named is Steve Midgley. The user approved the draft the same day (T318).
- **Next to be built: the captain goes aloft** (T312), before the lesson in boarding, more of level 3 and the page for keys.
- **The glass is eight times,** in the pictures as in the game: a ship painted as seen in it is no larger than eight times would make her.
## 2027-01-01: the captain goes aloft (T312; the worker's choices, open to the user)

- **Only with no fight,** by the user's ruling. Within a mile and a half of an enemy or a battery the first lieutenant keeps him on deck. If one comes that near while he is up, he is hailed once and may stay; at quarters he comes down unasked.
- **Height of eye is all that he gains.** There is no second rule of sight: the one rule is asked for the masthead instead of the deck.
- **Our own sails are drawn thin to him up there,** always, where on deck they fade only as his eye rests on them.
- **The climb is two minutes in the sloop in smooth water,** and twice that in a sea of two metres (ESTIMATE).
- **A harbour that he looks into for himself costs what his officers' look costs,** by the same dice, and gives what he made out with his own glass. What he did not make out nobody knows, and he is not told whether there was anything.
- **What cannot be seen is said to be unseen** (the coordinator's ruling). With only masts over the land he has the masts and the rig, and the notes say that her hull was not seen. Neither she nor our ship is moved to make her show. Another tide may do it.
- **The officers' own look is held to the same rule as his** (the user, the same day: "Yes - officers are held to tides"). On the ebb at Bréhat they report two masts and no hull, and the notes, the chart and the council say no more; they say when there will be more to be seen. So to look for himself or to leave it to them is worth the same knowledge, and the hour matters either way.
- **Things ashore are named by his glass alone** (the user: "I think from the cross-trees we can use a similar system to the secret-mission landing at the cove. If you hold your telescope over a significant point of interest for long enough, you get it labeled, which is the equivalent of an officer telling it to you, if you make them climb the crosstrees"). What he never held it on is not in his notes.
- **He is asked at each harbour in the week,** in a career, when she lies off it by daylight. Looks at a landing stay with the officers.

## 2027-01-01: a boat dry on the sand with shot coming (the worker's choices, open to the user)
## 2027-01-01: boats at the ship's side with shot coming (the user's rulings; the rest the worker's choices)

- **Her people go up the ship's side,** and do not lie down on the sand under it. She is beside her own ship, where they have stations, and a surgeon. What befalls them after is what befalls the ship.
- **"Nobody sits in an idle boat under fire"** (the user): so it is for a boat afloat at the side too, and with any battery that fires at the ship. Four passengers sitting in her to go are not idle; on dry sand they come up too.
- **They stay aboard when she floats** (the user's ruling: "Stay aboard"), and go down when the captain wants the boat or the gun is done: knocked out, or a quarter of an hour without a shot, which is four or five of its rounds in the dark (the quarter of an hour is the worker's choice).
- **His word holds.** Ordered down into her while she is dry, they go, and stay.

## 2027-01-01: what the officers say on the landing night (the worker's choices, open to the user)

- **A no to the drum holds for that enemy.** A lull in her fire is nothing new; another enemy is, and so is her coming afloat after it was refused on the sand.
- **The pilot says that she'll not come off "by anything that I know",** and no longer "whatever you do": his reckoning of the tide was sound, and five minutes of topsails had her off.
- **Left ashore, M. de Kergoat is said to be ashore.** Who tells the captain the number of those left is then the first lieutenant.

## 2026-12-31: the chart book (T314; the worker's choices, open to the user)

- **The coast is EMODnet's** (CC BY 4.0), already the bay's source and credited. GSHHG was left out because its licence, the LGPL, does not say plainly what it asks of a drawing. OpenStreetMap was ruled out before.
- **Wide sheets are on Mercator's projection, and measured on the globe.** The game's flat sea is 4.4 miles out between the fight off Ushant and Portsmouth. A level at a new landfall has its own origin.
- **A passage's hours go by the master's table of her,** not by her speed this minute. The older tools keep to the user's ruling of 2026-12-28.
- **Another vessel's hours go by what the officers take her for,** and the chart does not say when they are wrong.
- **Set and drift are shown and not counted,** as in the other tools. No passage is called the better one.
## 2026-12-31: levels 2 and 3, the user's interview of the evening

Level 2 (T313):

- **M. de Kergoat's hurt men refused to the end costs more with d'Auvergne than a night that failed.** The captain chose to leave them, and he says so.
- **A boat the captain has called back himself: Mr Ashby asks once whether to send her in again.** (I had advised that he leave it to the captain.)
- **The hours pencilled for the rest of a plan are rubbed out once she has moved.**
- **With nobody brought off, the scene of the passage does not go below at all:** the moment on the empty lower deck is cut, and no picture is painted for it.

Level 3 (`mission-3-plan.md`, "What the user answered"):

- **The *Fraternité* takes the place of the *Séduisant*.** The wind may depart from the record for two days.
- **The corvette has to get past him.** The user: "a day break, the corvette has run too fast and strayed out of range of the fleet. The Pelican has sailed between the corvette and the fleet, and the corvette needs to get past you to warn the fleet that the Royal Navy is about. So it will try to run past the Pelican (given away the weather gauge if the wind is from the north). But however the wind, the corvette will need to steer somehow past the Pelican, making interception much easier, and making a boarding approach easier." The level opens at daybreak, and his first choice is to stop her or let her by.
- **What he knows of the fleet then is a hint.** The user: "the corvette hauls up new signal flags and starts firing a signal gun towards the Pelican. The 1st LT says, that's damned strange, she's firing blank charges, not ball. I think she might be signaling someone to the south.."
- **The road by Jersey always pays, if the letter goes on to Portsmouth:** fifteen hours in a sound brig, more than a day in a hurt one. That is as measured, and is enough.
- **Portsmouth is wanted,** with the telegraph and the slight to Sir Edmund. **The fleet is found there:** Bridport's lay at Spithead, as in the record. A search for the squadron at sea finds nothing.
- **Soldiers who give no quarter are the captain's to stop,** shown briefly.
- **The boarding is left as it is measured.** The user: "running in close is the clever way. We do need to make sure that boarding is something a captain knows they can do": a boarding lesson in the new mechanics goes on the roadmap (T315).
- **The fight is built first, as a level by itself,** and the rest waits on his play of it.
- **Another road: the corvette herself, if she is taken.** The user: "If the corvette is captured, it might be weatherly and faster? Is that another route? It's quite a leap to ask someone to imagine commandeering a faster boat -- maybe the master has to suggest it?" This softens the ruling of the 30th, that nobody says so: the master may remark on a vessel's sailing, as a fact and not as a plan.

- **The frigate, and the go-ahead** (the user, later the same evening): "it's fine if the frigate is against the wind from us -- we just want the frigate to appear over the horizon if the fight goes on too long. I think there's more at stake: The frigate is the vessel that the corvette signals, and it will send the signal back. So it's probably not feasible to prevent the corvette from sending a message to the fleet (enemy sighted) but it is possible to take the corvette as a prize and sail off with it." And: "try to finish level 2 at least for the next round of UAT, and then if you have time available you can try to build level 3, leveraging all the tools and infrastructure built for level 1/2." So the warning is not what is fought for: the corvette is, and the time there is to take her.

Charts (T314):

- **A chart book.** The user: "we need longer range maps in the chart room and a way to switch between them (index page, page forward/backward, like a chartbook?)"; "a map big enough to do analyses of each trip and tools to make the comparison." In levels 1, 2 and 3: "In level 1, there was an open sea tactical chart, but there could be several bigger area maps showing the location of the fight in a regional view(s)." The captain compares passages with his own tools, and nobody tells him which to take.
- **A passage that crosses the land says so, and boards are cut shorter near it** (2027-01-01, the coordinator's direction). It is a fact about the line, and no advice.
- **The chart of the bay has the same book behind it** (2027-01-01, the same). The plan by hours stays on its own sheet and keeps its own hours.
## 2027-01-01: level 3 as one piece (the worker's choices, open to the user)

- **The fleet is hailed in the fight,** as the user asked on 2026-12-31: a sail a quarter of an hour after she is brought to action, and seven of the line ten minutes later. In words alone; nothing is drawn of it.
- **A captain who fought her and lost her has a road too,** if the fleet had been hailed. Let by without a fight, or taken, the level ends as it did.
- **His ship goes on as the fight left her,** by her real sails and spars. What there is a spare for is bent again in the hour between, and nothing is mended after that.
- **The chart is laid before him an hour after the fight is over,** whenever that is, and not always at eleven.

## 2027-01-01: the road home with the news (level 3; the worker's choices, open to the user)

- **No road is offered.** The captain lays a passage off and presses *Carry it out*. The button is the same by every passage, and nothing says that there are others he might lay. Jersey, Portsmouth and the cutter are named only in papers that would name them anyhow: the master's log, a newspaper, an old note.
- **The wind holds at north for two days and is then the record's.** So a hurt ship beating to Plymouth is helped by the south-wester of the 20th, and is not so late as the plan had her.
- **Portsmouth direct serves a sound ship nearly as well as Jersey.** It is as measured, and was not tuned.
- **The mail packet is in from five in the evening of the 18th:** she leaves Weymouth on a Saturday, and the 17th was one.
- **It ends when he has given in the news himself, or has sent it and lies at Jersey.** At sea he may look for the admiral for as long as he likes, until the 23rd.

## 2026-12-31: the captain's notes of his council (T309; the worker's choices, open to the user)

- **A note says what was said, and by whom.** It gives no advice of its own, and no order of merit.
- **What the chart already tells is not written twice:** what the ship saw, the fisherman's word, a harbour nobody has looked into, the jetty, and the master's hours to each place, which the chart reckons afresh.
- **A passing thing goes when it has passed.** The hours of a plan are rubbed out once she has moved (the user, T313: "Rub them out"), from the notes and from the save, and the officers' plans as they were laid off go with them: the chart then shows only what is still planned from where she is now. The day's weather goes on the next day, and so, when it has happened, does a plan against a battery that has since been destroyed.
- **Two different remarks of one man on one place are both kept.** Only a later word on the same matter takes the place of an earlier one.
- **What he has heard is kept when he breaks a council off,** as far as it had gone (the coordinator, from the user's "all the info collected from the war council should be available"). The council does not count as held, and nothing is settled.

## 2026-12-31: the four go into a boat by the captain's word, and boats lie on both sides at anchor (the user)

- **The user:** "I think we need to back this off entirely and not auto-load the french. We should get a boat ready and the first LT asks 'should we load the french comrades' or whatever once it's ready to go. Answer 'no' and then that boat can be sent off without them." So no order puts the four into a boat but one that names them, or a yes to his question. It goes back on part of T287, by which "load the cutter" put them into her.
- **The user:** "at anchor it should be possible to pull up boats on both sides of the ship and load them, and likely load two boats on each side at a time without much difficulty." Four places at anchor; under way or hove to, one, as before.
- **A boat's order stands until it is done, or shut off, or taken back.** She is never veered astern with it, or with people in her.
- **The worker's choices, open to the user:** he asks again when their light shows, though he had two noes before it; a boat sent in before the light with nothing said of the four goes without them; in the plain landing, with no soldiers to fetch, "send the cutter ashore" lands the passengers as it did. `berths.md`.

## 2026-12-31: the chart says that one thing at a time is enough (the user, playing)

- **The user took it that the whole week had to be planned at once,** and thought that a mistake in the design. The rules never asked it: she stops when anything has been done at a place. The page did not say so. Now the master says it over an empty plan, the button says how far she goes before she waits for his orders, and a line under the officers' plans says that the rest of any may be altered. No rule is changed.
- **A look at a landing tells what could be seen, and what could not** (T311; the user, who looked at Bréhat and learnt nothing). It says only what the rules hold, and alters none of them. From well out neither the guns nor the soldiers are counted.
- **The way home no longer reads as the end of the matter.** With half a day or more over, and the plan not going home itself, the master says that the time is in hand and need not be settled now.
## 2026-12-31: level 3's fight as a level by itself (the user's shape; the worker's choices, open to the user)

- **The corvette's message gets through whatever the captain does** (the user). What is at stake is the corvette: taken, and sailed off with, before the frigate that repeats her signal is up.
- **Nothing is tuned to make the fight close.** With coded captains the frigate was never within five miles when the corvette gave in. If more press of time is wanted, the frigate is to lie nearer.
- **The choices made in the user's place** are listed at the end of `level-3-the-fight.md`.

## 2026-12-31: the captain's course is steered (the user, playing mission 2)

The user, going in to the pool: "I called for bare poles and then course west, and he simply wouldn't take the course west despite repeated ordering for it ... he should have done it when I asked the second time at worst." And coming out: "he won't set a course NBE until 'she's up to the line' whatever that means ... why is he fighting me and is my seamanship faulty here?" It was not.

- **A course inside the wind, ordered again, is steered.** He says once that she will not lie it. The same course within five minutes is the captain's answer. `World.officers.notLain` holds what he last questioned.
- **With the sail off her, or coming off, and way on her, it is steered the first time.** The captain is not sailing by it: he is using her way to put her head there.
- **The master asks to pull her up to the line only when she lies too far to leeward of it for the sail ordered and the wind there is.** He asked from twenty metres to windward, and for a knot of way. From rest she slides 28 to 37 metres under all plain sail in any wind from WSW to WNW. Under the topsails alone she slides 30 at west by south and 77, on to the sand, at west by north.
- **With the wind nearer ahead he asks for all plain sail in place of the topsails,** and does not hold her back for the line. No, and the topsails are set as ordered. (The first form of this rule was a flat ten metres, measured only about west by south. It lost her in a night at west by north, on staging.)
- **He says how far off she lies and what the line is,** and holds her no longer than till she is on it.
- **A course ordered while he pulls her is steered at once,** and the sail that waited is set with it if that course would not bring her to the line.
- **A picture with words on it is never shown to the player.** It stands for one not painted yet; what was up stays up. `?cards` on the page shows them.
- **A scene opens on the picture its first words are told over.** It opened on the book's own, and that was gone as soon as he went in.
## 2026-12-31: M. de Kergoat asks the captain's leave (T307; the user's, and the worker's choices, open to the user)

- **Nobody comes aboard without the captain's order** (the user: "no one steps onto a Navy ship without the captain's order"). M. de Kergoat comes up alone and asks, and the captain has two answers.
- **Refused twice, he takes all of them back,** and the night is one on which no soldier was brought off. The user's words for it are near enough what he says.
- **The captain may think better of it** while a boat can still come to the beach. A word spoken in anger should not be past mending for an hour and a half. He loses the time, and M. de Kergoat is cool.
- **It is an officer's question, put again after every other order.** The captain can sail, anchor and send boats with it open, and can't run the clock on by "next" or end the night over it.
- **No officer advises him.** Asked, the master says that it is for the captain to say who comes aboard her.
- **The refusal costs more with Captain d'Auvergne than bringing nobody does** (T313; the user, the same day: worse than failing, because he chose to leave them). Two steps more, an ESTIMATE, and he says why to the captain's face. Nobody else's opinion moves by it.
- **With the captain struck down the first lieutenant gives leave.** Nobody else would leave hurt men lying in a boat.

## 2026-12-31: soldiers aboard in a fight (B8; the worker's choices, open to the user)

- **They are no part of the ship's company.** They have their own count, their own losses told in a sentence of their own, and no work at a gun or a rope.
- **They are in one of three places at the guns, by order:** below, lying down on deck, or at the rail. It takes a minute to bring sixty up. They begin below.
- **Her captain counts them only if he can see them,** and lying down he can't till the ships are within a hundred metres. He knows of his own.
- **Ours never break; hers do.** The plan said so of the royalists. It is doubted, and was measured with ordinary men as well, and with men one band slower to break (Menin 1794 for it, Quiberon 1795 against more). It alters no result. The default waits for the user.
- **The figures were written down before the first measure and not moved.** Two faults were mended: her marines had never fired on us between ships, and a hundred men were tired out by three. First only where there were soldiers, and since the coordinator's answer in every fight on deck.
- **Boarding at once is the smart way, with sixty soldiers or with none.** With sixty it wins 40 fights of 40 in 19 minutes for 29 men down; the guns alone win 37 in 47 minutes for 40. With none it wins 39. The first entry here said the opposite. It was drawn from a measure in which nobody had told our guns to fire.

## 2026-12-31: how a captain judges boarding (B7; the worker's choices, open to the user)

- **He goes by what he sees and what he is told.** He counts the people on her deck within two cables, with an error of up to a fifth, and only those fall for him whom he sees fall. Of his own ship he knows what has been reported.
- **A man with a musket counts for two.** It is the only thing that makes soldiers count, and is to serve B8.
- **His boarders are taken from his guns** as he comes near. Until now they cost him nothing.
- **He makes up his mind before the ships touch whether he keeps her or cuts,** and goes from keeping to cutting if his people fail, but not back.
- **A bowsprit foul over the other's deck is a way across,** though the sides do not touch.
- **He holds his mind while nothing much changes.** He acts on what he has seen at two looks running, and turns back only when the odds are a tenth worse than when he set out, or a tenth more of his people have run below. Measured first: he had turned back after twenty seconds for a man or two.
- **The live captain is not offered boarding.** It is written down as owed, and is not built.
- **The figures were written into the plan before the first measure and were not moved after it.** The tenth above was added afterwards, for the dithering and for nothing else.

## 2026-12-31: "then" means when that is done

For every order, on deck or for the helm: a part of a line begins when the part before it is done, and not at once. A part that is not taken up is always told, with its words. Another order for the helm ends what was to follow, and
does not wait behind it, for the captain's last word is the one that stands. An order joined with no "then" goes as it always did.

## 2026-12-31: what a stranger was not told (the coordinator's decisions; the user gave the lessons to the sessions to design)

- **Three additions to the lessons:** the ship turned until the guns bear, the chart's rule, and a ninth lesson, *Alongside*. *Board the hoy* stays a trial.
- **An officer's offer of routine is not made in a fight.** The spare topsails are asked about only while the enemy is more than a mile off. The order for them stands at any time.
- **That sails have letters is told once, by an officer, and he does not say the letter.** The user's rule (T150) is that the officers never do. It stands in the bracket after his words, where the
  words that the captain may give always stand.
- **"What do I do now?" may say how to bring the guns to bear.** It tells no tactic (T262): the order was given already, and the guns cannot carry it out.

## 2026-12-31: the game does its own sines and powers (T296)

What the standard leaves to each browser in `Math` (`sin`, `exp`, `pow`, `hypot` and the like) is done by `src/core/maths.ts`, and nothing in `src` may call `Math`'s own.

- **By Node's own methods, and not by a small package,** so that the digits are those the game has always had here. A package of other methods would have been as true, and would have changed every game, table and golden hash once. Records and saves made in Node before this play as they did. A day at sea kept by a browser before it may fall out otherwise when it is taken up, and the player is told so.
- **All of `src`,** and not only what the world's step reaches: a level's beginning is laid in `cli`, and what the captain is told in `present`, and a rule with no exceptions is easier to keep.
- **`** 2` may stand;** any other power is `Maths.pow`. Browsers agree on a square, and not on a cube.
- **Changing a method there changes the game:** then `ENGINE_VERSION` and every sail table go with it.

## 2026-12-30: whose question a yes answers

Decided in mending what three newcomers met in the pilot's channel (`mission-2-newcomer-3.md`). A plain yes goes to the officer who spoke last. When two are waiting, the page's buttons have a name in them, and the captain may answer either by name. A question of whether to run time on is void as soon as an officer has asked something: two officers' questions had been taken for it, and a ship was lost to the tide by it. In the pilot's channel `next` puts a question asked in that moment once more before the night runs on, for the tide does not wait; everywhere else it is as it was.

## 2026-12-30: boarding a ship that still fights is on the immediate roadmap (the user)

The user, before going to bed: "I think you can put on your immediate roadmap building the "boarding while fighting" system, even if we don't use it in the larger mission 3 context - it's inevitably needed. I think the first step in that is historical research about boarding - when it happened (how it started), how it worked, what advantaged one side or the other, and how it typically ended. In particular, I believe it was a very messy act - not a smooth touching of sides as often depicted in the movies, but sometimes t-boning the other ship, ideally towards the front, and trying to lash them together and letting the way on them pull them together, while crossing over to the other side from any available means. Having marines in the tops trying to pick off enemies on the decks. Using both main cannon and swivel guns to give advantages -- but I only know from reading some histories that are fuzzy even in my memory. So, please try to research. I own a book that might be useful to add to our records [...] hopefully have insight on many things including boarding ships in combat."

- **This replaces** the roadmap's leaving boarding out of milestone 2, to be adjudicated by a game master in milestone 4.
- **The history** is `docs/references/boarding-cases.md`: 86 cases from 1793 to 1815, and where the user's picture is right, half right or wrong. 45 of 72 first rushes were beaten.
- **The plan** is `boarding-while-fighting.md`: a fight on deck that moves from place to place, before any physics of the ships. It waits on the user's six questions, none of which stops its steps B1 to B5.
- **Decided in the writing of it:** realism first. Every estimate is written down before it is measured. Half the small-ship cases are held back as a check, and nothing is moved to make boarding quicker for mission 3.

## 2026-12-30: shrouds stretch, and a bowsprit in them may hold (B3 and B4 of boarding)

Decided by the coordinating session on the user's standing word, realism first; all of it behind `--boarding`.

- **Shrouds give by 8 in the hundred before they part,** from the *Book of Allowances*, Steel and a modern test. The figure was written down before it was measured, and what came of it was kept: bowsprits now survive two knots.
- **A bowsprit in the shrouds is a hold like a grapnel,** if its gear hooks, and that is drawn once a meeting.
- **The hoy and the prize keep their old rules.**

## 2026-12-30: the game on a public page

The user: "I'd like you to build a system for play remotely - likely through github.io as a site - science.github.io/at-your-peril which would load the game locally for anyone who visits it, and loads assets from there or the github repo directly as it needs them? So I just point players there and they can play the game? If so, then a simple build process and landing page will be needed. [...] You have authorization from me to deploy to that github.io domain/url path from this repo if you can get that far. Try to play through the initial experience fully online [...] try to figure out how to develop this into a playable 2 mission demo in public as I think we're close to that stage (with a training set of learning levels in advance)."

Decided in the building of it (`the-public-site.md`):

- **The word covers that address and no other:** no other host, account or repository, and nothing changed in the repository's settings but Pages turned on.
- **It is published by hand,** by one command, and never by a landing.
- **The program is run whole in the browser,** and not a second game made for it. What differs is behind `--players`.
- **Nothing is sent.** There is no server, no key and no counting of visitors. A save and a record of a game are files that the player keeps or gives.
- **What goes out is a list,** and the build fails on anything that is not on it.
- **The page says that the pictures were made with 3D figures and AI tools,** and names nobody as the maker.
## 2026-12-30: how a new player comes in and learns the game (the user)

The user's words, the whole of the charge: "Also as of right now there's no on-boarding and player training process - so a subagent to start designing the entry to the game experience so players can learn what the game is and how to play it. And then start choosing training events of various kinds, or just jumping straight into first-command. Probably that stuff is easiest enough to build that you have a subagent get all the way through design and into an initial mvp before morning. [...] Try to play through the initial experience fully online to make sure we grow a player's orientation to how the game works in a smooth, relatively engaging learning curve. Possibly some of the test levels with orientation tasks can be given as learning assignments, and maybe there needs to be an advisor in those levels with a god's eye knowledge, explaning what the correct "by the book" move is at any point. The advisor can be hidden partially so only when you open it does it tell you what you should have done or what you should do next. So you can grow from "just type in the box what the advisor says" to "now I know how to tack, set a course, open the chart, use the tools, go to quarters, etc" -- there's a lot to learn if someone doesn't know sailing and doesn't know 18th century royal navy tactics and procedures. Try to figure out how to bring someone up to speed. And also, let them skip forward easily from one thing to another, to learn, master and move on, rather than being stuck with slogging through things you already understand. It's only at first-command where the "realism pain" kicks in and you have to know what you are doing more, or the game gets hard or unplayable. All input welcome on any of this (in the morning) but try to figure out how to develop this into a playable 2 mission demo in public as I think we're close to that stage (with a training set of learning levels in advance)."

The design is `learning-the-ropes.md`, with what was decided in it for the user to overrule. The chief of it: the advisor is a book and not an officer, it lies only in the lessons and the trials, and it goes by the state of the world.

## 2026-12-30: what mission 2 is worth, in levels (T295, the user)

Each of the two things that the mission asks for comes to nothing, enough, what was asked, or more than anybody hoped: the men off the beach by the hurt (80, 120) and by everybody (180), and the raids by one tried without loss and the ship shown, one battery, two batteries. Captain d'Auvergne and Sir Edmund Carrow weigh them three to one for the men, and the rest of the service three to one for the raids. So Sir Edmund, who until now went by the raids, goes with d'Auvergne. The result of the mission is his. No level is ever shown. `the-night-joined.md`, "The two esteems".
## 2026-12-30: the fishermen's jetty at Saint-Quay (T290, WP7)

The user's words are in `the-weeks-plan.md`, "The fishing jetty". Decided in the building of it (`the-weeks-plan-as-built.md`, "The jetty"):

- **Saint-Quay only,** and only about high water, for its harbour dries.
- **M. de Kergoat knows of it, or else Renouf the pilot.** It is said once, as a thing known and not as advice.
- **It costs a night and the captain's own money,** five louis or twenty-five. There is no purse to keep: it comes off what the career says that he has.
- **What he was paid bears on whether he sells them.** An officer says beforehand, once, that he may. That he has is never told the captain as a thing that somebody ought to have known, and nothing false is told him.
- **A boat may look first,** and may miss what is there. To be sold is costly and not certain ruin.
- **The figures were not changed after they were measured,** though five louis turn out to buy nothing. It is left so: he is warned that the man may be bought, and is told that he asked twice whether there was more.
- **A party may land over dry sand, if the tide will have floated the boats by the time that it is back.** A seaman would think of it. The officers propose it and the master says it, with the hours. It was a fault in the plan until then.
- **The figures were not changed after they were measured,** though five louis turn out to buy nothing.
## 2026-12-30: the passage from the beach to Jersey

The user: "This can be poignant in how it is relayed in the story of the men loading the comrades into the boat ahead of themselves"; and of a death on the passage, "Yes, one, told plainly". Decided in the building of it:

- **It is told of one man,** by the officer who saw him, and nobody says what is to be thought of it.
- **One of the hurt dies on every night that brought two or more of them,** whatever the captain did, so that nobody can take it for a judgement on him. No opinion of him moves by it.
- **She anchors at Gorey at nine in the morning,** not before daylight: a sunrise off Jersey was wanted, and the landing by day.
- **A picture at the head of a paper that is not made yet is left out,** and no card stands for it. In a scene of paintings the card does stand there, for the scene is nothing without its pictures.

## 2026-12-30: mission 3, the user's six answers

The plan made from them is `mission-3-plan.md`. It is not yet approved, and nothing is built. The user's words, as they were given:

1. **The shape.** "One night but there are strategic decisions and an initial fight. Scene opens falling upon a single equally classed sloop and trying to take her. This might be possible but not easy. As the fight progresses, a large armada comes over the horizon: this french sloop ship was a picket for the fleet. If the picket hasn't been taken, the job is to run and report. But then: where to report to? Where will the information do the most good? Give the player some strategic options as to where to go, and their career gets different boosts depending on which choice they make. The safe choice, the one that cuts close to the letter of their orders, and maybe one that invites innovation (beating up to the main center - say Plymouth? - will take a long time in Pelican - standing in at maybe Jersey or somewhere close, and requisitioning / commandeering a faster, weatherly yacht to take the news in would be the smart play and there might be clues that this is wise (the captain would send a mid and experienced crew in the yacht with a note containing the intel in this case). Input welcome on all this: I'm just trying to figure out how to make "run the enemy" into an actual game."
2. **Hiding among the fleet.** "I don't think the captain will hide and hunt - that seems very unrealistic to the period. If he knows there's an unknown main battle fleet at sea, his job is to tell his command. I think anything else would be a disgraceful court martial?"
3. **The wreck of the *Séduisant*.** "It's an interesting and fun idea, and maybe after standing in at Jersey (or someplace) to send the fast yacht on with news, the captain can stand in to safety or go back out to make contact with the main fleet? Perhaps at this point he can facilitate the wreck? It seems almost impossible for a player to invent this out of whole cloth and any suggestion from officers puts the whole thing on rails, and feels like removing agency/fun from the game? This seems like a good idea if we could make it realistic and fun, but I'm not seeing the path to that - maybe you have ideas?" It was then proposed, and the user chose "Yes, that way": if the captain takes the picket before her fleet is up, the news goes home in one of the two ships and the other is free without any breach of duty, as Pellew did. The French night signals are found among her captain's papers, to be read like any paper. Officers report the signals that they see ("Two guns and a rocket, sir") and never suggest using them. The rockets are in the magazine. A captain who ran with the news never sees it.
4. **A corvette that finds the captain while carrying the news** may be outsailed, tricked, or fought at even odds.
5. **The fast vessel.** "Jersey if not the prize, with the wind changed to make that work (and make it slow and hard to get to Plymouth if my geography is right, when the wind is good for Jersey, which is why even a point more of weather makes a big different to get the news in?)"
6. **The fight and the fleet.** "Sails are reported, but the reports are clear that these are three masted ships of the line, so the stakes become clear: first one ship of the line, then two, then it's a line of battle (7 or whatever history shows). So we push the urgency if the fight continues with more ships of the line coming into view and the risk of not getting away at all becomes real, if the enemy can't be finished. The fight should be close to even, but very possible to win. Possibly the Pelican is carrying the royalist soldiers from Jersey to the mainland as connection to the prior story (not immediately after, but who else can be trusted with the job - so the story starts with "your task is to carry the soldiers to Plymouth - boring milk run but then -- enemy Prize in sight! -- and the winning "smart way" strategy is to close to boarding as quickly as possible because with 50-60 fresh french soldiers who really do not like the french navy now -- taking the ship by boarding is clearly the way to win quickly and in this case with few losses because of the ferocity that the royalist soldiers will fight."
## 2026-12-30: she goes to Jersey between the landing and the week

The user's story is in `the-wounded-first.md`. Decided in the building of it:

- **Nobody blames the captain for the number.** Captain d'Auvergne had been told of a hundred and twenty men who could march, and says that it was so when the letter was written.
- **To lie at Gorey is offered once and asked about once more,** because it passes over the whole week. It costs three steps of regard with each of his officers and with his people, and two with d'Auvergne, with Sir Edmund and of his name as a seaman (ESTIMATES, `LAY` in `service.ts`; raised from one step each by the user the same evening), and nobody is lost by it.
- **The hour at which she weighed is not told.** She is round the corner of Jersey at eight in any wind, for with a poor one she weighed the earlier.
- **A landing that is skipped is taken to have brought a hundred and fifty, thirty of them sound** (ESTIMATE; half way between a captain who does only as he is told and one who loses no time). It was sixty-four of a hundred and twenty.
## 2026-12-30: the launch's carronade, and two swivels in each of two boats (T292)

The user: "yes, you can build the 12 pdr carronade at the bow of the launch and two swivel guns on the launch and the cutter. That can "clear the beach" to make raids safer on retreat." Decided in the building of it (`boat-guns.md`):

- **The carronade costs eight seats and the swivels none.** The men who stay with the boats serve the swivels. Those of the launch serve the carronade when she has it, and then her swivels are silent.
- **With royalists it is they who make the room.** Ten of ours still go, for the powder and the spikes.
- **They take away a share of the soldiers' fire at the beach, and do nothing anywhere else.** The shares are estimates, and were not changed after they were measured.
- **It is the captain's to choose, everywhere.** The first lieutenant says once what it is and what it costs. Left to himself he leaves it in the ship.
- **A boat that fires wakes the coast,** with a swivel as with a carronade.
## 2026-12-30: the hurt go first on the pilot's beach

The user's rules are in `the-wounded-first.md`: a hundred and eighty men, a hundred and twenty of them hurt or sick, and no sound man goes before them. Decided in the building of it:

- **The ship does not know it till the first load is alongside.** Until then every officer reckons with the hundred and twenty sound men of whom Captain d'Auvergne spoke, and the counts say so. The boats at the beach find it as it is.
- **The doctor and the three sisters take up no seat and no time,** and are in no count. They come off with M. de Kergoat in the first boat that brings anybody.
- (Since T307, 2026-12-31, none of this happens before the captain has given him leave.) **M. de Kergoat goes back in the next boat in,** and is told of as aboard again when the last load is up. From outside the sands there may be no other boat, and he says that he will go if there is.
- **The captain cannot persuade him.** (Ordered while he asks for leave, it may now cost all of them: T307, 2026-12-31.) The sound men ordered first is answered by whoever is there: M. de Kergoat himself, or the first lieutenant when he is ashore.
- **The last load may stay in the launch** (`src/orders/launch-full.ts`): when she comes up with the ship outside the bar, with sound men in her, and there is nobody more that she could fetch. The first lieutenant drops her astern with them in her and says so then, and not before. They are counted as brought off.
  With any of the hurt in her she is emptied, for they are not to lie a night in an open boat. Any other order for her has them up the side first.

## 2026-12-30: the raiding week goes by hours, on a plan laid off on the chart (T290)

The user's direction is in `the-weeks-plan.md`. Decided in the building of it:

- **All new weeks go by hours,** the career's and `npm start the-week`. Weeks that were begun before go on as they were.
- **Tired men may be landed, and the same battery tried again, and both go badly** (the user, the same day, in place of a bar on the first): "the consequences are dire", "warned as reckless and yields severe casualities and failure". A battery whose guns were destroyed is still not worth a second landing.
- **The men sleep.** Nobody is sent ashore or away in the boats within twelve hours of coming back. Without this a captain could make twelve raids in a week. How many he can make was not aimed at: with it, one who spares nobody makes about four, and carries two.
- **A landing by daylight is allowed, and is a disaster.** He is told so when he lays it off, and once more before the boats go.
- **The hours that he allows for a landing are for his plan.** Ashore it takes the time that the ground and the work take.
- **The officers' plans may be looked at on the chart before one is settled,** and carrying one out settles it. They come in the forenoon only, for the council is a breakfast by daylight in the words and in the paintings.

## 2026-12-30: the sloop has three boats, and one rule says what a boat holds

The user: "I think we should limit this ship to 3 boats. Launch, cutter, jolly boat." And, before it: "How can we send 70 men on a raid with two boats, if we could only pull off 20 royalists in one".

- **The *Pelican*'s second cutter is gone** (T289, `all-her-boats.md`). Her cutter is "the cutter". The frigates keep both of theirs. An order in an old log that names a second cutter is answered: we carry none.
- **What a boat holds is one rule** (`src/ship/boat-holds.ts`), from May's figures, which are totals and are taken to count the crew: the launch 30, the cutter 23, the jolly boat 14. The pool and the raid go over to it in later landings.
- **All three may be towed astern at once,** each on her own painter in a place of her own. No officer says that it is the good way into the channel, and neither help nor the guide does (the lead, from the user's words: "more competence about the ship yields an easier mission").
- **The launch brings off soldiers in the pool, and the first lieutenant offers her once,** as the cutter casts off with the four. The user: "as soon as the cutter casts off with to land, he can suggest that he could put the launch in the water to move soliders faster. It takes a while to put in the water especially if it wasn't readied in advance".
  He does not name her in his own orders before that. By the rule the boats bring off nineteen, thirteen and nine; it was sixteen and six.
- **From outside the sands no more come down than before,** twenty-two, what the cutter and the jolly boat hold. Whether three boats should bring down more is a question for the user.
- **Fifty-seven land in one trip, more of them royalists and fewer of them seamen, and as hard as the raids were** (the user). Decided here: ten of ours and forty-seven royalists; the lent marines stay in the ship when there are royalists enough; a royalist is worth 1.3 seamen in the assault, as a marine is, and that is the whole of the scaling at Erquy. No second trip is planned, and the first lieutenant says why.

## 2026-12-30: the captain had been at Erquy, and commands that raid from the deck

The user: "for the mission the captain leads himself, we need to indicate that he is going to lead. I think the story should be that he has been there himself before, both onto the landing and up to the fort."

- **He went as a volunteer in the *Diamond* in March 1796** (the user, by interview), with the people whom Sir Sidney Smith landed there. The commission's page said that he had been ashore on half pay since 1794; it now has the one month's exception. D'Auvergne's orders for the raid say that he knows the ground, and the first lieutenant says so when the raid is chosen.
- **He settles the plan and stays on deck,** and an officer leads the party. It was so already, and was told to the user when asked.

## 2026-12-30: a boat with only her crew in her goes in at the plain word

The user, playing: "I seem to be fighting Ashby to send the cutter manned to shore without the passengers. He won't allow it, and that's not what you and I agreed to for the rules, I think?" It was not. The rule (T287) is that the four wait for the light; a boat with her crew alone may go when the captain likes.

- **"Send the cutter to shore", with none of the four in her, sends her with her crew alone** till their friends are known to be there, and the first lieutenant says that the four stay aboard. When the friends are known to be there, it lands the four, as before.
- **With the four in her, or told in so many words to land them,** the count refuses as before, however often it is ordered.
- **"Remove the passengers from the cutter" is understood.** It was offered back as "land the party?", and the captain's next order was taken for a yes.

## 2026-12-30: the answers in a scene stand in a box that does not move

The user, having chosen an answer by a click meant to hurry the talk: "the dialog response area should be a fixed region and the text / dialog above it should unroll upwards, into a scrollbox type system ... it just needs to be fixed for that interaction, so it doesn't jump up/down while clicking."

- **The box is measured before a word is told,** with everything that will be offered in it, and keeps that size and place till the captain has answered. It may be another size at the next thing said.
- **What is told unrolls upwards above it,** and what was said before stays, dimmer, to be read by going up. The button "What was said before" is gone.
- **Decided here:** an answer takes no press of the mouse in the first third of a second after it comes up, as that press was meant for something else. The keys are taken at once. The inn and the letter have this too, and the inn's answers stand at the foot.

## 2026-12-31: a mark is found by holding the glass on it, and then measured by asking

The user: "Before they are labeled, the "auto-identify" system (hold in glass for a couple seconds) should be in effect. Once they are labeled, then the "alt-m to measure bearing" system should go into effect."

- **Two steps.** A mark not yet found is found by two seconds' hold, and gets its name; nothing is measured and nobody speaks (`findLandmark`, `Sights.found`). Only then is Alt+M offered on it. This takes the place of "a mark has no name till it is measured", below, by which Alt+M had done both and the hunt was lost.
- **Her head is turned out as she is weighed, and not while she lies in the pool** (the user, playing: "He should suggest the sweeps when the anchor is weighed"). The early offer is gone (`turn-her-out`). It had also stopped the question at weighing from being asked at all. That is now asked whenever her head is not toward the way out, and not only when she lies head to wind.
- **The key is Alt+B,** and no longer Alt+M (the user: "physically it's hard to press alt-m with one hand while moving the mouse"). In a lesson or a trial Alt+B is the book's, and there are no such marks there.
- **Decided here:** before it is found the glass gives no sign that a mark is under it. A bearing asked for by name still finds the mark.

## 2026-12-30: a bearing by the glass is asked for

The user: "instead of auto-measuring a bearing with the telescope ... there will be a popup that says 'press alt-m to measure a bearing' ... The auto-measure causes the master to talk a lot which pollutes the dialog box."

- **A mark in the middle of the glass is offered,** by words under it, and measured by Alt+M and no other way. It is offered after four tenths of a second, so that a glass swept along the shore offers nothing.
- **What follows is as it was:** the bearing on the mark, the line on the chart, and the master only when two cross.
- **A mark has no name till it is measured,** as before.
- **Decided here:** a ship held in the glass is studied of itself still. That tells nothing in the words, and shows on her label.

## 2026-12-30: why the pilot will have her in the pool

The user: "Renouf says if we stop short of the pool we'll be grounded, which is wrong ... The pool let's us turn the boat at anchor more easily, and I think that's the key."

- **He gives the true reason: there is room in the pool, and hardly less water in the channel.** Measured from half past four at anchor: she takes the ground at 19:30 on the bar, between 19:20 and 19:40 in the channel, and at 19:55 in the pool. In the channel she swings some forty metres to leeward, and its floor is forty-five metres wide on each hand.
- **He still asks once,** and lets go at the captain's word.

## 2026-12-30 (what d'Auvergne can know of the soldiers)

- **He does not say when they would be taken, or that they would be shot** (the user, playing: "he can't know when they will be captured or shot, and shouldn't say it that way"). The Republicans have been hunting them along that shore; if the ship is not there he supposes that many would be caught or give themselves up, and hopes at best that they scatter, which loses the King the company all the same. The clerk who copied the general's order is gone, and no officer says any more that the wood is to be beaten at daybreak.
- **What happens is as it was:** missed, the wood is beaten on the morning of the 29th, and he hears of it afterwards.
- **Why there is one night:** it was settled with them three weeks ago, and he has no means of settling it again.
## 2026-12-30: our boats are objects in the world, and are pulled by their oars (T288)

The user, playing the pilot's channel: "we need to develop the system for seeing the jolly boat as an object in the world. The cutter and jolly boat should be rendered as full fledged 3d objects just like ships and we should see them interact with the world (wind, sea, shore). They should have oars/sweeps that can pull them into the wind or turn them quickly, when needed too."

- **The jolly boat is a vessel at all her work in the pilot's channel,** and never a point on the water.
- **Each side's oars push or back,** and her speed and her turning come of it. No table of speeds against the wind is kept.
- **Decided here, all of them ESTIMATES** (`src/orders/oars.ts`): a long pull is three knots for eight oars and two and a half for four, by `ships-boats.md`. For more than that takes, an oar gives fifty watts of useful work, and eighty newtons at most. Backing gives six tenths of that. No period source with a measured figure was found.
- **What followed was not fitted to anything.** Played as told (`scripts/channel-as-told.ts`, seeds 1 to 3) the ship in the pool brought off 48, 64 and 64 men before, and 64 each time after, because the cutter is a couple of minutes quicker on each trip. From outside the bar it was 22 each time, and is.

## 2026-12-31: a new career whenever he likes, and the first command's day again when the sloop was lost

Decided by the coordinating session, in the spirit of the user's ruling of 2026-12-30 ("All career ending issues should allow retrying the level"), after a stranger's plays of the first command (`docs/review/mission-1-newcomer.md`, question 1).

- **The players' edition offers a new career as soon as there is one.** The old one is put by whole, under its captain's name and the date, and can be taken up again from the same place. Nothing is ever deleted by it.
- **The sloop lost and he acquitted:** the career's next page offers the day again beside going on, at the terminal too. The career is then as it stood before the day, but that the attempt is counted, as for a career that ended. Once he goes on, the offer is gone.
- **Not offered** for a day that stands: driven off, or the prize-hunter's stain. A day in which nothing was struck or taken was offered again already.

## 2026-12-30: fired into on the beach is a shame, and the ship lost there ends the career

The user: "Yes - afloat in the pool at daybreak should warn the coast - the gun and soldiers represent coastal awareness. Getting shelled by a shore battery is a great shame, and if the ship is lost the career is over. Otherwise it's a loss of reputation everywhere (crew, officers, Jersey, Admirality who knows about it) -- that is if the ship is sailed away rather than sunk."

- **Inside the bar when day breaks, on the sand or afloat, the coast is warned.**
- **Fired into, and got away,** he is thought the less of by his people, his officers, d'Auvergne and Sir Edmund. It is the exception to the rule that ground touched costs him nobody's opinion.
- **The ship lost ends the career, wherever she is lost in mission 2:** in the pilot's channel in the morning, or with her bottom stove in on a rock at the landing, in a raid, or at the pickup ("those would be career ending too"). One only stuck fast on the sand is not lost, and that night is played again.
- **Every career that ends offers the level again** ("the consequence of career end can just be 'end career or retry level' so it's not a big deal"). It is the same page for all of them (`career-flow.ts`, `ended`).
- **The first command's sloop, taken after a fight, does not end the career.** The user calls that lenient, and has not asked for it to be changed.
- **Decided here:** the shame is for the gun having opened on her, hit or not. A ship fired into by night and out before day has warned nobody: that is the ruling of 2026-12-29, which this one speaks of daybreak and leaves standing. The weights are those of the gold lost, and one step with the crew and officers. He is dismissed by a court martial, to which he cannot say what she was doing there. He may go back to the night of the 28th or pass over it, as the ended career of the first command may be gone back to.

## 2026-12-30: the coast is warned by a ship on the sand at daybreak, and nobody brought off is no failure

The user, both by interview:

- **On the sand of the pilot's channel when the day breaks, and got away: the coast is warned** ("Yes, the coast is warned"), for a sloop seen on the sand at dawn is news along the whole of it. The raids of the week are two fifths less likely to succeed and cost twice the men. It changes the decision of 2026-12-29 for that case alone: the field gun by itself still sets no alarm.
- **The four landed and no soldiers brought off** does not end the mission. The career goes on to the week, and d'Auvergne is cold to the captain.
- **Decided here:** day is when the watch says that it breaks. A ship just touching the sand is not given up for lost at seven, as she was, for then no such night could end well: she has till the water leaves the bar, if she lacks no more than half a metre. (Afloat at daybreak she warned nobody. The user has since decided that she does: the entry above.)
## 2026-12-30: a lost night skipped by itself, a look is a showing, and the second raid at Erquy

By interview:

- **A captain who has lost the night of the 28th and skips passes over that night alone** (the user). It counts as an ordinary good one, and he still plays the week and the pickup. The offer says so. *Decided here:* an ordinary good night is sixty-four soldiers brought off, the middle one of three evenings played as the officers advise; the older landing, for a career that has it, is skipped in the same way; and to skip a lost pickup still passes the whole mission as par, and now says so.
- **To look into a harbour by day counts as showing the ship** (the user: "the people ashore see her either way"). Every look in the week is by day; one by night would not count.
- **The second of two raids is harder at Erquy too, when he plays it himself** (the user). *Decided here:* by causes and no factor, half of what was made ready on a warned coast: half as many men again, and awake. It comes to a quarter less likely by the cove (a tenth with fifty royalists) and a fifth to a quarter more killed and wounded, where a raid left to chance is a fifth less likely and costs half as many again. It was measured and left as it fell out.
## 2026-12-30: the boats before the light, and the rest of the morning's interview

- **The four do not leave the ship's side till their friends are known to be on the beach,** and the count says so himself. He is no officer of the captain's, so the rule that an officer's caution gives way to the order given again (2026-12-29) does not hold for him.
- **A boat may go in with her crew alone as early as the captain likes,** and meets the friends when they come down: the soldiers are loaded without waiting for the light to be seen from the ship. Nobody tells the captain of it.
- **A boat with the four that finds the water going turns back with them.**
- **At the council the pilot marks the four landmarks with crosses, and no line and no ring** (decided here, from the rule of 2026-12-29 that the entry and the pool are the captain's to find). He used to draw the channel and ring the pool, in his words and on the card `council-chart`.
- **The mill by night is left as it is** ("Leave it").
- **The rest of mission 2's paintings, about forty, may be painted** by the same rules without asking again ("Yes, paint them all"), and are all shown on one page.
- **The first lieutenant proposes to turn her broadside to the field gun, once, after its first shots** ("He suggests it"). Decided here, from the measure in `the-pilots-channel.md`, "Her broadside turned to it": he proposes it when her head is held some other way by the sweeps, and the sweeps are laid in as soon as she is round, for they are manned by the after guns' crews. Just afloat and free to swing, she comes broadside to the gun by herself in under ten minutes, and turning her gained nothing: there he says nothing for a quarter of an hour. Nor does he aground, nor in the ten minutes before it is time to weigh.

## 2026-12-30: the first paintings judged

The user, having seen the first thirty-five (T286 has every word of it):

- **D'Auvergne is the older, tired one and the abbé the younger, raw one.** The paint's finish is right, and the others may be painted.
- **Warm light is preferred** wherever the scene allows it.
- **People are painted in the middle of life:** at a table they talk and look at each other, and men do not all stand with their arms behind them. **Hands may be tried again,** which ends the rule of 2026-12-24 against them; one that comes out badly is hidden as before.
- **The spectacles on the forehead are Renouf's,** and the abbé wears none (the second half decided here).
- **The carronades' small wheels stay as modelled:** they carry the inner end of the slide as it is trained, and do not run back with the gun.
- **Decided here, for truth to the time and place:** one union flag of before 1801 over the castle and not Jersey's saltire, which is uncertain for 1796; cormorants in line over the water and not pelicans, which do not live there.

## 2026-12-29: ten dollars more for the night's pictures, and a first set painted for review

The user: "I want to re-run the rendering tonight of the characters we agreed to change. And then build some painted images for reference/review", and "budgets for costs can increase upward by $10 for the night's work". So `LIMIT` in `paint.ts` is $30 in all. The paintings are for judging and do not go into the game yet (T283).

## 2026-12-29: after dark the landmarks are lined up by eye, and no bearing is had of any

- The user: "There should be no bearing possible after dark for this or other landmarks. This visibility just means that the player can keep the rock and the mill lined up on the way out as a method for staying in the channel - it's tricky but it works and the fact that it's faint and mostly invisible with periodic illumination should add to the challenge."
- **The compass strip at the top of the page stays, by night too** (the user, asked whether its degrees should go in the dark, since a glass centred on the rock reads one): it "reflects the captain's basic/general seamanship expertise. I think it should always be visible. We are just forcing the captain to figure things out on his own, or use the jolly boat to guide him out."
- A lantern is a light and no landmark: the jolly boat's, and one that the captain has had put on the rock, are still steered by (decided here).

## 2026-12-29: the pilot stays aboard, and a light on the rock is the captain's own idea

- **The pilot goes in no boat** (the user). A master's mate has the lantern at the bar.
- **The friends no longer leave a light on the white rock of themselves.** The captain may think to ask for one, and nobody tells him that he can (the user: "has to be invented by the captain"). It is left out of the player guide on purpose.
- **One light is steered by its bearing, and leaves some yards in doubt** (decided here): that is what the second light is worth.
- **The question of lying to for the boats waits till nobody could doubt that she is clear** (the user: "too precisely ... god view"): two cables past the last of the shoal water, and not to a captain who has stopped her.

## 2026-12-29: an officer's caution gives way to the order given again

- **What the master puts off for safety is done at once when the captain orders it again, or says "now"** (the user, whose sail was put off twice after one yes: "railroading the level too much in terms of what a captain can order and what mistakes he can make"). He may ask once. His yes is not held against him. From where the user's ship lay the sail was safe: she was on the line, and would have been over the bar in thirteen minutes. Built for the sail that waits for the pilot's line (`sailNow`, `to-the-line.ts`); it is the rule for every such wait.
- **The boats can be told of the meeting outside while they are away** (the user: "Signal the cutter and jolly boat to meet us in open water ... we'll show two lanterns at the stern"). In the dark two lanterns over the stern, hooded to seaward, are the word for it and what they find her by; the first lieutenant had settled that with their officers. By daylight they are told alongside. No other ship is about to see them, and the lights change nothing else (decided here).

## 2026-12-29: the entry and the pool are the captain's to find

- **Nobody names either of them when she comes to it** (the user: "It's too easy if he just names the entrance arrival (or the master does)"; and of the pool, "this again is too easy"). The pilot says once that she is near, as near as an eye can judge it, and how the place is known: 84 degrees from the spire to the tree at the entry, 64 from the spire to the mill in the pool, and at both the white rock and the mill in one.
- **What is left of the officers' help there is for safety** (decided here): the pilot's word when the marks open, when the anchor is ordered down short of the pool, when she has run through the middle with the beach close ahead, or has lost her way with no anchor down. In the dark there is no angle to be read, and they go by the log as before.
## 2026-12-29: the white rock is glimpsed by night, and nobody says so

The user: "I think it would be interesting and game enhancing if the white rock is periodically showing faintly in the dark, and mostly invisible as it is now." So it shows by starlight when the cloud breaks, through the glass, and its bearing can be taken while it does. It is for the captain to find by looking: no officer and no help topic speaks of it (decided here, with the coordinating session). It is one mark and not two, so the rule that the marks are not steered by at night stands.
## 2026-12-29: shut in over low water, she is fired into by a field gun

- **The price of being shut in is the ship, and not the week.** The user, of the week-long alert along the coast that it used to give: "we literally show ourselves in one part of the coast and then attack another part during the week as way to gain advantage". To "the French bring one field gun down to the beach and fire on her, with no week-long alert along the coast": "Yes - she is hulled and maybe sunk unless she can get off the bottom and out to sea / out of range." And why it is a danger: "even a moderate, single field artillery piece could outrange our carronades and 6 pounders and put us permanently in the mud if we're caught here". It takes the place of the horseman at first light, the doubled guards and "played again if she cannot be got off".
- **The night is played and no longer told** (decided here): the first lieutenant's morning work is done in the game, for the captain has a ship to get out under fire.
- **The hours are the road's** (decided here): found about low water, a gun from Erquy four and a half miles by the lanes, and so its first shot between about two and a quarter to four. The reasons and the figures are in `the-pilots-channel.md`, "The field gun". They were not altered for what became of her.
- **Lost if she fills, or if the bar shuts on her again in the morning** (decided here): it is an attempt, and the night is played again. Got out, her killed and wounded are the week's losses from its first morning.
- **`--alarmed` stays,** for the week, Erquy's raid and the pickup played by themselves. Nothing in the career sets it.

## 2026-12-29: written orders give the facts, and not the reasons

The user, of d'Auvergne's order for the pilot's channel: "explains way too much in advance"; "the basic facts go in the orders - implications are maybe sketched but the task is left to the captain". So an order says what is to be done, where, when and by what signal. The reasons come from the officers, the pilot and the people met, during the mission. The signals stay exact in the order, because it is the only paper that he has them on.

## 2026-12-29 (T278 as built: Erquy warned, and the rounds at the cove)

- **The losses on a warned coast are twice by what the party does, and not by a factor** (decided here, to the user's figure): it falls back at once from a guard it knew to be doubled, and turns back if it is seen on the climb with too many waiting. The soldiers lie under arms in the village, and no longer at the near end of it. The strand by day is still a bad choice, but the party is not lost there. This takes the place of "chosen once and not tuned".
- **The pickup's harder nights are made of one thing, a round of militia on the beach** (decided here, for "a little harder"): it may keep the light back, keep the boat off, or fire on her. Nobody is hit and nobody is taken. A shot on one night does not make the next worse.
- **He has always been told of the rounds before he meets them:** the last morning's report has them whenever they are kept, and never otherwise.

## 2026-12-29 (the interview on mission 2; T277 to T281 have the user's words)

- **The mission wins two esteems, by different things.** Captain d'Auvergne's comes three quarters from the soldiers brought off and one quarter from the raids; the Admiralty's and Sir Edmund's, three quarters from the raids and one quarter from the soldiers. Men lost in the raids cost nothing with d'Auvergne. It takes the place of "a hundred men count as much as two batteries".
- **The ferrying ends for want of water,** with mud to a man's waist between the shore and the boats, and the soldiers not fetched by midnight disperse and hide, for the French walk the sands at low water. It takes the place of nine o'clock.
- **A hundred men stay just within the reach of a very good captain,** as measured, and no officer hints at the last load met outside.
- **The week is for raiding.** The plan of a raid, the ship shown elsewhere, and a second raid is one officer's in council. A second raid without the showing is half as hard as one on a warned coast. No gale takes a day of it. A warned coast costs twice the men and not four times.
- **The pickup is a little harder on a coast that has been alarmed.** The batteries do not fire on the boats, for the party is landed well away from them.
- **The pilot tells the bar in words. What is asked for is drawn;** that it costs the officers' regard is for later.
- **The dockyard's extra boat is cut. The pilot's bay lies on an empty stretch, miles from Erquy.** The last page stays, and so does the loss of the pilot when she puts to sea without him.
- **The faces:** neither d'Auvergne; the abbé's face for Renouf, and a new abbé; the master stouter and redder.

## 2026-12-29 (T277, the hour the water fails)

- **The hour is computed from the tide and each boat's draught, and is no longer chosen:** about half past seven at the beach of the pilot's channel.
- **From outside the sands the soldiers come back in the boats that land the four** (decided here): there is water for one trip and no second, and d'Auvergne's order promises as many as two boats hold. In the pool the first trip is left as it was.
- **It costs the pool a load or so, and nothing was tuned to win it back.** The best evening played by script is 88, where the user has asked for a hundred within a very good captain's reach: for the user.

## 2026-12-29 ("next", with the night's one task before him)

- **"Next" does not run on while the night's one task waits for the captain's yes or no** (decided here, from the rehearsal of mission 2, `docs/review/mission-2-rehearsal.md`; for the user to judge when he plays): their light to be answered, the four to be sent in or fetched, the soldiers to be brought off. The first lieutenant asks again each time, and the clock stands.
- **A plain "no" ends it** (the user: to be stopped again and again after a "no" is "quite annoying"): neither "next" nor his reminders put that step again until the thing itself is another. This holds for every step of a level's orders, and not only for the night's task. One trip more and no other for the soldiers counts as another.

## 2026-12-29 (a warned coast, when the raid on Erquy is played)

- **By causes, and no factor on the dice** (for the user's rule of 2026-12-28, "Maybe each raid is 40% less likely to succeed and has double the dead and wounded?", which a raid left to chance follows by the figures themselves). On a coast that was warned, the raid that the captain plays finds the guard doubled and awake, a picket on the strand, and the village's soldiers under arms at the near end of it (`src/orders/raid-warned.ts`). He can see the picket, and the first lieutenant tells him the rest before the party goes.
- **The picket is on the strand and not at the cove** (decided here): the strand is where the village would look for boats, and so there is still a choice to be made. The first lieutenant proposes the cove.
- **The figures were chosen once and not tuned** (decided here). At the cove, by day, to spike the guns, the battery is carried 46 times in a hundred for 78 on a quiet coast, which is two fifths less, and the killed and wounded are four times as many and not twice. With fifty royalists it is 77 for 94, and two and a half times. By the strand it is nearly hopeless. The whole table is in `batteries.md`.

## 2026-12-29 (what is heard over an open question)

- **One rule in place of a list of exceptions** (from a newcomer's night in the pilot's channel, `docs/review/mission-2-night-of-the-28th.md`: a question left open kept every other officer silent for hours). A danger that is due is always heard, and so are the matters of the night's work that will not wait (`presses` in `findings.ts`). What asks nothing is said over the open question, which stands. What asks something takes its place, and the question put aside is asked again afterwards if it still holds.
- **A danger does not displace a danger, nor one matter of the night's work another** (decided here): two would take turns for ever. A test holds that no two kinds give way to each other.
- **Asked again later each time** (decided here): at once the first time it was put aside, then after five minutes, ten, twenty, up to an hour; at quarters once only, unless it is a danger (`quarters.md`: an officer says a thing once in a fight). It keeps T115's lesson, an offer once asked 899 times in twenty minutes: only what may be raised now displaces anything.
- **What stops the clock is as it was**, for each kind.
- **A late yes is an answer** (decided here): within five minutes of the question being dropped, if the matter stands and what he would do is the same. If that has changed he asks again, so that nobody agrees to what was never put to him.

## 2026-12-28 (T263: the pilot's channel has one night)

- **The landing night is the 28th of November and no other. Missed, the hundred and twenty royalists are destroyed and the mission has failed** (the user: "be at this location at this night and this time"; "later nights means destruction of the 120 man military unit and failure of the mission"). It takes the place of the three nights of 2026-12-26 for the pilot's channel; the older cove, which is set aside, keeps them.
- **The reason is known before he sails** (decided here, from the user's: "the military unit certainly can't just wait around nearby and hope not to be discovered"): their wood is to be beaten at daybreak on the 29th. Being discovered as she pulls away was ruled out by the user, for the four must be fetched from the same cove.
- **The 28th, of the three there were** (decided here): it has the most water while the marks can be seen, 65 minutes.
- **The weather is always fit for a boat** (the user: "needs to be acceptable to reach shore").
- **A failure is an attempt** (decided here): the night may be played again, or skipped, as with any mission tried honestly.
- **The four landed and no soldiers brought off is no failure** (decided here): the week goes on without them, with our own people taking all the losses.

## 2026-12-28 (the boats met outside the pilot's bar)

- **The last load may be fetched while the ship goes out, and it brings off more** (the user: "That seems like a good way to exceed expectations"). No officer proposes it; told of it, they do it and say what it risks.
- **The jolly boat fetches or lights the bar, and not both at once** (decided here, from the user's design of the light): the captain chooses, and is told what he gives up.
- **Nobody asks to heave to for a boat inside the sands** (decided here): there is no room for it.
- **A boat is not sent in when the bar would be dry before she was out again** (decided here, for the boats had been crossing dry sand): from outside, the last goes at about twenty past seven. It lowers what every way brings off.

## 2026-12-28 (one boatload from outside the sands)

- **A ship that never comes into the pool gets one load of the royalists, twenty-two men, however early the boats go in** (the user: "get back one only one boatload of royalist soliders (maybe 20?)"). Counted by the hour alone, an early start brought off forty-four, nearly as good for the raids as the pool. Why it is so (decided here, from the user's "as soon as the ship makes it into the pool"): their officer brings down to the open sand as many as two boats hold, and keeps the rest in the wood until he sees a ship in the pool. The orders say so, and so does the first lieutenant.
- **Measured over 1,500 weeks each** (`scripts/royalist-weeks.ts --came 0,22,44,60,94`, an ordinary coast, the captain taking the first plan put to him): with 22 aboard, 2.7 of ours killed and 11 wounded in the week, two or more batteries destroyed in 36% of weeks; with 44, 0.9 and 4, and 51%; with 60, 0.8 and 3, and 56%. So forty-four made the safe way as good as the pool, and twenty-two does not.
- **Once she has lain in the pool they all come down, and stay down till nine,** so that boats sent back in from outside the bar still find them.
## 2026-12-28 (the captain who lies outside the pilot's sands)

- **His word is taken, and what he gives up is said once** (the user: "it's possible for the captain to anchor further out, send the cutter and jolly boat in ... So playing it safe isn't terrible"). No officer asks him to go in after that; he goes in by "make for the entry".
- **Anchored there without a word of why, he is asked once** (decided here), since the same order serves a captain who only waits for the water.
- **"Anchor off the entry" is taken to mean where she floats** (decided here): the master may choose the berth, and asks only when the captain has said "here".
- **Once she has lain in the pool they all come down, and stay down till nine,** so that boats sent back in from outside the bar still find them.

## 2026-12-28 (T262: plain first advice)

- **Asked what to do, the officers offer the plain way, and never the clever one** (the user: "offer something basic like "we could close with the warships and sink or capture them" -- the advanced tactics of capturing merchants first won't be suggested"). In the first command and in thick weather the first lieutenant says that and where the nearest of them bears. That there is a better way is not said in the game; the player guide says only that it is not the only one.
- **The captain is told once that he may ask, as a level opens, in one line** (the user). It is a note of the control's in brackets, and no part of the scene. A career is told once in its life (`Career.taught`, `"ask"`); a level played by itself is a game of its own, and tells it again (decided here). It is not shown where the officers have nothing to answer: `demo`, `sail-drill`, and working up's board before a trial is chosen.
- **"I'd welcome your advice" goes to the master, who knows the ship, and from him to the first lieutenant when he has nothing to say** (decided here), so that both ways of asking always get an answer where there is one.
- **The master's word about the weatherly lugger stays** (decided here): it is what "what would you advise?" gets once both escorts are made out (T171). It says which warship to fight first, and nothing of the merchants.

## 2026-12-28 (T261: raking fire told once)

- **Raking fire is put to the captain once, as his choice, and then not again** (the user: "pausing everytime we are about to get raked after the captain answers "no" to one of these questions is quite annoying and disruptive and makes me just turn off autopause (aggressive autopause can keep it)"). The words are close to the user's own. A captain with carronades must close, and closing is to be raked sometimes.
- **When he may ask again** (decided here): of another ship, once for her too; in a new fight, which is a new beat to quarters; and of the same ship if he was told to turn away, since the captain has shown that he wants it, then in fewer words. Not because she now rakes the other end, nor because time has passed.
- **Amended the same day: told yes while he is closing her, keeping station or in chase, he turns her once and does not ask again** (decided here, from the user's own words, "If you intend to close with her, we'll just have to take it"; confirmed by the user the same day: "that's correct behavior - move parallel and then go back to closing"). The turn lasts till she is parallel, and not only the minute. The order to close is the captain's, and brings her back under the fire; asked each time, a captain who said yes was turned to and fro thirty times in an hour.
- **Two ships raking us in turn get one answer** (decided here): turned from the one already, and the turn from the other giving us back to her, the master says it is the one or the other, and asks about neither again in that fight.
- **After a no he still says it** (decided here): "The Vigilante is raking us across the stern, sir!", not oftener than every 5, 10 and then 15 minutes. It asks nothing and stops no clock under normal auto-pause at any speed; aggressive stops for it up to x5.
- **No other officer goes on where the master has left off** (decided here): the first lieutenant's offer of an officer to the raked guns (`--nerve`) and his word that the escort comes down on us no longer stop the clock.
## 2026-12-28 (T260: mission 2's week by three choices)

- **Three choices, each of two days' work** (the user, by interview), on the first, third and fifth mornings. What is ordered is done on the first of its two days that allows it, and nobody spends a choice on getting to a place. If neither day allows it, the choice is spent and the captain is told why (`the-week.md`, "Three choices").
- **A week already begun in a save keeps its choice each morning** until it ends.
- **A vessel found by looking is asked about in one question** (decided here): how she is to be cut out, or "Let her be". Two questions, one after the other, would have asked the same thing twice.
- **The raids were measured before and after, and nothing was tuned.**
## 2026-12-28 (the interview: mission 2 narrowed, and what the pilot may know)

- **Mission 2 is narrowed and finished before anything else** (the user): `mission-2-finished.md` has its shape, what is left out, and the order of the work.
- **The pilot knows what we know** (the user: "All he should know is what we know: keep the rock and mill lined up from the entry point to the angles marking the pool. Why would he know more than that?"). When the marks separate he complains, and names the course that brings them back. He had been using the true stream, her true track, and in the dark her true place.
- **The landing night is the channel, with a safe way on the same map** (the user): anchored further out, the boats bring off one boatload, about twenty.
- **Three choices in the week** (the user), and no lugger, cliff path, watched cove or cutter game in the mission.
- **No pictures are painted till the user has played the scenes** (the user).
- **The inn is in the afternoon** (the user): the words change and the paintings stay.
- **Raking fire is told, and not asked about again and again** (the user): "The [name] looks to be on course to rake us. If you intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say so." After a no, normal auto-pause does not stop for it again; aggressive may.
- **Asked for advice at the start, the officers offer something plain** (the user: "we could close with the warships and sink or capture them"), and not the better way of taking the merchants first. A player is told as he begins that he can ask "what do I do now?".
- **In the quiet hours of a passage an officer says that "next" would serve** (the user), and nothing is added to fill them.
- **Orders kept for later are wanted, on the roadmap and not now** (the user).
## 2026-12-28 (the pickup in the pilot's bay, `the-pilots-channel.md`, "The pickup in the same bay")

- **The four are fetched by the cutter alone, the ship outside the sands** (the user: "Then we return, and we simply pick up the four with the cutter"). By its own name, `pickup-bay`; the career keeps the older pickup until the user has played the channel.
- **The hours are the tide's, and not eight o'clock** (decided here): the friends show their light when there is a metre of water for a boat on the bar, at half past seven, half past eight, half past nine and eleven on the four nights. The boat uses the channel, for on the 7th the sands never have water enough.
- **A boat that could not be out over the bar again is not sent in** (decided here), though the captain orders it: he may come back tomorrow, except on the last night.

## 2026-12-28 (T256: what the royalists are worth)

- **A raid costs about five killed and fifteen wounded, whoever is in it, and the royalists pay for it** (the user): nine in ten of those hit are theirs while there are twenty of them in the party, half with fewer, and none when they are gone. This takes the place of losses that fell as their number rose.
- **Fifty do all for a raid that can be done** (the user). So fifty land at the most, with twenty of ours: the seventy that the boats hold (decided here). More than fifty are worth having for the next raid and for esteem.
- **A warned coast is harder, not shut** (the user): a raid is two fifths less likely to succeed, with twice the killed and wounded. The officers still propose raids there.
- **Esteem goes by those brought off the beach** (the user), and not by those who came home from the raids: a hundred, with the four landed and fetched, counts greatly with Captain d'Auvergne, and with those at the Admiralty who hear of it privately. Nothing is written.
- **No party lands when fewer than thirty of ours would be left to work the ship** (decided here, ESTIMATE).
- **The career's week keeps the old, light losses until the landing night is joined to it** (decided here, from the user's "join after I replay").

## 2026-12-28 (royalist soldiers in the week, `the-royalists.md`)

- **The number brought off the beach is the measure of that night** (the user): the more there are, the likelier the week's raids, and the fewer of our own people hurt. It is felt in the week and never shown as a score.
- **More men cost something too** (decided here, ESTIMATES): past seventy the boats go twice, a large party is more easily heard, and there are more of them to be hit. So the gain from each twenty is smaller than the men alone would give.
- **Nothing of them is in the log or in Sir Edmund's letter** (the user). Captain d'Auvergne speaks of the number once, in private, and his regard moves by it: up for sixty who came home, down for fewer than thirty (decided here, ESTIMATE).
## 2026-12-28 (staged is done; fewer suites and shorter checks)

- **No agent waits for its landing to be tested** (the user: "changing the landing rule so that agents aren't waiting around for tests to run or code to be accepted. It's fine to find bugs, send the branch back to the worktree and have them incorporate fixes into the next release"). A worker reports when its work is staged. Whoever started it sees it to `main`, or sends it back.
- **The loop, then the guard, then staging** (the user: "a small set of smoke tests along with the TDD recently-written tests would provide a 'did I break something major?' answer, while waiting to run the full suite for major integration points"). The smoke test is the guard, the minute of tests nearest the change, and not a fixed list: of 27 landings that broke something the fixed list had stopped none, and the guard would have stopped 5.
- **A check is a minute of the files named, and the suite runs on six landings or 30 minutes** (decided here, by the measures in `docs/review/test-throughput.md`). More faults may reach staging for it; `traffic` counts them.
## 2026-12-28 (T256: the royalists)

- **The number of royalists brought off is the measure of the landing night, and nobody calls it a score** (the user, 2026-12-28; `the-royalists.md`, T256). They go ashore in the raids in the place of our own people; they come back aboard with their wounded, and go home to Jersey at the end. The friends show their light as she anchors in the pool. More men wait than the tide allows, so that the captain must leave some or risk the ship. A ship left on the sand till dawn warns the coast, and the week's raids are all but hopeless.

## 2026-12-28 (T214, E5: who fell)

- **Sir Edmund's number is true of every raid in the week** (asked for by the session that coordinates the work, from what E5 had found). Where the game draws the losses of a party and not the men, each man lost is a marine by the share of marines in it (ESTIMATE): twelve in the forty of the boats, in the fifty landed against a battery (seventy, with the twenty sent after them), and besides thirty seamen at Erquy.
- **The losses themselves are as they were:** the marines alter no odds, and the sharing has dice of its own. What the marines cost Sir Edmund's regard goes by the same rule as before, and now counts these raids.
- **Fewer than twelve, the words say how many** (decided here), as they go down into the boats and in the report of Erquy; and if the sergeant was lost, the corporal has them.
## 2026-12-28 (T210, F7: what test players found at the inn)

- **A captain who told Mr Ashby that he would put the letter right with Sir Edmund to his face may do so,** before he is asked anything else of him, and nobody else is offered it. It is a promise in the log, kept or broken. Kept, Mr Ashby hears of it from Sir Edmund and it is worth one of his regard; broken, nobody tells him (decided here, ESTIMATE).
- **A letter that only finds fault credits nobody,** when it is not certain whom it credits (decided here). It had been read as the captain's praise of himself.
- **Of a very long speech he answers the end** (decided here), and the player is told so.
## 2026-12-28 (the letter and the inn on their pages; `all-on-the-page.md`, T242, P5)

- **The career opens them, and holds them** (the plan of 2026-12-26): a page sends what a player could type, and the terminal may carry on either scene at any line.
- **How the day ended is read on the deck before the letter,** when it is told only as he quits (decided here).

## 2026-12-28 (one address; `all-on-the-page.md`, T242, P4)

- **The game says which page he should be at, and whichever is open goes there** (the plan of 2026-12-26). The place is worked out from where he is, and never kept, so no page can be out of step with the game.
- **What is told on no other page is read on the deck before he goes on** (decided here): the week's report, the letter for a mission skipped, what was seen the night before.
- **A scene or the chart may be had in words on the deck's page, by a link in its corner** (decided here), until she is next at sea. It is also the way for anyone whose machine shows the paintings badly.
- **The god view does not follow** (decided here): it is for looking at the truth.

## 2026-12-27 (T214, E5: promises)

- **A promise is an event, and its keeping or breaking another that points back at it** (the ticket). Which it is is worked out by a rule from what the log says was done, and is never asked of the player.
- **What Mr Ashby is promised at the inn is the captain's word to Sir Edmund,** due at ten the next morning. The ticket spoke of a sloop, from before his talk was changed (T210): a sloop is owed only if the captain promises in his own words to ask for one. It has no day named, so it is never broken by waiting. Promises given and not wanted, when he
  chooses to stay, are not written (decided here).
- **The marines are a promise broken when six of the twelve are lost,** which is where they already cost Sir Edmund's regard (decided here, ESTIMATE). The cost is no larger, and is laid to the promise when the service is over, in place of the day of the raid.
- **Sir Edmund asks for them in his letter after the service** (decided here): no scene there has him in it yet.

## 2026-12-27, night (what is to be read, on the page; `all-on-the-page.md`, T242, P1 and P2)

- **What is to be read is laid on paper over the deck, and the words panel keeps what is said aboard** (the plan of 2026-12-26). Decided here, for the user to overrule: a paper opens of itself for what was typed on the page or what nobody asked for, and not for what was asked for at the terminal.
- **A paper stops no clock** (decided here): it says that the clock is running, with a button to stop it. Laid open at a level's start, the orders are put away when the clock first runs.
- **Alt+R is the key for the written orders** (decided here).
- **Between levels the page shows no ship** (decided here): the paper lies on a dark table with what has been said beside it. The ship just left stood behind the menu before.
- **The first command has written orders and an aim like every other mission's level** (the plan). Its aim reminds him of nothing (decided here): the day is his.
## 2026-12-27, night (the pilot's channel, played by a newcomer; `docs/review/pilots-channel-newcomer.md`)

All decided here, by the agent that played it, for the user to undo.

- **"Yes" answers what was last put to the captain.** If the first lieutenant's reminder came after an officer's question, the yes is to the reminder, and the older question is put again.
- **"Stand out to sea" inside the bar does not end the night.** It is answered with the way out by the channel, which is the captain's to order. Before, it ended the evening from the pool as if she were clear of the sands.
- **A boat on the boat rope makes room by being veered astern,** and is not cast off: a boat with nobody in her was lost for good.
- **Short of the bar, standing off is always on the tack that leads out,** whatever the first cables of the other look like.
- **A word for the helm stops a fast run.** What the pilot says of the marks (`helm: true` in `findings.ts`) stops "next", "wait" and the fast rates, as an officer's question does. In real time it does not stop the clock.
- **The pilot says when to stand in again,** in time to be at the entry as the water comes, and it stops the clock. It gives away the hour of the bar, which he has already told.
- **A word for the helm is said over a question left open,** and the question stands. Everything else an officer has to say still waits for the answer.

## 2026-12-27, evening (the loop, the lanes and the type check)

- **Sessions hand out separable work to subagents of themselves, without being asked** (the user: "agents look for spawning opportunities when they can increase development throughput"). The rules are in CLAUDE.md, "Many hands"; coord says when there is room
  (`workers` in `.coord.json`). Decided here: five at once. Ten were at work on the night of the 25th, with 36 landings in six hours, but 7 were ejected the next day; and one suite at a time tests them all. To be judged by `./scripts/test.sh traffic`.
- **The TDD loop runs the tests accumulated in it, and nothing more** (the user: write a test, run it red, implement, run it green, repeat, "but each time you repeat you run all the tests that have accumulated in this loop").
  `./scripts/test.sh loop` finds them from git. Of 1,387 checks in the week before, 5 named a test; the rest ran whole files, and one file in ten took two minutes.
- **Quick checks have a lane of their own, like a shop's express lane** (the user), in both places they queued. In coord a smoke set waits behind smoke sets only (`quick-slots`). At the gate the last two cores
  and 1.4 GB are for `--quick` jobs (check, loop, type check): golden runs and played nights, small but minutes long, had filled what was kept for small jobs, and a check of two seconds waited three minutes.
- **Quick is what the clock says, and not what anyone knew beforehand** (the user: the cashier counts the items and sends you to the long line). A `--quick` job that runs for 60 seconds leaves the lane. Decided here:
  it goes on where it is when the ordinary line has room, and is stopped to wait and begin again only when it has not; and the same command is not weighed again for two hours. The guard of a landing has
  four minutes there (the user: it may have longer).
- **A landing is guarded by a minute of tests near the change, and not by the smoke set** (the user: some faults may be caught later for the sake of speed, on staging, and mended in the tight loop). `coord land` runs `./scripts/test.sh guard`.
  Of 27 landings ejected since 18 December it would have stopped 5; the smoke set, with eight times the work, had passed them all. The smoke set was red 6 times in 392 landings; some of those faults will now be found on staging.
  To go back: `"smoke"` in `.coord.json`.
- **Watched for: a mend that is itself ejected.** Of 24 landings ejected and since landed, 20 went through at the next try and 4 at the one after. If that grows, the guard is too light.
- **The testing and landing are measured all the time** (the user: to see whether they speed up the work, and to notice jams). `./scripts/test.sh traffic` reports. Decided here: nobody has to remember to look, for the guard says what has got worse;
  "worse" is half as slow again as the week before, or more time spent waiting than running (`jams` in `scripts/traffic.ts`).
- **Staging does not choose tests by the functions they run** (decided here, from a measure): `docs/review/test-throughput.md`.
- **The loop is for a history of tests that prove the system, and not for finding faults** (the user). What finds faults is measured of the runs before a landing and on staging.
- **The types are checked first** (the user: the point of static types). coord runs `precheck` on a staged batch before its suite, and the smoke set stops at a type error.
## 2026-12-27 (two faults that A7 found)

- **An order is quiet or loud by what our people know, and not by the truth** (decided here): an alarm nobody aboard has seen or heard leaves a quiet order quiet. What counts as known is what has been told to the captain: the coast's smoke or fire, the patrol's gun, a merchant's alarm made out, an escort clearing for action, a shot at us, our own shot.
- **"Under our lee" is within a cable, and to leeward** (decided here). It was within a mile, on any side. Farther off, the distance is given.

## 2026-12-28 (the user's UAT of the pilot's channel; T248, T250, T251)

- **Sail ordered in the pool with the lee sand close, the master asks to pull her up to the line first** (decided here, from the newcomer's play and 40 runs). He asks once; told no, he sets it. `the-pilots-channel.md`, "Out of the pool under sail".

- **"Wait for it", of the light on the shore, keeps the order** (decided here, by the user's rule of T247): the passengers go in when it shows, with the boat got ready against it, and he asks first if the surf has got up. This replaces T187's, by which waiting dropped the order.
- **The times told are the ones a captain plans by** (decided here, from the newcomer's play): weighing is told till she is a-weigh, and the catting apart; a short pull in sheltered water is allowed half as much again (ESTIMATE) and named to the quarter hour.
- **The leadsman does not call the same cast over again for two minutes** (decided here; ESTIMATE). Every cast is still kept and pencilled.

- **She beats to the entry and goes out under sail** (the user). The wind is west by south, she begins to the north-east close-hauled to the north-west, and the sweeps only turn her head before she weighs. This replaces the wind of 2026-12-27.
- **The stream in that bay is halved** (decided here, and told to the user): at its old strength the beat could not be won.
- **Close by the pilot's sands the master takes the nearest course she will lie, at once** (decided here, by the user's rule that an officer carries out an order). Elsewhere he still asks.
- **The written order is one page and where the captain stands is another** (the user), the first in the form of the time, the second by the narrator.
- **The chart is drawn as one of the time, with the pilot's landmarks as crosses in charcoal and their bearings by them** (the user). Decided here: the coast was reshaped with it, so that chart and view agree.
- **The pilot's bay is wooded, and a mark is named on the page only once it is found** (the user asked for trees "so the approach is more complex", T255; the names decided here): with the names printed on the shore and at the
  edge of the picture there was nothing to find. The glass held on a mark, or its bearing asked for, finds it. The trees are for the eye alone and no rule reads them.
- **Names on the deck view stand above what they name, with a thin line down to it** (the user, T250), for ships and everything else named. No name lies on any named thing.
- **A speed ordered under the sweeps alone is the men's stroke** (the user, T251). The master makes no sail for it, and says the most they can do if more is asked. With bare poles ordered he does not say that he has the sails.
- **What cannot wait stands at the foot of the slate** (the user), and not at its head, where it moved every line under it each time it came and went (T145).
- **The dividers go on the roadmap** (the user), for every level, not this mission.
- **The ship goes into the pilot's channel because a body of royalist soldiers, sixty as built, is to be brought off the beach the same night** (the user). Four people alone would be the cutter's work, and the last pickup is. The soldiers, armed by d'Auvergne, storm a battery or two in the week with our marines and an officer.
- **A grounding on this service counts only if the service fails by it** (the user). D'Auvergne says that nothing of it will be reported or recorded, and the ship's log is false by his order: she was raiding along the coast.
- **A ship aground is told which side the bank is, and sail presses her off it when the wind serves** (the user), in every level. Decided here: heel lifts her keel up to about seventeen degrees; the master makes the offer before the first lieutenant offers the anchor.
- **Weighing head to wind with no room, the master offers to turn her first with the sweeps** (the user, T254), in every level. Decided here: "no room" is shoal water by his chart within the distance three weighings in four kept inside from 8 knots of wind up, measured on the engine (ESTIMATES, `anchoring.md`);
  he asks once each time she anchors, never of slipping or cutting; and while the pilot warns that a boat is not back, the pilot speaks and not he.
- **Nobody asks a ship aground to turn** (decided here): a course ordered is taken for when she floats, and her sails are left as the captain set them.

## 2026-12-27 (orders as aims, and the pilot's channel begun at the chart; T247, T248, T249)

- **Jev may judge some of the officers' choices** (the user: "Yes - worth having Jev judge some of the decisions that officers make"). Built as `--officers-by-jev` and **off by default** till the user has read `docs/review/officers-judged.md`: he agreed with the coded rule in 91 of the 189 choices that would be his.
  Decided here: a gun under a quiet order and anything of danger are never put to him; an officer's question stops the clock, two seconds at most, and then the coded rule serves; he is told the captain's standing rule on quiet and loud, since the officers know it.
- **Orders as aims is built before any mini-game is joined to a mission** (the user).
- **An officer given an order tries to carry it out** (the user). He picks his own means and goes on to the next when one fails. He does not come back for leave at each.
- **Orders are quiet or loud** (the user). Under a quiet one he does nothing that can be heard or seen from far off (a gun, a rocket, a blue light), unless it is needed to defend his people and he cannot ask, as in a boat or on a raid. Decided here: an order is quiet when the captain says so, or when the
  service is (the ship darkened, a party being landed, a boat sent in by night) and nothing has yet roused the coast. Any other order is loud, and he may fire a gun for it without asking.
- **False colours near a convoy make the service a quiet one** (decided here; the user may think otherwise): a gun would draw every eye to a ship passing for a friend. So the midshipman asks before he fires one with a recall.
- **A boat that cannot read a signal stands toward us at a gun or a lantern** (decided here): she knows she is wanted, and not for what. The recall alone is taken by the gun itself, as before.
- **"Hoist in the cutter" recalls her** (decided here), where the first lieutenant used to ask. He still asks where a recall would undo something: a prize, a landing, an anchor being laid out.
- **Slip or cut with two anchors down and neither named is of both** (decided here), as weighing has been since T90.
- **Two orders of the captain's that cannot both be kept are his to choose between** (decided here): to leave the course he has ordered so as to run down to a boat, the officer asks.
- **Jev is to judge some of the officers' decisions** (the user), once the coded aims stand. Measured first against the coded answers; the coded rule answers whenever Jev does not.
- **The pilot's channel begins with the chart** (the user): the orders read on the page, the clock stopped, and the entry, the line in and the pool worked out and marked. Then she sails.
- **She begins to the north and east of the entry** (the user), comes down full and by to the south-west, and must turn to the south-east for it. Decided here: the wind is west-north-west, since with it west she can lie no nearer than south-south-west.
- **A station pointer on the chart** (the user asked for a tool that holds an angle between two marks; the name is the period's). It finds the pool: the place on the line in from which the spire and the mill are 64 degrees apart.
- **The pilot and the master keep her to the west side of the channel** (the user): the wind blows her off that bank and the flood lifts her.
- **The water under her keel is told in feet when there is little of it** (the user), in every level: the lead is in fathoms and her draught in feet, "even if this breaks period a little bit". Her draught is on the slate too.

## 2026-12-27 (the user's game in the pilot's channel; T245)

- **No charted shore on the deck in the pilot's channel** (the user: it "breaks the game for this level, which is supposed to be navigation"). Every other level keeps it at night.
- **That sheet prints the high-water line as its shore** (decided here), with the sands stippled. The other charts keep half tide, which on them lies close under the land.
- **The pilot asks before she anchors short of the pool** (decided here), once, and only while he can see the marks. The order given again, or yes, lets go.
- **The captain's last word to a boat stands** (T246, the user's game): any newer order takes the older one's place, and its signal comes down.
- **By night a boat is recalled with a lantern** (decided here), seen at two miles and a half. Not on the nights of the patrol lugger and the cliff path, whose lights have meanings already agreed with the boat.
- **A boat on her way back and told to follow us comes alongside when the ship stops** (decided here). One sent out and told to follow keeps her station.
- **An anchor drags, and is not said to "come home"** (the user's UAT: most players would need the word explained). The old word is in the glossary, and `what does come home mean?` answers it.
- **An officer does not ask what the captain's last order has settled** (the user's UAT): hove to by his order, she wants no course.
- **An anchor being got up is told of until it is secured** (the user's UAT): asked of it, the master says how far on the work is.
- **The weighing can be belayed** (decided here), until the anchor is off the bottom; the orders that waited for it go too.

## 2026-12-26 (the landing's first night made fair; `the-jersey-nights.md`)

- **Three tries, and no night better than another** (the user): the 28th, the 29th and the 30th are alike; a captain who misses the cove stands out to sea and tries again. The gale of the 30th is out.
- **The friends go home at nine with no light from us** (the user), and nothing comes of it. Decided here: one light shown, and no boat sent, still leaves them waiting all night, with what T225 has come of it, for it is the captain's own promise; two lights undo it.
- **One in the morning is kept as a choice at the council** (decided here): the friends go home at nine, so she has shown them one light at eight, before the level begins, and they wait. The master says so at the chart.
- **The pilot's channel has the hour of nine too**, and `come back tomorrow` ends its night from outside the bar. It has only the one night until it is joined to the mission.
- **The pilot speaks again when he is not followed** (found in the user's game): put on the line's own course with the marks open, she sails beside the line. He gives a course that closes it, says so again of one that does not, and says to stand out when the stream will put her on the sand first.
- **A "Tacks" tool on the chart** (the user asked for it; T243, `the-chart-instruments.md`): the two boards to a place to windward, and where to go about. Decided here: a tool of its own beside the protractor; worked only from what the captain knows; it begins on the tack she is on, and Shift takes the other way round; it says nothing of shoals under a board.
- **Waypoints on the chart** (the user; T244): marked anywhere, or by a click where two lines cross with no tool taken up. One goes only by itself, never with its lines. The master says when she passes one, and asks at a mark to go about; he says nothing at a bare crossing of lines. Decided here: letters from P, the strange sails having theirs from A; he goes by his reckoning, and says so.
- **The master asks to take her into the channel at three knots** (the user), or at four when at three the light would be gone before the pool (decided here, from measures: `the-pilots-channel.md`, "How fast to take her in").
- **The master sets the cast beside what she draws** (the user's UAT: "I thought this ship had a draft of 9 fathoms and we were measuring 2 and a half??"). The master had asked to turn back at nine fathoms and a half, and nobody had said that she draws ten feet ten. He says it now with the lead shoaling fast, with the depth when asked in little water, and unasked once with less than a fathom under her (the finding `little-under`).
- **No night of the landing is too rough for the boat** (the user: "it's hard enough with the navigation"). The 28th has the 29th's wind and sea.
- **The pickup keeps its rough nights** (decided here; the user spoke of the first night): one in six, and `come back tomorrow`.

## 2026-12-26 (the chart's tools, from the user's game in the pilot's channel; `the-pilots-channel.md`, "The entry laid off")

- **A place the captain is to find is not printed on his chart** (the user). He works it out with the rule and marks it. The master checks it aloud and never moves it.
- **A ruled line names both its ends, and the chart has a protractor** (the user): two lines clicked, or a drag from one to the other, give the four angles.
- **Her own plotted places go only by the eraser, at a second click,** after "Delete location fix?" (the user). The right button takes pencil alone.
- **The Orders tab is the written orders; what the captain says, with the answers, is under Captain** (the user, for the orders; decided here, for where the old tab's lines went).
- **The wheel of orders is put away until the user asks for it** (the user). `roadmap.md` has a line to ask.
- **"Take in all sail" allows the master no sail at all** (decided here; a fault mended, in every level).
- **Nothing is asked about shoaling water while she is tacking or wearing** (decided here, from the user's game).

## 2026-12-26 (the game is to be played from the page; `all-on-the-page.md`, T242)

- **When the mini-games are joined to the missions, the game must be fully playable in the deck view** (the user, from the pilot's channel's UAT, where the written orders could be found only in the terminal). It is mended as part of the joining, and not before.
- **A mini-game is not joined until it can be played from the page alone** (decided here, from that). The terminal goes on playing everything, for the tests, the agents and the replays.

## 2026-12-26 (the ship taken into the cove by a pilot's marks; `the-pilots-channel.md`, T241)

- **The *Pelican* goes in herself, by marks** (the user): the entry by two bearings, two marks held in line through the glass, and out in the dark on the top of the tide. A level by name; the career is
  untouched until the user has played it.
- **The sextant is Captain d'Auvergne's, lent for this** (the user).
- **A course ordered at anchor with the sweeps manned turns her head** (decided here, from the user's advice that she be turned before the boat is back). In every level, not only this one.
- **Lightening her is an order** (decided here): "start the water", "heave four guns overboard". Neither can be undone, so with nothing named, or no number of guns, the first lieutenant asks and does nothing.
- **A ship aground is not carried by the stream** (decided here; a fault mended, in every level): her way is kept over the ground while she is on it.
- **The officers offer nothing on the sand that was measured not to serve** (decided here). On the ebb the pilot says that she is there till morning.
- **Under bare poles with the sweeps out, the master makes no sail of his own** (decided here). He did, as the anchor came up, and put her aback.

## 2026-12-26 (the council reads plain orders, and a night that is settled is asked about in the story; `the-council.md`, "A third player's diary")

- **An order in plain words is taken at the council without a key,** if it names its place and could be done today. Anything short of an order (a question, a doubt, a man's name) settles nothing.
- **A line that nothing was made of is not kept.** What comes after it is read against the list that he was last shown.
- **Only Erquy's raid is asked about outside the story** (from the player's diary; the user is told, since he asked on 2026-12-25 for the game to say what is left to chance). Of the others the first lieutenant asks, and the evening says who led when it was left to them. The help says that the dice decide.
- **What the captain does from the deck is always told him afterwards,** with what came of it, even if that was nothing. It is found by asking the same night what would have happened without it, so it is never a guess.
- **A look into a harbour shows how awake the place is,** in three grades (decided here). It is the one honest sight he can have of what the French know: seen by the ship, on a day, and not a number.
- **What the flagship lent him goes in with the raid and changes no odds** (the coordinator's direction).

## 2026-12-26 (the captain's order stands, and she must get back to the cove; `the-council.md`, "A second player's diary")

- **What the captain orders of himself at the council is done that day,** whatever anybody said against it. He may be told, asked and warned; he is never given another man's plan in place of it.
- **The week's last passage counts** (the coordinator's direction): if the master's own reckoning does not bring her back by six in the evening of the 6th, the night of the 6th is lost, and she goes in on the 7th. He is warned each time that he could still choose otherwise.

## 2026-12-26 (a raid left to chance, settled and seen; `the-council.md`, "The raid left to chance")

- **Every battery but Erquy's is settled and seen as the cutting-out is** (the coordinator, on this session's question). Erquy stays the captain's choice, played or left to chance.
- **A raid turns on getting off, and not only on getting in** (decided here): the landing, the hour and the tide, who stays with the boats, and what is done to the guns. The odds are estimates with their reasons beside them, and a raid by the best plan now destroys a battery a little less often than before (54 in 100
  against 60), because the soldiers may come while the powder is laid.
- **Spiked guns count as a raid made, and not as a battery down** (decided here): Erquy's fired again the same night.
- **A captain is credited for not landing in heavy weather whether he plays the raid or not** (the user's rule, T233, carried over).

## 2026-12-26 (a vessel cut out by night, settled and seen; `the-council.md`, "The cutting-out")

- **Left to chance, and said to be, outside the story; but how it is done is the captain's** (from the user's words on raids, T233). Four things are settled, each for a reason that an officer gives, and each has a price.
- **The captain stays in his ship** (decided here): commanders did go, and Sir Sidney Smith was taken doing it that April. It keeps to what he can see, and nothing of what the French know is told him.
- **What he sees in the night proves nothing.** The sign is drawn by whether the boats have been seen, and its words are the same either way.
- **The tide decides more than anybody's courage** (decided here): in a harbour that dries she cannot be moved at low water, and the master says so beforehand.
- **Of a plan with two parts the captain has settled the first** (the same diary): the second is offered when the first is done.
## 2026-12-26 (the false lights, a prototype; `the-false-lights.md`)

- **A level of its own, and nothing in the career, until the user has played it** (the brief). It is behind one field of the world that only it sets.
- **The officers tell what is seen, and never what is so.** The midshipman reads a number only from ships that altered with no other signal near it, never gives two numbers one meaning, and says so when he cannot tell which of two signals they are at. An early version learned a false number, which is false information from the captain's own people.
- **The moon is the next night's** (decided here): the true one rises at twenty-five past six and would end it in half an hour.
- **The fleet carries close-reefed topsails** (decided here, an estimate). Under more, the brig could hardly gain on it. The French captains' doubts and the corvette's hunting were not set toward any result; what was changed after measuring is listed in the note.
- **The corvette comes alone.** It leaves the reckless plan safer than it should be; a frigate coming to the sound of a fight is a question for the user.

## 2026-12-26 (lanterns on the cliff path, a prototype; `the-cliff-path.md`)

- **A level of its own, and nothing in the career, until the user has played it** (the brief): it is behind one field of the world that only it sets.
- **The captain is told what is seen, never whose it is.** The truth comes in a letter from Jersey when the night is over, so that he can learn to judge without being told at the time (decided here).
- **The friends show their light again if the boat came off with nobody landed, unless soldiers have driven them off** (decided here). Their light, or its absence, is then the captain's news of the beach.
- **If any were landed there is no second trip that night:** the friends take them inland and do not come back. Half landed is not landed (question 4 of the candidates, as recommended).
- **The company sets out within the hour after the light.** An estimate, and a choice for the sake of play; the paper says what it was before. No figure was changed after the first night was played.

## 2026-12-26 (the patrol lugger, a prototype; `the-patrol-lugger.md`)

- **A level of its own, and nothing in the career, until the user has played it** (the brief): what it changes is behind two fields of the world that only it sets.
- **The lugger's commander is not tuned.** His beat, his search and what he can see were set from what a seaman would do and by the rule of sight, before anything was measured, and were left when the figures came out against the captain.
- **The captain chooses the berth and the officers disagree about it** (the second brief). The master speaks for the ship, the first lieutenant for the boat; neither is right on every night, and the figures are not told.
- **No battery added, and no wind turned on to the shore to make a point:** the onshore nights are the season's own, about one in eight. What lying close costs is the way in, past a watch-house and across the lugger's road, and it was left as it came out.
- **A fire on the shore ends the first hour, not the night:** the friends come down again at two, if no guard was left. Nobody tells the captain which. A second night is the user's to decide.
- **The boat looks for the ship where she left her** (decided here). It is what makes standing off cost something; today's landing lets her know by herself.
- **No new intent.** The code to the boat is `show-light` with a count, and the answer to the lugger is `show-light` and the hail that was there already.

## 2026-12-26 (what a light says by coming and going)

- **The master doubts his distance and does not move her** when their light comes in sight late. It is likely that she is at the edge of its reach, but it may have been missed for another cause, and one sight of it is no fix.
- **A light not seen for two of its signals is lost, and said to be.** One missed is nothing. Beating in for the cove she may lose it on every outward tack: it is told then without stopping the clock.
- **The master looks as far as he doubts, up to four miles,** for water that fits his soundings. Two miles was a bound on the work and not on what he knows.

## 2026-12-26 (nothing to do till their light)

- **It is asked last, and only when it is true:** not with another question open or coming within five minutes. He says what might come first, and no more than he would really call for: a strange sail, her dragging, or the stream beating him.
- **"Next" is a yes to it,** and with their light seen "next" tells the step owed before it runs time on. Twenty idle minutes before each step is right for a captain thinking, and wrong for one who has said "next".
- **Need goes before being unseen.** The master does not press a darkened ship to carry more sail (the pickup played by 21), but he asks for it against a stream he knows of.

## 2026-12-26 (kept off the cove)

- **"Make for the cove" means be off the cove, and not only get there** (decided here, from the brief: "he should not leave her to it"). Hove to at the end of it, the master keeps her there till another order. Hove to by the captain's own order, she is let
  drift: the captain said heave to.
- **He stands off and on,** which is what ships did off a coast at night, and never nearer the land than her place. Beating straight back, he stood in on the one tack till the lead stopped him, and then did it again.
- **He does not see through his own error.** Where he would lie is worked out on the chart at his reckoned place. Fewer landings are on time for it than with the truth leaking in (9 of 16 against 13), and the night is honest.
- **The offer comes with the land sighted,** in one stop and not two; an order for the helm answers it as well as "no" does.
## 2026-12-25, night (why development is slow: the user's question)

- **The queue was slower than the tests.** Over the last 40 landings a round of the suite took 8 minutes at the median, and the wait from one verdict to the next round 33: the runner held a batch for up to 30 minutes in the hope of three
  landings, with two in it on average. It now holds one for 5 (`.coord.json`). `coord staging run` starts a round at once.
- **The type check is TypeScript 7's** (`typescript7`, beside the old compiler until every branch has synced): on the same loaded machine 3.4 s cold against 33 s, 1.3 s with nothing changed against 7 s, at 0.74 GB against 1.5 GB. It runs in
  every `check`, about 350 times a day. It found two faults of typing the old one had passed.
- **The suite on staging goes first at the gate** (`gate.sh --first`). It asks for five cores at once, and runs of three and four workers counted as small jobs and passed it: it waited ten minutes that evening, and every landing with it.
  While it waits, others have only what is kept for checks. Test files named one by one are given no more workers than there are files.
- **Staging runs the tests that a batch can have broken** (`scripts/affected.ts`): of 120 commits, 52 could reach only a tenth or two of the suite's work, and each ran all of it. Tests that read files or start programs always run; every test runs when it cannot tell
  what a change bears on, and at least once in twelve hours. A smoke set that has passed on a tree is not run on it again.
- **The host's idle threads are not free.** They are the other halves of the cores this machine is using. With both busy a test takes more than twice its time, so the way to go quicker is less work, and not more workers.
- **The suite's own work is about 2,500 s; under load it costs 5,000 to 8,000,** for the cores are shared with the same tests run by hand. So the whole of an area is not run again before a landing: the tests that touch the change, the smoke
  set, and then staging, whose job the rest is.
## 2026-12-25 (T219: the captain's own words in the scenes)

- **They belong in the key moments** (the user), and not in every one. Six of the three Jersey scenes have them.
- **A wrong guess is never carried out** (the brief). Decided here: what decides something wants four parts in five before it is done; between a half and that he is asked outright; anything less, and he is asked what he means. The bar was chosen after seeing the recorded answers.
- **What nobody foresaw is answered honestly and grants nothing.** Unlike the inn, asking a third time does not make the likeliest thing happen.
- **The draw is by the odds Jev gives, on dice fixed by the career, the place and the words** (decided here): the same words are always taken the same way, so nobody gains by saying a thing over again.
- **Jev is sent the book's own name for the captain,** not the player's.
- **A choice in a scene costs something, and what is learned in it is used** (decided here, from the brief): the berths, what Mr Ashby is told and the hour each please one and displease another.
- **Renouf tries for twenty guineas that he is not owed** (decided here): it makes asking his price at the castle worth something.
## 2026-12-25 (the cutter game, a prototype)

- **A page by itself, joined to nothing,** till the user has played it and said whether it is fun (the user asked for a sketch).
- **The boat is lost by the forces on her and never by a throw of the dice.** What the player is told, and which seas come, may be changed to make it fair; the water may not.
- **The player is Mr Lisle, the second lieutenant,** not the captain. Decided here, for the user to overrule (`the-cutter-game.md`, question 3).
## 2026-12-25 (T227, C2, C3 and C5: the officers' council)

The user's own decisions on it are in `the-council.md`, "Decided". These were decided here, in building it:

- **The council is made each morning as a book for the lightbox** and sent to the page whole, so that the terminal, the page and the tests play the same scene.
- **Once in a morning,** unless it is broken off. It is never forced, and the morning's choice never waits for it.
- **A place out of reach may be stood for through the night:** unseen, off it at daylight, and the wounded do not mend. Every place out of reach was a morning with no choice in it. This changes C1's "nothing is offered there". Not on the last day, and not with the wind on the land.
- **A fisherman may say what is not so,** by the user's rule on false information: only of soldiers where there are none, three times in ten where the coast is quiet. It costs a day spent elsewhere at the most.
- **Advice is judged once, by what came of the day it led to:** a man heeded and right is one step the better; a man who spoke against it, unheeded and right, one step the worse; a man who was wrong loses nothing. Once each way for each man in a week.
- **The captain's own words are heard at the decision and nowhere else in the council,** and a plan is settled by them only when the reading is surer (0.9) than elsewhere (0.8): a plan costs a day of six. Short of that he is asked outright.

## 2026-12-25 (T219: what a Jersey pilot is worth at sea)

- **He is worth better data on the chart, and a man who notices** when she is off her course or too near the land (the user). Everything below was decided here.
- **He gives the captain nothing that a local man could not truly know.** He knows how the tide runs along the cove's shore, which no book gives, but by memory: at worst 15% out in the rate and 15 minutes in the turn. He knows a point by day from four miles off, where the
  master needs two. In the dark he sees what the game's one rule of sight lets anybody see, and only puts a name to it: a point against the sky within about half a mile. Lying off a mile or two at night he has nothing to go by but the tide. That was left as it is.
  No source was found for how good such a man was, so every figure is an ESTIMATE.
- **He does not better the log or the lead.** Her run is as uncertain with him as without.
- **Where what he remembers could put her outside the master's doubt, the doubt was made wider,** and not his memory better.
- **His notes are pencil, and the print stays as it was.** The master steers by the print as pencilled.
- **One voice for one matter.** With him aboard the shoal ahead, the land under her lee, the tide leaving her, and lying to or gaining nothing in the stream are his to say, and the master does not say them. The lead, the reckoning and the anchors stay the master's.
- **He says each thing once, and never asks a question of his own.** Only the shoal and the land under her lee carry a proposal to answer, as they did from the master.
- **He is aboard for the whole service:** both nights, the raid and the anchorage. On the raid's bay the sailing directions already give the streams, and there his worth is the rocks.
- **With no pilot nothing is changed,** and the master finds the tide for himself in time.
## 2026-12-25 (T225 to T227: the user's playtest of the landing and the week)

- **False information never costs the captain badly** (the user). A rule for the whole game, and a deliberate departure from history: "we never punish the captain badly with false information". A thing told him may be false, and it
  comes with its source, so that he can weigh it. It may cost a day or a harder approach; not the ship, the mission, a named person's life or his standing by itself.
- **Officers' council** (the user): offered wherever there is a strategic choice, never forced; overruling a man is judged by the result; it settles a plan for the week that any morning may change (`the-council.md`).
- **Two lights mean "not tonight, look for us tomorrow"** (the user asked for a code; two decided here, beside the one that means the boat is coming). Told at the castle and in the landing's orders. The first lieutenant offers to
  show them when the captain puts the landing off.
- **"Next" waits for any work that will end of itself:** an anchor weighed, a cable veered, an anchor catted. Weighing, it stops at up and down (the user), at a-weigh, and when the anchor is catted.
- **A raid may always be given up** (T229). "Stand out to sea" with nobody sent ends it, asked once so that a captain who only wants an offing does not lose his day. A raid left unfinished by quitting is a choice in the career, in again or
  come away, and never a wall.
- **The master carries no more than he would warn of** (T229). With the sails his, he strains no spar past 0.85 of its rating at the top of the force, the figure at which he warns the captain; and when a spar complains he shortens at once.
- **The captain never reads what Captain d'Auvergne writes of him** (the user, T233): Sir Edmund tells him, in his own letter, the praise if he earned it, and is stony if he did not. To answer Sir Edmund and to burn the letter do not shut each other out.
- **A raid is played or left to chance, and the game says which, out of the story** (the user, T233). Holding back in wind or sea that no boat could land in earns credit with the officers and the people.
- **Going below takes time, so it is refused with the clock stopped** (the user, T231), and he is told to resume first.
- **A course named with an order for sail is an order too,** and is never dropped (T232).
- **A distance alone is an order** (T230): on, as she is steering, for so far.
- **The night's work done is said to be done,** with the two ways to leave it.
- **A course she cannot lie is questioned in the middle of a tack too.**
- **Our own boat hoisted in is rubbed off the chart,** and the masthead's "ago" counts from when a thing was last seen again (the user read a bearing to the cutter as her course).
- **The master corrects her place by the bearing of the friends' light, and of any one mark on the shore** (the user: "fine, and also from shore sightings"). To be built.
## 2026-12-25 (T233: a raid is played or left to chance)

- **Choosing a raid asks, plainly and outside the story, whether it is to be played or left to chance** (the user, credited with destroying Fort-la-Latte and not knowing how: "I think we can engage in metagaming here: we can identify that you can choose to play the raid or leave it to chance of a random roll"). A battery that cannot be played yet says so.
- **A raid left to chance is told as the first lieutenant's,** by name, that evening and at the week's end.
- **In force 6 or more no boat lands** (`NO_LANDING_FORCE`): the question warns of it, and a raid left to chance comes back with nobody sent and nobody hurt.

## 2026-12-25 (T227, C1: the chart of the bay, and the week's choice by place)

- **The week's choice is by place, then by what is done there** (the user, who was offered a dozen things at places he had never seen on a chart). The numbers keep their
  places every morning: 1 to 6 west to east, 7 the offing. Decided here.
- **A place out of reach stays on the chart, with the master's reason,** and nothing is offered there.
- **A district is measured to the harbour it is named for** (Le Légué for Saint-Brieuc, the cape for Fréhel), and not to its lookout post, which for Saint-Quay is seven miles off. The hours are to the station off it. Decided here.
- **The sheet is a page of the scenes, not of the deck** (`/scene/week.html`): there is no world at sea on these mornings for the deck to show. The page holds nothing: it sends back a line the game offers, and the game answers with where it stands. Decided here.
- **The day's choice may be typed outright** ("raid erquy") and is read by a small reader of its own: it is the game's control, as the numbers were, and not an order at sea.
## 2026-12-25 (T224: the tide runs along the cove's shore)

- **A realistic stream at the cove** (the user): along the shore, strongest at mid-tide, slack near high and low water, weaker close in. It swings her at anchor, sets the cutter, and puts the master's reckoning out; Renouf knows it, and without him you find out.
- **The figures are SHOM's and the old Pilot's** for the shore between Erquy and Cape Frehel (`docs/references/the-coast.md`, "The stream off an open shore looking north"): 1.8 knots in the offing at mean springs, 1.5 along the shore, 0.2 in the cove; east on the flood, west on the ebb. The landing's nights are moderate springs, the pickup's neaps.
- **Every level in that bay has it,** the anchorage too: it is one shore, and no level was found that needed its old still water.
- **The master does not know it when the night begins** (`Coast.streamsUncharted`). He finds it when he has something that stands still to judge by: the land, a light ashore, the lead with little way on, or her own anchor (decided here). He says so once, and once each time it turns. It does not stop the clock.
- **Having found it he allows for it by his tide tables,** in the reckoning and in the course he lays. How it lags the tide, and how it slackens inshore, he does not know: that stays his error (decided here).
- **His doubt owns to a stream he does not know:** two knots at springs, by how far the tide has risen or fallen since he was last sure of her; half a knot once he has found it (decided here). At anchor it does not grow.
- **"Make for the cove" is steered by his reckoning all the way.** The route used to be fixed where the order was given, so a stream could not carry her off it.
- **A boat's officer lays off for the stream** when he pulls for the shore or for a ship at anchor. For a ship adrift he does not, because she goes with the water as he does.
- **Their light late, and no standing closer, the first lieutenant offers to look for it along the shore,** first against the stream that carried her (decided here).
- **The master corrects her place by the bearing of the friends' light, and of any one mark on the shore** (the user: "fine, and also from shore sightings"). Decided here: he moves her square across to the line and claims nothing
  about how far along it she lies, so his doubt is not lessened; a line within a cable of his reckoning moves nothing. By day from the shore's points, where there are not two that cross well.
- **Leaving the friends with no word costs** (the user: "Patrol, then a death"). Decided here, all ESTIMATES: two steps of Captain d'Auvergne's regard; soldiers on the beach the next night, and half the time they come down on the
  landing and the count's nephew is killed holding them off, the other three away with their friends. The landing stands. The captain is told only what was seen from the ship, and what the boat's officer saw. A night run out
  with their light seen and not answered is the same; if their light was never seen it costs nothing.

## 2026-12-25 (T219, T220: the user's playtest of mission 2's opening)

- **People are seen before they are known,** and say who they are themselves (the user). Rule 9 of the narrator's guide.
- **A pilot is the captain's to ask for** (the user). Asked for, Captain d'Auvergne thinks the better of him; if d'Auvergne must offer one, the worse. Decided here: one step of regard for each, and one more off for refusing him.
- **The nephew's request is his uncle's to settle, and the captain's first answer says so** (the user). Decided here: the uncle has him land with the rest, so the mission is the same four people whatever is answered.
- **The hours of the tide are known to everybody aboard** (the user). Only the drying of that beach and the true places of its rocks are a pilot's knowledge.
- **Nobody sends word to the friends ashore** (the user). They show their light from dusk until an hour before daylight on each night, whichever hour the boat goes in.
- **The boat's second hour is one in the morning, on the young flood** (decided here), and not "whatever the tide": the master likes it less than the evening's high water and will do it.
- **"In soundings" is by the chart where the master has her,** and not where she truly is (decided here): it is what the slate shows, and what he could know.
- **Near the shore her position is a circle, and each reading is a little out** (the user). None in the open sea, where only the other ships matter. Decided here: each heave of the log is out by up to 3.5 in a hundred along her track and two degrees across it until the next heave, and each bearing by up to a degree beyond what it is read to. ESTIMATES, and always within the doubt he states.
- **The master says so when the land gives him a good fix** (the user). Decided here: when he had been more than three cables unsure and the fix at least halves it. The cove's own two points serve by day within two miles, so the landfall is still a mile or two out when the level opens.
- **A new scene is played with cards before it is painted** (the user): text first, then the expensive work.
## 2026-12-25 (T223: orders given while she rides to an anchor; the user)

- **At anchor, an order that would sail her is explained, and the master offers to weigh first** (the user: "Explain and offer to weigh (or buoy)"). A speed, a course, full and by, heave to and a place to make for all get the one answer, every time they are
  given, and it cannot be silenced. Yes weighs, and then gives the order. **No leaves her at anchor** (decided here): the order is not carried out, for it was obeying it that set sail against the anchor in the user's game.
- **Work that belongs at anchor is not questioned:** bare poles, one named sail set or taken in, a yard backed. A whole plan of sail is, and a no sets it (decided here).
- **A slow speed on a slack cable means "draw it taut"** (the user: "a slow speed might be allowed and the master might offer to organize this for me (teaching the player the command to tell the master what to do)"). Two knots or less (decided here). He
  offers `lay her back on her cable`, and names the order.
- **Laying her back is done as Lever and Steel have it** (`docs/references/anchors.md`, 2.1): topsails aback for sternway, the cable run freely to three times the depth and then checked, the sail in as it bites, the last of the cable let out more and more slowly.
  The physics of the anchor was not touched; the figures are in the handoff log.
- **"Make fast the bower cable" stops the veering** and holds what is out (decided here).
- **A journal's start record holds the whole command-log header,** so a replay lays the same night, not only the same level and seed.

## 2026-12-25 (T222: the master keeps slow speeds; the user's UAT)

- **The master slows her by easing every sail alike** (decided here): the yards checked in and the sheets eased, each by the same share of the way to where the sail lifts. In a ship with no mizzen he does nothing else. In a frigate he keeps his
  table's ladder of whole sails spilled, which holds her a little closer, and eases her where the ladder has no step for the speed, close-hauled, and wherever a step has let her head go from her course.
- **Why not the ladder for the brig.** A set of whole sails spilled is in balance at one speed only. The pull of what is left turning her stays the same as she slows, and the rudder's grip falls as the square of her way. Come to with less way on
  than the set was tried at, the wheel goes hard over and her head goes all the same. A frigate spills her mizzen topsail, a small part of her drive; a brig has two masts, and either is half of it.
- **Realism:** no force on a sail or the hull was changed, no speed is held by anything but the sails, and no sail table was made again. What is new is a way to brace (`TrimMode` "eased"). Our research note has the period's practice for
  three-masters (the mizzen topsail shivered or backed); it has nothing for how a brig's master did it, and this is reasoned from her balance, not taken from a source.
- **Shortening sail for a speed he leaves the driver unreefed.** To reef it takes it off her for two minutes and a half, and with nothing abaft her masts she falls off with the wheel hard over.
- **He says it takes time, and reports.** Asked a speed three quarters of a knot or more from what she has, he says he will tell the captain, and does ("She's down to four knots, sir"). It does not stop the game: it is a routine report.
- **That he cannot hold her so slow he says only of what he has seen:** eased as far as he will, settled a minute, and still half a knot too fast. He adds what would serve: heave to. Before, he said it of his table's slowest step, true or not.

## 2026-12-25 (T218: mission 2 for a captain who knows nothing of the sea)

- **The first lieutenant's reminder ends with the order that does it,** in brackets, in words the game reads. A captain who asks "what do I do now?" and types that finishes both nights.
- **The officers' counsel holds at the pickup as at the landing:** in a strong breeze (force 6) or with more surf than a boat can land in, he asks whether to risk her or come back tomorrow, before the boat goes. On the last of the four nights he says there is no other, and refusing is to wait.
- **A pickup lost to four nights of gale is left lost.** The weather and the sea are not tuned toward a result.
- **The night always has an end:** once it is day, standing out to sea ends it, with a boat still away too; he is told she is not back, and the order given again leaves her.
- **A ship lying to keeps no speed.** Whoever heaves her to, the master's keeping of a speed is over (`orderManoeuvre`).
- **A course or passage ordered under bare poles means get her under way first,** short of a gale; ordered while the anchor is coming up, it waits for it.
- **On a lee shore the master looks for room as far as four miles off** (it was two), so on the rough night he stops farther out.

## 2026-12-24 (T210, T216: Mr Ashby at the inn; the user)

- **How it ends goes by where the captain leaves him** (the user, the same evening, over the first build). **Pushed to go,** he goes. **Pushed or forced to stay,** he says neither yes nor no, finds another way to be recommended, and is gone all the
  same. **Helped to think it out, and left free to choose,** he stays; and he says so only by looking out at the *Pelican* and speaking of her rigging, and of the mids, who are left alone too long. This is the first crux of the story, and may do
  nothing to the fighting for a long time.
- **What counts as help** (decided here): being asked about himself, his family or what he would miss; weighing it with him; being believed in, or lent money; having a refusal taken back. Two different ones are wanted, and that he trusts the
  captain at the last. Left free with less than that, he takes it for leave, and goes.
- **Asked to stay, and not ordered, he goes, and is a strong friend for it** (the user, 2026-12-25): the captain wants him, his chance is elsewhere, and he can see both. He says to the captain's face that he must go. Advice to stay counts the same
  (decided here). A captain who has refused him and not taken it back, or who blamed him in the letter and has not owned to it, he does not believe, and he slips away (decided here).
- **To ask something for the families of the dead is to speak for the dead** (2026-12-25): Jev read the clerk's new line so, whatever else the letter said of them, and the clerk's own marking was changed to agree.
- **The captain learns it from Sir Edmund next morning** (decided here): Captain Pendarves has been there at eight and has him for his admiral. A good word said then, late, is carried to him.
- **He always comes to the inn, and credit given to anybody else does not hurt him.** Only a letter that credits the captain alone does, a little, and one that blames him, more. A letter that credits nobody does not (decided here).
- **He asks to be recommended** for a flag lieutenant's place in the Mediterranean, because of his money troubles, and because it may bring him on by another road than prizes.
- **His step is not the clerk's to offer in the letter,** because it would break the talk. Asked for in the captain's own words, it is passed over without a word.
- **When he sails, in November, the captain chooses who follows him:** Mr Lisle moved up and Mr William Sayle second, or Mr Sayle first over Mr Lisle. The log and the ledger go by posts, so a man's history is moved with him, and a new man knows
  only of what has happened since he joined (`Person.since`).
- **Jev reads the captain's own words here by questions of their own,** which tell leaving him free from advising him. They were tried and paid for with the user's leave (`docs/review/jev-inn-trial/`).
- **The talk for later in the game is unchanged:** both are played by `talk.ts`, each with its own set of words.

## 2026-12-24 (T212, T210, T217: the days after the convoy, and what Sir Edmund does not know; the user)

- **Mr Ashby at the inn and the visit to Sir Edmund are a day apart,** and both come straight after the convoy. The fight and the letter are on Tuesday 18 October 1796; she is home on Friday the 21st, with the answer that day and the
  inn that night; Sir Edmund on Saturday the 22nd, at ten. Then the *Gazette*, the prize agent and the yard, and Jersey by 24 November. The days are in `src/exercise/calendar.ts`.
- **The answer names the day and the hour,** and not "your earliest convenience".
- **Sir Edmund gives the captain his next service at the visit:** refit the ship, and go to Jersey. The orders are now his own, by direction of the Admiralty, and not the Admiralty's.
- **He finds out later.** His answer and the visit know only what the letter and the surgeon's list told him. A thing denied he believes; a thing left out he does not speak of. So the loss of his regard for either has moved to the day he finds out (T217).
- **He asks once, in his cabin,** whether anything ought to be in the letter and is not. Said then, it costs nothing. "No, sir. It is all there" is written in the log as a denial (decided here).
- **Not everything comes out, but some small thing will,** early, so that the player learns that the game remembers. Built (T217, H1 and H2): Mr Pratt the prize agent comes on the small thing in November; the *Phaeton* comes on the escort, before
  the service or after it by the career's seed. The costs are ESTIMATE.
- **Mr Ashby goes to the Mediterranean, to Sir John Jervis's fleet,** and not to a ship at Plymouth. The captain loses touch with him altogether, and meets him again much later, to his benefit. It is true to the time: that fleet left Corsica at the beginning of
  November 1796 for Gibraltar, and lay at Lisbon by the end of the year.
- **A captain who lost his ship** sees Sir Edmund in November, after his court martial and after she is given back to him (decided here).
- **The first command's day needed no measuring again:** it is six hours long, and October has ten and a half of light.

## 2026-12-24 (T216, T217: who follows Mr Ashby, and plot hooks; the user)

- **When Mr Ashby goes, the captain chooses:** Mr Lisle moved up and a new second lieutenant, or a new first over Mr Lisle. The new man is below Mr Ashby in either post, can grow, and is no enemy. It is a choice with no new stats behind it;
  examining officers to decide whom to promote is on the roadmap.
- **Things the captain does are to come back later in the story,** good and bad: a planned system (`plot-hooks.md`), not yet built. Mr Ashby in the flagship is one of them.
- **The career opens the lightbox pages** (T213, built the same day): the visit to Sir Edmund is played in the terminal and on its page together, and the game's own copy of the scene is the one that counts.
- **How a scene was come to is found by conditions written in its book,** and not by code beside it, so that a new scene is still data alone.
- **No line states what did not happen.** The trial's lines gave numbers and hours of their own ("twenty minutes and four men"). They now come from the log or are not said. A denied letter is found out by the *Phaeton*, as in his written answer.
- **The old scene's short choice is gone** (thank him, or ask for marines): both are in the talk.

## 2026-12-24 (T214, E1 and E6: the career's event log)

- **Events, accounts of them and their consequences are three lists in the career's save,** and not a database beside it: a reload takes the log back with everything else (the ticket gives the reasons).
- **The regard is still kept as a number on the person,** and the log must add up to it. Everything that reads a regard goes on as it did, and `faultsIn` finds any number moved without a cause.
- **An account that leaves a thing out, or denies it, is written down and tells the man nothing** (E3). He knows of the thing only if somebody else has told him.
- **Sir Edmund has from others whatever went worst that day,** if the captain left it out or denied it, because his answer already says so. Of a lesser thing left out he does not know, and no line of his speaks of it.
- **A choice that moves nobody is still an event:** what the captain put off or passed over may be remembered later.

## 2026-12-23 (T200, W1, W2 and W4: the captain's letter in his own words)

- **The clerk's wordings carry their own reading,** and Jev is asked only of what the captain wrote or changed. A letter all in the clerk's words asks nothing.
- **Two askings.** As each matter in his own words is given: could an officer send it? Once, when he lets the letter go: how does the whole of it read? The reading is then kept with the letter, and
  the same letter is never asked about twice.
- **A matter left to the clerk keeps the clerk's reading** unless Jev is at least 0.8 sure that the captain's words elsewhere say otherwise: the escape left out in one place, and denied in another.
- **When Jev does not answer, nothing is lost.** His words go as he wrote them, and are read as the nearest of the clerk's three, by the words they share.
- **The cuts are in one place** (`CUTS` in `src/exercise/letter.ts`). Nonsense has a higher bar than an insult (0.95 against 0.6), because "I'd like a bigger ship please." scored 0.90. That leaves
  little room below real nonsense at 0.99, so it is the one to watch when the user's own letters come.
- **A decision of the captain's own is a fault owned,** even when he gives his reasons: "I let the Furet go, I chose the wounded". Found by playing it.
- **The clerk's fair copy puts right the capitals and the last stop** (`fairly`), and no other thing. His papers keep the fair copy.
- **Insisting ends the career** with the reload of any other ending: the day is played again, and not only the letter.
- **A day in which nothing struck or was taken has its letter and its answer, and leaves nothing in the career,** because that day is played again. Chosen in the work, for the user to overrule.
- **Not printed takes the action out of the *Gazette*.** The day puts it there when it ends; a letter denied or refused takes it out.

## 2026-12-22 (T202: the brigs' balance reef lands)

- **The two brigs set the boom mainsail, balance-reefed, under close-reefed topsails.** The user: "Yes, land it". Without it they fell off the
  wind with the wheel hard over. Steel (1794) gives the reef.
- **Under that sail in a gale the master sails a brig half a point fuller than she could lie,** because at her closest she is sometimes caught aback.
  The coordinator asked for this as the condition of offering the reef.
- **There, and only there, he boxes her off without being told.** Under every other sail, when the captain has the con, he still offers and waits (`under-way.md`).
- **The storm staysails wait for the true windage** (T203). With the reef and without that windage the brigs go into irons under them.
## 2026-12-22 (T201: the new naval view is what opens)

- **`/deck/` opens the new view, and the older one is kept at `?view=old`,** for weaker graphics cards. The user, by interview. `?view=new` goes on working.
- **The older view opens by itself, saying why, where the new one cannot start.** That is not the case of a browser without WebGL 2, as the ticket supposed: three.js needs it for both views, and the
  page then says that neither can be drawn. The cases are a card without the two extensions only the new view needs, a failure as it starts, and a browser that names the processor as what draws.
- **A processor counts as "cannot start",** because one picture took up to 30 seconds. The player can overrule it with `?view=new`. This was chosen in the work, and was not asked of the user.
- **T188 and T190 are left in the older view.** A recorded fight, played to the new view in a browser that drew one picture in two seconds, showed neither. In three broadsides at 115 to 125 m all our guns' smoke was drawn at our own side, and no strike was come to before the smoke of the guns. The holes were not seen in that check: a unit test holds them (`due.test.ts`). A part of T188 was in the new view too and is mended: a shot hole was drawn when the game told of it, before the picture
  had come to the shot.
- **Pictures taken from the command line (`play.ts`) are of the older view,** as the processor draws them.
## 2026-12-23 (T205: the lugger hunted draws the fight to the brig)

- **She does not stand off to windward.** The user: "her superior captain orders her to stay in the fight", but "she should try to maneuver so that she is not alone in a running
  fight". So, hunted out of the brig's support, she hauls off towards him, and he makes all sail to come up.
- **She goes on fighting as she does it:** both slants keep us in her broadside's arc, and she fires in as many of the minutes as before.
- **He crowds sail only while he is out of our reach and we of his,** as the coordinator cautioned.
- **Reported, not tuned:** the sloop hunting her first won 18 of 20 before and 16 after.

## 2026-12-23 (T206: the master unsure of her place, and the friends' light)

- **Unsure of her place and too fast for the lead, the master asks before he sounds his way in, and the clock stops at the normal auto-pause.** The user: "he asks first, and
  is should be a game pausing event in autopause on (not just aggressive as it's a critical decision)". No is the captain's risk.
- **It is what kept her off the ground.** The same twelve games on the 28th: 4 aground before, none answered yes, the same 4 answered no. At seven knots the lead finds no
  bottom, so nothing told him he was wrong; at five it stops her at five fathoms by low water.
- **A lull or a yaw does not take the question back.** Once asked, he looks wider and further ahead until she plainly stands off; else it closed itself within seconds.
- **The friends' light follows the plan made at Jersey:** half past five for the flood, eleven for the middle watch. The user said yes to it. The night's sea is still reckoned
  from eight, so nothing about the surf has changed. The pickup's light stays at eight.

## 2026-12-22 (T195: in the new view, smoke hides)

- **Smoke hides whatever is behind it, our own and hers.** The user: "I think the smoke should not provide this 'cheat'." The round window that thinned it before a ship in sight is gone.
- **Spray has no window either.** Splashes and a gale's spindrift were looked at with the glass up and down, and hide nothing that matters.
- **Our own ship's parts before the glass stay clear,** as they were.
- **The picture only.** Whether smoke blinds the lookouts, the gunners and the enemy in the rules is still a question for the user.

## 2026-12-22 (T194: the new naval view lands, by request)

- **The new view of the deck is in the game, at `/deck/?view=new`.** The user judged it and said "It all looks good and can go to main". The plain address opens the
  view there was, and that one is drawn as it was, to the pixel.
- **What our own scripts make is kept in the repository,** 1.3 MB for the people and 0.6 MB of recorded days, each named with how it was made (`the-naval-view.md`,
  "Sources and licences"). The fight's recording and MakeHuman's sources are not kept.
- **Smoke that thins before a ship is not wanted:** it is an advantage the captain would not have. It goes in a landing of its own (T195), so that the first is what the user saw.
- **Which view opens by default,** and whether the old one is kept, are still the user's to decide (`the-naval-view-to-main.md`, pieces 4 and 5).

## 2026-12-22 (T192: scripted games wait for what happens)

- **A scripted game gives each order when what was said, or what is seen, shows that its time has come.** A number of minutes is only
  a guard against waiting for ever. A script timed by the clock held at one seed of eight, and each change to how a ship sails broke it.
- **The script answers its officers as a captain would:** `yes` to the boarders called away, `yes` to going for the ship when the sail proves another.
- **Where the thing to be shown is itself chance, the test plays on, a seed at a time, until it comes up,** eight games at most.
  It is not moved to a seed where it happens to hold.
- **A lost fight stays lost.** The demo makes par at seven of seeds 1 to 8. At seed 7 the brig carries the sloop by boarding.
- **Nothing in the game was changed.**

## 2026-12-22 (T191: keeping station on a ship lying to)

- **He goes back when he is half his distance from her off his station, a cable at least** (an estimate). Hove to he drops down the wind on
  a ship under bare poles, some ten metres a minute. Half the distance lets a prize yaw 30 degrees as she lies without moving him.
- **He lies at least ten minutes between,** unless he drops twice as far. Measured, he fills two to six times in three hours.
- **He says it the first time,** and says when he is on station again. If he drops twice as far within ten minutes, he says he cannot keep it lying to.
- **A ship lying to has no course.** Her beam is where her head puts it. He had taken the way she drifted for her course.
- **Our own master only,** as with letting a slow ship draw ahead (T177). He still waits for a boat of ours where he lies.

## 2026-12-22 (T189: closing her on one course)

- **Far off, the close holds no line of bearing.** Until the last ten cables the master steers for where she will be, on one
  course. He used to work back to the line he had begun on, which swung his head by up to 60 degrees and turned with her.
- **The Marie-Jeanne comes to our French colours some three minutes later, and that is left so.** Closing her steadily down the wind, our
  flag is edge-on to her for longer. It is how flags are read, and no rule was bent to win the minutes back.
- **The scripted games wait until she comes,** and not a fixed 20 minutes (`untilSheStandsToUs`, `test/cli/ruse.ts`).

## 2026-12-22 (T185: a chase that can't be won, and the boat offered for a struck vessel)

- **The boat offered is one that can do the work** (the coordinator; T24's rule was ours, not the user's). Men enough first,
  then free, then nearest. T24 had preferred the cutter wherever she lay.
- **The master says a chase is lost only beyond our guns' reach,** and by the ranges seen, not by a reckoning of our best
  speed: that reckoning takes no account of her lying closer to the wind, and in played chases it spoke fitfully or never.
- **An open question still holds back the others.** It hid the offer of a boat for three and a half hours in one scripted
  game. A player sees the question at the prompt, and changing the rule would touch every officer.
## 2026-12-22 (T186: letting a ship come up, and giving it up)

- **The user's rule stands:** ordered to close a ship that is astern and coming on, the master lets her come (Q6, 2026-12-11).
  What was missing was that he should notice when she does not come up. He kept company with a brig a mile off for an hour
  and a half, ordered to close her.
- **He looks every five minutes** (an estimate) whether the range has come down by what half a knot would bring it. If not, he
  gives it up and goes to her, and waits again only if she makes half a knot more toward us than she did then.
- **He watches it; he does not foretell it.** A first form judged beforehand, by how near she would pass and whether she was
  faster than the least way he keeps. It was wrong of a brig standing across astern of us: he left a course that was
  bringing them together, and took 20 minutes longer to close her. The suite on staging caught it (`escorts-together.test.ts`).
- **He gives way to a boat of ours only before his beam**, the same limit at which he calls her past.

## 2026-12-22 (T184: orders that stay on the wrong ship)

- **A sail already seen not to be her is not taken for her.** T144 gave an order naming an unseen escort to the only sail of
  her rig. That sail could be one whose ports had been counted, or one the officer judged a merchantman, and he called her
  "likeliest" all the same. He no longer does: he says the ship is not made out yet. (The coordinating session agreed the
  narrowing.)
- **An order turned away for that reason is kept and offered again** when she is made out. Otherwise the narrowing would
  have replaced an order carried out on the wrong ship by one that nobody came back to.
- **He speaks when he is sure.** With orders already on another sail he waits until the right one is known by name, or
  until the first is known not to be her. With nothing in hand he offers as soon as he supposes her.
- **"Yes" moves what still stands,** the course or station and the target of the guns, and leaves the kind of fire as it was
  ordered. An order the captain has since ended is not given again.
- **The guns idle under fire are the first lieutenant's to speak of, after two minutes** (an estimate). He says it once for
  each ship. Guns told to hold their fire are the captain's own choice, and he says nothing.
- **A question that can wait gives way to these two** (the spare topsails, a struck prize's boat, the cables): it is put
  again afterwards.
## 2026-12-22 (T187: what a player meets on mission 2's nights)

The coordinator's defaults for items 2 to 8 of the ticket; the user is told, and may change them.

- **No boat is lowered with more than a knot and a half of way on, unless the captain says so.** Every hoisting out waits
  at the falls, not only one for a prize or a tow. It looked at her way only when the order was given, and she may
  gather way after. "Lower her now" is taken at any time while a boat waits.
- **"Stand out to sea" leaves the course to the master:** one she can lie, clear by his chart for three miles, that ends
  furthest from the land. With the service over and the boat back it ends the night, at anchor or under way, as "come back
  tomorrow" does. Aground, or with the boat away, it does not.
- **A landing with no light seen is questioned once a night,** and then carried out. It is his doubt, not a rule.
- **`next` typed again keeps the rule of 2026-12-03:** it is no answer. He now says what is.
- **Where the master heaves her to was left as it was.** Hove to she goes 70 to 98 degrees off the lee, more ahead than
  down the wind, and he looks only 60 degrees either side of it. Looking at 105, with room for a knot and a half, was
  tried over 18 games: it saved none of the four that took the ground, and in two more he found nowhere to heave to in four
  hours. All four grounded because his reckoning was out, by up to ten cables. The opening's doubt is the user's decision
  (fixed by a line of soundings), so what he should do when his doubt is greater than his sea room is a question for the user.

## 2026-12-21 (T181: a lugger's lugs are heavy canvas, a boat's light)

- **By what they were cut from, not by how they are trimmed.** The rule had called every fore-and-aft sail light but
  one trimmed as a spanker. Steel (1794) cuts a cutter's, a sloop's or a smack's working sails from No. 1 or 2, the
  heaviest there is, and a boat's lug from No. 7 or 8. No source was found that names a lugger's own canvas: that hers
  were as a smack's is an inference (`docs/references/sail-handling.md`, section 4).
- **A lugger's jib and topsails stay light**, though a smack's jib was not: a ship's jib and a sloop's topsail were
  No. 6 or 7.
- **A boat's main lug becomes light.** It had counted as heavy only because it is trimmed with the spanker's group.
- **T179's way of coming to an anchor in a gale is kept.** With heavy lugs she gets away without it too, but it is
  good seamanship.
## 2026-12-21 (T178 part 4: `next` taught while the boat is away)

- **It is taught as the boat leaves**, the first time in a career that one goes to land people or to fetch them. That is
  the moment the user named: the captain has nothing to do but wait. The first lieutenant says they will keep a lookout,
  and the words about the command itself stand in brackets, as the officers' other hints do.
- **`next` asks nothing while a boat is away on such an errand.** It asked "Run on until something turns up?" each time,
  because no order with an end was in hand. A boat to wait for is such an end.
- **It stops as the boat is sighted again,** and not only when she is alongside. `wait 30` runs on past the sighting, as
  before.
- **What he has been taught is kept in the career** (`Career.taught`) when the night is written to it. A night quit before
  its end is not written, so he is told again. A level played alone tells him once each time it is played.

## 2026-12-21 (T178 part 3: anchoring to wait, offered)

- **He offers when she is hove to by an order, not when a level opens with her hove to.** He offers only with a boat to
  wait for: one away, or a party to be landed, fetched or sent against a battery.
- **Where he offers** (ESTIMATES): within four miles of land by the chart, in at most 25 fathoms, on ground that is not
  rock, with room to swing. Not at quarters, with an enemy in sight, or in reach of a battery that can fire.
- **Not on the 28th until the captain has said to risk the boat.** Before that he may be going home.
- **One question, and one answer for both officers.** The first lieutenant's word on the buoy follows the master's
  question, and yes anchors her and buoys the cable. Two questions in turn would stop the player twice for one thing.
- **"Open" means** shoal water or land within two miles under her lee (the lee-shore rule's own look, four points and more
  either side) and, by the chart, no land for two miles to windward.
- **Buoying the cable takes five minutes, and then slipping takes 15 seconds, not 60** (ESTIMATES). The practice is in the
  sources: Steel (1794) has the buoy rope passed before a cable is slipped, and Dana (1840) has ships on an open coast
  lying "ready to slip and go to sea at a moment's warning" (`docs/references/anchors.md`, 2.5).
- **A boat officer gives the surf in feet**, where he gave it in metres.

## 2026-12-21 (T178 part 2: the officers' counsel on the landing's nights)

- **The 28th is a test of listening** (the user, 2026-12-21). Both officers say what they see before the boat is called
  away, and the first lieutenant asks "Shall we risk it, or come back tomorrow?" They give no figure and no chance.
- **To come back ends the night at once, and is kept as `service.refused`.** Nothing is counted for or against him in
  the hidden standing: the next evening the master says they were right to come away. (Default, for the user's review:
  a small gain in the first lieutenant's regard was the other choice.)
- **"Risk it" sends her when she is ordered.** Asked two miles off, before their friends' light is seen, a yes cannot
  send her there and then: the written orders forbid it. Asked because she was ordered in, a yes sends her at once.
- **The question is dropped by another order, and asked again before the boat leaves.** So no captain sends her on the
  28th without having answered it.
- **The 29th given up is questioned.** The master says the glass is falling, for the 30th blows a gale, and asks whether
  the captain means it. This is new: the ticket did not ask for it.
- **"Come back tomorrow" is an order** (`another-night`), so it may be given without being asked.
## 2026-12-21 (T171: "no harm" is not said again of a ship out of the fight)

- **What changed.** Every ten minutes of a fight the first lieutenant says how the enemy looks, "whether it has changed
  or not" (T81, 11 a). Now, of a ship that shows no harm at all, he says it once, and again only when either ship has
  fired since. Of a ship that shows any harm he reports every ten minutes, as before.
- **Why.** The lugger run to windward out of gunshot was reported on for two hours, in the same words each
  time: "The Furet shows no harm that I can see, sir." T81's rule was the project's own default, from an agent's play,
  not the user's decision (the coordinator, 2026-12-21). It was made because "the fight is blind"; with no gun fired
  there is no fight to be blind in.

## 2026-12-21 (T173 part 6: the workers' heap limit raised to 2,048 MB)

- **A worker's heap limit is 2,048 MB, where it was capped at 384 MB** (the user's choice, passed on by the
  coordinating session: "Raise to 2,048 MB"). It holds for a test worker (`WORKER_HEAP_MB` in `vitest.config.ts`)
  and for a tool's worker (`WORKER_HEAP` in `src/core/workers.ts`: the sail tables, the fight measure, the matches).
  In this Node (v24.14) any limit under 2,048 MB makes the game about 12% slower, whatever the limit is. The
  collector is not doing more work, and the cause is not found. So the cap bought about a tenth less memory with
  about an eighth of every test run's time.
- **Why the trade is now the other way.** The cap was chosen in the survey's interview to keep memory down. The gate
  (part 1) now keeps the machine's memory: a job that does not fit waits. So the cap's job is done elsewhere, and
  its cost in time was paid on every run.
- **A worker asks the gate for 350 MB, where it asked 300.** One figure everywhere: `each` in `scripts/test.sh`,
  and `WORKER_MB` in `vitest.config.ts` and in `src/core/workers.ts`. The sail tables' workers asked 200 MB and now
  ask the same 350, not measured apart.
- **What is lost: the early stop.** A test that runs away now fills 2 GB before it fails, where it failed at 384 MB.
  The limit is still set, and not left to V8, so that it is the same on every machine.
- **Do not lower the limit below 2,048 MB to save memory.** Ask the gate for more for each worker if the workers
  are found to hold more than was counted.
## 2026-12-21 (T179: a chasse-marée comes to her anchor in a gale without losing her fore lug)

- **The mend is in how her master anchors, not in how she casts.** She could not cast her head because her fore lug
  had split before she ever slipped. With it whole she casts from head to wind every time. So nothing in the
  manoeuvres, her sail plans or her sail table is changed.
- **He runs before the wind to lower his lugs, then rounds to under the mizzen**, from force 7. Lowered with the wind
  abeam, the fore lug still split at three seeds of sixteen: running, her own way comes off the wind it flogs in.
- **No jib in place of a lost fore lug.** Tried in force 8, it threw her head off and then blew out before she had way
  on: she got away at one seed of eight.

## 2026-12-21 (T173 part 5: a quicker ship's step)

- **Only changes that leave every figure the same to the last bit.** Each was checked three ways before it was
  kept: the golden check (21 scenarios), the bench's hashes, and the cutter's whole sail table regenerated and
  compared byte for byte. Each also has a test against the long way written out. So the engine's version stays at
  1 and no table is regenerated: the rule that a change to how a ship sails bumps it does not apply to a change
  that does not change how she sails.
- **The brace search is pruned by a bound, not by remembering the last answer.** The ticket said "reused while the
  apparent wind has not moved". The apparent wind moves a little every step, so a remembered answer would seldom
  be reusable and could not be shown to be the same. A bound on how far each brace's score can move within half a
  degree of wind can be shown: it follows from the Cn table's steepest slope, and it is kept by table and stops,
  for any ship.
- **A change that measures no gain is not kept**, however reasonable (the sail normal once for each trim group).
- **The spar stress is not skipped anywhere.** It is read every step, by the roll for a spar carrying away. It was
  made cheaper.
- **Round two ends here.** After it a ship's own step is under a tenth of a fight's time, and the rest is spread
  thinly over the orders layer. A third round on the step would not be felt in the suite.

## 2026-12-21 (T173 part 4: the fight measures in parallel)

- **Whole games are shared among processes, one task at a time.** A game is its seed's and nothing else's, so it
  comes out the same in any process and in any order; the tests hold that to the last figure. The lines are printed
  in the order they always were, so two runs can still be compared with `cmp`.
- **One helper, not three copies.** The sail tables, the fight measure and the matches share tasks the same way
  (`src/core/workers.ts`). It lives in `core` beside the gate's helper because the tools of every layer use it;
  nothing in the game calls it.
- **A tool that starts workers asks the gate itself.** `./scripts/test.sh escorts` no longer asks on the tool's
  behalf: the script cannot know how many games there are, and a fixed ask would either hold memory the tool does
  not use or leave its workers uncounted. A tool started by a job that already holds the gate, which asked for no
  workers, takes one.
- **Background work, and no more than seven workers.** The fight measure asks as background work, as the sail
  tables do, so it leaves room for the staging suite. Seven is what the gate grants on dev-1, and the measure shows
  nothing is gained beyond it: games at once slow each other (60 s each for seven copies where one alone takes 43 s).
- **The workers' heaps stay capped for now, though the cap costs time.** A heap limit under 2,048 MB makes the game
  about 12% slower in this Node, in the tools and in the tests alike (the smoke set: 69 s at the cap, 60 s without,
  for 9% more memory). The cap was the user's choice in the survey's interview, for memory. Whether to trade it for
  the time is the user's to say, and the question is with the coordinator; until then one figure holds everywhere.
  (Answered the same day: the limit is raised, part 6 above.)

## 2026-12-21 (T173 part 3: quicker sail tables; the engine's version in the fingerprint)

The user's choice in the performance survey's interview ("yes, forces 1 and 2"), and the coordinator's word on the
order of landing.

- **Light-air cells are made by fast-forward; nothing else is.** Forces 1 and 2 were 84% of the simulated time of a
  table of plans. The quick trial agrees with the two-hour trial within 0.1 kn in every cell of the cutter and the
  Apollo, and within 0.005 kn in all but nine. The ladders keep their exact trials: the survey tried the same trick
  on them and no ladder came out the same.
- **Where the two trials differ most, the quick one is usually the truer.** Under bare poles in force 1 two hours
  is too short to settle her; eight hours sides with the quick trial. One cutter cell has two settled speeds, and
  each trial finds one.
- **The fingerprint carries a version of the engine, bumped by hand.** A hash of the engine's source was rejected:
  every refactor would make all tables stale. The rule: a landing that changes how a ship sails bumps it and
  regenerates every class in the same landing.
- **It lands at 1 with the committed tables restamped, not regenerated.** A stale table fails a test and is not
  read by the game, so a bump cannot land without its tables. Recalibrate makes the first bump with its one
  regeneration of every class after T141, which also mends the tables known to be stale (T172 items 3 and 4).

## 2026-12-21 (T173 part 2: test workers' heaps capped at 384 MB)

The user's choice in the performance survey's interview ("smaller test workers").

- **384 MB of old space and 16 MB semi-spaces for every test worker,** where it was 1 GB. Why: a worker's live data
  is 60 to 150 MB; the rest of its memory was garbage that V8 had not yet collected, because it was allowed to grow
  instead. Measured, the same tests take a quarter less memory and no more time.
- **One cap for the whole pool.** If a file runs out of heap the cap is raised for all and the file named, not
  given a pool of its own: one number to reason about.
- **A worker is reckoned at 300 MB, where it was 450,** wherever workers are counted (the gate's requests, and
  vitest's own rule when run directly).

## 2026-12-21 (T173 part 1: the gate for heavy jobs)

The user's choice in the performance survey's interview: a gate as a script first, with no change to coord.

- **Every heavy job asks one machine-wide count before it starts** (`scripts/gate.sh`): the test script's every
  mode, the sail tables, the fight measures, the matches and the profile. Why: no one job is too large for dev-1; the
  machine ran out when several sessions started heavy jobs at once, each blind to the others.
- **The count is kernel file locks, not a file of numbers.** A lock is dropped when its process ends, however it
  ends. A count kept in a file would be wrong after the first job killed for low memory, which is the very case the
  gate is for.
- **Memory is counted strictly, cores loosely.** Too many jobs for the memory stops them; too many for the cores
  only slows them. So small jobs may take four cores more than the machine has, and 1.5 GB of the memory is kept for
  them. A check step therefore never waits behind a sail table or a suite that took all it could.
- **Background work yields to the suite.** A sail table takes only the workers that leave room for a suite on its
  fewest. Every landing waits on the staging suite; nothing waits on a table.
- **A waiting job says so once and waits.** It is not a fault, and the gate is not to be switched off to get past
  it (`AYP_GATE=off` is for the scripts' own tests).
- **Not done here:** the gate does not measure what a job really uses, and does not change a job's workers once it
  has started. Both would need a supervisor that stays running; the user chose the script first.

## 2026-12-21 (T170: the Jersey service's nights)

The user's decisions (relayed by the coordinator; `the-jersey-nights.md`). The landing's nights are designed, not
drawn: d'Auvergne's friends come down on the 28th, 29th and 30th of November 1796, and the boat goes in only on
their signal. The 28th is too rough: forcing the boat in likely capsizes her, the gold is lost and everyone is
saved; the night may be played again, and going on without the gold lowers his regard privately. The 29th, the
new moon, is feasible but not calm. The 30th is a gale and the landing has failed. The pickup is on the 6th of
December, a day before the half moon, the light shown each night to the 9th. The week runs from the landing to
the 5th. The council's choice of night goes: the master warns of the spring tides, and the captain chooses to go
in on the flood near high water or in the middle watch. Defaults taken in this session: the 30th's gale and the
9th's pickup missed are honest attempts, played again, rather than outcomes that end the mission.

## 2026-12-20 (T148: orders read by Jev alone)

- **Orders go to Jev alone by default; the model tier is frozen behind `--model`** (the user, through the
  coordinator, on 48's study, `jev-only-orders.md`). Why: the model cost nearly all of each re-record ($3 to $5 a
  run against Jev's cents, and most of its minutes) and a model kind and lines for every new order, for 49 of 1,296
  order lines in the UAT journals, of which Jev alone lost 11. Its code, schema and recordings are kept.
- **What Jev cannot place is mended in code, in this order** (the user): (b) the words a value reader left unread
  read, or asked about; (a) a question back from Jev's top two verbs when unsure (never of a word alone: those were
  game controls mistyped); (c) plain questions answered by code, with "are we at quarters?" and "has she struck?"
  new; (d) an order Jev is 0.95 sure of under a negation or several orders asked about ("Beg pardon, sir: cease
  firing?") and carried out on a yes. Why: the study found most of the losses within reach of each; a question
  back costs the player one line, an order carried out wrongly costs the game.
- **New orders get no model kind and no model lines, ever** (the user: "Never"). The re-record is Jev's half alone;
  the model's recordings stay untouched. `coverage.test.ts` no longer asks for a model kind and fails if the model
  gains one.
- **A question back offering other orders is "misasked", not "wrong"** (48's default, for the user's UAT): nothing
  is carried out but what the captain then says yes to by name. The pipeline test allows it and counts it; it also
  checks the whole fixture with Jev alone, and no line may be carried out wrongly.

## 2026-12-20 (T139 parts 2 and 3: the captain's fall, and an officer to the raked guns)

- **The captain is struck about half as often, and the first lieutenant takes the deck when he falls** (the user's
  interview, both levers). `CAPTAIN_SHARE` 0.0325, about one first command in ten; "I have the ship! Stand to your
  guns!" halves each crew's odds at the shock (`FIRST_TAKES_DECK`), unless the officers are down already. Why: the
  fall decided every lost fight with a poor crew, and a fall in one game in five was too often for a thing so decisive.
- **An officer to the guns a rake will reach** (session ce's three proposals, accepted). The first lieutenant offers
  one with the master's warning, when that end has no officer sent; an officer present halves a crew's odds at a shock
  as well as its wear; each division already has its own officer, so the one sent goes "as well". Why: the remedies as
  built acted after the wear, and the rake's shock comes before it; the warning gives a minute's notice.

## 2026-12-20 (T144, the first command's ships judged as they close)

- **An order naming a ship not yet made out takes the likeliest sail** (the user's choice, through the coordinator).
  With one sail of her rig in sight, not put to another name, the officer says "The brig on the starboard bow is
  likeliest her, sir." and the order is carried out on her; the name is then supposed of her. With none, or two:
  "Which is the Vigilante, sir? We've not made her out yet." Why: a captain names the ship his orders name, and his
  officers would take the obvious sail rather than stall; only a real doubt is asked about.
- **The escorts' names supposed by their look, confirmed by their ports or their colours under fire; the merchants
  named only by stern or papers** (session ce's defaults, accepted by the user through the coordinator). Each escort
  is the only one of her kind in the briefing; the four chasse-marées cannot be told apart by look.
- **Strangers alike are told apart by where they lie** (session ce's default, for the UAT): "the chasse-marée on the
  starboard bow", two on one bearing "the nearer" and "the farther", and "the nearest sail" or "the nearest
  chasse-marée" in an order. "Her" is the sail being closed or kept station on. An order's own words name her
  without her bearing ("Keep station on the chasse-marée's larboard beam"), since the order has just named her.

## 2026-12-20 (the user's interview: the career's arc, mission 3, capture)

- **Post rank comes later, after more Pelican missions** (the user). The crew and the love of the ship are built over
  more missions, so that being made post hurts: the Pelican's people are broken up and only a core follows him, as
  many as his regard with the Admiralty and the people's willingness allow. The story must own a captain who sees more
  action than twenty real ones did. Proposals for the arc: tickets.md, T146. Mission 3 waits for them and for the UAT
  of missions 1 and 2.
- **Mission 3: the invasion's failure is fixed by the weather;** the heart of it is the orders against following the
  fleet.
- **A ship taken by the enemy:** the player chooses to replay, or to play the capture branch.

## 2026-12-20 (T128: studding sails close-hauled, and the start's luff)

- **The master takes in studding sails being set when she hauls her wind, and sets them only for a lasting run**
  (the user's answer (b), by the coordinator). Under "all the sail she can carry" he judges again while the hands are
  making a plan that sets studding sails with the wind forward of the beam, half a minute after the change. He sets
  them only once the wind has kept abaft the beam for three minutes. The user accepted that the course trials' par
  and golden runs might move; measured over seeds 1 to 8, par did not, and the master's own carry-sail runs are 0.1
  to 0.4 minutes slower.
- **T69's luff at the start is let go once it has failed.** T69 held it "until she is across". A luff that carries her
  across the line's extension outside its ends no longer serves; held, it took her pinched along the whole line at
  seed 23 and back round the pin close aboard. Now the master comes back below the line and at it afresh.

## 2026-12-19 (the agent UAT of the evening: resume past a question that can wait)

- **`resume` runs the clock past an open question that can wait** (the coordinator for the user, by T115's words:
  "The game should start and not pause over and over with repeated 'what about this?' unless in aggressive
  autopause"). T95's rule, that `resume` at a question asks it again with the clock as it was, holds under aggressive
  auto-pause, and under normal for a question that cannot wait (a danger, or a finding that stops). `resume` is still
  never a no: the question stays open, flagged in the prompt. Before, a stop for anything else with such a question
  open could not be resumed at all.

## 2026-12-19 (T111: the enemy's nerve, K4)

- **A French crew's quality is her drill** (the T98 draw's `training`), a band below ordinary at the worst drawn; not
  her gunnery, as a crew laying its guns badly is not for that likelier to run below (James on the *Réunion*: lacking
  skill, "by no means deficient in courage"). Confidence and belief ordinary: we know nothing of her treatment.
- **Men gone below count as men lost** to her captain, but for each group's core, with the men he is told are down:
  the plan's "most of her groups broken" alone never decided a strike, her tally of men coming first.
- **A sloop half below is beaten; an escort half below does not board.** At the share at which boarders ordered away
  do not stir (K2's `BOARD_REFUSED_AT`).
- All behind `--nerve`. Measured: the player wins slightly more with it on (39 of 40 against 37), as raw French crews
  break; our people's nerve decided no game of 80, ordinary or poor and hated.
## 2026-12-19 (T111: after the agent playtest of nerve; the coordinator's defaults, for the user to overrule)

- **Victory lifts our people,** and broken crews come back up: an enemy newly beaten lifts every group by about a
  shock's size. Without it a crew that had gone below stayed below for the next fight hours later.
- **A crew rests out of action:** ten minutes with nobody struck and no shock, and the strain of its losses passes off
  over an hour.
- **Flagging trimmers slow the braces,** as flagging gunners slow the guns, so the report means something; the
  marines' flagging changes nothing and is not reported.
- How hard the career treats a crew that ran is the user's question (the playtest's question 3).

## 2026-12-19 (T111: the company in groups and our nerve in action, K1 and K2)

- **Nerve breaks a crew only at a shock, never by losses alone,** as the research found ("a crew kept firing until
  a shock came"). Losses wear nerve down to flagging, which slows the guns and spoils their laying; a shock (a raking
  shot, a gun dismounted with men struck, the captain or a third of the officers down) may then break it.
- **The ship's losses weigh more than a gun crew's own** (0.65 to 0.35): a crew is four to ten men, and the period's
  breaking points are the ship's losses.
- **A raw crew is likelier to break at a shock, as well as sooner worn** (`shockOdds`, scaled by an ordinary crew's
  breakShare over its own). Measured on the first command's straight plan, ten seeds, all won: a group broke in 1, 2,
  5 and 9 fights of 10 for a good, an ordinary, a poor, and a poor and hated crew. This is the user's "sometimes" at
  par, with a poor crew and a bad record making it likelier (T111's Q2).
- **The career's spirits are our company's belief when a level starts,** kept in the command log's header. Belief at
  3 is worth one band of quality (Q7).
- **Nerve only for our ship and ships whose company has been set,** so the French are unchanged until K4.
- All behind `--nerve`, off by default; golden is unchanged with it off.

## 2026-12-19 (mission 3's plan: defaults for the user to overrule)

- **Mission 3 is the Bantry Bay expedition as it happened** (`the-fleet-is-out.md`, research in
  `docs/references/the-brest-fleet-1796.md`): the French fleet's plan, routes, rendezvous and weather are the
  record's, with seeded changes of hours and a force; the invasion fails by the weather, and the player changes who
  knows and when, his captures and his career. Plan only, for the user's go-ahead.
- **The news is a thing carried, in writing:** there was no flag code for words in 1796, so the dispatch is composed
  as a scene and carried by a ship (the sloop, a prize, a tender). A coded British response (Colpoys, the express,
  the Admiralty, Bridport, Kingsmill) turns when and where it arrives into the letters.
- **The fleet runs by level of detail:** ships in sight of a British ship stepped in full, about twelve at most; the
  rest as divisions on their commanders' courses.
- **Mission 2's outcome sets mission 3's opening, never whether it is played:** with the agents' news she joins
  Pellew on the 13th; without it she arrives on the 16th knowing nothing; after a court of inquiry, the winter watch
  is the punishment. Branches fold back.

## 2026-12-18 (the ship's company plan, K0: defaults for the user to overrule)

- **The company's first steps are planned around nerve in action** (`the-ships-company-plan.md`, the user's
  direction that a popular captain the crew believes in wins fights): groups from the quarter bill with quality,
  confidence and belief; nerve per group at quarters, worn by losses, raking and fatigue and broken at shocks; the
  period's remedies as orders; the enemy's nerve read by `strike.ts`; the treatment ledger with the career's spirits
  and regard as its views; then the officers' skills, confidence and drill, and the first promotions. Plan only.
- **Behind `--nerve`, off by default,** until the user's playtest of the first command: nothing that changes a
  fight's difficulty is turned on before it.
- **Treatment cuts both ways** (`docs/references/ships-company-research.md`): fair and firm builds belief; a tyrant
  and a slack captain both lose it. **The popular captain's edge is the game's premise,** modest beside the crew's
  quality, since no period source measures it.

## 2026-12-18 (sweeps, built where they cannot move a fight)

- **Sweeps are built in two halves** (the user's word through the coordinator): first everything that cannot move a
  coded fight (the push, the turning, the men and their tiring, the orders, the officers' offers, the god view's
  frame), now; the French use and the demo with both sides sweeping after 4b's T98 and T105 measure. The coded plans
  never accept an officer's offer, so the officers' offers do not move the fight figures, and the golden runs hold.
- **The push is set from the hull, not typed in:** each class's period calm speed (`SweepsSpec.calmKn`) and the hull's
  own resistance there give the force, so a change to a hull keeps the speeds true (`docs/design/sweeps.md`).
- **The first lieutenant offers to sweep down on an enemy when her broadside at that range outweighs ours**, not when
  her long guns merely outreach our carronades: the Albatross has long sixes too.
## 2026-12-18 (words aboard, T108)

- **A landsman's word is taken, and answered in the sea's** (the user, 2026-12-18; `words-aboard.md`). The lexicon
  reads a line it cannot read as typed with the landsman's words put into the sea's (`src/command/landsman.ts`); a
  line read as typed is never rewritten. The officer's answer names the sea's word, and once a game for each word he
  adds "We say larboard aboard ship, sir." He never refuses for the words. Where a word has two sea meanings ("turn
  her round") he asks "Tack or wear?"; "turn left" with no amount is asked "How far to larboard, sir?".
- **"Port" is not corrected** (Falconer, 1780: "Port is also a name given, on some occasions, to the larboard"; the
  Admiralty made it the only word on 22 November 1844). "Right ahead" is the sea's own (Smyth, RIGHT).
- **"Veer to fire" lives in the landsman's table** as "yaw to fire" (agreed with 75 for T107): the yaw's frames read
  "yaw" only, and bare "veer" keeps its reading (to wear, or to pay out cable).
- **No wind, no going about** (overnight, building the demo): with the true wind under a knot there is no wind's eye, so
  no ship tacks or wears, beats, or is reported taken aback, and every heading is open (`closestToWind`). The French
  captains have no rule of their own for where to sweep: their routines steer and the sweeps follow the helm.
## 2026-12-18 (T97 and T98: the close fight, and French crews)

- **A wounded mast not yet fished is spared by its load,** not by forbidding all sail above its topsail: the master
  carries no plan whose busiest spar would bear more than half its limit at the top of the force (T97; the user's
  approval through the coordinator). In force 1 to 3 that is every plan. It was the main cause of the user's fight
  going wrong: the Pelican held to reefed topsails for fifty minutes in force 2.
- **The carronade is served in 0.6 of a long 18-pounder's time** (the user's decision): ESTIMATE, from Carron's
  "twice in three minutes" (1779), Douglas and the Bonne-Citoyenne's 129 broadsides to 70; less than Carron's
  "doubles" because the long guns' service was reformed after him.
- **The close fight's words are the period's:** range up on her beam, crowd sail, shake out the reefs, bear up and
  rake her, and yaw (the user's decision). "Range up on her beam" with no distance is a cable off.
- **French crews are drawn, not perfect, and their captains stay sound** (T98, the user: "poor seamanship execution,
  not poor captain's tactics"). The guns well below an average British crew, the sails from well below to average,
  the officers about average (`docs/design/french-crews.md`; no period rate of fire was found, so ESTIMATES). Only the
  first command's escorts; the sham fight's Circe and our own ship are unchanged.
- **The yaw comes back the moment the guns have fired** (the user: "90 seconds would likely lose all the ground gained
  in a chase"), held abeam no more than 30 s (ESTIMATE) if they do not, the master saying why.
- **Sails are holed by the size of the shot and split by the wind's strain** (T105 item 4, the user's choice): a
  set area of canvas a hit over the sail's area, and holed canvas weaker under the rig-loads model, not a fixed share
  of any sail and a fixed count to split it.
- **The careful French captain fights by the French manual** (T105 item 5): his broadside at the hull, fired as his
  side rises; chain only within two cables. One kind of shot in a broadside; a mix of chain and ball is an advanced
  tactic for later, for both sides (the user).
- **The fair fight's targets come from the user's playtest, not the coded captain** (the user, 2026-12-18): the coded
  Pelican, seeing the whole truth, is a ceiling to hold at 85 to 95%; no lever toward 50% is turned before the
  playtest, the stronger escort the first to reach for (`docs/review/fight-measure-2026-12-18.md`). The sham fight's
  18 of 20, lost by the unmanageable rule, is fair.
- **Grape over a low rail strikes the men on deck** (T105 item 6): a band 0.8 m above the rail (ESTIMATE); round shot
  over the rail is left as an idea.

## 2026-12-18 (the staging pipeline: the smoke set, measured)

- **Landings go through a staging pipeline in coord, not a merge train** (the user's direction, 2026-12-18). A session
  runs its own tests and a smoke set before landing; `coord land` runs the smoke set and puts the branch on
  `staging`; coord runs the whole suite there in the background, reruns failing files once, bisects the batch,
  ejects the landing at fault and tells its session; green moves `main`. Switched on the same day on the user's
  word ("now, all of it"): `.coord.json`, CLAUDE.md's Running Tests and the protocol in `~/.claude/CLAUDE.md`, as
  written in `docs/review/smoke-set.md`'s Switch-over. Do not wrap `coord land` in `flock` any more: coord takes
  the suite lock itself (`suiteLock`).
- **The smoke set is 42 files in `test/smoke.txt`, run by `./scripts/test.sh smoke` on 4 workers** (about a minute on
  dev-1). Measured against coord's record (`docs/review/smoke-set.md`): of 58 red suites from 2026-12-09 to 18, 116
  of their 119 failing files were not the session's own tests; the list would have caught 41 of the 58, and a list
  kept this way catches about half of future ones when tested day by day. The rest is the staging suite's to catch.
  It is the first command's tests, the coded matches, every level's demo script, the help, the corpus and the
  architecture check. All of `test/cli` would catch more (about 68%) but takes two to three minutes; it stays
  something to run by hand after a change deep in the engine.
- **`./scripts/test.sh files <file>...` runs the named test files that exist in the tree, and passes if none does**,
  for coord's reruns: in a bisect, a test file a later landing added cannot have failed at an earlier landing.

## 2026-12-18 (found playing the anchorage from the captain's view)

- **No leeway in the status line below half a knot through the water** (the coordinating session's direction,
  2026-12-18): at that speed the figure is noise (20 to 80 degrees at anchor or hove to). The slate never showed it.
- **At the glass the master pencils nothing within a cable of her last position still on the chart**, unless this
  one is a fix and that one was not (agreed with the chart's session, 21): at anchor or hove to the marks only piled
  up on one spot. Rubbed out, the next glass pencils her afresh. The brief and fixes pencil as before.
- **The anchorage's lone stranger has no "convoy" section in the order book** (anchoring.md, Decided here 26): the
  level's own aims speak of her.
## 2026-12-18 (the suite's workers from the memory free)

- **Workers from the memory free when the suite starts** (`vitest.config.ts`): as many as it holds at 450 MB each,
  leaving 2 GB, at least 4 and at most 60% of the cores. Full suites run one at a time under the machine-wide lock,
  so a suite may use what is free; a fixed third of the total memory left 3 to 4 GB unused. Measured one suite each
  on dev-1 (18 cores, 5.7 to 6.9 GB free as each began): 7 workers 374 s, 10 workers 298 s, 12 workers 438 s with
  under 1 GB left free at its worst. So 10 there. No long tail: the last files to finish were small ones, since vitest
  starts the longest files first. A two-slot lock was not tried: two suites at once brought back the reruns when
  main moved.

## 2026-12-17 (T95: `resume` at an officer's question asks it again)

- **`resume` typed while an officer's question is open asks the question again; it no longer declines it** (the
  user's decision, 2026-12-17, 18:05, passed on by the coordinating session; tickets.md T95). It replaces the rule
  of 2026-12-12 (T25, below), and settles T83's held question Q7 the other way. Only "no" (and the other plain
  noes), or an order that answers or overrides the question, declines it. `go`, the same command as `resume`, does
  the same. The officer repeats his question in full and it stays open; the clock is left as it was. A plain no
  still names what is declined (T25's second half stands). `resume` after a question has lapsed is no longer an
  answer, so it carries on; a yes or no then is still answered "No need now, sir". Built in `src/cli/session.ts`
  (the line before an answer is read); "resume" is gone from the noes in `src/command/replies.ts`.
## 2026-12-17 (the suite's memory and time: measured, and the first changes)

The user asked why the sessions are memory-bound and wait so long on tests. Measured that evening;
the details, the history of 48 hours of landings and a merge-train design for coord are in
`docs/review/test-throughput.md`.

- **The memory was never the tests' data.** A worker's live heap after a collection is 45 to 85 MB,
  no file ends with more than 144 MB in use, and workers peak at 350 to 410 MB. A worker reached
  2 GB only by a runaway test growing to V8's ceiling (2,240 MB on dev-1). The largest single process
  was the type check, 1.1 GB, run in full on every `check` step and once more inside the suite.
- **The time is the throttle.** One suite at a time lands, under the machine-wide flock, so the
  project lands at most 60 divided by the suite's minutes each hour. Before the flock, 77% of 48
  hours' suite time went to rounds that landed nothing, mostly because main moved during the suite.
- **The type check is incremental** (`.tsbuildinfo/` in each checkout, gitignored): a one-file
  `check` went from 28 s and 1.2 GB to 7 to 8 s and 0.7 GB. `check` starts no more vitest workers
  than files named. `test-sh.test.ts` no longer runs a whole type check and two vitest runs inside
  the suite (76 s to 7 s): a stand-in compiler (`TSC`) and a one-line logging test.
- **Workers come from the machine:** half the cores, but no more than a third of the memory at
  500 MB each (7 on dev-1 tonight, 4 on 8 cores), each heap capped at 1 GB. More would gain little:
  at 7 each test runs about 45% slower than at 4, as the cores are shared. `minWorkers: 1` was tried
  and dropped: the pool then stops idle workers at once, and a run ended with "Terminating worker
  thread" and two files unreported.
- **Matches are fought with the officers off** (`MatchSetup.officers`, default off): the first
  lieutenant's reckoning, a copy of the world sailed six minutes ahead, was 79% of a coded match's
  CPU, and nobody hears him in a match. The fight comes out identical (a test holds it); the match
  sweeps went from 244 s to 34 s.
- **The gate stays the whole suite.** Nothing was moved out of it. A sweep tier (seed sweeps run
  once per batch or nightly) and a merge train in coord are written up for the user.
- **The officers' reckoning sails her ahead and does not fight** (`World.sailedOnly`, set by
  `reckon` only): in its copy no gun is worked, no shot flies and no gun is reported. The guns were
  about a third of a reckoning's cost in action, and the golden check is unchanged in all 21
  scenarios without them. The god view's ghost (`predict.ts`, the true future) still fights. Left
  for the user: the reckoning plays other ships by their true present orders, and any ship's order
  (the enemy's too) makes him reckon again, through the world's order counter. That is truth, not
  knowledge, and first-lieutenant.md already ruled that other ships enter his reckoning "from the
  captain's perceived contacts, not from the truth". So the rule is now carried out (the coordinating
  session's decision, to be told to the user): in his copy each other vessel stands on at the
  watch's figure for her from where the watch puts her (one lost to sight drifts on from where she
  was last seen by her last figure; one never seen is not in it), and he reckons again on our own
  orders only (`Vessel.ordered`). The god view's ghost keeps the truth. Golden moves in the sham
  fight's frames alone: no printed line changes anywhere. In the sham fight's demo he reckons 22
  times instead of 93 (first-lieutenant.md, "By what the watch knows").
- **Tests that played the same game several times play it once.** Par is worked out once for a
  trial and a seed (a `WeakMap` by the trial's entry). The master's runs at windward and leeward
  start with par off, which they never read (start-line 30 s to 3 s). The stranger's tests keep the
  game at the moment she lies anchored (`src/cli/keep.ts`) and go on from a copy. The officers are
  off in the opposing captain's character fights. `goldenRun(..., { hash: false })` skips hashing
  the frames for the speakers test, which reads only the printed lines.

## 2026-12-17 (the user's UAT of the captain's view)

- **The captain's view is situational awareness, not a simulation of sight** (the user, 2026-12-17, playing the
  first command from the deck): "We're building situational awareness UX to give the same information that a
  captain would have, not a visual simulation of what a captain can see." So the page shows everything the
  captain would carry in his head or be told (bearings, ranges, the wind, names, what the glass has studied),
  even where a real eye could not take it in at once, such as the ribbon of bearings kept with the glass up, and
  ships out of the picture marked at its edge. The limit stays knowledge, not sight: nothing the captain could
  not know (no truth in the page). Where the page hides known information for realism of sight, that is a fault.
- **Playing from the captain's view is how the game is tested from now on** (the user, the same evening): the deck
  and the chart, with the god view closed and kept for diagnosis afterwards (`--replay`).
## 2026-12-18 (the user's UAT: closing a vessel with no headway)

- **A close on a vessel making no headway holds the line on the true bearing.** This covers a vessel
  lying still or going astern. Only the close's end, her quarter or beam, goes with her head, and
  the line swings to it over the last three cables. A vessel making headway is closed as before.
  The reason: the Vigilante, in irons with her head going round, carried a line held by her course
  or heading round her two kilometres off, and the master steered away from her
  (`keeping-station.md`, "Decided here"). This was taken as the recommended answer; it waits on the
  user's word.
- **"Close with her to N cables running parallel to her" is a station on her beam.** The same holds
  for "run alongside her at N cables", "lie parallel to her at N cables" and "range up abeam of her".
  The station is on the side we are on, at the distance said, or a cable. Without a distance, "run
  parallel to her" stays her course and "run alongside her" laying her aboard. In the UAT the paid
  tiers asked "steer her course, or keep station on her?", when the user meant both. This was taken
  as the recommended reading, passed on by the coordinating session; the user may overrule it.

## 2026-12-17 (T84: mission 2's opening scenes)

- **The night is the career's, read through one function.** `Career.service.night` ("dark" or "half-moon") is
  written at Jersey and read by the landing only through `serviceNight`, which defaults to the dark: agreed with the
  night-and-boats session so its level never depends on the scenes having been played.
- **The choices aboard are written as plain values, not odds.** Where the passengers berth, what the chevalier was
  told and what the first lieutenant knows are kept as what was chosen; phase 5 turns them into odds ashore.
- **No version change for new scenes.** A save waiting at mission 2 without `service` is given the scenes at load.

## 2026-12-16 (T80 and T83: the master's work in action)

- **In action the master never lets her lose way against an armed enemy** (T80): fighting sail and three knots at
  least, sheering off her course rather than slowing. Not on a merchant or a prize. It wins the straight fight more often
  (three seeds of seven against one), and the lugger finds our quarter less often.
- **A turn from a rake is for the minute** (T83) whatever she was doing: with no station, she comes back to lying to,
  her course, or full and by.
- **"The heels of us" is said of the course** when more sail would not draw on it (T83).
## 2026-12-16 (T77: night)

- **Darkness is a veil in the one rule of sight, and the thicker of the dark's and the air's counts.** Every
  reader of `clarity()` sees less at night without being changed. Adding the two veils would have made the usual
  4 miles' air cut every night range by a third or more, so the plan's ranges (6 cables on a dark night, 1¼ miles
  under a half moon, 2½ under a full moon) would not have held. With the thicker counting they hold, and fog
  still decides where it is the thicker.
- **The sky is the true sky of the level's day and place** (`World.epoch`, `World.origin`), by Meeus's series. No
  level before the landing reaches dusk, so nothing before it changes.
## 2026-12-16 (T83: the career UAT's faults)

- **Defaults built while the user is away** (T83, the main session's word): S1 to S3 (seamanship and spirits by the
  first command's outcome), Q5 (a boat left behind is told in the letter and lost to the ship, `Career.lost`), Q6 (a
  struck merchant heaves to) and Q8 (two and a half minutes from the boarders mustering to the boarding). Each is in
  the interview queue for the user to overrule.
- **A default never reverses a decision the user has made.** Q7 (`resume` at a question asking it again) would have
  undone the user's rule of 2026-12-12 (T25), so it was held for the interview, not built.
- **The warning shot clears her stem by 20 m at the least:** nearer than that on our beam, no gun is laid, and the
  first lieutenant says she is too close aboard.
- **The marines and the sail trimmers may man the guns by order** (T82): after the hands to spare, the marines, then
  the trimmers up to half their number in all; the trimmers so taken slow her sail handling.
- **Repelling boarders delays the taking, it does not fight it** (T82): three times the boarding rule's minute if
  mustered in good time, twice if late. A boarding fight is for later.

## 2026-12-16 (T78: the career played by an agent)

- **Nothing kept in the world is known by object identity.** The play harness keeps a game between
  moves as a structured clone (T31), so a test like `k.ladder === STATION_LADDER` is false in every
  kept game, and the game departs from its log. Found when a career's day was written from a game its
  log did not replay. What must survive a copy is kept as data (`SpeedKeeper.stock`); the kept-game
  test compares the whole world, not only the frame.
- **An agent's UAT finding stands only if its log replays to it.** Every career game was played again
  after the mend and its log checked against what was seen; findings from games before the mend are
  listed apart in `docs/review/career-uat-2026-12-16.md`.
- **The career's questions found by the UAT take the recommended answers** (the user away; questions
  S1 to S3 and Q5 to Q8 of that report) and go to the main session for tickets; none is built in T78.
## 2026-12-16 (T79 and T81: the first command's day end and the officers' words)

- **A struck escort holds the day open** within two miles of the sloop, for an hour from her striking, or while a
  boat is on its way to her (T79's default, taken while the user is away). Given up is out of that range or past the
  hour; she does not make off. The fog still ends the day.
- **The sloop taken ends the level:** no more orders and no more time, only the reports. So does any end of the day
  (T83: after the fog, the escorts fired for an hour).
- **The wind the master reports is the wind the status shows** (T81, 1): reported on whole points, the watch's wind.
- **The fight is told, not stopped** (T81, 11, the default): every ten minutes in real damage the first lieutenant says
  how the enemy looks, at significance 0; an offer of hands or a spare sail declined is not made again unless worse.
- **The first lieutenant keeps the day's object before the captain** (T83 d): a struck vessel ten minutes unboarded
  within two miles, the convoy an hour out of sight; each again every hour.

## 2026-12-16 (T74: the coast's data and tide, CS1 to CS3)

- **The user answered the coast plan's ten questions** (`tickets.md`, T74): every recommendation taken.
  Mr Penhallow knows his charts and the coasting trade, not the Breton rocks.
- **No download needs an account** (found 2026-12-16, so answer 10's hand-fetching is not needed):
  `scripts/coast/fetch.ts` takes every source by URL from public services (EMODnet's ERDDAP, IGN's
  Géoplateforme map service, SHOM's WFS and tide-gauge service, EMODnet Geology's WFS). SHOM's shop
  site needs an account; its public services serve the same data without one.
- **The tide is fitted at Saint-Quay-Portrieux** (REFMAR 506, in the bay), not carried from Saint-Malo
  by published differences: more exact and no dearer. Saint-Malo's fit is kept as a check.
- **Twenty-five constituents, not eight:** eight left 0.33 m of error over a year at Saint-Quay. With
  the shallow-water waves the year's error is 0.19 m. Held-out high and low waters come within a
  median 0.15 to 0.19 m and 4 to 7 minutes; the worst tenth (0.3 to 0.5 m) are storm surges.
- **The bottom only from sources whose own licence was read:** SHOM's 1:50 000 (Licence Ouverte; it
  covers only the Bréhat side, chart 7152G) and Augris et al. 2006 for Paimpol to Saint-Malo (CC BY
  4.0 by Ifremer's record), taken from EMODnet Geology's 1:250 000 layer. Left out: SHOM's 1:150 000
  (its own record says CC BY-SA, non-commercial), the layer's REBENT and CNEXO maps and EMODnet's
  1:1 000 000 (their originators' licences not read). The open bay's bottom is "unknown" until one is;
  anchoring takes unknown as sand.
- **Land heights:** IGN's coarse elevation layer, put on chart datum 5.9 m below IGN69 (SHOM-IGN gives
  the highest tide at Erquy as 12.7 m above datum and 6.8 m above IGN69). Litto3D, the 5 m lidar of the
  shore, is not used yet: it comes only as 7z archives, 68 GB over the bay, and the machine has no 7-Zip.
- **The works:** SHOM-IGN's Limite terre-mer marks every structure (SLCONS, by its SHOM number), so
  `data/coast/works.json` lists the structures to take out by number, each with what and why. Erquy's
  seven harbour works are out; the rest of the bay before phase 4 (answer 9).

## 2026-12-16 (T76: the beef, a trade-off)

- **The user accepted the career frame's "Decided here" items 1 to 9 as built.** The dockyard's beef became a
  trade-off either way, so that both answers are playable.
  - Condemned: the people's regard and the company's spirits rise, and Plymouth's yard is slower for him while
    the contractor's grudge stands.
  - Let pass: Plymouth's yard is easier for him, and the people's regard falls a little.
- **Built that way:** the career keeps the company's spirits and each yard's favour (save version 3). A yard's
  favour is its own number less one for each enemy of his with friends in it, so a grudge weighs on the yard
  only while it stands (`the-career-frame.md`, "The beef, a trade-off (T76)").

## 2026-12-16 (T73: the career frame)

- **The career is a chain of steps** (`the-career-frame.md`): missions and the scenes between them, in a path
  kept in the career save. A mission's outcome moves the path by the mission graph. Branches fold back: the
  outcome chooses the scenes' variants, not a different map.
- **Decided in the building, for the user to overrule** (the plan's "Decided here", sent to the main session):
  - One honest attempt is the day's end, or 30 minutes of game time before quitting.
  - Of the first command's outcomes only "empty" (nothing struck, nothing taken) fails the gate.
  - Dismissal and supersession end the career with a reload: the day again from its start, the skip, or a new
    career.
  - The sloop lost and he acquitted, the Pelican is retaken and given back to him.
  - "Distinguished" is par with two merchants or more and a light loss.
  - The three backgrounds and their invented people; the interlude's three scenes and their choices.
  - "Your career" is a menu entry; the first command played after the career has passed it is practice.
  - Hidden values are small whole numbers, told in the papers by bands of words.
- **The god view does not show the career:** the career lives between levels, outside any world. An inspect
  command (`npx tsx src/cli/career.ts show`) is the UAT's window instead.

## 2026-12-16 (T72: the escorts together become the game, the Furet sound)

- **The Furet's mainmast is sound, always** (the user, 2026-12-16, through the tickets session). This drops, for the
  lugger, pushback 2 of `the-first-command.md`: that the sloop be faster than both escorts. In the user's words, from
  T71's report: a privateer lugger outsails a brig-sloop and is more weatherly, so she may choose the range against
  the Pelican. The gun-brig stays the slow sailer.
- **The escorts fighting together is the game:** `--escorts coordinated` is the default, and `--escorts as-now` keeps
  each escort fighting alone, for comparison. A recorded game keeps which; a log without it plays the default.
- **Our officers report the brig's signals to the lugger as seen, not read:** a French signal book is not ours. The
  officer of the watch says "The Vigilante has made a signal to the Furet, sir" once for each hoist, when our glass
  would see it by the rule the lugger's lookout notices it by. It never stops the game, under any auto-pause.
- **T71's two decisions in the building are accepted:** under the orders the lugger presses only a beaten sloop, and
  her recall ends after five minutes clear, or under the brig's guns.
## 2026-12-16 (the full game: a captain's career, the user's interview)

- **The roadmap is reorganised by missions** (the user): each next milestone is a mission that pulls in the systems
  it needs, plus one piece of the career frame (the mission graph, interludes, standing). Roadmap milestones 3 to 6
  stay as the list of systems. `the-full-game.md`.
  - Why: the first command showed that building a mission pulls in exactly the systems it needs and ends playable.
- **The captain has no intrinsic stats** (the user): no seamanship, observation or persuasion numbers. He has
  standing that "somewhat resembles stats": his name with each person, money and assets, social status (working on
  his officers for or against him) and seamanship stature (working on the crew), and a background chosen at the
  start. `the-full-game.md`, section 6.
- **The ship's company's first steps come forward into chapter 1** (the user): the officers' skills as modifiers, the
  ledger of treatment, promoting his own people. They were planned after milestone 6.
- **The playable career ends at frigate command and a small squadron as commodore** (the user); flag rank is an
  epilogue in letters.
- **Mission 2 is planned:** `a-particular-service.md`, landing four royalist agents in the bay of Saint-Brieuc in late
  1796 (the user's mission), with research in `docs/references/particular-service.md` and
  `docs/references/career-and-interest.md`. Its questions are in the interview.

## 2026-12-16 (T71: the escorts together, an exploration)

- **The escorts fight together only behind `--escorts coordinated`** (the user's decision, 2026-12-15, through the
  tickets session). The game as played is unchanged until the user decides; the report is
  `docs/review/escorts-together.md`.
- **Coordination is only the period's:** the commodore's orders given before the action, held in each captain's own
  mind; the brig's flag signals, read by the lugger's own glass; each captain's own sight. No shared truth.
  - Why: the user's terms, and the period practice found (`docs/references/escorts-together.md`): *Arrow* and
    *Acheron* agreed their plan beforehand; no written order set one consort to hold and the other to rake.
- **Decided in the building, for the user to overrule** (`the-escorts-together.md`, "Decided here"): the lugger's
  quarter is the one away from the brig; long shot is four cables; the orders are given at the start; her mainmast
  stays sprung; under the orders she presses only a beaten sloop, not a slack one; the recall ends when she has lain
  clear, or under the brig's guns, five minutes.

## 2026-12-15 (T69: the lay line kept to No. 1, and the start line's ends kept clear)

- **Close short of a start line, the master luffs rather than tacks beside the boat** (T69, on the user's word through
  the tickets session). Within 120 m, if her board crosses between the ends but would not stay 50 m clear of them
  through a 4° header, he luffs 6° and holds it until she is across.
  - The time before the start is her own, and the trial's clock starts at the line.
  - Bearing away below the middle, T64's way at the gate, never got her started.
  - At the gate the same luff broke T64's tests, so the gate keeps T64's fall-back.
- **Once beating to a mark by its lay lines, he keeps to them** until the point to windward of it is 15° clear of the
  dead angle. A gust at the edge no longer hands her to the plain navigator.
- **What stays as luck:** a header after a lay-line tack (seed 4), and the slow tacks of par's sail plan.

## 2026-12-15 (T67: a captain who is winning closes the range)

- **Winning, he goes in to grape range; losing, he does not** (the user, 2026-12-15, through the tickets session:
  "a good upgrade to the captains"). A coded captain weighs the last ten minutes of the exchange
  (`RuleFacts.exchange`): the share of each company put out of action, and her rounds fired against the ten minutes
  before. He is **losing** it when his own company took 3 in 100 and more (`EXCHANGE_SHARE`), twice what hers took.
  He is **winning** it, his own people in hand (under a fifth out, `GREAT_PART`) and not losing it, when she is
  clearly the worse hurt over the fight (`finishing`, as before), or she took 3 in 100 lately and twice his share, or
  her fire fell to half (`SLACKENED`) while she took harm lately and he no more than she. Gone in, he holds to it
  (`goingIn`) while she is still the worse hurt over the fight. Winning, every captain, closer or ranger, means
  `GRAPE_RANGE`, a cable and a quarter: inside the cable and a half where grape is loaded, half a cable outside the
  too-close margin. "Going in to finish her" was 1.75 cables, where round shot is still loaded.
- **The range of a close or engage-abeam plan is weighed each look,** not fixed when the plan begins: at seed 16 the
  Apollo was finishing by the rules from 45 minutes and still kept three cables, every review keeping the same plan
  and with it the range it began at. Standing off keeps its range as before.
- **Her fire slackening counts only while she is being hurt:** in the first form her fire falling because she was out
  of reach or her guns did not bear sent the Apollo in before a man was hurt (seed 15, at 25 minutes), and held him
  there; losses rose from 2 to 5 in 40.
- **In the rules' terms:** `winning`, `losing` and `rangeFor` read the record; rule 6 goes in when winning. The
  labelled situations carry no exchange, so the rules choose as before on them: 328 of 364, unchanged.

## 2026-12-15 (T66: a captain who cannot catch his enemy)

- **A chase is measured, then pressed, then given up** (the user, 2026-12-15, through the tickets session: "a good
  upgrade to the captains"). Engaging or closing her beyond his long reach while she runs from him (her course
  within 60° of straight away, at a knot and more), a coded captain notes the range every 30 s. After ten minutes
  (`CHASE_LONG`) with less than a cable gained in the last ten (`CHASE_GAIN`, `CHASE_WINDOW`) he presses home: two
  steps up his ladder from his fighting canvas (royals and studding sails in a moderate breeze), steering to cut
  her off, his fighting canvas again once within reach. Ten minutes after that canvas is set and drawing, still not
  gaining, he gives it up: his fighting canvas, and a refit order, so the master hauls his wind away from her, heaves
  to clear of her reach and puts right what there is. He lies by until she comes within his reach or presses him,
  else for half an hour (`LIE_BY_S`) and until the refit is done, then thinks again. ESTIMATES all.
- **Why that order:** at seed 18 the Circe held "close" for 98 minutes at six to eight cables on a refitting Apollo.
  The Circe's reach is 5.6 cables and a refitting ship heaves to only at one and a half times it, 8.4: between the
  two the chaser does not press her and she is never clear, so neither the fight nor the refit ends. Under plain sail
  the two frigates make the same speed before the wind; crowding sail the Circe made nine knots and brought the
  Apollo to action in sixteen minutes. Giving up is for when even that does not gain.
- **Only a ship that runs is chased:** in the first form, two ships manoeuvring for position just beyond reach
  (seed 14) both crowded sail, and the fight went from 83 minutes to unfinished.
- **In the rules' terms, not a new plan:** `RuleFacts.chase` (seconds chasing, the range gained in the last ten
  minutes, how long the crowded canvas has drawn) and the rules `pressesHome` and `givesUpChase`
  (`src/orders/captain-rules.ts`). They are not offered to Jev or Claude as options, as hauling off to refit is
  not; the labelled situations carry no chase, so the labels' score stays 328 of 364. Not while he presses a beaten
  enemy (press.ts): that is the escorts' duty.
## 2026-12-15 (T65: a refit at sea at the period's pace)

- **The boatswain's times stand; what was too slow was who did the work and when it ended.** The 84 and 92 minute
  refits of T57's matches were a stay timed with nine tenths of the trimmers away bending sails, and a ship whose work
  was done kept running because she was not yet clear. Hauled off, the whole company turns to the rig (the period's
  "all the seamen employed"), work begun short-handed comes in when the men return, and she is refitted when the work
  is done, wherever she is. The period's hour, the standing away included, is now the upper end of the Apollo's
  refits (14 to 39 minutes over seeds 1 to 40).

## 2026-12-15 (T57: the coded captains steadier in close action)

- **Steadier plans, not less helm** (the user, 2026-12-15, through the tickets session: option 2 of three). Holding
  the coded captain's helmsman to 20 or 25 degrees in action, or easing it as she lost way, cut the hard helm but
  not the losses (5 in 40 each way): the turns were asked by his plans, one way and then the other. So the plans
  and their headings were steadied, and the helmsman was left as it is.
- **A rake and a broadside brought to bear run to their own end.** Her altering course no longer has him think
  again while he rakes her or brings his broadside to bear (`alarmsOf` in `src/orders/captain.ts`): each follows her
  round and ends by its own test (held for its time, or failed). She turns away from a rake as a matter of course;
  dropping it at once, and taking his station again, asked about a hundred degrees of turn each time, one change
  of plan in six. Being raked and a raking chance still interrupt anything (the reflexes, certain, 2026-12-08).
- **Passing on a counter-course within reach, he keeps his broadside on her** (`Plan.passing` in
  `src/orders/routines.ts`): her course more than 100° from his (`COUNTER`) and his broadside bearing, he steers
  to keep her within 20° of his beam (`PASS_SLACK`) and comes round with her as she passes, until he is within 60°
  of her course (`PASSED`), out of reach, or his guns have not borne for 30 s (`UNBORNE_S`). Engaging abeam, his
  station on her beam had him turn round for her course in mid-pass, the helm hard over and his stern to her; then
  raked, he brought his broadside back, and turned again for his station when it bore. The slack is because she
  held exactly abeam asked a new heading every few seconds, and the helmsman answered each with 15 to 30 degrees.
- **The coded rules are unchanged:** the labels' score stays 328 of 364. What changed is when a plan is thought
  over and how it is steered, which the labels do not judge.
- **The longer fights are left** (to be weighed with the user): over seeds 1 to 40 the coded Apollo loses 3 (from
  5), 2 fights are unfinished at three hours (as before), the median finished fight is 58 minutes (from 56), but
  five run past two hours (from two). They are refits (the Apollo hauled off to refit 84 and 92 minutes at seeds 16
  and 18) and steady exchanges at the station's range of three cables, where on main the turning brought the
  ships into a mêlée inside two cables that grape decided quickly (seed 38: 121 minutes, from 34).

## 2026-12-15 (T51: goose-winged lugs before the wind)

- **A lug boat running sets her lugs one each side** (tickets.md, T51; the 2026-12-06 entry on the cutter's
  calibration left it out). The rig names the group set out and the one it keeps away from
  (`gooseWing` on `RigSpec`; the cutter's fore lug, `head`, away from her main lug, `spanker`). In the step,
  that group's sheet goes to the side away from the other's when the apparent wind is 165° or more off the bow
  (`WING_OUT`, the same angle at which a sail carried by the lee is gybed), and comes back to leeward only when
  the wind draws forward of 150° (`WING_IN`), so that it does not cross at every yaw (`wingBrace` in
  `src/sailing/trim.ts`). Set out so, the main lug does not take its wind: it is not blanketed. Not while she
  turns faster than 3° a second (`WING_TURN`): wearing, both lugs go across together. Not with the main lug
  furled: there is nothing to wing out from.
- **The model's sail draws alike on either side** (its table reads the angle off the chord, either face), so
  blanketing is the whole of the gain; the thresholds come from practice, not from a crossover in the model.
- **The cutter's running targets are kept** (3.75 knots in force 3, 4.75 in force 4, ±0.75, as her others).
  Dead before the wind she makes 3.45 and 4.95 knots, from 3.24 and 4.75. Her hull and rig are not refitted.
- **The lugger and the chasse-marée are not goose-winged**, though they take the cutter's rig: decked vessels,
  whose great lugs were not set one each side; their running is not among the targets scaled from the cutter's.

## 2026-12-14 (T63: a merchant running for the fog runs until she reaches it)

- **A merchant running for the fog runs until she reaches it** (the user's UAT, 2026-12-14: the Jeune Adèle lay
  to three and a half kilometres short of the fog when she lost sight of the sloop, and stayed there). Losing
  sight of the sloop stops her only when she is in a fog bank herself (`IN_FOG` in `src/orders/convoy.ts`, a
  stand-in: a ship made out no further than two cables from her). Out of the fog, she would stand on for it.
- **"Every man for himself" sends the convoy running for the fog.** A merchant lying to, gathering on the brig
  or in company who can read the signal (within `COLOURS_READ` of the brig) makes all sail for it. No master
  disobeys it: it frees him, and no dice are drawn. One already lying to in the fog stays there. The officer of
  the watch tells it only when our people can see her.

## 2026-12-14 (T58: towing our own boats astern)

- **Our own boat towed is never a question** (the user's UAT, 2026-12-14): "tow the cutter behind us" can mean
  only one thing, the cutter hoisted out (if she is aboard) and veered astern. The lexicon reads it, with "behind
  us", "astern of us" and "it"; Jev torn between `tow` and `hoist_out_boat` with one of our boats named reads it so
  (`decide.ts`); the model's hoist-out of a boat followed by her tow is the one order (`towedOnce`, `model.ts`).
- **Two boats in one order are two orders, one after the other.** "Tow the cutter and jolly boat behind us" is split
  into the order for each boat (`ourBoatsJoined`, `interpret.ts`), for every order to a boat. One boat is worked
  in the tackles at a time, so the second waits her turn (`BoatsState.next`, `queueHoistOut`) and is hoisted out
  when the first is done. One boat waits at most. Towed, she lies on her own painter astern of the first
  (`holdTow`): the period's way of towing boats astern was a string of them, one behind the other.

## 2026-12-14 (T49: the officers named in their lines)

- **The officers speak by name where the level names them** (the user, 2026-12-14): the first time each
  speaks in a game, "Mr Robert Ashby, first lieutenant: ..."; after that "Mr Ashby (1st Lieut.): ...";
  the call "⚑ Answer Mr Ashby: ...". The short posts are the period's (`docs/references/officers-named.md`):
  the Gazette and the logs shorten the lieutenant ("Lieut.", "1st Lieut.") and write the master, surgeon and
  boatswain in full after the name, so those keep their posts in full. The officer of the watch (no watch
  bill), the signal midshipman, the lookout, the carpenter and the sailmaker keep their posts, and so does
  every officer in working up, where none is named. The names are put in at one place, where the session
  hands its lines out, so a line is built as before and only its speaker changes: with the names taken out
  every line is the same.

## 2026-12-13 (T37: clear away the cutter)

- **"Clear away the cutter" is an order of its own** (the user, UAT 2026-12-13): the first stage of hoisting out
  done in advance, the boat left cleared away aboard until she is hoisted out (from the hook on, about five
  minutes from the booms instead of eight) or secured. It is the `hoist` intent with the way `clear` (and
  `secure`), as T33 added `down` to `bend`, so no new intent waits on the re-record. In the exercise of
  following the cutter, clearing away starts the clock, so that the exercise's time is unchanged by it.

## 2026-12-13 (T35: boats at davits)

- **A boat at davits is lowered, not hoisted out** (the user, UAT 2026-12-13). Each boat of a class says where
  she is stowed; the Albatross's cutters hang at the quarter davits and her jolly boat at a stern davit, so
  they are in the water and manned in about three minutes, not eight. Hoisting in to davits is about two and
  a half minutes. The Apollo's boats stay on the booms. The figures are the research's (ships-boats.md,
  section 6); the sea and the dice of a stove boat apply as from the booms. One boat is still worked at a time.

## 2026-12-13 (T34: the call for orders after an officer's question)

- **The ⚑ call for orders does not put an officer's question twice** (the user, UAT 2026-12-13). Just
  after he has spoken, it says only whom to answer: "⚑ Answer the first lieutenant: yes; no; or a new
  order". When the question was asked earlier and is not among the lines printed with the call, the call
  puts it in full, as before. "Your orders, sir?" is unchanged. The test is the question's identity
  (`inquiryKey`) against the one standing when lines were last printed, and a line of that officer's
  among those printed now, not a match of his words: his spoken question is worded differently from the
  call's ("Shall I take them in?" against "Shall I take in the studding sails?").

## 2026-12-12 (T25: `resume` at an officer's question)

- **Replaced 2026-12-17 (T95, above): `resume` at a question now asks it again.** Kept for the record:
- **`resume` at a question stays a no, and every plain no now says what is declined** (the user,
  2026-12-12, from the pre-UAT playtest). The playtest read `resume` as "carry on" (which is a yes) and
  lost a change of colours without noticing, because the answer was a bare "Aye aye, sir". Now: "Aye
  aye, sir. We'll not set all plain sail." (`declinedWords` in `src/present/view.ts`). The help and
  `officers.md` say that `resume` at a question answers it no.

## 2026-12-12 (the captain's view overnight, T17: the pitch setting and the position)

- **The pitch setting (T4)** has three steps on F8, as it is, eased to a third, and steadied, rather
  than an on and off switch: a third keeps the sense of a seaway without the swing. It changes only
  the picture of her own ship; the roll is not touched (the user asked about the pitch).
- **"What's our position?" (T5)** is answered from the master's reckoning, never the truth, and
  reckons from the last fix, or failing one from her departure where the reckoning began. Ushant
  is not used as the known point: the first command's sea is placed at the default origin, off
  Plymouth (`DEFAULT_ORIGIN`), so a distance from Ushant would be about 90 miles and wrong for a
  fight on the Breton coast. Placing that level's origin on the Breton coast changes its frames,
  so it waits for the user (T17's questions).
- The ask subject is written into Jev's verbs and the model's kinds now, unrecorded, as `sight`
  and `prizes` were: the coverage test's `WAITING_FOR_RERECORD` is kept by intent kind, and `ask`
  already has its verbs, so the queue entry in `rerecord-queue.md` is what holds it.
## 2026-12-12 (T16: the engine made quicker from profiles, the game unchanged)

- **Measure by profile, keep by golden.** `./scripts/test.sh profile` (`scripts/profile.ts`) runs the
  bench's cases, par, the first command (both kinds of damage), the sham fight and a sail-table ladder
  under the V8 profiler. Each change was taken from its list, and every golden hash was checked after it.
- **A search made quick scores the same candidates in the same order, or provably loses none.**
  `liftBrace` scores only the braces near where the wind lies along the chord. The ones it passes over
  are bounded below by the table's least Cn past that point, with margins of 1e-9 in Cn and 1e-6 degrees,
  so they could only lose. The drive search keeps its coarse grid's sines for each pair of stops. Each
  is tested against the long way with `toBe`, never `toBeCloseTo`, over every class's rig and tables of
  odd shapes.
- **What every ship of a class shares is kept for the class, frozen** (`presetPlan`, `billFor`, the guns
  never worked, the chase guns, carry, `gunReach`). Frozen, so a reader that changes what it was given
  fails loudly instead of altering the next reader's. The functions that gave a fresh object
  (`resolvePreset`, `quarterBill`, `ensureGuns`) still do, for callers that change it.
- **Not done, and why:** `stepShip`'s own body (`step.ts`) and `stepWorld`'s (`world.ts`, with the world
  copied by `structuredClone` for the reckoning) are now the largest shares. They are held for the
  first command's task 5 until after the UAT. Bounding the drive search by blocks would cost about what
  it saves. A faster `cn` lookup by index would cost a WeakMap read for each call.
- **The game runs under Node's own type stripping** (`node scripts/golden.ts check` passes all 15),
  which drops `tsx`'s `__name` wrapper for each closure (3 to 5% of a sailing case under `tsx`).
  The start command is left on `tsx`: changing how the game is started is the user's call.

## 2026-12-11 (balance and spares, part 3, as built)

- **Storm canvas is bent in place of the ordinary sails, not added as sails of its own** (C8). The
  period bent storm staysails on the same stays and the storm mizzen or trysail on the same gaff, and a
  flag on the sail's state leaves every class and sail table as it was. A storm sail spreads three fifths
  of the staysail's canvas (under half the spanker's) with a twentieth of its hazard of splitting. The
  "lying to" plan waits for a regeneration of every table (question 17).
- **An enemy firing on her presses her** (C7). Within her long reach, an enemy presses a ship when
  closing, within half the reach, or firing on her. Without firing, the gun-brig hauled off to refit while
  chased under fire just outside half her reach. The French captain's refit and bending at quarters, and
  the first lieutenant's offer to haul off, all read the one function.
- **A refit ends the captain's plan** (C7). He chooses afresh once refitted or pressed again, as when a
  lost ship is sighted again, so the choice is not counted as a routine review.

## 2026-12-11 (the user's decisions by interview)

- **Questions go to the user by interview, and the answers become tickets** (the user, 2026-12-11:
  "this method is working to get answers from me"). The questions files under `docs/review/` had
  fallen behind; asked a few at a time, with a recommended answer first and room for the user's own,
  about fifty were settled in one sitting. A consultant session runs the interview, keeps the answers
  in `tickets.md`, and hands the tickets to the building sessions only between the user's UATs, so
  what the user is testing does not change under them. Any session that sees questions piling up
  suggests starting one. The practice is written down in `the-consultant.md`.

## 2026-12-11 (par hidden everywhere)

- **Par is never shown as a number** (the user, 2026-12-11, after "can be an undisclosed number for now"
  on 12-08). Gone: the status and `course` line ("par: ..."), the master's "That's four minutes inside my
  own time", and the god view's par in the HUD, the board and the trial panel. Par still sets the time
  allowed, the grades and the letters. At the finish the master says it in words: "Smartly done, sir"
  inside par, "A fair time, sir, though it can be done quicker" within the creditable 15 per cent, "Slow,
  sir" beyond. The frame still carries par for tests and tools (`ways`, `stages`, the match reports),
  which are the developers' and not the player's.

## 2026-12-11 (fewer dice in the grapnels)

- **The grapnels' dice are narrowed, every boarding's and par's** (the user's choice of the three ways
  on in `the-smart-way.md`, "The close work: tried, and not landed"). Lying steady alongside, the
  forecastle and the quarterdeck throw together, each until its grapnel holds; otherwise one at a time,
  as before. Par's time after "Alongside" fell from 110 to 185 s to 110 to 170 s. The intercept still
  does not beat par at every seed: its long boardings are spent lying off or with way between the
  hulls, which is the close work's, not the dice. Pairs whenever in reach, and two from each end, were
  measured and not kept (the-smart-way.md). The merchant boarding (`board-prize.ts`) draws no dice and
  is unchanged.

## 2026-12-11 (balance and spare sails: the user's answers)

The user's answers to `docs/review/balance-and-spares-questions.md`, given through the interviewing
session, with the go-ahead to build them (`balance-and-spares.md`, part 3).

- **Kept as built:** balance only with damage aloft (Q1), the thresholds (Q3), the overshoot lock (Q4),
  the master asking at once in a fight (Q11), only split sails shifted (Q12), who decides (Q8).
- **The rudder is charged for the helm she carries** (Q2): drag growing with the angle and a stall. The
  first-command session builds it after its close work, since every sail table is regenerated for it.
- **Storm sails** (Q5): storm staysails and a storm mizzen in the ships, a trysail and storm jib in the
  brig, with their own sail plans for a gale.
- **Hove to stays 0.8 of the time** (Q6): the research's estimate, not twice as fast.
- **Bending is faster for good crews** (Q7): a crack crew shifts a topsail in about 8 minutes, an average
  one in about 17.
- **French lockers** (Q9): fewer spares in the lugger and chasse-marée, none in the merchants.
- **The French bend in action by their captain's judgement** (Q10): out of gunshot, or with the enemy not
  pressing.
- **"Get the spare topsails up"** (Q13), offered by the first lieutenant when clearing for action.
- **Hauling off to refit** (Q14): the first lieutenant suggests it when the rig is badly cut and the enemy
  is not pressing; the coded French captain does it too.
- **The rigging's times from the research** (Q15): a stopper 2 to 5 minutes, a shroud or stay knotted 15
  to 30, a brace rove anew 5 to 10, and the hove-to saving.

## 2026-12-11 (the convoy orders: the first command's second batch, the user's answers)

The user's answers to questions 11 to 17, 19 and 21 of `docs/review/overnight-2026-12-11-questions.md`,
given through the interviewing session; the plan is `the-convoy-orders.md`.

- **Firing under no colours is judged as firing under French ones** (question 11). With the French in
  sight (or the target French) and no colours flying, the first lieutenant asks before the guns fire;
  a gun fired so is the same stain, and the Admiral supersedes him. The letter says "while no colours
  were flying", the career's stain "fired under no colours". A sham fight between King's ships asks
  nothing.
- **A ruse seen through keeps the time already bought** (question 15). It buys nothing itself, the
  signal midshipman says she has seen through it, and no later ruse buys more. Before, it set her
  answer half a minute off, which could undo the earlier ruses' time, silently.
- **Progress reports give the time alone; the bell only when it is struck, at the half hour**
  (question 21).
- **A gun to leeward is a sign, not firing** (question 19). Fired with no shot, it is not firing under
  false colours. Under French colours it tells the French nothing, and against the private signal it is a
  fourth ruse (a minute, the same halves and chance of being seen through; the midshipman's "gain time"
  never chooses it). To windward, or under our own colours or none, it is heard as any gun.
- **The prizes and the boats** (ticket T24, 2026-12-12): no escort tries to retake a prize under our guns. A prize
  hove to by our signal keeps her standing orders. "Close" brings her within a hawser's pass. Each boat's officer
  is named for his own boat, and a signal to a boat is answered by her alone. A boat pulls under oars to a prize
  she cannot fetch under sail. Oars only to windward, because the seed 1 demo is marginal (tickets.md T24, Q1).
- **The escorts board a beaten sloop** (ticket T22, 2026-12-12): the nearest escort that knows her lays her aboard
  (eager at once, careful after five minutes), her captain's plans, reflexes and standing down put by; the other
  keeps to the merchants. A slack sloop is pressed, not boarded.
- **The sailmaker begs for hands** (ticket T7): with two sails or more sent down to him; four hands double his
  pace (ESTIMATE). The god view's damage panel lists the work in hand.
- **"Fire the bow chasers" is the chase guns alone** (ticket T14): the broadside holds, loaded; a fire order of
  its own (`how: "chasers"`), no longer read as fire as they bear.
- **Towing's answers** (step 13; towing.md Q2 to Q7): the parting line kept; a hulk is unmanned, or manned with
  neither sail nor rudder; the master shortens sail a step in a 2 m sea and holds the helm to half its travel
  while towing (in tow.ts, agreed with first-command); prizes tow by signal; our boat is veered astern on her
  painter; the first lieutenant offers a tow to a prize or consort near us that cannot make sail. The hawser
  is veered to the distance between the ships when it is made fast.
- **The convoy judges by sight, the search by character** (step 9): out of sight a French vessel makes
  out nothing of the sloop but her guns; an eager captain searches 45 minutes and sweeps, a careful one
  15, then back to duty, listening for our gun (5 miles) or bell (a mile).
- **Escorts retake prizes** (step 10): under an escort's guns, within two cables for two minutes, a prize
  crew of five yield; an escort goes for a prize only when it is under half as far as the sloop and the
  sloop is out of her reach, and pressing a beaten sloop comes first.
- **Chase guns by where they stood** (step 11, the research in `chase-guns.md`): open-deck bow chasers
  bear from across the stem to four points on their side and are swamped in a heavy head sea; bridle
  ports (gun decks under a deck: the Thames) bear right ahead and are shut in a seaway. The gun-brig
  has one long 6 forward. Coded captains shift chasers only in a chase (both ships running the same
  way), never in an exercise. The retreat sends chasers back.
- **A sloop taken** (step 8): beaten (three in five down, six feet in the well, or unmanageable) with an
  escort within a cable for a minute; a slack sloop (silent and not closing five minutes) is pressed too.
  The letter from a French prison and the court martial follow the user's answer.
- **Repairs by order, the hands to spare first** (step 7): a third of the sail trimmers at quarters are
  surplus and thin nothing; fothering and fishing take twelve men, the boatswain six. The carpenter and
  the boatswain ask through the first lieutenant; the men go only on the captain's yes.
- **A struck vessel laid aboard is hailed to sail on first** (step 4): the master's close work, which
  this batch does not change, cannot range up on a vessel at bare poles with her head wandering, so she
  is hailed to put the wind on her quarter under her fore lug and mizzen. The first lieutenant then
  grapples, lashes her, sends five men across and casts off, each unasked.
- **Three more answers** (the user, 2026-12-11): a captain who loses his enemy in fog searches by his
  character, then goes back to his duty and heaves to and listens or keeps station (step 9); the
  gun-brig has a chase gun forward, the lugger and chasse-marée none; the retreat returns the chase guns
  to their broadside ports in the minutes a shift takes (step 11).
- **The jolly boat sails as the cutter, slowed by a drag** (question 14 and the user's answer): her own
  class waits for the shipyard. She is drawn at her size (16 of 25 ft), carries five men and one prize
  crew of three, and the drag acts along her keel only, so she points as high (a drag against her leeway as
  well made her sag far to leeward). In use in the Albatross and the Apollo.
- **Being taken is a defeat with a court martial** (the user's answer): he writes from a French prison;
  honourably acquitted if she fought (the career goes on, with the stain "lost his ship"), dismissed if
  she was taken without a fight (the career ends).
- **Two more steps from the user:** coded captains use the chase guns when chasing or chased (not in the
  exercises), and orders for the wreck of a fallen mast ("save the wreck", "cut away the wreck" with more
  hands; cutting away unasked stays the default).
- **The user added two steps** the same day: the convoy judges the sloop by what each vessel sees, in fog
  too (as T2 did for other commanders), and escorts may retake prizes (moved forward from the roadmap's
  later realism).
## 2026-12-11 (the master's close work: the user's answers to overnight questions 6, 8 and 9)

- **Q8, where the close ends.** The user: "When in combat, he should steer to the quarter if possible, and
  avoid getting raked. When steering to a buoy or cutter or non-enemy he should steer beam-on." Built: the
  close's line swings round her over its last ten cables, to 160 degrees from her bow (her quarter, abaft
  her broadside's arc of 45 to 135 degrees) for an armed enemy, to her beam for anything else. Inside her
  arc and her guns' reach he does not go about and keeps her four points off his bow and stern. An armed
  enemy is another nation's armed ship, or the ship our guns fight; a prize is on our side
  (`src/orders/enemies.ts`). Kept: the hoy's laying aboard and the cutter's following are other orders,
  and do not change.
- **Q6, she is astern and coming on.** The master's choice: he heaves to (or slows) and lets her come when
  he holds the weather gauge, and turns toward her when he does not.
- **Q9, a sail order during a close or chase.** It keeps his close or chase and changes the sail he carries.

## 2026-12-11 (S6: the crew sized for a brig, on the user's direction)

- **A class may carry its own crew figures where the frigate's do not fit:** `spillLadder` (the order the
  master spills sails to keep a speed), `answers` (how long she takes to answer a change of sail) and
  `lanes` (a sail worked by a party other than its mast's topmen). Left out, every class works as the
  Apollo does, so no frigate changes. They are crew matters, not sailing ones: left out of the sail
  table's fingerprint.
- **The brig spills from aft** (staysails, main topsail, boom mainsail, fore topsail, headsails). The
  frigate's ladder begins with the mizzen topsail aback; the brig's main topsail aback stopped her dead
  close-hauled and was not kept.
- **The close asks her best while she is behind her station:** without a rate, the station slides in at
  four knots and the speed asked stays four knots while it waits for her (question 7 of the overnight
  record).

## 2026-12-11 (powder: 80 rounds a gun, the user's rule)

- **Every ship holds filled powder for 80 rounds of each gun aboard, and shot of every kind
  (round, grape, chain) for as many** (the user, 2026-12-11, answering overnight question 10). The
  shot is not tracked at all; only the powder is counted, and it can run out. The figure is
  `MAGAZINE_ROUNDS` in `src/orders/guns.ts`, given to every armed ship's guns as they are first
  worked (`freshGuns`): ours, the escorts, any armed vessel. A vessel without guns has none.
- **The first command's 8 a gun and the escorts' 6 are gone.** They were stand-ins; the sloop's
  powder ran out at 12:39 at seed 2 with the *Furet* still fighting.
- **The exercises' allowances stay** (the mark's `MARK_ROUNDS`, the sham fight's `SHAM_ROUNDS` of
  blank): they are the Port Admiral's limits for an exercise, not the magazine, and take its place
  when issued. Whether they should change is asked of the user.

## 2026-12-11 (towing: built on the user's direction)

- **Ships towing ships with real forces** (the user, 2026-12-10). The hawser is a damped spring
  applied to both ships in the sailing step; it parts when the tension passes its strength. No
  rule says when it parts: the weather, the sea and the tow's state decide.
- **What the tow does for herself decides how hard she is to tow:** a hulk passes the whole of the
  sea's surge to the rope, a ship that steers 0.6 of it, one under a little sail 0.4 (ESTIMATES),
  and a hulk sheers with her rudder free. A ship under sail is the easiest tow because of that.
- **The sea's surge comes in groups of waves**, so that a hulk's rope parts in a gale and holds in
  a strong breeze.
- **The boat's tow is left as the first-command session built it** (held at a point astern).
## 2026-12-11 (the deck's graphics bench, on the user's request)

- **The page measures itself in the user's own browser** (`?bench`), not a script driving a
  browser: Playwright's Chromium on this VM has no GPU, so only the user's browser can say how the
  page runs. The report goes back to the game over HTTP and is kept in `bench/` where the game runs,
  so it can be read without copying it from the page.
- **Layers are hidden only for the render call**, then put back, so the bench changes nothing the
  page keeps and needs no switch in each part of the page.
- **One scene to compare on:** a recorded command log of the sham fight, checked by a test so it stays
  a ship close on the bow with the guns out.

## 2026-12-11 (bow and stern chasers: built on the user's direction)

- **Chase guns are shifted, not mounted** (the user, 2026-12-10: "keep it simple but bow/stern chasers
  are important for the long term play"). Each class lists which long guns go to which chase port; a
  shift takes minutes, by the gun's weight. They bear about right ahead or astern and are laid on the
  pitch, by the same search for the moment as the roll's.
- **Fired at will only:** never in a broadside, so the broadside logic and its reports are unchanged.
- **Forbidden in every exercise of working up**, as the sham fight's orders already said.

## 2026-12-11 (make for and intercept a ship, ticket T3: built on the user's direction)

- **"Make for" a ship is a chase, and "intercept" is a new order** (the user, 2026-12-10: "a very
  useful command that is needed both for the ship and to signal to other ships"). Both are one order
  kind, `chase`, sailed as a route of one leg whose point moves each step, so the pilot's beating and
  the god view's aim serve unchanged. Making for a mark is left exactly as it was.
- **From what the ship knows:** where she is by her book, how she moves by the watch's figure; until
  the watch has one, intercepting steers for her as she lies. Lost, he stands on for her reckoned
  place and says so once.
- **A meeting point to windward is beaten up to, not refused** (a question for the user).

## 2026-12-11 (balance and spare sails: built overnight on the user's direction)

- **The master keeps a damaged ship balanced with the sails** (the user, 2026-12-10: "loss of sails in
  the front of the ship need balancing both with rudder and set of sails, and vice versa ... come up
  with improv solutions and test them against the various ships we have on all points of sail").
  Built as a rule read from the helm she carries, not a table of cases: the farthest sail from her
  pivot on the side that overpowers her is taken in, one at a time; a whole fore-and-aft sail on the
  other side is set first where it can be. Proved on every decked class (`balance-and-spares.md`, B2).
  He acts only once she is damaged aloft, so every undamaged game is unchanged (question 1).
- **Spare sails work like the pumps** (the user's direction): at quarters the topmen of the mast come
  off the sail trimmers to bend a new sail, through the work parties shared with the pumps
  (`src/orders/parties.ts`, agreed with the first-command session). With the sails his and out of
  action the master shifts a split sail himself; otherwise he asks.
- **Two suits, not light, regular and storm suits** (the research, `docs/references/spare-sails.md`):
  a King's ship carried one suit bent and one spare in the sail room; storm sails were separate
  sails. The game carries one spare of each sail but the royals and studding sails. The user's guess
  of three suits of each is question 5.
- **Hove to, the work aloft goes a fifth quicker, not twice as fast** (the research's estimate: no
  source measures it; the user guessed twice). Question 4.
## 2026-12-10 (the deck drawn, overnight: choices made for the user's review)

- **The deck page may draw richly, but only from the frame** (`the-deck-drawn.md`). The sea, the
  ship, her people, the wakes and the sounds are the page's alone: they read the captain's frame
  and the ship's shape, never draw from the world's chance, and change nothing in the game. The
  game's side gains only what the picture needs to be true (the guns at their ports, her boats, her
  nation and colours). The page's sea does not move the ship; her motion stays the game's.
- **Play wins over the period where they conflict on deck.** The hammock nettings are left off the
  after quarterdeck and the captain's place is held well inboard, because drawn true they hid the
  sea abeam from his eye. Two men are drawn at each gun, not the full crew. Both are in the
  questions file for the user to overrule.
- **"A green-screen type ocean" read as the cinematic grey-green sea**, not a chroma key; asked back
  in `docs/review/captains-view-questions.md`.

## 2026-12-10 (real damage and the private signal: the user's answers)

- **Real damage: every proposal in `real-damage.md`'s questions is agreed** (the user). Each level
  sets umpires or real damage and a flag overrides it; what is seen from the quarterdeck is decided by
  each class's deck plan; a rough count of men down from the first lieutenant in action and the
  surgeon's count after; the carpenter sounds the well every ten minutes in action and when ordered;
  of the enemy only what can be seen; the French captains learn their own damage with the same
  delays and strike by decision. Taken as the go-ahead for the plan, built step by step from step 0.
- **The pumps** (the user's direction): the men stay at the guns until the captain orders otherwise;
  the carpenter presses the first lieutenant for men for the pumps, again and again, while the water
  is rising in any meaningful way. Each ship has one or more pumps; each needs a least number of men
  to work at all, and more men, up to a limit, pump more. So the quarter bill gains a pumping
  station, and there is a way to take men off other work to man it. Written into `real-damage.md`,
  section 4.
- **The private signal is built, with ruses to gain time** (the user: "for this session, which is
  very Aubrey-informed"). An escort tests a stranger closing her convoy with the private signal; the
  sloop has no answer. On the right orders she can buy a couple of minutes: run up wrong signals
  slowly and in confusion, foul the signal halyards, hoist and lower confusing flags. The orders will
  be said in many ways, so they go to Jev and the model at the re-record; the lexicon reads the plain
  ones until then. Planned in `the-private-signal.md`.
- **Role play and period colour are wanted** (the user): "the kind of role play and color I'm hoping
  we can continue to discover and add into the missions." Ruses, period practice and the officers'
  voices are part of each mission's design, not decoration; propose them as they are found.

## 2026-12-10 (the chart table: a first build of the captain's chart)

- **The chart is brought forward and built now** (the user: "Implement the chart plan"), as
  `the-chart-table.md`, steps CT0 to CT9. The reason is the captain's view's UAT: the deck shows
  no goals or progress, and no picture of where the ship is, both of which the god view gives as
  truth. The rest of `captains-chart.md` (rapport, the period instruments by hand, fixes by the
  player, the master laying off a course) stays after milestone 6.
- **The user's direction on the first draft:** marks are pencil and are rubbed out by the captain
  (one at a time, or all older than a chosen time), not faded; at the baseline there is no dwell,
  so the chart is as fresh as the deck each time he leaves it; the time between the quarterdeck
  and the cabin is a figure on each class (8 s in a brig-sloop, 15 s in a frigate), so bigger ships
  are harder to command from below; orders given below are shouted up and heard at once. Only the
  captain rubs out; bearings stay true; the first lieutenant's warnings show on the orders panel.
- **Going below is a session command, not an order through the parser:** it moves the captain,
  not the ship's company, and needs no re-record. So are the eraser's commands.

## 2026-12-10 (the first command: the user's UAT direction for the convoy)

- **The first UAT of the first command set six things to fix** (the user): warning shots, one gun
  aimed ahead of her; a surrender model for merchants; every merchant gathering in line with the
  escorts; the two near merchants joining the sloop in line astern under French colours and
  striking when they see through it; the cutter sent to take possession; the escorts turning
  hostile on that and firing from long range, while holding fire when a French ship is in the line.
  Planned in `the-convoy-and-the-summons.md`, which refines phase 2 of `the-first-command.md` for
  this level. The user is playing this level and directing its fixes, so it does not wait for the
  sham fight's UAT gate.
- **The user's answers and go-ahead** (same day): the escorts turn hostile on any gun heard and any
  colours they can see; a real convoy whose merchants keep the escorts between themselves and the
  *Pelican*, so the escorts must cover them and cannot keep to long range (the slow-merchant,
  fast-warship problem of real convoys); a warning shot without quarters only from the two long
  sixes; "beat to quarters, quietly" understood, as colour only; the foremost guns serve as chasers
  and true chaser physics wait. Written into the plan's sections 1, 1b, 3, 3b and 6.

## 2026-12-10 (the captain's view, UAT)

- **Playwright is a dev dependency** (the user, in UAT). It was installed with `--no-save` so as not
  to be a dependency, and every `npm install` then removed it, breaking the browser tests and the
  pictures until it was put back by hand. Dev dependencies are what `npm install` brings on a
  development machine and what `npm install --omit=dev` leaves out, so it costs nothing where the
  game alone is wanted. The npm package fetches no browser: `npx playwright install chromium` is
  still run once, and again after an upgrade.

## 2026-12-10 (the first command: a first playable form overnight)

The user, going away for the night: "try to work through as much of this scenario-level as you can
overnight ... Maybe you'll have something playable by tomorrow!" The plan gates phase 2 (the
convoy, belief, boats, prizes) on the UAT's fixes; this is read as leave to build a first form of
it now, with every stand-in said, and nothing in the plan closed by it.

- **A first form, not the plan's phase 2.** Belief is coded by range and colours; possession is
  lying by for a minute (no boat); damage is the umpires' rulings. Each is replaced by its plan step
  when that is built. The open questions are in `docs/review/first-command-overnight.md`.
- **The first lieutenant asks before the guns fire under false colours,** rather than the game
  refusing the order or firing silently: the period required a ship to hoist her own colours before
  firing, and an officer would say so. Told no, he fires; it is remembered, and the captain is
  superseded at the day's end (the plan: firing under false colours ends the career).
- **A fire order naming a vessel lays the guns on her, out of a trial.** In a trial the orders name
  the target and a different one is refused, as before.

## 2026-12-09 (the captain's view brought forward: the user's direction and five answers)

The user asked whether the playable view should move up the roadmap: he does UAT in the god view,
levels are now being built, and each would have to be judged again for a player under fog of war.
Plan: `the-captains-view.md` (CV0 to CV12), waiting for his go-ahead.

- **A first build of the captain's view is built now,** in its own worktree, not after milestone 6.
  God-view UAT of the simulation (physics, rules, the officers' words) holds in any view. What must
  be judged again is whatever was tuned to what the player knows: par, the smart ways, how hard the
  opposing captain is, and whether the officers tell the captain enough. The first command (fog, a
  sail made out by stages, false colours) cannot be judged in the god view at all.
- **"It needs stable engine interfaces" no longer holds it back.** The engine has what the view
  draws. What it lacks is perception, which the first command was about to build for the text game
  alone; built to the view's requirements, it is built once.
- **The first build is narrow** (the user took the recommendation): the captain's frame, visibility
  and sighting, the quarterdeck with free look, the glass, ghosts, a few period instruments, and the
  command line and the officers' words in the page. Left as designed for after milestone 6: the
  stations off the quarterdeck and their delayed orders, the captain's eye, rapport, wrong reports,
  the chart, pointing, the order wheel, sound. Going aloft is left out on purpose: without its cost
  it would be a free advantage taken away later.
- **Fog and sighting in stages move from the first command to this work** (its steps 8 and 15, and
  how the captain makes out a vessel's colours from step 9). Colours as ship state and the orders
  to hoist them stay with the first command.
- **No error by chance at the competent baseline.** A report is limited by what is out of sight, by
  its age and by period precision. Chance and wrong reports come with the officers' skill in
  milestone 3, at the cost of a second pass over the balance then.
- **Procedural, flat-shaded art in a period print's palette.** No hand-made art, no realistic water.
- **No chart in this build.** The god view gains a layer of what the ship believes, over the truth,
  for UAT. It is not a play surface: a live map with a fog filter was rejected in
  `captains-chart.md` and stays rejected.
- **Decided in writing the plan** (the user may overrule any): the frame is relative to the ship and
  holds no position on the earth; a lost vessel is placed by the master's reckoning, which has no
  error until milestone 5 gives it one; where the captain stands on the quarterdeck costs nothing
  and is not world state; the glass magnifies and identifies nothing, the ship's officers identify;
  existing levels keep a 4-mile visible distance so that no golden hash or par moves; the view is
  served at `/deck/` by the `--viz` server.
- **A standing cost, accepted:** from CV5, a feature that adds something the captain could see or be
  told lands with its entry in the captain's frame as well as its god-view layer, and all sight is
  asked of one function, `clarity()`.
## 2026-12-09 (who is speaking)

- **Every line said to the captain begins with its speaker's name** ("Master: Steady, sir: ESE."),
  the user's request: the officers' questions and the signals named their speaker, but most reports
  and every acknowledgement did not, so the captain could not tell the master from the first
  lieutenant. One module, `src/present/speaker.ts`, says who speaks: `eventSpeaker` for each event
  (a table by event type, the master by default), `orderSpeaker` for an order's acknowledgement, and
  `spoken(who, line)`, which puts the name first unless one is there already.
- **Who says what.** The master: the ship's sailing, its orders and reports, the wind, the marks
  and the trial's clock. The first lieutenant: quarters, the guns, the powder, the boats, the
  grapnels and boarders, the board and the close of the day, the tally at the mark. The officer of
  the watch: "Beg pardon, sir?" and the call for orders ("⚑ Officer of the watch: Your orders,
  sir?"), touching or about to touch, and what he sees of the enemy. Two speakers the gunnery plan
  named are now shown (gunnery.md, section 8): the lieutenant of the main deck (his guns bear, are
  loaded, fall short or over, the fall of a broadside, ports awash) and the umpire. The gunner is not
  given his own name: the first lieutenant says "The gunner reports...". An officer whose question
  is answered replies himself, whatever the order he then carries out.
- **A test holds it:** `test/cli/speakers.test.ts` plays every scenario through the golden check's
  orders, and fails on any printed line that says "sir" without a speaker. A new event's report goes
  to the master unless `EVENT_SPEAKERS` names another.

## 2026-12-10 (the shot allowed fired: the first lieutenant offers to cease fire)

- **When the 88th shot is fired at the mark, the first lieutenant says so, and with the guns still
  firing he offers to cease fire** (the user, after the cap: "This would make the level nicer to play
  with fewer mistakes"). Firing as they bear, the guns went on after the exercise ended, spending the
  powder on rounds that count for nothing. A finding of his (`allowance-fired`), raised at once; its
  proposal is a new order, `cease-fire`, which the captain's "yes" carries out. With nothing firing
  (the 88th fired in a broadside) he says it and asks nothing. The offer to beat the retreat waits
  until the guns have ceased.

## 2026-12-10 (what the guns hold, asked)

- **The first lieutenant answers "which guns are loaded?"**, asked by the user in play and left
  unanswered: what each side's guns hold, the side named first, the powder left, and at the mark the
  shot fired of the 88 allowed. A new `about` of the `ask` intent, with an optional side.
- **The lexicon reads it now; its Jev verb and model kind wait in a queue for the paid re-record**
  (`docs/review/rerecord-queue.md`, the user's direction). A new verb or kind changes the key of every
  recorded answer, so wiring them before the run would leave every recorded Jev and model line of the
  suite skipped. Questions the lexicon cannot place go to Jev and the model as before, and are
  answered as a question not understood until the run.
- **"Have", "has", "tell" and "report" open such a question only before "we" or "me"**: "have the
  guns loaded, if you please" is an order to load, and the fixture's trap caught it.

## 2026-12-10 (the mark: four broadsides and no more)

- **Only the first 88 shot fired at the mark count, and its fall ends the exercise.** The user asked
  whether loading both sides was a cheat: it was. Both sides' guns hold a fresh charge once cleared,
  so firing both gave 110 rounds against 88, and once the time stopped grading the old answer
  (the clock waits for those rounds too) no longer cost anything. The cap follows the orders' "four
  rounds for every gun of one broadside", which now add "no shot beyond these will be counted".
  The other ways considered: drawing the charges of the side not fought (the side is not known as
  she clears), or issuing less powder (it would cut a one-sided captain's rounds).

## 2026-12-10 (the mark, from the user's second UAT)

- **Rounds left in the guns no longer bar "highly creditable".** The user put 6 on the mark and was
  graded creditable, because they ran the guns in with 22 starboard rounds unfired. That rule stopped
  a player finishing quicker by not firing; once the time stopped grading, unfired rounds only cost
  the hits they might have made.
- **The mark's orders say it is a trial of accuracy, not speed**, and that the rounds need not all
  be fired from one station: the user's direction, to hint at the smart way. They no longer carry
  the Admiralty's "all possible dispatch", which urged the opposite; the due regard for the ship stays.
- **The first lieutenant says when a side is out of powder** ("The larboard guns are out of powder,
  sir: each has fired its last round. The starboard guns have twenty-two rounds in them still."),
  once each run-out gun of the side has fired its last with the allowance gone. The user asked for it:
  they had asked the ship which guns still held a round, and no officer could answer.
## 2026-12-10 (colours)

- **Colours are plain state on each vessel:** her nation (absent: British) and the colours she shows
  (absent or null: none). Ships show none until they hoist them, so no existing level changes.
- **Hoisting colours is an order on deck, answered by the signal midshipman.** Hauling down our own
  colours is surrender and is deliberately not read as an order: the game has no surrender yet.
- **An order kind read by the lexicon may wait for the paid re-record for its Jev verb and model
  kind:** `test/command/coverage.test.ts` lists such kinds in `WAITING_FOR_RERECORD` and checks each
  is written in `docs/review/rerecord-queue.md`. Adding a verb or kind changes every recorded answer's
  key, so they are added together before the run (the gunnery session's practice for questions,
  extended to a new kind of order).

## 2026-12-10 (the gun-brig)

- **The gun-brig is the gunboat no. 93 of 1811,** the one Breton gun vessel whose figures were
  found (24.7 m on the waterline, 50 to 77 men, "crank and over-rigged"), armed for 1796 with twelve
  French long 6-pounders and 80 men. Long guns, because French carronades were not a navy gun until
  1804 and the level needs escorts whose guns tell at range. The user may prefer her own ten
  4-pounders (`docs/review/first-command-overnight.md`, question 1).
- **"Over-rigged" means masts too tall, not more canvas for her size:** she carries the brig-sloop's
  canvas for her displacement on masts as tall as the sloop's. Read the other way she outsailed the
  sloop in light airs, against the record of a slow sailer and the plan's need of a faster sloop.
- **Her targets are a tenth slower than Froude's law gives, except running,** where heel costs a
  crank vessel nothing.

## 2026-12-09 (the lugger and the chasse-marée)

- **Hull friction is one figure per square metre of wetted surface for every decked class:** the
  frigates' 4.4, each class held within a tenth of it in calibration (`FRICTION_PER_M2`). Skin
  friction is the same water on every bottom of the period, and it sets a vessel's speed in a
  light air, which the level's force 2 and 3 are. Fitted freely to force 4 and 5 targets, the brig
  came to nearly twice it and the lugger to a fifth, so the chasse-marée outran the sloop in the
  level's weather. The cutter, an open boat, is left out.
- **The brig keeps the frigate's sail efficiency (1.5):** her square sails are the same cloth and
  cut. Fitted freely it fell to 1.2 and she could not hold way pinching at 45° in two cells of her
  table. The brig is refitted under both rules; every target is met and no level uses her yet.
- **The lug vessels' targets are the cutter's scaled by Froude's law, in force 4 and above only.**
  Froude's law holds where wave-making limits speed; in light airs it overstates a longer hull.
  The chasse-marée's speeds are a tenth lower, laden.
- **The decked luggers tack by the ship's tack,** not the boat's (`cls.boat` unset): they stayed
  every time in every wind measured.
- **What the speeds give, in force 3:** the sloop outsails a chasse-marée by about a knot on every
  point; a sound lugger outsails the sloop by a few tenths except running. The record agrees, and
  the scenario's sprung mainmast (pushback 2 in the plan) stands.

## 2026-12-09 (the mark scored)

- **The mark is passed by shot close enough to be called effective, and par is hits on the cask.**
  The user's UAT found the cask too small to grade by: the master's own run put 0 to 6 on it, so a
  well-fought run could fail. Now a shot through a frigate's hull set broadside on the cask counts as
  effective, and 22 of 88 pass (the master never made fewer than 28). Par is a fixed 4 on the cask,
  2 is creditable. The time does not grade; the trial has an hour and a half. The user agreed every
  recommendation of `the-mark-scored.md`, including leaving the gunnery as it is (hove to and under
  way, broadsides and as they bear, measure the same per shot).
- **The smart way at the mark is Broke's distance, by approaches.** Hold fire until within 400
  yards, cease at 300 and bring to again: par two runs in three, against one in twelve for the
  master's way. Its test compares hits, not time. To make it work the master's route to the station
  now comes down the reach, so he never heaves to on the tack that puts the cask on her quarter.
- **The first lieutenant says when the cask no longer bears**, a minute after it leaves every
  run-out gun's arc with rounds in the guns: in 12 of 96 of the user's runs the trial waited silent.

## 2026-12-09 (the last rounds at the mark, from the user's UAT)

- **The mark ends when the captain gives up the rounds left in the guns.** The day's last cartridge
  goes into a gun as it is loaded, so the gunner's "powder's all gone" came while each gun that had
  fired still held a round. The user ceased fire at that report, and the trial could never end: it
  waited for those rounds, and the first lieutenant later offered to beat to quarters again. Now,
  with the powder gone, ceasing fire, securing the guns or beating the retreat gives those rounds up
  and the trial ends when the last shot fired has fallen; the tally says how many were left in the
  guns. The gunner's report says they are in the guns ("That's the last of the powder served out,
  sir: twenty-two guns have a round in them still").
- **Rounds left in the guns rule out "highly creditable".** The time is quick only because they
  were not fired. The hits still count as they are; no other grade changes.
- **Not decided (put to the user):** par's hits are one run of the master's on the same seed, 0 to 6
  of 88, so the hit threshold is mostly luck: the master's own way passes his own par 77% of the
  time. A study of 96 runs is in the handoff log.
## 2026-12-09 (missing stays, the user's question)

- **The spanker boom is hauled amidships as the helm goes down, and its sheet eased once her head
  is past the wind,** in every ship (the user's suggestion; Luce and Boyd's order for tacking
  ship). A sail far aft, trimmed for the old tack, is taken on its wrong side near the wind and turns
  her back; the brig's boom mainsail held her in stays one tack in two in force 4. This replaces the
  first mend of the same day (easing the sheet once the wind was within 6° of the bow): amidships is
  the period's routine, and was as good or a little better in every condition measured. Left
  amidships after the wind, it held her head up: hence the ease.
- **A boom may be hauled to the centreline;** `foreAftLimit` (12°) stays the limit for every other
  fore-and-aft sheet.
- **The master judges a tack the captain orders allowing for the wind's gusts and shifts,** in
  ten tries. In a steady wind he thought certain some tacks that missed one in three.
- **A tack he cannot promise goes ahead with a word, not a question** (the user: "I can't
  guarantee we can make stays under these conditions"). From an even chance up to 0.8 he says
  "I can't promise she'll stay, sir", naming the cause; below an even chance he still asks to wear.
- **Not decided:** the master's own tacks on a route keep the old judgement until par is next
  moved anyway.

## 2026-12-09 (the first command: the career's first level)

- **The career starts as a commander in a sloop,** the Royal Navy's real first command, not a
  rated ship (a sixth rate was a post captain's). The ladder is the Navy's; nothing of O'Brian's
  story is used (`the-first-command.md`).
- **The first level is a scattered French convoy in open water,** after a gale and in fog, written
  by the user: a naval gun-brig, an armed lugger and four chasse-marées. No coast, rocks or
  batteries, which makes it easier to build.
- **False colours are the level's centre** (the user): the sloop may close under French colours,
  must hoist her own before firing, and the first lieutenant notices.
- **Par is both escorts beaten and one merchant taken** (the user). Worse brings disrepute by
  degrees; better brings accolades, and the first level is generous with them. Taking merchants
  while leaving the escorts unfought is a stain on reputation, washed out by a later gazetted
  action.
- **It is a game of reputation, personal wealth and interest, never a score** (the user). Money is
  read in pounds in letters; reputation in letters and the *Gazette*.
- **Working up is a prologue played by another captain,** a post captain who is not the player's
  character (the user).
- **The orders come from an invented commander-in-chief of the Channel Fleet,** who takes a share
  of each prize; Admiralty orders and special service come later with a sound reputation.
- **The player's name is asked for at the start,** with an invented default.
- **This scenario becomes milestone 2's target,** replacing the French-frigate demo.
- **Earlier than the novels** (the user): the year is to be in the French Revolutionary War; 1796
  is proposed, with the ship class to suit (the Cruizer class is too late), both open in the plan.
- **Revision 3 (the user's answers to revision 2):** an Albatross-class brig-sloop in 1796, sixteen
  32-pounder carronades and two long 6-pounder bow chasers; the 32s too heavy for her, a refit to
  24s earned by doing well; bow chasers laid on the pitch. Beaten means struck or disabled
  (foundered: too cut up or too full of water to sail or fight); nothing sinks in this level.
  Firing under false colours, a warning shot included, gets the captain dismissed the service and
  the level cannot be won. The two merchants that close the sloop are the dilemma: the normal way
  (par) keeps the ruse and fights the escorts at carronade range; the smart way takes the two
  merchants first and beats the escorts at range. The sloop is faster than both escorts. A merchant
  may strike to a boat. Working up is framed as a training game for an unnamed post captain.
  **Unit cohesion is the heart of the game:** knowing the officers and people, mutual loyalty and
  respect, an effective team; the boatswain is a named man who may follow the captain. The sloop's
  name (*Pelican*'s real 1796 was in the West Indies), the follower's rating, and bringing unit
  cohesion forward on the roadmap are open in the plan; none blocks its phase 1, which is approved.

## 2026-12-08 (recalling the boat: R1 to R7)

- **A boat is recovered as the period did it: the ship heaves to and the boat comes to her lee
  side.** The user asked whether the ship should have to drift down on the boat; it should not,
  and does not: recalled, the boat sails to the lee side and is hauled in on a line. What was
  missing was the captain knowing she waited (R1, R2), a hail within a cable (R4), and a line to
  a boat already under the lee (R5), which is what the user's own recovery needed.
- **From the order to recall her, a touch is no foul unless it is a hard blow.** The user: "once
  the order to recall the cutter is given, regardless of whether the cutter has seen it, a touch
  of gentle force would not count as a foul." Built through the meant-touch rule, which forgives a
  firm touch too (a knot and a half or less); a touch with no recall made is still a fouling.
- **The first lieutenant offers the recall after three minutes, and asks again after 3, 6 and 12
  minutes** (the user: the first lieutenant, three minutes). A kind of finding may now have its own
  re-ask timing, where its nature would otherwise ask once.
- **The first lieutenant asks to heave to for a recalled boat, and names the side she will come to**
  (the user's request after R1 to R7, R8). She picks the lee side herself; he says it because he
  must rig the boat rope there. He waits three minutes after the master's own offer at the recall
  was declined, and leaves it to the master once she stands by, so that two officers do not ask
  the same thing at once.
- **A boat of ours is not laid aboard or grappled, and is not hoisted in where she lies:** each
  such order is answered "she comes to us" with the offer to recall her, so the captain learns the
  way to do it from the answer.

## 2026-12-08 (following the cutter: the user's UAT)

- **A boat's signal stops normal play once, at the midshipman's reading.** The lookout's hail
  and our recall answered are routine reports. The preparative coming down is routine while the
  master or the officer of the watch keeps station on her, because they turn where she turned,
  and still stops the game when the captain cons, because then it is the moment he acts on. The
  user: "it interrupts 3 times on every flag but only the midshipman's info needs to pause".
- **Following the cutter stays a playable level,** though the master sails most of it once told
  to keep station on her. No balance pass to make the captain give the turns.
- **No working-up level is mandatory** when this becomes a game (roadmap, top).
- **"What was her signal?" is a question to the signal midshipman** (`ask: signal`), read by
  every tier. "Repeat the signal" stays the interrogative to the cutter.
- **"Her" and "the boat" mean the first cutter in the boat orders** whose verb is a boat's alone
  ("send her away", "call her back"), not in "out *" or "get * out", where "her" is the ship.
- **Recovering the boat is the period's already, once the recall is made** (the boat sails to the
  lee side and is hauled in); what is missing is anyone telling the captain she waits for it. The
  plan is `recalling-the-boat.md`, proposed.
## 2026-12-08 (a lucky ball may lose the sham fight; par fought again; the rematch)

- **The better ship may lose to a lucky ball** (the user: "sometimes a lucky ball damages the rudder
  or takes a mast and the superior ship loses"): the coded Apollo's one loss in forty stays.
- **Par is fought again with fresh dice when its fight is lost** (the user chose this of three), so
  par is always a winning time.
- **A lost sham fight offers a rematch** (the user: "mildly ahistorical" is fine): start the level
  again, which draws a new seed and so a new fight; in working up, the next day, under another
  captain.

## 2026-12-08 (V1 to V5 built: a captain who cannot be learned by rote)

- **Each new game draws its seed** (the user: random for players and UAT, fixed for tests): shown as
  the game opens, with how to play it again.
- **A captain who varies takes the rules' choice three times in four,** in strategy and plan only;
  the reflexes are certain (the user). Par's Apollo has no character and takes it plainly.
- **A ship that closes never stands off by choice:** held by her commitment it dragged fights past
  the time allowed, and a raw crew at long range can hardly hit.
- **A plan holds on review while nothing has changed:** the rules choosing otherwise than when he
  took it is cause, and then it gains nothing.
- **Chase guns are not allowed in the sham fight** (the user): the service would see the ships
  fight with their broadsides. Chasers, laid on the pitch, go on the roadmap.

## 2026-12-08 (the coded captain by the labels: L1 to L5 built)

- **The coded rules follow the labelled corpus,** with one departure the user chose: a ship that
  keeps the range goes in to finish the enemy once she is clearly the worse hurt (a tenth of her
  people out of action, and twice his share). By the labels alone (363 of 364 agreeing) the coded
  Apollo, keeping the range, won 17 of 20 seeded fights, lost one (ruled unmanageable) and fired
  away all her blank in two; the old closing rules had won 20 of 20 in 49 minutes. With the
  departure she wins 20 of 20 in 58 minutes, and the rules agree with 328 of the labels (the user:
  "Add the finishing rule", over keeping to the labels exactly or going back to closing).
- **An eager ship that keeps the range engages at three and a half cables,** just outside
  carronade range: at five cables (the old stand-off range) the Apollo fired away her blank before
  the *Circe* was beaten in three fights of twenty.
- **The labels live in `labelled.jsonl` with the facts the rules read,** so they are scored
  without replaying the fight they came from; the live corpus carries none (a label kept by a
  situation's name lands on another situation once the game changes).
- **Hauling off opens the range with her on the quarter,** guns bearing, not dead away (seed 3:
  hauling off twice gave the *Circe* the Apollo's stern); straight away only inside the too-close
  margin.
- **Engaging, a captain turns his broadside to her after 30 s unborne,** within reach (the demo
  at seed 4: the player keeping station on her beam and she on his chased stern to stem for fifty
  minutes, neither bearing); not while closing bows-on until nearly at his range.
- **A coded captain keeps 60 m clear of buoys and boats,** four minutes ahead (par's fight sailed
  over the mark boat, and our master rightly warned of it).
- **The sham fight demo answers the master's raking warnings yes,** as the guide tells a player
  to; a player who follows her dead astern is raked when she turns.

## 2026-12-08 (under way: built, on the user's answers)

- **A course ordered while she lies in irons hands the ship to the master to put her on it**
  (the user: "call for a course bearing while in irons and the master takes control of helm and
  sail to accomplish it"). Ordered when she can sail, a course inside the wind is questioned
  first, and "no" steers it as ordered.
- **His offer when she is stalled is a finding, under the noticing system's rules** (the user:
  "the captain might be in irons for a reason, so continually bugging him every minute is a
  problem"): a minute's grace, then ten minutes after a no, doubling. Never when she was stopped
  on purpose.
- **With the sails the captain's, the master asks before he brails up the spanker** (the user:
  "Yes, asks first"); with the ship his, he does it.
- **"Fill the sails" keeps its meaning** (the yards trimmed to draw); "fill away" is the new order.
- **A re-record of Jev and the model costs about 34 cents** (measured 2026-12-08, 311 calls):
  Claude about 30 cents, mostly output and cache reads; Jev about 4.

## 2026-12-08 (the master as the captain's resource when she is stalled: proposed)

- **The captain stays in charge of what the ship is for; the master is the resource that gets
  her working** (the user: "the goal is to have the captain remain strategically in charge, and
  have the master as a resource to get the ship functioning if taken aback or otherwise
  stalled"). The novels' captain giving every sail order is hard on a new player and not how
  most ships were worked.
- **Proposed in `under-way.md`, not built:** the order "get her under way" (the master takes the
  ship, gets her under command by the pieces that exist, and gives her back); his offer of it
  when she is stalled under the captain's orders; a course she cannot lie questioned when given;
  the remedy for the jib gone; and "what would you advise?". Six questions for the user.

## 2026-12-08 (the master's close work rebuilt for the hoy's intercept: tried, not landed)

- **Not landed.** The user's go-ahead was to rebuild the master's close work on his sail table.
  Eleven variants were measured over eight seeds (`the-smart-way.md`, "The close work: tried,
  and not landed"). Each that helped the intercept made the frigate rub the hoy's side before
  she was fast, in 5 to 14 of 16 runs; the landed code does so in none. A change to the
  master's work that has him sliding onto the vessel he is laying aboard is not one to land
  for the sake of a faster time, though a gentle touch costs nothing by the trial's rules.
- **Why the plan's premise was wrong.** His table's ladders are measured on a steady course
  with the helm in balance. To windward of a vessel he needs the after sails drawing, to luff
  away from her, and several of the table's steps spill exactly those. The ladder that work
  keeps for each side (`the-con.md`, K6) is there for that reason.
- **What decides the hoy's trial is the grapnels.** The time after "Alongside" spans 110 to
  185 s by par, from the throws that miss; the intercept gains 60 to 110 s in the chase. So no
  close work, however steady, makes the intercept beat par by a minute at every seed.
- **Kept:** `./scripts/test.sh stages`, the hoy's trial both ways stage by stage with touches
  counted, for the next attempt.
- **For the user:** a longer chase (recommended now), the table given a ladder for each side
  of a vessel, or fewer dice in the grapnels.

## 2026-12-08 (the user's answers on the smart way, the orders' sail, par and sternway)

- **Running her as hard as she will go counts as a level's smart way** (the user: "That's fine
  if just running the vessel as hard as possible wins"). The four trials that have it are done.
- **The orders leave the sail to the captain in the Admiralty's way, and the blame with him.**
  The user: orders that said "topsails only" would make more sail insubordinate; better the
  vague language by which "the admiralty wanted to shift blame to the captain if he was too
  cautious or too aggressive". So every trial that does not name a sail says: "You are to use
  all possible dispatch in this service, having at the same time a due regard for the safety of
  His Majesty's ship, her masts, her sails and her people, for all which you will answer." It
  replaces "The sail you carry is left to your judgement." in the hoy's, the great guns' and the
  sham fight's orders, and is new in the buoy trials', which said nothing. The narrows still
  says "You are to sail it under topsails.", and the master is still kept to that there.
- **The player is not told that par is the plain way and can be beaten** (the user: "par can be
  an undisclosed number for now, and the failure time is the one the player should try to
  beat"). Nothing was added. Par is still shown where it was (`course`, the master's words at
  the finish, the guide's page on the trials): whether those should go is asked of the user.
- **Sternway is dramatically worse than sailing close-hauled and tops out at about three knots**
  (the user). The hull's resistance astern grows with her sternway (`laying-aback.md`, "L7,
  sternway: built"). Why not one larger figure: it would have to be above ten, and it spoils
  the little sternway that helps a ship round in stays.
- **A yard ordered aback with the wind abaft the beam is not braced,** and the master says it
  would do nothing and advises shortening sail or coming to the wind (the user). The same line
  now answers "lay all aback" there.
- **The master's close work is to be rebuilt on his sail table** (the user: "Yes"), so that the
  hoy's intercept can beat par. Its plan is in `the-smart-way.md`.

## 2026-12-08 (the normal way and the smart way; L6 not landed; L7's figure proposed)

- **Par is the master's run by the normal way, and a trial may have a smart way that a test
  proves beats it** (the user's direction of the same day; `the-smart-way.md`). The game does not
  use the smart way: it is a proof that par can be beaten, and how. `SMART_WAYS` lists every
  trial with its smart way or the idea it is owed, and a test fails if a trial is missing.
- **"Beats par" means a minute or more inside it at every seed tried, with no more touches.**
  Why a minute: the trials' pars vary by tens of seconds from seed to seed, and a way that wins
  by less is not one a player could count on.
- **A way that was tried and does not beat par is kept as a candidate** (`CANDIDATE_WAYS`), not
  deleted, so `./scripts/test.sh ways` can measure it again after a change.
- **The hoy's intercept is a candidate, not a smart way.** It is up with her a minute or more
  sooner at every seed and finishes the trial from 98 seconds outside par to 145 inside it.
  Par was not bent to make it win. What it needs is the user's to choose (`the-smart-way.md`).
- **"Carry all the sail she will bear" is the smart way of four trials** (out and back, the same
  in a tide, the triangle, bring to). Whether one idea should serve four levels is put to the
  user.
- **L6 is not landed,** by the plan's own gate: the brake widened the spread of his close work
  (`laying-aback.md`, "As built (L6 and L7)").
- **L7's figure is proposed and not made:** the hull to resist going astern 4 times as much as
  going ahead. The plan said it would be proposed first, because it moves nearly every game a
  little.

## 2026-12-08 (the paid re-record approved and run; L6, L7 and the hoy's par given the go-ahead)

- **The user approved the paid re-record** as one run for the con's two questions, gunnery's D12
  and laying aback's new words. It was run once.
- **The quick stop is not a verb of its own in Jev, nor a kind of its own in the model.** It is
  `back_sails` and `back-sails`, and code reads from the words whether one mast, several or
  every sail is meant. Why: both tiers answer a closed question better than they choose between
  two orders that differ by a value, and "heave to" is already a near neighbour.
- **Two shot to a gun is double shot** ("two round shot to every gun"), read in code.
- **The user gave the go-ahead for L6 and L7** of `laying-aback.md`.
- **The user on the hoy's par:** the intercept should be the faster way to take the hoy. The
  master should have two runs of a trial, a "normal way" that sets par and a "smart way" that
  beats it, both proved by tests, so that every level has a way for the player to outdo the
  master. To be built for the hoy first.

## 2026-12-08 (laying aback, L4 built: what was decided in the building)

- **The quick stop is a work of `trim-sail`, not a new kind of order.** Why: L4 is offline, and a
  new kind would owe Jev a verb and the model a kind before the paid re-record (L5). With L5 the
  words are taught to both.
- **"No time to shorten sail" is ninety seconds to touching a vessel or a mark by dead
  reckoning.** Then the master backs the yards as she is, on any order that lays a yard aback,
  and says so. Why: the user's answer 2, that the master may override in an emergency; ninety
  seconds is about what taking in the topgallants and then stopping her needs.
- **With the wind more than 100° off the bow nothing is backed,** and the master offers to round
  to. Why: the yards cannot be braced far enough round; it is the same bound the brake of
  heaving to uses.
- **While she waits for sail to come in, everything is spilled,** the after yards with the rest.
  Why: spilling slows her meanwhile, and costs the masts nothing.
- **The master offers no more sail while she is laid aback or every sail is spilled by order.**
  Why: he asked to make sail a minute after being told to stop her.

## 2026-12-08 (laying aback, L1 to L3 built: what was decided in the building)

- **The helm is put amidships at half a knot of sternway, and the captain told** (the user, with
  the go-ahead: "the rudder should be centered before the ship gains much sternway and the
  captain informed"). Outside a manoeuvre only: hove to, tacking and wearing keep the helm as the
  evolution wants it. Said once, until she has headway again.
- **A mast's strength from ahead is 0.95, 0.9 and 0.8 of its strength** (lower mast, topmast,
  topgallant mast), not the plan's 0.8, 0.65 and 0.5. Why: the model already loads a sail aback
  at two to three and a half times its drawing load, and the plan's shares would have carried
  away a topmast heaving to under whole topsails in force 5. Estimates.
- **The weakness is not counted while she is tacked or worn** (`ShipState.inStays`). Why: counted
  there, a tack under plain sail in force 5 took the topgallant masts to 1.0 to 1.3 of their
  limit, where a frigate carried and tacked under topgallants to force 6. It is counted for a yard braced aback
  and left so. A simplification, said as one in the plan's "As built".
- **Heaving to, the yards are backed when the courses are spilled, not when they are clewed up,**
  and her head is kept while she brakes by spilling the headsails or the spanker. Why: waiting
  for the clew-up cost half a minute of the brake, and with either end's canvas left alone she
  flew up into the wind or fell off to the beam.
- **The master's estimate of the way she carries takes the wind.** Why: the yards aback stop her
  by the wind's strength, so she carries half as far again in force 3 as in force 5.
- **Tests tied to one seed's chance are loosened, not the game bent to them:** the demo's last
  tack, the officers' demo's wind shift, the hove-to swing. Why: the brake changes how long she
  lies to at the start of every scenario, and with it every later draw of chance.

## 2026-12-08 (laying the sails aback: the user's answers, plan in `laying-aback.md`)

- **Heaving to brakes hard.** The master lays the main and mizzen yards aback and spills the rest
  while she has way on, then settles her with the main topsail as now. Why: measured, the after
  yards aback with the rest spilled bring her under two knots in under half the time of spilling
  (36 s against 82 s close-hauled, 97 s against 224 s on a beam reach, force 4 under topsails),
  and heaving to as built is slower than either close-hauled.
- **A mast is weaker against a load from ahead.** The sources (Luce, Smyth) put the risk of
  backing on the masts, held from ahead only by their stays. The master takes in the sails that
  endanger a mast before he backs, or warns; the captain can overrule him; in an emergency the
  master backs at once of himself.
- **"All aback" only stops her.** He backs and spills until she is stopped and then leaves every
  sail spilled. No sternboard: the first draft's going astern on purpose is dropped.
- **The new words wait for the paid re-record already owed** to the con and to gunnery's D12:
  one run for all three, on the user's approval.
- **Not decided:** damage to the rudder in sternway. Left out.
- Nothing is built. The plan is on the roadmap ("Options for later").

## 2026-12-08 (raking fire as built, `raking-fire.md`)

- **A ball never glances off her stern** (the user). Any ball into the transom goes in at any
  slant, and the slant does not thicken its planks; only a ball too slow for 0.10 m of oak lodges.
  Why: the stern is thin planking and the great cabin's windows, with nothing to turn a ball. The
  20-degree rule stands at the bow and the side.

- **A mast's wound is halved, and a ball inside her wounds a lower mast only by the power it has
  left.** Why: once each section was measured by its own thickness and the lower masts could be
  struck inside her, the *Circe* lost a lower mast in 7 of 10 coded fights. Before the change it
  was 3 or 4 in 10, already more than the period's "very rare". With the wound halved
  (`MAST_WOUND` 0.5) and an inside strike scaled by the share of the ball's power left after the
  planks, it is 1 in 20 for the *Circe* and 3 in 20 for the Apollo; with chain and grape in her
  guns (R5), none in ten fights for either.
- **A sail's canvas is judged against the spar whole.** A wounded mast, or one with a stay cut,
  is weaker, but its sails are not: they split by the wind's pressure as before. Why: judged
  against the weakened spar, every sail on a mast with its stay cut split in the first minute,
  and the yards came down bare long before the mast could carry away, so the danger the user
  named (a mast under a press of sail with its stay gone) never arose.
- **A shot through a sail only holes it; braces, sheets and stays are cut by shot through the
  rigging.** Why: the rigging is a target of its own (the user's answer). Cuts drawn on both
  would count the same ball twice.
- **A careful captain lays grape on her deck inside a cable and a half,** not at her rigging.
  Why: grape is for the people (Douglas); at the rigging it does little, and this close a careful
  captain has nothing to gain by sparing her hull.

## 2026-12-08 (raking fire: the user's answers, plan in `raking-fire.md`)

- **A ball that goes through does harm on a continuous scale with its angle,** from the side
  shot's 2.5 men abeam to 7.5 along her length, from ahead or astern. The plan proposes scaling by
  the length of deck the ball crosses (a question still open).
- **A ball at a slant penetrates less, and glances off at a shallow enough angle.** A shot from
  ahead goes through seldom, for the bow's masses of timber and its rounded shoulders (Douglas:
  raking "by the head" needs single shot and full charges "to break through the great masses of
  timber at her bow"), and is devastating when it does.
- **A shot sweeps a deck only when its line runs along that deck.** Fired upward into a deck from
  below, it crosses it at a slant and does not sweep it.
- **Raking dismounts guns; her captain loads grape when it is right.**
- **Masts: wounds keep adding up as now, and the game is measured** to see whether masts fall too
  quickly.
- **Each kind of shot by its purpose:** chain does much less to masts than round shot and much
  more to rigging and sails; grape almost nothing to masts, more to rigging than round shot but
  much less than chain, and very little to sails.
- **Loadouts wait for milestone 2, step 6** (`roadmap.md`): round and grape, double shot as the
  period used it, triple shot, reduced charges, and the first lieutenant proposing a loadout as
  options. Overcharging with powder was researched and is left out: Douglas found no gain past a
  third of the shot's weight, only recoil, and the period's overloading was of shot.
- **Repairs to sails in action go to milestone 2, step 7** (damage), with emergency stays and the
  wreck of a fallen mast: dragging in the water, fouling her way and her deck, and cut away.
- **The plan's three questions, answered with the recommendation on each:** harm scaled by the
  sweep (the length of deck crossed, level with it); 20 degrees for glancing off oak; the rigging a
  target of its own. A cut stay weakens the mast it holds up until it is knotted, so a mast under a
  press of sail with its stay gone is in danger (the user).

## 2026-12-08 (recovering the boat: the officers speak of the ship's way)

The user's answers to six proposals (`recovering-the-boat.md`).

- **A boat is recovered on the lee side, hove to, and nowhere else.** The user asked whether a
  boat coming from windward might be pressed to the ship's side and made fast there as both
  drift. The pressing is real and it happens to leeward: a ship hove to drifts down faster than
  a boat with her sails lowered, so she comes down onto a boat under her lee and leaves one on
  her weather side behind, in the breaking sea. The sources agree (Boyd, Brady).
- **Sideways drift never counted, and still does not.** Only way ahead or astern keeps a boat
  off or endangers her at the tackles. The boat's officer steers for where the drifting ship
  will be.
- **Recalled with more than two knots of way on, the master says so and offers to heave to.**
  The ship's way is his business and the remedy is his to carry out. Before, the captain learnt
  of it only when the boat had sailed back and stood off.
- **Keeping station on the boat when she is recalled, the master heaves to of himself,** and
  says so. To go on keeping station on a boat that is coming back is to be led about by her.
- **Ordered to hoist her in with more than a knot and a half on, the first lieutenant asks
  whether to wait until the way is off her,** and waits unless told not to. Hoisting is his
  evolution and the boat is in his charge. The hands make ready meanwhile. Before, he named the
  danger and hooked on.
- **The safe limit for a boat at the tackles is a knot and a half of way, not a knot** (`SAFE_WAY`,
  ESTIMATE, as the old figure was). A frigate hove to here fore-reaches at up to a knot and a
  quarter, and hove to is how a boat is hoisted. The guide now gives one rule: under a knot and
  a half is safe, over two she will not come alongside.
- **Boyd's rule against going alongside a ship with sternway is left out.** Hove to, the frigate
  swings half a knot ahead and astern, and the rule would only add waiting.
- **"Hook on at once" and "wait" are answers to the first lieutenant, not orders the captain can
  type.** A typed order needs the parser's whole chain and a paid re-record.
- **Towing goes on the roadmap with a sketch** (`towing.md`): boats and ships both, one model,
  the difficulty from the sizes, the weather and what the tow can do for herself. When it
  exists, the master's question at the recall offers the tow as well as heaving to, and the
  first lieutenant may offer a tow in place of hoisting in.

## 2026-12-07 (the opposing captain, P8 to P11: what Claude Code's games decided)

- **A gun firing at will holds its fire beyond one and a half times its aimed reach**
  (`AT_WILL_REACH`, ESTIMATE). A broadside the captain orders fires at any range: it is his word.
  Gun captains of the period fired as they bore at a ship in range; a broadside wasted at twelve
  cables is the captain's choice to make, not theirs.
- **When the fight ends, our own guns cease fire,** as well as hers. The umpire's line says so.
- **A yes gives the officer's proposal a minute** before he may raise the matter again, and then
  as a new matter. Before, a yes made him forget the matter at once, and a danger that took a
  minute to pass (a turn not yet begun) was raised again on the next step.
- **The opposing captain takes in sail when his heel holds his guns off**, two steps down his
  ladder, for the rest of the plan, so that he does not make and take in sail as she rolls.
- **A heavy ruling is an alarm** (a spar, two guns, 8% of his people since the plan began:
  ESTIMATES), and **a careful captain worse hurt than she is stands off**; an eager one presses
  on. A first rule of damage, for the labels to correct.
- **Not changed, for the user:** the sham fight is won by any sensible play, and swapping the
  crews does not turn it over (`docs/review/claude-code-matches.md` lists the ways to make it
  harder). The two faults in the master's speed-keeping are left to the con.

## 2026-12-07 (the opposing captain, P6 and P7 built: what was decided in the building)

- **The captain's eye leaves out his mind and the prediction ghost,** on the chart, in the panel
  and in the inspector. The page's pictures for the play harness are taken under it, so an agent
  playing from them sees what a player would.
- **Jev's options are shuffled by a hash of the decision, not by the captain's dice,** so that
  attaching a live mind does not change the world's chance. His answer is still drawn with his dice.
- **Jev and Claude are asked only his strategy and his plan.** The sail, aim and fire within a
  plan stay with his coded routines until the corpus shows them choosing badly.
- **Claude gets the brief and the doctrine case in one request,** with the same closed list of
  options, and answers with weights; Jev is asked each way separately, for the corpus to compare.
- **Live play is opt-in, `--live-captain`,** and stays so until the user has labelled the corpus's
  close calls and judged Jev's agreement good enough (P7's gate). It attaches to any level; with no
  captain aboard it is never asked.
- **Both ships' captains go into the corpus,** because the coded captain commands either ship in
  the matches to come.

## 2026-12-07 (gunnery D8, D10, D11 built: what was decided in the building)

- **The sham fight is part 3 of working up,** after the hoy and the cutter: the great guns at a
  mark, then the sham fight. The Admiralty writes when part 3 is done. The *Circe* lies at her
  berth all day and is put back fresh whenever the fight is begun, so a day's fight can be tried
  again.
- **Her captain stands down when the fight ends,** however it ends (either ship ruled beaten, the
  time or the powder gone): he ceases fire, beats the retreat and heaves to.
- **"She bears" is measured against what the guns carry at full elevation,** not the aimed range
  the captain's tactics use: the guns fired as they bear reach her from there, and a report at the
  aimed range came too late to be of use.
- **A stage of the guns is told once for each order** ("Guns run out, sir"), and again after the
  sea has held them in, not each time they run out after a round.
- **The master's warning of a rake is due at once,** not after the usual three minutes for a danger:
  it is about the next minute. His warning of the heel waits twenty seconds.
- **The par captain believes the *Circe* smart.** Believing her raw, as the rumour says, he lost
  one fight in four; a par the player cannot be sure of beating is no par.
## 2026-12-07 (the con, as K0 to K6 and P1 were built)

`the-con.md`, "As built", has the figures. These are the choices made while building.

- **A ladder's step must be steerable half a point either side of its point of sail.** A state of
  the sails can balance at one angle to the wind and carry 30° of helm six degrees away, and the
  wind is never that steady. So a state is a step only if she keeps her course on it, with 15° of
  helm or less, on the points of sail beside it as well.
- **A ladder is good for half a point, not for a 15° alteration** as the plan had it. For a
  larger alteration the master reads the ladder of the new course. The test checks half a point.
- **A plan's speed comes from its ladder's first step.** The table of plans reads high in light
  airs (its trial is too short and holds her head by force). It was left as it is, because
  `recommendSail` and the opposing captain read it and their behaviour is settled by play.
- **The master allows for the wind he feels.** His number compares her speed with what his table
  gives for the wind of the last half minute. A gust is not news about his table. (Stopping his
  number in every gust and lull was tried first: the sea's wind is never still, and it stopped
  for good.) Nor does his number move while her speed is still changing fast.
- **A plan suits a speed only if its ladder has a step for it** (within 0.4 knots) and room
  under it. The plan said "while the ladder reaches the speed"; big plans have gaps of a knot and
  more low on their ladders, and a speed in a gap had him going between two steps for ever.
- **He does not reef to hold a speed while there is canvas left to spill.** A reef ties the hands
  up for a quarter of an hour and as long again to shake out. At the slow end of his table's
  ladder, whole sails come in after half a minute; if only a reef would go slower he says how
  slow he can hold her handy and goes past his table, spilling what its last step leaves drawing
  at the cost of up to 25° of helm. A reef comes when that too is at an end for two and a half
  minutes.
- **Where his table has fewer than three steps he works by eye** (close-hauled, mostly): his
  fixed ladder, as before he had a table. A ladder of one step cannot hold a speed, and the
  ladders of neighbouring half points differ too much to go from one to the other as her head
  wanders.
- **In his own run after the cutter, the master heaves to when she lies to, and recalls her once
  hove to.** It is the simple, sure way, and par is his time sailed that way. Left to work up to
  his station on a boat already recalled, the end of the run turned on a few metres.
- **Whether the master should change the sail plan of himself in action is the gunnery work's to
  decide** (`the-con.md`, "As built", "The sham fight"). His table's speeds are now honest, so
  against a ship with the heels of us he makes sail where the old table said no plan was faster,
  and shortens again when she slows.
- **No step is given up for helm while the master himself steers.** Keeping a station he cons,
  the helm she carries is his manoeuvring and says nothing about the sails.
- **The Thames class has a table too,** generated with the others, as the gunnery work asked.
- **Laying a vessel aboard, the table is read for her course.** The course of the moment in a
  chase is not the course the work is done on.
- **The intercept is tested for what it is shown to do: get there sooner.** The plan's test, the
  whole trial inside par after an intercept, is not met and was not written: it passes at some
  seeds and fails at others for reasons that are not the tactic. Whether to change the hoy's
  trial so the tactic decides it is the user's to say.

## 2026-12-07 (every order understood, built: the deck orders in Jev and Claude)

- **Jev names an order on deck; code reads its values.** One verb for each order and for each
  closed value the words do not settle reliably (run out, cast loose and secure are three verbs);
  sides, shot, boats, sails and targets are read by the deck reader's slot finders. So a new value
  of an existing kind (a new shot, a new boat) needs no re-record.
- **Within a family the words decide, not Jev.** Between quarters and the retreat, the boarders
  made ready or sent away, and firing as they bear or a broadside, Jev's choice proved noisy in the
  first live run. Code settles it from the words, and asks when they do not say ("fire" alone).
- **The model never writes a refusal.** It returns a reason and code writes the officer's answer;
  only a short greeting, with no figure in it, keeps the model's words. Its questions back stay in
  its words, as they ask and promise nothing.
- **The model's deck orders add one field.** Each closed value is a kind of its own, and the open
  values come back as the captain's words in `detail_words`, read by the same slot finders. The
  API refuses a schema with more than 16 union-typed fields, and the schema was at 15.

## 2026-12-07 (gunnery: the go-ahead for all of it, and Claude on alarms too)

- **The whole of gunnery is approved to build:** D7 to D12, with `the-opposing-captain.md` (D9)
  now approved. D8's plan is written into `gunnery.md` before it is built. Paid runs still ask
  the user first, and Jev fights live only after the user labels the captain's corpus (P7's gate).
- **An alarm waits for Claude too.** When Jev is unsure on an alarm, the game clock waits for
  Claude as it does on a review. While it waits the console prints `[System alert: game paused,
  waiting for advanced AI decision-making]`. The user: a stopgap; the whole UX is to be upgraded
  later, with another way to show it.

## 2026-12-07 (the opposing captain: the user's answers to the plan's decisions)

On `the-opposing-captain.md` (proposed, not built); six of its seven decisions answered.

- **Jev decides when keys are present; the coded rules offline, in tests and in par.** Reflexes
  (the half-cable limit, collision, ports awash) are always coded.
- **When Jev is unsure, Claude is asked** (the user's addition): low confidence or a high "none
  fits" sends the same brief and options to the parser's model, which answers with a weight for
  each option, drawn from with his dice and recorded.
- **Strategy is asked as doctrine** (the user's suggestion): a general case put as a tactics
  manual would put it, with the period's reasons in each option; the plan of the moment is asked as
  the situation. The corpus measures which way Jev and Claude answer better.
- **The think times (10 s for an alarm, 30 for a review) are guesses, to be measured.**
- **His plans use the orders that exist now,** with his own steering where none fits; milestone
  2's orders against a target are not brought forward.
- **Calibrated by fighting:** the AIs against each other over seeds, and Claude Code playing the
  Apollo against him through a new play harness (`src/cli/play.ts`) with a headless picture of the
  god view each move, in a captain's-eye setting that hides the enemy's mind. A player should beat
  him; so should Claude Code.
- **Answered later the same day:** an alarm may wait for Claude too (the entry above).

## 2026-12-07 (gunnery: the *Circe*, her captain, and the rulings: the user's answers)

The user's answers on D7, with direction for D8 and D9 (`gunnery.md`, D7 settled and the notes
under model 5; `the-opposing-captain.md`, proposed and not built).

- **The *Circe*'s people are raw, so the sham fight is very winnable.** It is a training
  exercise. Her captain and master are capable; her company is lubbers at the sails and the guns.
- **The game's first piece of the crew RPG is a rumour.** The second lieutenant tells the captain
  that a prime seaman, drinking with the *Circe*'s people, learned they are all lubbers, and that
  the Apollo should outsail and outgun her if she does not close where they can hardly miss. It is
  true in this exercise; later rumours may not be.
- **Her sail table is generated once, after `the-con.md`'s change to the table lands,** in
  coordination with the session doing it. It is needed: without one her captain's choice of sail
  would run live trials.
- **The damage tables will be guessed at; the hard parts are where a ball strikes and how much
  harm it does,** and some balls bounce off heavy planking and do none. Where it strikes is
  already worked out by the flight (D5's `ShotStruck`, which also records the ball's speed); D8's
  plan makes harm start from that speed against the oak's thickness, so a ball that cannot pierce
  does nothing within.
- **The enemy is one agent for captain, master and crew, and Jev decides.** Options are built from
  what her captain knows; a chosen plan is carried out by coded routines, which stop and ask again
  when the situation changes. This is the rule already decided for other ships (hands and a
  commander, no officers who notice), with Jev as the commander's judgement. The plan for it, with
  its own decisions for the user, is `the-opposing-captain.md`.
## 2026-12-07 (every order understood, O2: what building the guns at sea settled)

`every-order-understood.md`, As built, O2.

- **Blank issued draws the live charges.** The guns are now kept loaded with shot at sea, so
  without this the sham fight's first broadside would be shotted. The gunner draws them when the
  blank is issued, and the guns load blank when next loaded.
- **The great guns at a mark: the firing station is 550 yards, not 450.** The fourth broadside
  takes some two minutes more, and she drifts at nearly a knot while hove to. From 450 yards the
  last broadside fell inside the 300 yards that does not count. Broke's 300 to 400 yards is still
  where she does most of her firing.
- **Casting loose at quarters makes no report of its own;** "Cleared for action, sir" covers it.
## 2026-12-07 (the con, as C1 to C4 were built)

- **The two questions are parser intents, read offline for now.** "Who has the helm?" and "what
  are your intentions?" are an `Intent` (`ask`) with lexicon frames and fixture lines, as the rule
  "every order goes through the parser" requires, and not a phrase list in `deck.ts`. The Jev
  verb, the model's kind and the live re-record are not done: a new verb changes every recorded
  request, so the re-record is the whole fixture and costs money, and it needs the user's
  approval. It should share one re-record with `every-order-understood.md` O4 and O5.
- **What he takes is said straight after the order read back; the intention only when it adds
  something.** "Match the hoy's speed, aye aye, sir. I have the sails, sir. I make her four
  knots, steering W by N." After "I have the ship now, sir" he says what he means to do when he
  has added the helm to the sails or the sails to the helm ("I intend to steer the hoy's course
  and hold her speed with the sails"), and in a report with no order just read back. He leaves it
  out when the order just read back is the whole of it ("Keep station a cable astern of the hoy,
  aye aye, sir. I have the ship now, sir."), and for laying aboard, where his plan follows at once
  in the words the reply already had. The user asked for the statement of what he will do; this
  avoids saying the same thing twice in one reply.
- **Any hand-back when his task is done stops the game, the helm alone included,** not only "the
  ship": a course sailed gives back the helm, and the ship then follows nobody's aim.
- **The captain's own tack, wear or heaving to ends a course round marks.** The plan said the
  captain's manoeuvre takes the helm and that the game already behaved so; for a route it did
  not. The route is now ended, as beating to a mark always was.
- **Hove to under "all sail she'll bear", the sails are the captain's** until she fills: the
  master shifts no sail while she lies to, so `conOf` does not count the standing order then.

## 2026-12-07 (the con: the user's go-ahead and six answers)

`the-con.md`, approved, being built. Its section "The user's answers" has them in full.

- **`conOf` now; M4 of `people-aboard.md` at its own time.**
- **Period words:** "the helm" (con and helm both mean the wheel and rudder), "the sails", "the
  ship" for both. "I have the ship now, sir", then what he means to do.
- **A new question, "Master, what are your intentions?"**, answered from his work in hand.
- **When the master hands back what he held because his task is done, the game stops,** under
  normal auto-pause too. A change of hands caused by the captain's own order never stops it.
- **"Match her speed" is her speed and nothing more.** No distance is held: her course and a
  place on her each have their own order. This reverses the rule of `keeping-station.md` that
  matching holds the distance as it was when he was told.
- **Every ship has a full set of tables before she is put into service,** committed, never worked
  out in play. Later the master's skill decides how reliably he reads them (`ships-company.md`).
- **Par for the hoy is a stern chase:** the master steers straight for her and catches her from
  astern, so that a captain who steers the intercept beats par. Other trials are to be looked at
  for the like (`roadmap.md`, options for later).

## 2026-12-07 (the con: the user's direction, ahead of the plan's go-ahead)

`the-con.md`, proposed. Nothing built.

- **The user's idea:** some orders give the master the con (he directs the hands at the sails
  and the helm), others leave it with the captain. The master should say so each time it changes
  hands, and that report does not stop the game.
- **The user asked for one plan** for the speed keeper's faults 4 to 7 of
  `the-watch-on-vessels.md` and for the slow gain of a higher speed after a hand-over. The plan
  puts the con and the keeper together.
- **Fault 7 was not the helmsman.** Measured, the sails the master spills put the ship out of
  balance: with the wind abeam and four steps spilled she carries 24 degrees of helm and cannot
  luff. A different set of sails suits each point of sail, so the plan proposes a table of them.
- **Five decisions are open** at the end of the plan: `conOf` now and M4 of `people-aboard.md`
  at its own time; the words; what "match her speed" holds; no stop under aggressive auto-pause;
  the ladders as a committed table.

## 2026-12-07 (the watch on vessels, built: the user's four answers, and what building it settled)

`the-watch-on-vessels.md`, V0 to V6, with its As built section.

- **The user's answers, yes to all four recommendations:** the lookouts see and hail, the deck
  works the figure and the master speaks it, by one standing watch; an order given before there
  is a figure is taken and held, with the time said, not refused; a figure is given when it is
  good to a quarter of a knot; the hand-over of the master's sail work from one speed order to
  the next is part of this plan.
- **Close aboard the first figure still takes 45 seconds.** "Good to a quarter of a knot, 19
  times in 20" allows about 25 seconds within a cable. Built so, the master touched the cutter in
  his own par run and three station tests left their tolerances: a quarter of a knot matters most
  where the vessel is nearest. Within seven cables the span is 45 seconds; beyond, it grows with
  the range (60 s at a mile, 145 s at three miles).
- **He does not say the same figure twice within two minutes,** unless it has changed by a
  quarter of a knot or a point. Orders about one vessel come in quick succession, and each reply
  would otherwise carry the same sentence.
- **The hand-over is for speed orders only** (a speed of our own; matching a vessel, with or
  without an amount over or under). A station the master cons begins with a keeper of its own.
  The captain's own sail order still fills every sail the master spilled.
- **A hand-over costs speed gained when more is asked,** and that is accepted for now. Filling
  everything, as before, reaches a higher speed sooner and then overshoots it; going on from the
  sails as they are gains it a rung at a time. Neither holds the speed asked. The cause is the
  keeper judging by her acceleration (fault 5 of the plan), which belongs to the speed keeper's
  plan. The hand-over was kept because it is what stopped the run-on in the user's session:
  5.93 knots at the pause became 4.59, and the overrun of 70 m became none.
- **The watch has its own help topic,** `help watch`. The topic `station` is at the 45 lines a
  topic may have.
## 2026-12-07 (every order understood: the user's answers to the plan)

The user's answers to `every-order-understood.md`'s questions, the same evening. The plan is
still waiting for its go-ahead to build.

- **Every order given in the game goes through the parser.** The game's controls stay typed
  commands: pause, resume and the time rates, and with them help, the reports, next, wait and the
  board's commands.
- **The ports stay shut until the guns are run out.** The sources put them up when the guns are
  cast loose. The user's way costs nothing in the drill, and it keeps the rule about a port under
  water in one place.
- **Clearing for action takes 6 minutes for a skilled company, 8 for an average one, 12 for a raw
  one.** This ship's company is skilled at it for now (6 minutes, from 10). The scale is in
  `ships-company.md` and the roadmap.
- **Casting loose from the sea lashings is part of clearing for action.** Running out is only
  hauling a loaded gun out, in seconds. A round, as when firing, is the rate of fire, and a crack
  crew may serve a lighter gun in about 40 s (left open until the sham fight).
- **Each gun's charge is fresh or stale.** The guns are kept loaded at sea and the charge goes
  stale. Skilled officers of the quarters draw the stale charges and load fresh while she clears
  for action; unskilled ones would fire them and risk misfires. For now the officers are skilled,
  so no misfire model is built: that goes into the skills plan. Why the state is modelled now: the
  captain's new order to reload with fresh powder must be able to answer "All the guns are loaded
  with fresh powder, sir."
- **The great guns at a mark authorise four broadsides, counting the charge in the guns.** The
  skilled officers quietly load fresh powder from the ship's stores and keep the damp for a lesser
  exercise. The first lieutenant tells the captain so once, as colour, in this exercise only.
- **The model's refusals are written by code**, so it cannot invent an officer or a fact again.

## 2026-12-07 (every order through the parser: the user's direction)

From the user's session of the great guns at a mark that evening, in which "fire on the cask as
they bear" was refused three times (`every-order-understood.md`, proposed and not built).

- **Every order to the ship or her people goes through the layered parser** (lexicon, Jev,
  Claude). No order is matched by a fixed list of phrases. A new order is not finished until it
  has an `Intent`, a lexicon frame, fixture lines in every tier, a Jev verb, the model's kind and
  a live re-record (`command-system.md`, "Every order goes through the parser"). Why: the orders
  on deck were built as exact phrases in `src/cli/deck.ts`, and the parser's tiers were told to
  refuse them as "not about sailing". A captain who adds a target or says "as the guns bear" was
  refused, and the model's refusal invented a "gunnery officer". This reverses the choice, made
  when there were no guns, that gunnery, quarters, boarders and signals were not the parser's.
- **The user's understanding of the drill, checked against the sources** (`gunnery.md` section
  4.9): at quarters the guns are cast loose and loaded, with the ports shut; "run out your guns"
  opens the ports and hauls them out, in about 90 seconds. The sources agree that the guns were
  loaded (kept loaded at sea, always) and that running out is its own step. They put the ports up
  as the guns are cast loose, and running out at seconds, not 90 (about 15 for an average crew on
  a level deck). The plan's decisions 2 to 4 are open.
- **An order to fire with no gun run out is answered with the remedy:** the first lieutenant
  says the guns are not run out and offers to run them out.

## 2026-12-07 (the watch on vessels: the user's decisions, ahead of the plan's go-ahead)

From the user's session of the hoy that morning, in which the frigate ran on at 5.93 knots under
orders to match a hoy making 4.0 (`the-watch-on-vessels.md`, proposed and not built).

- **Every vessel in sight is watched all the time,** and a figure for her course and speed is
  kept whether or not an order needs it. The master does not begin looking when the captain
  speaks. Before, the reckoning belonged to the order and was dropped with it, so the next order
  about the same vessel waited 45 seconds with the helm and the sails left alone.
- **The first figure takes time, and how long depends on her range.**
- **If an order needs a figure not yet had, the captain is told how much longer.** Whether the
  order is then held or refused is open (the plan's decision 2).
- **The lookouts are a team of the ship's company, with skills** (`ships-company.md`,
  `roadmap.md`). Until that is built they are as skilled as is feasible, like the rest of the
  ship, and not perfect.
- **Measured, and the reason the plan holds more than the watch:** the watch alone would have
  changed that session's 5.93 knots to 5.82. With the master's sail work also passed from one
  speed order to the next and the new order judged at once, 4.85.

## 2026-12-07 (the people aboard: how the ship's people are built, and other ships' people)

From an examination of how the people who are not the player are built, made at the user's
request (`people-aboard.md`). The user agreed to all four recommendations.

- **The architecture stays; there is no general framework for people.** The master and the hands,
  the officers who notice, the gun crews and the officer who commands another vessel are four
  shapes because they are four jobs. Three places were found that would not scale, and each is
  mended by a step tied to the work that needs it: M1 now, M2 before gunnery's D8, M3 with D9, M4
  with milestone 2 step 5, a record for each officer (M5) with milestone 3. Rejected: building
  them all now, which would rebase against gunnery and design M4 before the orders it serves are
  known.
- **Another ship has hands and a commander, and no officers who notice.** Below her captain she is
  built like ours: the same master's work, gun crews, skill and order system, so that she misses
  stays and weakens under fire by the same code. Above that line one coded commander gives orders
  through the order system and calls the officers' judgement functions directly. Rejected: a full
  wardroom aboard her (nobody receives its advice; its forecast, a copy of the true world sailed
  ahead, would know our orders; its cost grows with every ship). Rejected: one mind that bypasses
  the crew and the guns (a ship that never misses stays, and two sets of rules to keep true).
  Measured: a further frigate sailed by her own master costs 13 to 15 microseconds a step against
  28 for ours alone, so the cost of coded people was not the reason.
- **The boat's officer stays as he is,** steering through the pilot's code and not through orders,
  though the rule for commanders says orders. He was tuned by play, and moving him gains the
  player nothing.
- **Where the refactor of the master's work (M4) finds a difference that looks unintended, it is
  kept and listed,** not mended in the same piece of work. The one known: a station the master
  cons takes over from laying aboard without filling the sails, while matching speed fills them
  and holds her head.
- **A kind of finding is one entry in one table** (`FINDINGS` in `src/orders/findings.ts`, M1).
  Before, a kind's properties were in six places, and an open question was dropped at the next
  wind shift unless its kind had been added to one of five lists of exceptions. The table says for
  each kind what closes a question of it, and only the master's four judgements of sail are closed
  by a change of conditions. The game is unchanged (the golden check, twelve scenarios).
- **Considered and rejected: one helper for "tell the captain once".** It is written out about
  seven times, and the cases differ (after a time, below a level, once for each object). What
  milestone 3 needs is one function that every report passes through, where an officer's quality
  can act.

## 2026-12-07 (alongside by hand, A11: the demo, and a change of the speed asked keeps the master's sail work)

- **A match order against the vessel already being matched changes the speed asked and nothing
  else.** "Half a knot on her", "match her speed" and "a knot on her" in turn are one piece of
  work for the master: the same speed keeper, the sails as he has them spilled. Before, each made
  a new task that began with every sail filled, and the frigate surged half a knot. Found by
  playing the demo by hand: the surge put the frigate ahead of the hoy and cost a hard blow.
- **The demo edges in at six degrees while gaining, not five degrees after.** Measured: five
  degrees was a second and a half inside par, six is a minute inside. The plan's lines were a
  sketch; the demo keeps their order of ideas and the user's opening.
- **The master's warning of a hard blow coming still stops the game by hand.** It is a forecast,
  and by hand the captain is half a knot over her speed on purpose. Left as it is: a danger
  warning that is sometimes early is better than none, and one order removes its cause.

## 2026-12-06 (alongside by hand, A7: the words, slips of the pen, and what Jev and the model were taught)

- **"Follow the hoy" is the master's station two cables astern** (the user's decision 5). Before,
  "follow" without "motions" was not read offline. "Follow her motions" is unchanged.
- **Her side may be named by the wind:** "on her lee side", "to windward of her". The intent
  holds `of`, and the side is worked out from the wind when the order is compiled, so a recorded
  answer from Jev or the model does not hold a side that was true only on the day it was recorded.
- **Asking after the boarders is a deck order, not a matter for the parser.** "Prepare boarders"
  was read by Jev as "lay her aboard" in the user's sessions. A deck order is taken before any
  tier, so the fault cannot recur for the phrasings listed, whatever the tiers say. Jev's
  off-topic question now names the boarders too, for phrasings not listed.
- **An officer's question may be offered in answer to the captain's words** (`Inquiry.offered`).
  "Shall I beat to quarters?" has no finding behind it, and the rule that drops a question whose
  finding has gone would have dropped it on the next step.
- **A slip of the pen is mended only when the line cannot be placed as typed and can be placed
  mended,** offline, before any paid tier. One slip, in a word of five letters or more, toward
  exactly one known word. Nothing is announced: the acknowledgement names the order as taken, and
  the journal keeps both. Rejected: mending every unknown word (it would alter lines Jev reads
  well), and asking "did you mean" (a stop for what the readback already shows).
- **The model's output schema may not grow by nullable fields.** The API refuses more than 16
  fields of a union type. New orders share `rate_kn` and `station_side`; a test holds the count.
- **The paid re-record took two runs, not one.** The first recorded Jev and had every model
  request refused for the schema; the second recorded the model alone. Nothing was recorded twice.

## 2026-12-06 (landing without conflicts: the test counts are printed, the logs merge by union)

Measured over the first day with `coord` (43 landings, 11 worktrees): no session waited for a turn
to test or to land, and three rebases met a conflict in source code. But 17 rebases stopped, and
24 of the 27 files they stopped on were `CLAUDE.md` (14, the test counts paragraph) and this file
(10). Each stop cost three to five minutes, and at least five whole runs of the suite were made
only to count the tests again. Both remedies were decided when `coord` was planned (the user) and
are now done.

- **The test counts are printed, not kept.** `./scripts/test.sh counts` lists the tests with
  `vitest list` (nothing is run; two or three seconds) and prints the total and each folder's
  (`scripts/counts.ts`). The paragraph has left `CLAUDE.md`. Do not write the figures anywhere by
  hand, a landing summary included.
- **The logs merge by union** (`.gitattributes`): this file and `docs/design/handoff.md`. Git
  keeps both sides' lines and does not stop. Both are newest first, so every landing adds at the
  same line, and that is the case union is right for.
- **What union gets wrong, tried in a scratch repository.** It never stops, so where it is wrong
  it is silently wrong. Two entries added at the top: both kept, right. An entry changed on both
  sides: both versions kept. The first lines of the top entry changed on one side while the
  other adds an entry above it: the old lines are kept beside the new. Two adjoining entries
  with no blank line between them, each changed on one side: both old versions come back. So:
  add entries, and change only an entry that is your own work's; leave a blank line between the
  entries of "Being built" in the handoff log; and after a rebase, if you changed an entry that
  was already there, read it once.
- **Not done: a test for a doubled entry.** The stale copy differs from the new one in exactly
  the lines that were changed, so no check on repeated lines finds it.
- **Not done: testing several branches in one run** (a merge queue). The suite takes about 35
  seconds and lands about four times an hour, so it is in use about 4% of the time; a queue pays
  when that nears 100%. It would need a process of its own and a bisection when a batch fails.


## 2026-12-06 (gunnery D6: the great guns at a mark)

- **Broke's cask is the mark** (`npm start great-guns`): a beef cask moored with a four-foot square
  of canvas, three round shot for every gun of one broadside (decision 8). A ball goes through the
  canvas and on; one into the cask stops. The gun captains aim at the middle of the canvas.
- **Timed from the first gun to the fall of the last shot,** once every cartridge is fired; no start
  line. Each shot on the canvas or the cask counts once.
- **Her firing station is some 450 yards off, and shot from nearer than 300 yards does not count.**
  Hove to she drifts down on the cask at nearly a knot; at a station of 350 yards her last rounds
  went at under 100. The rule keeps to Broke's 300 to 400 yards, stops a captain closing to pistol
  shot, and makes the clock matter.
- **Par is the master and the gunner's own run, with par hits;** graded on hits and time:
  accomplished with half par's hits inside the time allowed, highly creditable with par's hits
  inside par's time and a sixth, creditable with three quarters of them (ESTIMATES).
- **Pointing is a skill, and corrections are weighed by the range** (found at the mark: a crack
  crew hit less than an average one). Part of each shot's spread is the gun captain's pointing,
  which drill narrows (an average crew's spread is unchanged). The share of a miss he corrects
  weighs his misjudged range against one shot's own scatter at that range, so close aboard he
  takes little from one fall and far off much (`fall-of-shot.md`, changed in D6).
- **The mark is what she is at quarters for:** `engaged()` counts it until the last shot falls,
  so the first lieutenant offers to beat to quarters and does not ask to beat the retreat.
- **On the working-up board later:** the trial is played on its own for now; D11 puts it with the
  sham fight as part 3 (decision 2).
## 2026-12-06 (the fall of shot, F1 to F5)

- **The gun captains lay by the true table** (the user: a skilled crew knows where its shot falls at
  a given elevation and charge). It is worked out from the flight, with the flight's own step, so a
  shot with no other error grazes where it was laid for. Adye's tables are kept as the printed
  record; the officer misled by them is a skill for later (`ships-company.md`).
- **Every crew has the true table** (decision 1): skill shows in judging the range, firing on the
  roll, judging the fall and correcting from it.
- **A misjudged range lasts** from round to round as a share of the range, judged afresh for a new
  target or after five minutes without firing at her. Without that, correcting from the last shot
  would be pointless.
- **The share of a miss corrected shrinks with each fall**, from 0.3 (raw) to 0.8 (crack) at the
  first, as a running average weighs a new shot against the rest, never below 0.15 (estimates).
  A fixed share, as first planned, chased each shot's own scatter and left a crack crew no better
  than a raw one.
- **A broadside is corrected by the officer of each deck** from the median of its fall, one amount
  for every gun of the deck (decision 2); he reports it, routinely, and guns firing as they bear go
  unreported (decision 5).
- **Blank powder is corrected as ball** (the user's decision 3): the umpires are the game's own
  device and call where each notional shot fell. When smoke is modelled, it will hide a ball's fall,
  not the umpires' call.
- **The line is corrected too** (decision 4), so crews learn to lead a crossing target. The words
  are "train further forward" or "aft".
- **A shot laid at the carriage's limit teaches nothing**: its captain knows it could not be laid
  as he wanted.

## 2026-12-06 (alongside by hand: the weather side)

- **Laying a vessel aboard, the master takes her weather side** when the captain names none (the
  user's decision). Measured over ten seeds and twelve courses it is clean (no firm or hard blow
  in 120 runs) and quicker than the lee side (12.1 minutes against 15.9). The wind abeam needs no
  exception.
- **Close under her lee he takes her lee side, but only abreast or ahead of her.** The user
  approved "within two cables on her lee side". Measured, that is right abreast of her and on her
  bow, and wrong on her quarter, where passing under her stern is as quick or quicker. So on her
  lee quarter he takes the weather side.
- **Crossing her wake:** two points toward it, at the speed that brings him to it 60 m astern of
  her; he drops back first if no speed would do; no change of sail plan until across.
- **Par for the hoy trial:** 12.8 to 15.3 minutes over eight seeds (was 13.0 to 16.6).
## 2026-12-06 (quicker work for the sessions: what the tests print, one call for a step)

The user asked whether `CLAUDE.md` makes sessions run the whole suite too often, and whether tests
should be clustered so that only those near a feature run. Measured from 48 past session
transcripts, about 39 hours of work (shell commands sorted by pattern, so the figures are rough):

- **The whole suite was not run too often, and it earned its keep.** About 1,180 runs of named
  tests against 245 of the whole suite, which is under two for each landing. Of some 165 whole
  runs whose result could be read, 48 had failures, and in 33 a failing file was one the session
  had not run by itself since the last whole run: mostly the games played through the REPL
  (`test/cli`), the first lieutenant's corpus, the help check, and `test/exercise`.
- **Clusters would save little, so there are none.** By what a test imports (vitest's
  `--changed`), a file in `core`, `sailing`, `crew`, `orders` or `exercise` reaches 91 to 99% of
  the suite's time; only `cli`, `inspect`, `command` and `time` are narrow (7 to 28%). Chosen by
  hand, clusters are what sessions do already with named tests, and what they miss is the one run
  in five above. With the suite at half a minute, the whole of it costs less than a folder did.
- **What was wasted was results thrown away.** 230 of 245 whole runs were piped through `tail` or
  `grep`; up to 46 whole runs and 218 runs of named tests were the very same tests run again with
  nothing edited (one run of four minutes came back as "no output"). So the script's own output is
  now short and whole: no line for a test that passed or was skipped, every failure in full, no
  colour codes, what a passing test logs left out, the summary, and on the last line
  `test.sh: PASSED` or `test.sh: FAILED (exit N)`. `TEST_VERBOSE=1` prints every line; `command`
  and `live` still print the order parser's scorecard.
- **`./scripts/test.sh check <test file>...` is one call for a red or green step:** the type check
  and the tests named, at once. Type errors do not stop the tests, since a red step often has
  both. The whole suite types and tests at once in the same way, and no longer stops at a type
  error before the tests have run.
- **Tests were about 30% of the sessions' working time** before the suite was made quick (the
  whole suite 17%, named tests 11%, the golden check and the browser 3%); about 10% by estimate
  now. The rest is mostly the model's own turns, some 6,500 of them, at a median of 182,000 tokens
  of context each: fewer calls for the same work is where the time is now.
- **`CLAUDE.md` says which tests to run when** (Running Tests): `check` with the files named at
  each red and green step; the golden check for a change that must not alter the game; the whole
  suite once, when the work is landed, by `coord land`. The step for mending a fault no longer
  says to run the whole suite after each fix. Red and green are as they were, and the whole suite
  still gates every landing.
- **The handoff list left `CLAUDE.md` for `docs/design/handoff.md`.** `CLAUDE.md` had grown to 43
  KB, some 11,000 tokens that every session and every subagent loads whole, most of it the dated
  history of what each piece of work built. It is now 24 KB with a short "State and next"; the
  history is whole in the handoff log, to be read for the area about to be changed. A new entry
  goes there, and in `CLAUDE.md` only the line that changes. How much this quickens a turn was
  not measured; it lessens what every turn costs.

## 2026-12-06 (alongside by hand: one reef at a time, and the master's sail laying aboard)

- **Laying a vessel aboard, the sail is the master's, in two regimes.** Far off he makes sail to
  gain on her. Nearly up with her (four minutes from ranging up) he chooses the sail for holding
  her speed, and takes in what is over before he arrives. The plan had one regime; built so, he
  shortened sail as he came abreast and reported "Alongside" with the hands still aloft. The same
  two regimes apply to closing on a vessel, and not to a station kept.
- **A captain's sail order ends laying aboard,** as a helm order does, and says so. A sail worked
  by hand counts. Laying aboard ends a sail order in force.
- **A boarding trial's sail is not a rule.** Its orders say "The sail you carry is left to your
  judgement." Par did not move (13.0 to 16.6 minutes over eight seeds, as before).
- **"Shorten sail" off the ladder is one reef in the topsails; the speed keeper uses the step only
  to shake a reef out.** Too fast, he already has every sail spilled, and a reef in a shivering
  topsail does little.
- **Closing on a vessel, the line of bearing is taken afresh when she gets under way.** A fault
  on main: the line was fixed in her moored frame and swung round her when she made sail, so
  "chase the hoy" at the slip ended in a knock.

## 2026-12-06 (alongside by hand: match speed by the table, a speed relative to hers, the master's words)

- **Matching a vessel's speed, the master takes a plan of whole sails before one that needs a
  reef.** His table gives the smallest plan for a speed; from bare poles that was close-reefed
  topsails, a quarter of an hour's reefing with the canvas spilled. Whole topsails are set in
  three minutes and the spare knot or two is spilled. So that whole topsails can be held to a
  slow vessel's speed, the station's spill ladder gained the staysails' and headsails' sheets
  (seven rungs).
- **Match speed meets the plan's speed but not its distance.** Within four minutes she has the
  hoy's speed; the ground lost while sail was made or taken in (up to a cable) is regained at a
  knot, as the user's decision 7 set, so she is back in her place at seven to fourteen minutes.
  Recorded in the plan's As built, for the user to change the knot if they wish.
- **A speed over or under hers is matching her speed with an amount** (`gainKn`), a sail order
  with the helm the captain's and no distance held. **A speed of our own is its own sail order**
  (`keep-speed`). Both are read offline in many phrasings; Jev and the model learn them in the
  plan's one re-record.
- **Laying aboard, the master speaks of a stage only when it is further on than any he has spoken
  of.** Speaking at every change made noise at a small overshoot.
- **A sail worked by hand ends a station,** as a sail order does, and the sail named stays as the
  captain ordered it. It did not before, and the master undid the captain's trim.

## 2026-12-06 (alongside by hand: the journal replay, the stops, the grapnels and the belay manager)

- **The user's answer to the last three questions: yes to all three, and build the rest of the
  plan.** Already close on her lee side, the master takes the side he is on. The weather-side
  rule stands, and the sweep test decides whether the wind abeam needs an exception. "Make four
  knots" with no vessel is included.
- **A touch of a vessel meant to be close does not stop the game unless it is a hard blow,** and is
  told once while she rubs along the side (again for a harder grade of knock, or after 20 s
  clear). "Meant to be close" stays `meantVessels`: the hoy before any order names her is not.
- **The master's first figure for a vessel is a routine report.**
- **"Abreast" for the grapnels is within 0.45 of the frigate's length,** not the 0.35 first built:
  the master's own "Alongside" must be abreast.
- **A grapnel's miss is silent. The men give up after two throws that could not be made,** with the
  reason; with a line holding, the same is the lines parting.
- **"Belay" with several things in hand asks which, even just after an order** (the user's decision
  4, taken literally). "Belay the last order" does not ask.
- **Belaying a sail order stops the work in hand,** each sail left as it stands (flogging canvas
  sheeted home, canvas in its gear left there).
- **A boat being hoisted cannot be belayed:** there is no way to stop a hoist half way, and it is
  left out of the belay manager.
- **With nothing in hand, "belay" says so** instead of "Belay that. Steady as she goes."

## 2026-12-06 (the test suite made quick: the engine's two wastes, and no isolation between test files)

The user asked why the suite took so long and burned so much CPU, suspecting tests run through a
browser. Measured on a quiet machine: 159 s and 1,001 CPU-seconds for vitest, none of it a
browser (the 21 browser tests are skipped unless `VIZ_E2E=1`) and about 5% of it the harness. Three
quarters of it was the world step, reached from a few hundred long simulations (par, the first
lieutenant's reckoning, the master's trial tacks, the demos).

- **The trim search is made once a step for every group it is the same for.** `stepShip` searched
  some 60 to 80 braces for each of the six trim groups every step, though the three square groups
  always get one answer, and the fore-and-aft groups one for each side they are sheeted to.
  `braceSide` (`src/sailing/trim.ts`) says what, beside the wind, a group's best brace turns on;
  the step keeps one search for each answer. `cn` reads its table without destructuring, the same
  arithmetic. This was 49% of the suite's CPU.
- **An object out of the hull's reach is passed over** (`detectContacts`): if it lies further from
  the line midships moves along in the step than the hull's furthest point and its own footprint
  can span, with a metre to spare, no outline is laid down. Before, the 19-point outline was laid
  down and measured against every buoy on the sea, every step. This was 17%.
- **Neither changes the game.** Every golden hash is the same before and after (all 11
  scenarios), and the tests pin it: each group against a search of its own, each step, on three
  points of sailing; contacts against the long way for 6,000 placings about the edge of her reach.
- **Measured after:** the world step 126 to 30 microseconds (the narrows 116 to 20); the suite
  159 s to 41 s, 1,001 to 272 CPU-seconds; the golden check 32 s to 9.5 s; par for windward and
  leeward 1.4 s to 0.3 s when the game starts.
- **A test worker keeps its modules from one test file to the next** (`isolate: false` in
  `vitest.config.ts`), approved by the user with the engine's fixes. With isolation each of 160
  files loaded the engine afresh and measured the ship's polar again: once the engine was quick,
  a third of what was left. Measured, alternating, on a quiet machine: 40 to 42 s and about 280
  CPU-seconds with isolation, 28 to 29 s and about 197 without. It passed seven runs, four with
  the files in shuffled order.
- **What is given up is that a file can no longer leave anything behind unseen,** so that is now a
  rule, checked in `test/architecture.test.ts` (`test/support/shared.ts`): no variable and no
  filling container at the top of a module in `src/` or a shared fixture; no test that mocks a
  module, fakes the clock, sets the environment, or alters a shared ship class. The tree already
  kept the rule but for two memos kept by a class's name (`judgeSail`, `estimateWeatherliness`),
  which would have handed a class a test had altered the answer worked out for the real one:
  both are now kept by the class object in a `WeakMap`.
- **The pool is still forks,** one process for each worker: threads were 2 s quicker and not
  worth changing what a worker is.
- **Two commands keep it so:** `./scripts/test.sh bench` (microseconds a step in three cases, a
  hash of the game each played, and the time par takes) and `./scripts/test.sh slow` (the
  folders, files and tests that take longest). No test fails on a time but one: a thousand objects
  far off must be passed in a step at a cost far below laying down an outline for each (a
  hundredfold margin, so a loaded machine does not fail it).
- **Not done: a quick tier and a full tier.** At under half a minute for everything, running
  less in the inner loop would give up coverage for little.

## 2026-12-06 (alongside by hand: the user's decisions, and "match her course" built)

- **The user's decisions on `alongside-by-hand.md`,** which approve the plan as amended:
  1. The master takes a vessel's **weather side** when there is a choice. The user's reasons: the
     weather gauge is kept, the wind sets the frigate down onto her, and she can be chased if she
     runs. The sources in the repo give both sides (Steel p. 340 weather, p. 341 lee), and the lee
     quarter for a quarry sailing large (pp. 342 to 343); the first build of the hoy on the weather
     side struck her with the wind abeam (`the-hoy.md`, model 4). The plan follows the user and
     sets out what the build must then prove (A3). Not yet built: `sideToLay` still chooses the lee.
  2. Under "match speed" and "lay her aboard" **the master manages the sail himself,** with no
     asking.
  3. **A firm knock on a vessel meant to be close does not stop the game;** a hard blow does.
  4. **A belay manager:** when several things could be belayed the game pauses and asks which.
     **Grapnel throws are repeated without a notice each;** when the men give up, the captain is
     told why (too far, too fast).
  5. **"Follow the hoy"** is a station two cables astern, the master conning.
  6. **One-letter slips are corrected** when only one known word fits.
  7. Match speed keeps the distance it had at the order; and there are to be **orders for a speed
     relative to hers** ("give us one knot on the hoy"), planned as A10.
  8. **"Match course with the hoy" is to work.** It did not (the lexicon did not know it; Jev
     asked "keep station on her, or steer a course?"). Built, as below.
- **"Match her course" is its own helm order,** `match-course`, not a kind of course on `steer`
  as the plan first proposed: a course is resolved once when the order is compiled, and this one
  is followed for as long as it stands.
- **It stands until another helm order.** A sail order leaves it, as a helm order leaves "match her
  speed". The two can run together on one vessel and share one reckoning of her.
- **The master steers after her at once and names her course when his figure has been steady**
  (within 3 degrees for 20 s, estimates). Naming it at once gave two reports within a minute when
  the order was typed as the hoy came round from her buoy.
- **He names an alteration at a point or more;** the helm follows from 2 degrees. "Bears away" or
  "hauls her wind" is judged from the wind.
- **Her course closer to the wind than the ship will lie: full and by on that side,** by a wind
  order to the helm, so the helmsman follows the wind's shifts; said once.
- **Its reports are routine** (normal auto-pause runs on).
- **"Match course and speed with the hoy" is two orders,** the sail order and the helm order,
  from one intent (`compileIntent` may now return several specs).
- **Read offline only.** Jev and the model are not taught the verb until the plan's one paid
  re-record (step 10), so a phrasing the lexicon lacks can still draw Jev's old question.
- **The golden hashes: every scenario's printed lines are unchanged; the frame hashes all change,**
  only because each frame gains `herCourse` (null). Checked by leaving that one line out: 11
  scenarios unchanged.
- **The lexicon's "steer" and "follow" readers for a vessel's course keep the word "her"**
  (`Frame.keepsHer`), which every other frame drops as filler: it is what tells "steer her
  course" from "steer course east".

## 2026-12-06 (D5: the shot in flight)

- **The flight is the truth, the range table the gunner's belief.** A ball flies under gravity and
  air drag, with a sphere's drag coefficient rising through the speed of sound (a standard curve).
  One muzzle velocity, 538 m/s, puts the long 18-pounder's first grazes within 4% of Adye's at 2, 4
  and 7 degrees; the 12- and 9-pounder share it and range a little shorter through the air alone.
- **Adye's carronade table cannot be fitted, and stays wrong on purpose.** No velocity gives both
  its level range and its ranges at elevation. Douglas measured a 24-pounder carronade's point
  blank at about 218 yd: 220 m/s gives that, and falls short of Adye at every elevation. The gun
  captains still lay carronades by Adye, so their shot falls short, as Douglas warned. The Apollo's
  quarterdeck and forecastle carronades show it now.
- **Other shot are fitted to Adye's ratios** rather than to their own physics: double shot at 0.54
  of the velocity, bar and chain at 1.86 times the drag, grape (nine balls, a ninth of the weight
  each) at 0.89, canister (half-pound balls) at 0.59. Spreads of 1 and 3 degrees for grape and
  canister are estimates.
- **The gun's own errors** (line 0.5 degrees, elevation 0.3, velocity 2%) are estimates, drawn from
  the world's RNG when the gun fires and never otherwise, so the golden hashes are unchanged.
  `Shot.reach` stays the table's answer for the laying, before these errors.
- **Ricochet below 6 degrees**, rising at a third of the fall and keeping six tenths of the way
  (estimates); a cone of small balls sinks where it meets the water.
- **Grape and canister are laid at her upper works, 2.5 m above the water (estimate).** Laid at the
  waterline like round shot, half of a stand of grape fell just short and sank, where round shot
  would ricochet into her. Round shot for the hull stays laid between wind and water.
- **A ship is boxes, heeled with her.** Hull to a freeboard of 9% of her length (estimate, kept
  off the class so that the sail table's fingerprint is unchanged); each sail set where it hangs,
  a square sail across its mast at its yard's bracing; masts 0.7 m thick. A shot goes through sails
  and stops at hull or mast; along her length within 25 degrees it rakes her; heeled away she
  shows her bottom, and a strike there is below her waterline.
- **A strike is significance 0:** recorded for D8's rulings and the god view, never interrupting,
  never spoken. The officers' reports of the fall of shot come with D6.
- **Damage is D8, now titled "the rulings (the damage model)"**, after the user asked whether a
  damage model was planned. It is, and milestone 2 reuses it for real shot.

## 2026-12-06 (D4: laying and firing)

- **The gun's captain lays by the range table, not by the true flight.** Adye's first grazes
  (`grazeRange`, `elevationFor`) are what a gunner had; D5's trajectory will be the truth, calibrated
  to the same figures, so a gun laid by the table lands about where the table says when nothing else
  is wrong. The long gun's point blank (400 yd) is an estimate, as are the 12- and 9-pounder's
  tables (the 18-pounder's at 0.95 and 0.9) and canister's range (0.4 of round shot); the table is
  carried on past its last row to the carriage's 9 degrees.
- **The judged range errs by about 5% plus 10% a kilometre,** times the drill's pace (estimates).
- **The heel tilts the gun with its side of the deck; the carriage gives 9 up and 4 down.** Past that
  the shot is laid "short" (the low side, a far target) or "over" (the high side, close aboard).
  The gun's height is its port's sill, as heeled, plus a foot.
- **The window in the roll is a crossing of the side's level,** found exactly between steps (the
  roll is a pure function of time): for her hull at either crossing, twice a roll; for her rigging
  only as the side rises, once a roll. So the Apollo, rolling in about 8 s, waits at most about 4 s
  for the hull and 8 s for the rigging, and on average half that. This is less than the plan's
  "about 15 s" example, which assumed a slower roll; it follows from the sourced 8 s period. Below
  half a degree of roll there is no wait.
- **He fires early or late by 0.6 s times the drill's pace** (an estimate), and the roll in that
  time is added to the elevation (`Shot.rollError`). A broadside draws one moment for all its guns.
- **Pointing is the round's last 15 s** after running out (`GunState.readyAt`), so a gun firing as
  it bears fires a round every two minutes for an average crew.
- **A broadside order fires once,** at the next window, every gun of the side that is ready and bears;
  a gun still loading misses it. "Fire as they bear" stands until "cease firing" or the retreat.
- **The arc is 25 degrees either side of the beam** for every gun (the D2 addendum's inference).
- **Only the broadside is reported;** guns firing as they bear are heard, not reported, and the
  officers' remarks on the firing come with D10.
- **The target is named in code for now** (`setGunTarget`): the mark (D6) and the *Circe* (D11)
  will set it. The hoy and our own boats are never targets.
- **The shot is recorded for 20 s** on the guns' state for the god view (`ShipFrame.shots`), with
  everything D5 needs to fly it.

## 2026-12-06 (out of irons, and the master who doubts a tack)

- **The user's decisions:** `out-of-irons.md` approved with every recommendation: after filling
  on the old tack, try the tack once more if the master judges she will stay, otherwise wear;
  box-hauling built now; two minutes without progress before box-hauling, ten minutes before he
  tells the captain. And the user's own addition: the competent master notices a tack she will
  not stay through and says so before the hands are called. A lesser master will not
  (`ships-company.md`).
- **The master's judgement is a simulation, not a rule.** `chanceOfStaying` sails a copy of the
  ship and her helm through the tack five times in the mean wind, each on its own random stream
  (so the world's is never drawn from), and counts the tries in which she stayed. A rule from
  wind speed and way would have missed the case that matters, a rig with its canvas forward gone.
  It is always right in a fresh breeze and with the damaged rig, and right about two times in
  three in a marginal light air with a heavy sea.
- **He judges his own tacks too** (the user's decision: par should be "careful, moderate speed
  seamanship with no mistakes", not perfection). On a route he wears where he judges she will
  not stay (`goAbout`, the `WearsInstead` report). In every trial's and the board's wind he
  judges every tack good, so par and the golden hashes are unchanged; it matters in light airs,
  heavy seas and a damaged rig.
- **Recovering from irons changes no ordinary manoeuvre.** Dana's lifting mizzen through the gybe
  and the after sails lifted when she gripes up are applied only while she is got out of irons.
  Applied to every wear, they changed every trial's track. The golden check: only `sail-drill`
  changes, where the captain tacks with a knot of way just after she was taken aback, and the
  master now questions it.
- **A question about the captain's own orders** (`Inquiry.orders`) belongs to no finding. Only an
  answer or another order closes it; a change of sail or course does not, or the captain's tack
  would vanish unsaid. Yes is the proposal in place of the first order; every other answer is the
  orders as given, the tack marked `regardless` so it is not questioned again.
- **The milestone 1 demo's recovery is restored.** The `todo` is gone: the master doubts the
  tack, the captain insists, she misses stays, the master box-hauls her and reports at ten and
  twenty minutes, and she is round 29 minutes after the order.

## 2026-12-06 (D3: loading)

- **A round is three steps:** loading (75 s), running out (30 s) and pointing and firing (15 s, D4),
  120 s for an average crew at a long 18-pounder. The total is the plan's estimate; the shares are
  estimates too. Training scales every step of the drill through the sourced rates: 100 s for a
  well-drilled crew (Collingwood), 70 s for a crack one (the *Dreadnought*), 160 s for a new ship's
  company (an estimate), straight lines between.
- **The crew's skill at the guns is `CrewSkill.gunnery`,** optional, falling back to `training`. A
  ship can be smart aloft and slow at the guns, or the other way about (Broke's *Shannon*).
  Casting loose, running out and securing now follow it instead of the sail-handling modifier;
  for an average crew the two are the same.
- **Lighter guns are quicker** (12-pounder 0.9, 9-pounder 0.85, carronades 0.75 and 0.7 of the
  18-pounder's time over loading and running out): estimates.
- **One crew loads one gun of its pair at a time, turn about.** That is the plan's "fires each side
  at about half the rate" without dividing a crew into halves of fractional strength, and it works
  the same for a carronade's crew, too small to divide. Casting loose, running out and securing
  are done to both guns at once.
- **Men missing slow a gun in proportion; below half its crew it cannot be worked.** Nothing takes
  men away yet: the umpires' rulings (D8) will, through `GunsState.men`.
- **A gun loads with the shot last ordered for it; one already loaded keeps its charge** until it is
  fired. Drawing a charge was slow and dangerous, and nothing in the game needs it. Guns are housed
  loaded, as ships kept them.
- **The powder is an allowance issued by an exercise,** counted a cartridge a gun loaded, blank or
  filled as issued. Outside an exercise it is not counted (stores are out of scope). The gunner
  reports a quarter left and none; with none, guns ordered out are run out empty.
- **A side is reported once,** when the last of its guns ordered so is done (guns held in by the sea
  or without men not waited for). Its guns of different kinds now finish at different moments.
- **`countWords` writes numbers below a hundred in words** ("Twenty-two guns hold grape already"):
  only the gun reports use it past twenty.

## 2026-12-06 (D2: the guns and the quarter bill)

- **`ShipClass.guns` stays her rate** ("36-gun", carronades not counted); every gun she carries is
  the new `armament`, built by `armament()` from runs along each deck. The Apollo has 44: 26 long
  18-pounders, 4 long 9-pounders, 14 32-pounder carronades.
- **The research addendum** (`docs/references/gunnery.md`) sourced most of what the plan estimated:
  Falconer's men per gun (9, 7 and 6, and a boy for powder: the model counts the boy, so 10, 8 and
  7); Steel's port sills (7 ft 8 in for an 18-pounder 36, 7 ft for a 12-pounder 32; the Apollo is
  given 7 ft 6 in, so her upper-deck ports go under at about 21 degrees, not the plan's 19); about
  9 degrees of elevation and only 4 of depression (the carriage, Pechell 1825); training about 25
  degrees each way (an inference from "two points" before Sir Charles Douglas's four); and a roll
  period of about 8 s (Douglas), so the roll's radius of gyration became 0.35 of the beam, not 0.38.
- **The quarter bill is groups, not men:** one crew to each pair of guns across the deck; marines
  15% and officers and idlers 11.5% of the complement (estimates); the rest sail trimmers. The
  Apollo has 172 men at the guns of 264.
- **Each gun works toward what the captain wants** of it, a stage at a time: cast loose (60 s), run
  out (30 s), run in and secure (90 s), all estimates for an average crew, quicker with training.
  Casting loose and running out need the ship cleared for action; beating the retreat secures them.
- **Ports awash:** a port whose sill goes under at the worst of her roll (heel plus the roll's
  swing, on its side) cannot be opened, and a gun run out through it is run in. Told once when it
  begins; run out again of its own accord when clear.
- **The master's sail table ignores the armament,** as it ignores the boats: adding the guns had
  changed the class's fingerprint, so every lookup fell back to live measurement and the first
  lieutenant's estimate of the finish showed "?".
- **The frame shows the guns only once worked** (`ShipFrame.guns`, absent while all are secured), so
  older recordings and the golden hashes of scenarios that never cast loose are unchanged.

## 2026-12-06 (D1: the roll)

- **A pure function, not a stream of chance.** The plan said the roll would draw on a stream of
  its own. Built, it draws on none: `rollAt(t, cls, ship, env, id)` in `src/sailing/roll.ts` is a
  sine at her own period, its swing growing and dying away over some nine rolls, with two phases
  hashed from her id so no two ships roll together. It keeps no state, so nothing in the world,
  its clone or a recording changes, and the sailing forces do not feel it.
- **Her period:** 2π·k / √(g·GM), with k 0.38 of the beam (estimate). The Apollo's comes to
  8.8 s with her calibrated GM of 1.017 m.
- **How far:** 2.5 degrees either way for each metre of sea on the beam, 0.3 of that head or
  stern to it, never past 20 (estimates; D2 looks for sources). The sea runs from the wind, as the
  hull's added resistance already takes it.
- **The golden check:** with `pose.roll` left out of the frame, all eleven scenarios hash as
  before; with it in, the printed lines agree and only the frames differ.

## 2026-12-06 (the frigate's fore-and-aft sails are sheeted to leeward)

- **Found in UAT.** In the hoy, under storm staysails with the wind drawing onto the quarter
  (apparent wind about 114°), the officer of the watch reported "She's taken aback, sir!". The
  fore topmast staysail, her only sail drawing, was being hauled across the centreline to the
  weather side, aback on the way: the open defect of the entry below. The captain had just
  ordered bare poles, but that was a coincidence: the report fires without it.
- **The user's decision:** apply `leeSheets` to the frigate (`src/ship/classes/apollo.ts`).
  Her fore-and-aft sails are trimmed on the lee side only, and gybed only when the wind is 15°
  round the stern. This changes the crew's choice of sheet, not the force model.
- **What it changed.** She makes about half a knot more with the wind on the quarter (7.0 to
  7.5 knots under plain sail in force 4). Every golden hash changes. The master's sail table
  was regenerated, and so was the first lieutenant's corpus: 74 situations, 8 new ones put to
  Jev, rules and Jev agree on all 74.
- **The old defect had been helping the master lay her aboard.** On the quarter her headsails
  used to swing across and lie aback, which slowed her. Now they draw, and under plain sail she
  ran into the hoy's stern with every topsail and the spanker spilled. So the master's ladders
  for laying her aboard (`SPILL_LEE`, `SPILL_WEATHER` in `src/crew/alongside.ts`) now let fly
  the staysails' and jib's sheets after the spanker, before the mizzen topsail is backed, and
  the speed keeper fills again every sail its ladder works (`setRung`). Keeping station's
  ladder is unchanged: it can shorten sail when the ladder is not enough. Test:
  `test/orders/lay-aboard.test.ts`, "under plain sail".
- **Tests retuned to the new speeds.** The quarters demo now finds the master's hard-blow
  warning before the ten minutes of clearing for action are up, so "Cleared for action" is
  checked before boarders away instead of during the chase. In `quarters-noticing.test.ts` the
  gentle approach at quarters closes at 0.2 m/s instead of 0.4: she grinds along the hoy's side
  in a run of bumps, and one bump in the first lieutenant's reckoning (on guessed gusts) came out
  on the line of hard, 1.5 knots.
- **Found, not fixed: the master cannot always get her out of irons.** The milestone 1 demo's
  gale now splits her fore topsail and jib but spares the main and mizzen topsails (before,
  every topsail split). In the light-air tack after it she misses stays, as the demo intends,
  and then never recovers. Paying off, the master backs the head yards (only the fore topmast
  staysail is left there) and leaves the main topsail drawing. The two balance, and she lies
  hove to in irons for hours. The gap was there before; this gale found it. Backing the main
  topsail as well (Dana's "square the after yards") let her pay off and begin to wear, but at
  half a knot with no fore topsail she never got round. **The user's decision:** land
  `leeSheets` now, with the demo's recovery a `todo`, and plan the recovery separately
  (`docs/design/out-of-irons.md`, for the user's approval). Recovery with a whole rig is still
  tested in `test/crew/manoeuvres.test.ts`.

## 2026-12-06 (gunnery: the plan approved)

- **The user approved `docs/design/gunnery.md` with every recommendation:** the umpires kept as
  the Port Admiral's own experiment; the mark on the board as part 3 before the sham fight; HMS
  *Circe*, a Thames-class 32, as the opponent; par for the fight as the master and first
  lieutenant's own fight on the same seed; Jev and Claude taught the gunnery orders in one paid
  re-record at D12; rulings lifted at the retreat; half a cable the closest approach; ten rounds of
  blank a gun for the fight and three shot a gun at the mark.
- **Heel and the roll** (the user's points, before approval): heel cuts the lee guns' reach and
  lifts the weather guns' over a close target; ports awash (a ship-of-the-line problem, a frigate's
  only in strong winds); a loaded gun waits for its moment in the roll, and the roll angle at
  firing is the error of firing early or late.

## 2026-12-06 (gunnery: the sham fight, proposed)

- **The user's proposal:** the first gunnery exercise pits the Apollo against a lesser British
  frigate, firing blank, with observers aboard both ships declaring damage and enforcing it (men,
  guns, sails and gear out of action; nobody hurt). The user asked whether this departs too far
  from the period.
- **The answer, from the research** (`docs/references/gunnery.md`): blank powder at exercise and
  sham fights are of the period (Woodes Rogers's red lead in 1709; the mock engagement off Plymouth
  before George III in 1789, damage acted by letting fly sheets). Umpires who rule on damage are
  not: they begin with the Navy's manoeuvres of the 1880s. Ordinary gun exercise was dumb show, and
  the Regulations' powder allowance was a few live rounds a month.
- **The plan** is `docs/design/gunnery.md`, awaiting the user's go-ahead. It keeps the proposal,
  framed as the Port Admiral's own experiment; adds Broke's cask at a mark as the first exercise
  (the gun model must be calibrated before it is pointed at a moving ship); recommends a
  Thames-class 32 (HMS *Circe*, 1804) as the opponent; and lists eight decisions for the user.

## 2026-12-06 (G5: following the cutter as an exercise on the board; the boat ahead is built)

- **A fourth kind of exercise, `lead`.** `Exercise` was course, station (bring to) or board (the
  hoy); following the cutter is `kind: "lead"` with `Leading { boat, mark, within }` and
  `LeadingProgress` (`src/exercise/exercise.ts`). The exercise layer may not read the orders
  layer's vessels, so each step the world hands it a small account of the boat, `BoatSeen`
  (`src/orders/boat-seen.ts`): what happened to her this step (hoisting out begun, manned, away,
  hoisting in begun, stowed, stove), where she is once free of her boat rope, whether her officer
  is leading, which leg he is on, and her signals with whether we answered each.
  `stepExercise` takes it as a last argument.
- **The clock.** From the first stage of hoisting out until `BoatStowed`, as the plan says. There
  is no start line. The master says "I have noted the time, sir: it runs until she is stowed
  again."
- **The station, and time out of it.** The plan says the exercise is judged on "time on station"
  without figures. Chosen: the station is the part of the cutter's wake 1.5 to 2.5 cables behind
  her, measured along the wake, and within 1.25 cables of it (`STATION`). The ship is placed by
  the wake point nearest her (`inStation`). Measuring along the wake is what makes "turn where
  she turned, not when" a rule without a separate test: a ship that turns with the cutter leaves
  the wake. The width admits the midshipman's quarter station (three points, two cables: 1.1
  cables off the wake). **Every second out of station while the boat leads is added to the time,
  one for one.** The count begins when the cutter has first drawn 1.5 cables ahead
  (`progress.drawn`), because until then no ship can be in station and the minutes would be a
  fixed charge; it stops when her officer stops leading (number 70, or the recall). These
  figures are mine and open to change.
- **Blows.** Running foul of the cutter while she is away (not on her boat rope) costs 15
  minutes and counts as a touch, so the grade cannot be highly creditable; the Port Admiral's
  letter calls it the gravest fault. Touching the mark boat costs the same. A boat on our boat
  rope is no longer a body in collisions at all (`contactEvents` in `world.ts`): hauled in on
  her line she was being reported as "We've struck something".
- **The account that does not change the grade** (`TaskResult.lead`, `LeadMeasures`): time led
  and out of station, turns made where she made them (the ship passed within the station's
  width of the turning point), signals answered and the mean time to answer, blows. The master
  says it at the finish, `course` shows it, and the letter names an unanswered signal and a
  turn cut.
- **Par is the master's own run** (`leadingOrders` in `src/exercise/par.ts`): heave to, hoist
  out when the way is under half a knot, away the cutter, keep station two cables astern, recall
  her when she lies to, hoist her in. His own time out of station is in his par. Over seeds 1 to
  8 his run of the single trial took 42.7 to 57.7 minutes, of which 0 to 9.6 minutes were out of
  station (15 to 21 minutes led); he made every turn and never touched her. **His keeping of
  this station is loose**: under topsails he lets her draw to 2.5 to 3 cables for minutes before
  making sail. That is keeping station's engine and was not retuned here; tightening it there
  will lower par and its spread.
- **The stove boat.** If she is stove in hoisting out, the exercise ends not accomplished
  (`NotDone` gains "boat stove", event `ExerciseFailed`), and the letter sends the captain to the
  Master Shipwright for another.
- **The trial opens hove to** (`Layout.hoveTo`, `lieTo` in `trials.ts`): 2.2 cables across and
  1.2 to leeward of the mark boat, stepped until the way is under half a knot, then the clock
  set to zero. `npm start boat` is the single trial.
- **On the board** it is a station of part 2, "boat", 4500 m across and 800 m to windward of
  the rendezvous, clear of the hoy's water. It begins when the first stage of hoisting out
  starts within three cables of its mark boat (`stepBoard`'s `hoistingOut`), or by `begin boat`
  with the cutter on the booms (refused otherwise, since the time runs from the order to hoist
  her out). The board's par is measured from the same hove-to start the player is given.
- **Part 2 is renamed** "boarding, and working with her boats" and now has two exercises. A save
  with only the hoy done is asked for the boat before the Admiralty writes.
- **A wording fix found on the way.** `knotsWords` split a speed into whole knots and a fraction
  before rounding, so 1.9 knots read "one knots". It rounds to the quarter first. The golden
  hashes of the ten earlier scenarios did not change.
- **The demo** (`test/cli/boat-ahead-demo.test.ts`) plays the plan's script on the board at seed
  1: with the master's station and then "follow her motions" the captain finishes within 15 per
  cent of par, "creditable". At that seed every flag is readable from the wake, so the
  midshipman's "I cannot make it out" of the plan's item 4 is not in this demo; it is played in
  `test/cli/signals-demo.test.ts` (G3).
- **The god view**: `ExerciseFrame.leading` (wake, turns, the station's bounds, `onStation`, the
  figures); the "course" layer draws the wake, the station as a band on it, green or red, and a
  ring at each turning point; the Trial panel gives the figures. Golden baseline: an eleventh
  scenario, `boat`.

## 2026-12-06 (the level menu)

- **The user's proposal:** launch the game into a menu of levels, with a record of which have
  been completed, and a command that starts a named level at once. No level is locked behind
  another, for now. Plan: `docs/design/level-menu.md`.
- **The user's decisions** (2026-12-06), each the option recommended to them:
  - A trial accomplished on the working-up board counts as completed in the menu. A trial
    played on its own never changes the board, which stays a campaign of its own.
  - `npm start` with no level shows the menu, the same as `npm run game`. `npm start <level>`
    still starts that level at once.
  - When a level ends, the menu comes back. `quit` at the menu, or Ctrl-D anywhere, ends the
    program.
- **Completed** means: a sea trial accomplished at least once, at any grade (the menu shows
  the best grade and time, by the same ordering as the working-up save: better grade, then
  shorter time); working up when the Admiralty has written; free sailing never.
- **Where the record is kept:** `saves/<name>.levels.json`, beside the working-up save
  `saves/<name>.json`, both following `--save`. A separate file rather than a new version of the
  working-up save, because that save is the board's own state, passed into the world, and the
  levels played alone have nothing to do with the board. The record is read again before each
  write, so two games under one save do not undo each other's results. A replay records nothing.
- **`--station` with no level** implies working up, the only level with stations. The replay and
  `--station` apply to the level named on the command line only, not to later ones chosen from
  the menu.
- **The god view** is started once and follows each level (`VizServer.use`), so the page can stay
  open across the menu.

## 2026-12-06 (G4: the captain's own signals, "answer it" and "repeat")

- **Lexicon only, as the approved plan says.** The orders are deck orders read offline
  (`src/cli/deck.ts`: `ANSWER_WORDS`, `REPEAT_WORDS`). Jev's verbs and Claude's prompt are not
  changed, because changing them forces a paid re-record of every recorded answer
  (`working-up.md`, model 6). An earlier handoff note of mine said G4 would teach Jev and Claude
  "follow her motions"; that contradicted the plan and is withdrawn. "Follow her motions" is read
  offline by the lexicon (C5c). Teaching it to Jev and Claude remains possible later, at the cost
  of a live run, if the user wants free wordings of it understood.
- **"Answer it"** (`answerOrder`): the answering pendant goes up for the newest signal flying
  that we have sent no answer for, read or not. The midshipman does not send a second pendant
  up when he then reads it. Use: he cannot read her flags, and the captain would rather she
  turned at her point than stood on a minute.
- **"Repeat"** (`askRepeat`, and `repeatSignal` in `boat-officer.ts`): our ship hoists the
  interrogative pendant. The cutter's officer sees and reads it as he does the recall (5 to 20 s
  to notice, 10 to 30 s to read, within 1.7 miles by eye, not edge-on to him). A signal not yet
  carried out he hauls down and makes again with the preparative, and his minute's wait begins
  again from when the new hoist flies. He does this once for each turn, so that a ship cannot
  hold him on his course for ever. After his turn he makes his last signal again without the
  preparative (it flies a minute, or ten seconds after it is answered). Our interrogative comes
  down when her repeat flies, or after two minutes. `Hoist.repeat` marks a signal made again,
  and the midshipman reports it as a repeat.
- "Alter course in succession as signalled", listed in `working-up.md`, is not built: keeping
  station astern of her and "follow her motions" already turn the ship where she turned.

## 2026-12-06 (G3: the lookout, the signal midshipman, and flags that cannot be read)

- **The user's requirement** (2026-12-06): someone aboard tells the captain when the cutter's
  flags cannot be read, and why, whether she lies end-on to them or for fog or any other cause.
  Built as the signal midshipman's matters, raised through the officers who notice.
- **The reading model** (`legible` in `src/orders/signals.ts`, from `signals.md` section 5): a
  flag is read when its hoist fills 8 minutes of arc, the glass gives a gain of 8, and the flag
  streams down its own vessel's apparent wind. Within 20 degrees of edge-on it cannot be read
  at any distance; beyond that the range is the full range times the sine of the angle. Every
  failure carries its reason: `edge-on` or `too-far` now; `thick-weather`, `smoke` and `dark`
  are named in the type and have words already, for the day the weather has visibility.
- **The routine** (`src/orders/midshipman.ts`): the lookout hails a hoist 5 to 20 s after it
  flies (within the glass's notice range, about 4.5 miles for a boat's flag); the midshipman
  has had his look 10 to 30 s later. Readable, he hoists the answering pendant on his own
  authority and reports the signal (`SignalRead`, which stops the game under normal
  auto-pause). Not readable, he keeps trying while it flies, and a signal read after a failed
  look is reported as late. The executive is reported when the preparative comes down
  (`SignalExecuted`, which does not stop the game). The routine runs whether or not the officers
  are enabled, so a copy of the world sailed for par answers her signals too.
- **His matters for the captain** (`signalChecks`, called by `stepOfficers`), all of nature
  `objective`, so each is said once and not repeated by time:
  - `signal-unread`: a hoist he has looked at and cannot read. One matter per hoist.
  - `signals-blind`: the ship has lain 60 s where a hoist could not be read, with nothing of the
    cutter's flying and the cutter still leading. The spell ends with 5 degrees and a tenth of
    the range in hand, so it does not flicker at the edge. Not raised once the recall is hoisted.
  - `recall-unanswered`: our recall has flown 90 s and the cutter cannot read it from where she
    is (the same model from her side). A remark only: there is nothing to propose.
- **The remedy** is a keeping-station order he proposes as a question. Too far: a station two
  cables astern of her ("Shall we close her, sir?"). Edge-on: the first of astern, three points
  on her weather quarter, three points on her lee quarter from which her flags would show at 30
  degrees or better ("Shall we take station astern of her", "haul out to windward of her wake",
  "bear away to leeward of her wake"). If the master is already ordered to that station he
  proposes nothing and only says why he cannot read. The plan's wording had only "haul out to
  windward"; astern comes first because on a reach her flags show best from her wake.
- **The recall from her side.** The cutter's officer notices our hoist by eye within 1.7 miles,
  5 to 20 s after it flies, and has read it 10 to 30 s later if our flags are not edge-on to
  him. So a recall now takes 35 to 90 s from the order to her turning back (G2: 20 to 40 s). The
  midshipman reports her answer (`RecallAnswered`).
- **Whose dice.** Every draw of chance in signalling between the ship and a boat (the lookout's
  delay, the reading time, the bend-on time of our answering pendant and of the recall) comes
  from the boat's own dice (`makeHoist`'s `dice`). The test that sending the cutter away leaves
  our ship, the wind and the world's dice exactly as they were still holds.
- **One question at a time still applies.** An open question from any officer keeps the
  midshipman's next matter waiting until it is answered, as for the others.
- **The god view:** `HoistFrame.state` (unseen, seen, read, late, unread), `ShipFrame.sight` for
  a boat away (angle, range, the range readable at that angle, the reason, seconds blind), the
  line of sight drawn green or red on the map, and both in the Signals panel. G5's "lines of
  sight" are therefore already built.
- **Demo:** `test/cli/signals-demo.test.ts`. The captain stays hove to while the cutter sails
  away; her first signal is read and answered; she passes out of the glass's reach; the
  midshipman says so and asks to close her; yes gives the master his station.

## 2026-12-06 (G2: hoists, the signal book, and the recall as a signal)

- **The book** (`src/orders/signals.ts`, from `docs/references/signals.md` sections 7 and 8):
  21 to 28 alter course in succession one to eight points to starboard, 31 to 38 to larboard, 40
  stand on, 45 danger, 50 shorten sail, 51 make more sail, 60 heaving to, 70 my course is
  completed, 90 come alongside. Only the alter-course signals, 70 and the recall are made so
  far. Flags are the 1799 numerals with a substitute for a repeated digit.
- **A hoist** belongs to a vessel (`Vessel.hoists`, absent until she makes one, so older worlds
  and the golden hashes are unchanged). It is ordered, then flies from `up` after a bend-on time
  drawn from that vessel's own dice (ship 20 to 40 s, boat 30 to 60 s, a pendant 10 to 20 s),
  may be executed (the preparative hauled down), and is hauled down. A ship's signals fly at the
  main topgallant masthead and her answering pendant at the mizzen; a boat has one masthead.
- **The course is laid in whole points.** Every turn is two to eight points, so each has a
  signal. This changed `layCourse`'s draws, so the cutter's courses differ from C5b's.
- **A leg is a course and a distance.** The officer no longer sails his course with the pilot's
  `followRoute`. When the wind headed him on a leg the pilot tacked to fetch the waypoint, and
  the tack brought the cutter back across the frigate following two cables astern: the probe
  showed a collision at 3 knots. Now he steers for the point if she can lie it, else as near the
  wind as she lies on the tack she is on, and the leg is run when he has made its length along
  it. He never tacks on his course.
- **His routine at a turn:** a cable short of the point (by distance left to run on the leg) he
  makes the signal with the preparative. At the point he executes and turns if an answering
  pendant flies for it and the ship is within sight; if not he stands on up to 60 s (counted
  from the later of reaching the point and the signal being close up), then turns anyway. The
  remaining points of the course shift by his overshoot. The signal comes down 30 s after the
  executive; 70 flies until answered.
- **The answer exists but nobody gives it yet.** `answerSignal(world)` hoists our answering
  pendant for the newest unanswered signal, and `stepSignals` hauls an answering pendant down
  when the hoist it answers comes down. G3's midshipman and G4's "answer it" will call it. Until
  then the cutter stands on her minute at every turn. This is a known intermediate state.
- **The recall is a signal.** "Recall the cutter" hoists her pendant over the weft; she obeys
  when it flies and the ship is within the range at which a ship's flag (1.8 m) can be noticed
  by eye at 2 minutes of arc, about 1.7 nautical miles. She answers with her pendant, hauls down
  her own signal and returns; our recall comes down once her answer is close up and within the
  glass's range (gain 8). A cutter still making sail on her boat rope is hailed instead. So a
  recall now costs 20 to 40 s before she turns, and the order repeated meanwhile is answered
  "The recall's flying, sir: she has not answered it yet." Her seeing it is range only for now:
  the lookout's delay and the flag edge-on are G3's legibility model, from both sides.
- **The god view:** `ShipFrame.hoists` (flags with their designs, the meaning, bending on,
  answered), a Signals panel, and the "signal flags" layer drawing each hoist above its vessel.
  `flagParts` in `tools/viz/src/geometry.ts` is the pure drawing of a flag, unit tested.
- **Found on the way:** the page's own typecheck is `npx tsc -p tools/viz` (run by
  `./scripts/test.sh typecheck`, not by a bare `npx tsc --noEmit`), and the server sends a live
  frame only when time has passed, so an order given while paused shows on the page at the next
  step.

## 2026-12-06 (which vessel: the master names those in sight)

- **The user's decision:** when the vessel an order means is not plain, the master names the
  vessels in sight. "Close on her" with the hoy and the cutter in sight: "Which vessel, sir, the
  hoy or the cutter?" "Close on the ketch" with no ketch in sight: the same question. With only
  one vessel in sight, "close on her" means her and needs no question.
- **As built.** `whichVessel(ctx)` in `src/command/context.ts` makes the question: two or more
  named ("the hoy, the cutter or the ketch"), one ("Which vessel, sir? I see only the hoy."),
  none ("I see no vessel hereabouts, sir."). It is asked for station orders and for laying
  aboard, in every tier:
  - **Offline:** "her" not plain, or words left that can only be a vessel's name (one or two
    words, none of them the sea's or the order's own words, so "close hauled" and "close her up
    to the wind" are not taken for names). A buoy named is still not taken, so "run down to the
    mark boat" goes on to Jev as a make-for.
  - **Jev:** in free words code cannot tell a name from other words, so it asks when the words
    name a kind of vessel (ketch, brig, schooner, sloop, lugger and the like, `VESSEL_KINDS`) and
    none in sight is named; a buoy named gets "The pin buoy is no vessel, sir. Which vessel? I see
    only the hoy."
  - **Claude:** the prompt says the same, and the situation says when "her" names no one vessel,
    or that none is in sight.
- New fixture group `which-vessel` (expects the question); Claude re-recorded, and Jev's live mode
  re-asked every line: lexicon 378 right; Jev 116 right, 6 asked (none about station orders),
  none wrong; model 14 right, none wrong.
- Not built (a possible next step): answering the question with the name alone ("the cutter")
  to complete the order. Today the captain gives the order again with the vessel named.

## 2026-12-06 (keeping station: approved, K0 to K8)

- **K1, bracing in time** (built). Shivering a square sail is now a brace target, its yard
  brought to the wind (`liftBrace` in `src/sailing/trim.ts`) at the rig's brace rate, and it
  flogs, with flogging's drag and strain, only once within 3° of lifting (`LIFTED_DEG`). Filling
  is the same back. A topsail on a beam reach lifts in about ten seconds. Fore-and-aft sails
  still lift at once: their sheets are let go (a tack's "helm's a-lee" lets fly the head
  sheets, and bracing it in time broke tacking). The hoy's par rose at seeds 1, 2 and 3 from
  1355.5, 1082 and 1876 s to 1631.5, 1353 and 2178 s: the master's spill ladder in
  `alongside.ts` was tuned for sails that spill at once, and K4 replaces it with the speed
  keeper and measures again. The sail drill's shivered topsail is now tried in 28 knots (it
  split by chance before the master's minute was up at 30).
- **K2, the vessel and the master's estimate** (built). `trackedVessel()` sees the hoy and
  another ship alike. The master's figure for her course and speed is a straight track fitted
  through 90 s of sightings: bearings to half a degree and ranges by her masthead's angle to a
  hundredth of themselves (the research: Glascock's quadrant), not the captain's half-cable
  ranges by eye, which are far too coarse to judge a speed over a minute. A figure after 45 s.
- **K3, the speed keeper** (built, `src/crew/speed-keeper.ts`). Its fine ladder is the mizzen
  topsail shivered, then aback, then the main topsail, the spanker and the fore topsail:
  measured settled on a beam reach under topsails in force 4, 6.6 knots drawing, 6.3, 5.4, about
  4.7, about 3.3, 1.7 with all of them. He judges where her speed is going (her speed plus 90 s
  times its rate of change), so he waits 30 s after a change, not the two minutes she takes to
  settle, and does not overshoot. The braces are manned 10 s after he gives the word (the
  research gives 15 to 45 s from order to a topsail shivered: the manning plus the bracing).
  Rungs are coarse, so he remembers what each gave her and stays on the nearer instead of
  swinging between two. After 150 s at an end of the ladder he shortens or makes sail a step,
  never past the ceiling given him; a rung that would shiver canvas past its limit at the top of
  the force is not used.
- **K4, the station** (built, `src/crew/station.ts`). Match, station (on her bow or quarter,
  or astern on her track), close and separate, as the design says. Choices: he never turns more
  than 60 degrees off her course to drop back, and keeps a knot of way along it; from her other
  side he goes 60 m under her stern; closing with no rate is up to 4 knots, easing to half a
  knot over the last three cables, and the closing speed is capped by that on the frigate's own
  distance as well as the station's (without the cap she overshot a cable by 70 m). Laying her
  aboard now holds her speed with the same keeper, with the hands standing ready at the braces
  (3 s, judged every 20 s); it never changes the sail plan. The hoy's par is now 1653, 1189 and
  957 s at seeds 1, 2 and 3.
- **K6, the words** (built). Offline, the lexicon reads match, keep station, close and separate in
  many phrasings ("set sails to match speed with the hoy", "take up station two cables astern of
  her", "close her to half musket shot", "give chase", "haul off from the hoy to 3 cables"), with
  rates, distances (cables, yards, miles and the period's shot words: half pistol shot 20 m,
  pistol shot 40, half musket shot 90, hail 150, musket shot 180, point blank 275, gunshot 750)
  and "until ... off". A station named on her ("her lee beam") is laid when compiled, by the wind
  and where we lie. "Her" is the quarry, else the vessel kept station on, else the only vessel in
  sight; the lexicon takes a station order only on a vessel, so "run down to the mark boat" is
  not misread. Jev has two new verbs, `keep_station` and `lay_aboard` ("lay alonside the hoy"
  was read as bring-to before); code reads the kind of station from the words, a vessel made for
  is closed on, and a vessel named settles make_for against keep_station. Claude has the kinds
  `keep-station` and `lay-aboard`; it returns distances in the captain's words, read by the
  lexicon's own reader, so both tiers agree to the metre. The fixture context gained the hoy (so
  every recording was re-made); ten new groups; live: lexicon 375 right, Jev 118 right and 4
  asked, model 13 right, none wrong. "Attack her" stays no order. Also "set course for", "increase
  sail".
- **K7, the god view** (built). `ShipFrame.station`: the point the master steers for, his
  reckoning of her (to compare with her truth), the speed he wants and his spill. The viz draws
  them (layer "station kept") and the officers panel says what he is about.
- **K8, the demo and the help** (built). `test/cli/station-demo.test.ts` plays the hoy: chase to
  two cables, her lee beam at half a cable, match her speed while the captain steers, close at
  half a knot to a quarter cable, lay her aboard and take her, cast off and open to three cables
  at a knot. Playing it found three faults, fixed: a station already passed by the frigate now
  comes out to her instead of waiting for her; by a vessel lying still (the hoy taken) the master
  steers straight for the station, says so when he is there and slow, and heaves to by her, for a
  ship cannot lie still under sail; and beating to quarters no longer ends a station, while
  laying aboard, heaving to, and shivering or filling a sail by hand do. A new station on the
  same vessel keeps his reckoning of her. Help topic `station`, `docs/player/station-keeping.md`.
  The hoy's par is unchanged.
- **K5, the order** (built). `keep-station` in `OrderSpec` and the directive. Matching is a
  sail order (the helm stays the captain's); the others replace the helm order and belay any
  standing sail order, for he holds her speed with the sail himself. Any sail order ends a
  station; a helm order ends one he cons. All are standing (never "done"), like carry-sail: on
  station he reports it and keeps it. "Make for" a vessel under way compiles to closing on her.
  A buoy refuses: "No. 1 is no vessel to keep station on, sir." The vessel is meant to be close
  (`meantVessels`), and the master's judgement of sail is silent while he keeps station. If she
  is lost or lashed alongside, his work is done. Reports: "I make the hoy four knots, sir,
  steering E", "On station, sir: a cable on the hoy's larboard quarter", "Closed to a cable of
  the hoy, sir", "Three cables off the hoy, sir", and the two that he cannot.

`docs/design/keeping-station.md`, asked for by the user after playing the hoy with the canvas in
the captain's hands. The user's decisions:

- **"Match speed with the hoy" keeps her bearing,** not only her speed: the master takes out the
  drift ahead or astern, so a vessel abeam stays abeam. The captain keeps the helm.
- **Stations, closing and separating are one engine.** "Keep station two cables astern of her",
  "close on the hoy at 1 knot until we are 1 cable distant" (close, then match speed), "separate
  from the hoy at 1 knot until we are 3 cables off". The interpreters are taught many phrasings.
- **Shivering and filling take the time to brace the yards round.** The hoy's par is re-measured.

The plan's own recommendations, open to the user's amendment: closing with no rate is the best
safe speed easing to half a knot over the last cable, and with no distance stops at a cable;
separating with no distance goes on; close, separate and stations are conned by the master (a
helm order belays them), match speed is a sail order; "make for" and "chase" a vessel under way
mean close on her. C5c of `the-boat-ahead.md` uses this engine instead of building its own.

## 2026-12-06 (quarters: noticing in action, Q1 to Q5)

`docs/design/quarters.md`, approved by the user on 2026-12-05 after the master and the officer of
the watch kept interrupting a captain steering for the hoy. Built so far:

- **Q1, the forecasts move the vessels.** The master's forecast measures its track against where
  each object will be at the same moment in the copy of the world it sails, not where it is now.
  The officer of the watch's dead reckoning uses the ship's velocity relative to a vessel under
  way, and a vessel lashed alongside is never closing. Where the forecast track would touch, the
  time given is the first touch. Buoys give the same answers as before. Other ships are still
  not in the master's forecast (C5a, below).
- **Q2, quarters.** "Beat to quarters" or "clear for action" sends her to quarters at once;
  clearing for action takes ten minutes (`CLEAR_FOR_ACTION`, fixed until the ship's company
  comes), named when the order is given and reported when done as a routine report. "Beat the
  retreat" or "secure from quarters" stands her down, refused with the boarders across. They are
  deck orders and an `OrderSpec` (`quarters`, done at once like `fill`), so the first
  lieutenant's prompts (Q4) can propose them; no lexicon or Jev re-recording.
- **Boarders away needs her cleared for action,** my choice where the user did not say: the
  boarders are armed and mustered as she clears, and without it the ten minutes would change
  nothing. Grappling needs no quarters. The master's par run beats to quarters as it starts.
  Par is unchanged for the hoy at seeds 1, 2 and 3 (1355.5 s, 1082 s, 1876 s): the clearing is
  done before he can send boarders.
- **Q3, noticing at quarters.** One helper, `meantVessels(world)` in `src/orders/world.ts`,
  names the vessels meant to be close: the one the master lays her aboard, the one grappled, and
  at quarters the vessel engaged (`engaged(world)`: the boarding's quarry until taken). The
  master's danger check, the officer of the watch's cry and the god view's danger ring all ask
  it. At quarters:
  - The only warning about the vessel engaged is a hard blow. The master reads it from his own
    forecast's `Struck` events (the exercise's judgement, over 1.5 knots): the new finding
    `coming-up-hard`, danger by nature, proposing "shiver the main topsail" (a new `OrderSpec`,
    `shiver`, done at once) or the next topsail still drawing, failing that heave to. The officer
    of the watch cries for her only when dead reckoning gives a closing speed over 1.5 knots as
    they meet (`closingKn` on an approach).
  - Every matter but danger is raised once unless it grows worse (`reaskWait(r, inAction)`), and
    more sail she could carry is not raised at all.
  - Danger from anything else keeps its usual re-ask rule.
  - The god view's danger ring now leaves out every vessel meant to be close, out of quarters
    too, as the master's own check always did.
- **Q4, the first lieutenant's prompts** (`QUARTERS_KINDS`, rules outside the corpus, kept open
  across changes of course and sail like the course's own questions). `to-quarters`: a boarding
  in hand and the ship not at quarters, a minute on, "We shall be closing the hoy, sir. Shall I
  beat to quarters, sir?", once per exercise. `stand-down`: at quarters with nothing engaged and
  no boarders across, after two minutes, "The hoy is ours, sir" or "There's nothing to engage,
  sir", then "Shall I beat the retreat, sir?", once per spell at quarters. Yes issues the
  `quarters` order. As with every question, while it is unanswered no other is put; any order
  of the captain's own answers it as a no, and beating to quarters by deck order ends it.
- **Q5:** the REPL demo `test/cli/quarters-demo.test.ts` plays the hoy by hand at quarters (the
  drum on the first lieutenant's question, a chase steered by the captain in which the master
  warns of the hoy's buoy but not of the hoy, the hard-blow warning, the boarders, the retreat);
  help and the player guide (`officers.md` "In action", `boarding.md` "Quarters", `status.md`).

## 2026-12-06 (C5c: following the cutter)

Keeping station's engine (`src/crew/station.ts`) already kept a station astern on a vessel's
track. C5c makes the cutter a vessel it works on, and adds "follow her motions".
`test/orders/boat-station.test.ts`, demo `test/cli/follow-cutter-demo.test.ts`.

- **Other ships are in the captain's view.** `perceive().marks` listed sea objects only, so the
  cutter could not be named in an order ("I see no vessel hereabouts, sir"). Every ship but ours
  is now listed with the marks (`sightedMarks`), except a boat on her boat rope, who is alongside
  and no sail in sight. The parse context gives her the names "the cutter" and "cutter".
  `trackedVessel` names a boat with the article ("I make the cutter four and a half knots").
- **An order the master cons, given while hove to, fills the sails.** `keepStationOrder` ended
  the heave-to but left the yards braced for it, so the frigate lay where she was with a station
  to keep. It now puts the trim back to normal, as a helm order does. This changes keeping
  station on the hoy too, in the one case of the order given while hove to.
- **A vessel that lowers her sails is seen to lie to** (`TrackedVessel.lyingTo`: a ship with no
  canvas set). The master's estimate of her speed comes from a minute of sightings, so on that
  alone he ran on at five knots for a minute after the cutter stopped two cables ahead, and
  passed within twenty metres of her. Now he treats her as lying still the moment her sails
  come down, heaves to at once whatever way is on, and says so. Measured: from five knots and
  two cables astern the frigate is hove to in about 100 s and lies half a cable to a cable from
  the cutter.
- **Lying to, the cutter's crew hold her with the oars.** Under bare poles alone the model's
  cutter makes a knot of sternway (the wind 70 degrees on her bow), straight back down her own
  wake, and struck the frigate hove to astern of her five minutes later. A boat's officer would
  not let that happen, and a boat lying to waits on her oars. While her officer's duty is
  `lying-to`, her way along her keel is taken off (time constant 3 s); she still drifts to
  leeward as the wind takes her, about as fast as the frigate hove to, so the two keep their
  distance. This is the oars' only use: boats are still not rowed anywhere.
- **"Follow her motions"** is a station astern on her track with `follow: true` on the order
  (`StationOrder.late`, 30 s: `WATCH_LATE`). The officer of the watch steers for where the station
  would be if it had gone on as it was going thirty seconds ago. On a straight course that is the
  station itself; at her turning point he stands on past it for thirty seconds (60 m at four
  knots) and then works back. The master keeps the speed in both cases. The plan said only "a
  reaction delay that costs grade"; the cost is the distance out of her wake, which G5 judges.
- **Its distance** when none is named: the master's, if he is keeping station astern of her;
  otherwise where she is now, to the quarter cable, no less than a cable.
- **Its words, offline,** must hold "motions" ("follow her motions", "follow the motions of the
  cutter"). "Follow the hoy two cables astern" was already in the commands fixture as the
  master's station, read by Jev, and stays so. Jev and Claude are taught the new order in G4.
- **A vessel leaving the world ends the station on her properly** (`removeVessel`): the order is
  completed and every sail the master spilled is filled. It used to drop the task and leave the
  order standing.
- **Par** (the master's own run of the exercise) waits for G5, with the judging.

## 2026-12-06 (C5b: the boat's officer)

`src/orders/boat-officer.ts`, `test/orders/boat-officer.test.ts`, deck orders "away the cutter"
and "recall the cutter" (`src/cli/deck.ts`), the frame's `ShipFrame.officer` and the page's
drawing of his course and marks.

- **A coded midshipman commands the cutter** (`Vessel.officer`), stepped just before his boat is
  stepped. He steers through the pilot's code (`followRoute`, `navigateTo`) and makes sail
  through `makeSail`. He draws only on the boat's own dice, and gives his sail and helm work
  directly, not through `issueOrder`, so the captain's order numbers do not change.
- **He makes sail before he casts off.** The first version cast off under bare poles; the ship,
  drifting to leeward, was on top of the boat before her lugs were up, in every trial. Now she
  stays on the boat rope until both lugs are set (duty `making-sail`), then casts off and sheers
  35 degrees to leeward of the ship's heading until she is 60 m off. No contact in 32 trials.
- **The course** (`layCourse`): four legs of three to five cables, each 70 to 140 degrees off the
  wind, each turn at least two points, all on one tack. The plan left the tack to the dice. It
  is the ship's tack when she casts off: on the other, the boat would have to cross the ship's
  bow or stern to begin. Laid from the boat's dice as she casts off. For C5b she turns at each
  point without signalling; G2 adds the signals.
- **Sail by the wind** (`planFor`): both lugs under 17 knots, a reef in the main from 17, two
  reefs in both from 22, the double-reefed fore lug from 28. A reef is shaken out when the mean
  wind is two knots under the limit that put it in.
- **At the end of the course he lowers his sails and lies to** under bare poles, and the captain
  is told (`BoatLyingTo`, significance 2). It stands in for the signal "course completed" until G2.
- **Coming alongside took six designs.** Recorded because the obvious ones fail.
  1. Steer for her place, let fly when close: she arrived at three knots and struck the side.
  2. A gate astern on the lee quarter and a run up the lee side: works with the ship beam on to
     the wind, fails with her hove to. A ship hove to lies 60 to 80 degrees off the wind; the
     run up her lee side from astern is then closer to the wind than the cutter can sail (62
     degrees), so she tacked under the ship's quarter, every time.
  3. The way in chosen by how the ship lies (`alongsideMarks`): of the two ways in (toward her
     bow or toward her stern), each tried at a range of angles to her side, take the one nearest
     a chosen angle off the wind. Beside a ship hove to that is from ahead and to leeward, on the
     other tack. Better, but she still came in too fast in force 4 and 5.
  4. Slowing by distance (`wayFor`), a 120 m run in, steering for where the drifting ship will
     be, and keeping 40 m to leeward of her until the run in begins. With her sheets flying the
     boat's way falls by about 0.028 of itself for each metre (measured: 5.1 to 3.0 knots in
     36 m), so the speed allowed grows by 0.022 for each metre further off, and she starts to
     check her way before the gate. Thirty-two trials (below): all alongside, but one struck at
     4.3 knots after tacking under the ship's stern, and half touched the side.
  5. A look ahead: if her way over the ship's would carry her within 20 s into a box round the
     hull (15 m beyond each end, 12 m off each side), she puts her helm over and steers away, to
     leeward; in the run in she goes on only if her way is no more than twice what the distance
     allows. No more hard knocks, but three of 32 never got alongside in 40 minutes: to catch a
     rope within 6 m of her place at under two knots was too fine a mark for a boat that cannot
     stop.
  6. **A line is hove to her.** Under the lee, within 25 m of her place, with no more than
     1.5 m/s over the ship's speed, she has the ship's line; her sails come down and she is
     hauled in at 1 m/s, her head brought round to the ship's at 8 degrees a second
     (`BoatRope.to` and `yaw`, `holdBoat`). She is reported alongside, and can be hoisted in,
     only when she lies in her place. This is also nearer the practice: a boat is not sailed
     onto a ship's side. With it, the run in is laid on a close reach (82 degrees off the wind,
     where she can both luff and bear away) and never at less than 14 degrees to the ship's
     side. At 8 degrees, a ship hove to, whose head swings through 15 to 20 degrees, put her bow
     across the boat's path, and the boat gave up the run in five times running (two returns of
     half an hour).
  Trial of the last: a frigate hove to under topsails, winds of 6, 8.5, 14 and 19 knots, four
  seeds, recalled after two and seven minutes away. All 32 had the line in 1.9 to 17.5 minutes
  (median 5.1; the long ones beat back from four or five cables to leeward); 31 never touched
  the ship, and the one touch was at 0.4 knots. No touch on the way out in any.
- **She will not come alongside with more than two knots of way on the ship.** She stands by 50 m
  out on the lee quarter and the captain is told once (`BoatStandingOff`); she comes in when the
  way is under a knot and a half.
- **The ship's angle to the wind is taken from the mean wind,** and the way in once chosen is
  kept unless the other is 25 degrees better. On the gusting wind's direction the marks jumped
  from one end of the ship to the other and she spent ten minutes sailing between them.
- **Meant to be close** (`meantClose`, in `meantVessels`): the boat shoving off until she is
  clear, and coming back. Away on her course she is a vessel like any other. The master proposes
  no more sail while she is coming back.
- **"Recall the cutter" is obeyed at once** for now, as if hailed. G2 makes it a hoist (the
  cutter's pendant over a weft) that her officer must see.
- **Not done:** oars. A real boat would come alongside under oars, which is why the manuals say
  nothing of doing it under sail. Boats under oars are out of the plan's scope; coming in under
  sail by these rules is the stand-in. Nor is the wind shadow under a ship's lee modelled.

## 2026-12-06 (C4b: the god view draws every vessel)

`src/inspect/frame.ts`, `tools/viz/src/render.ts`, `geometry.ts`, `main.ts`.

- **The frame already carried every vessel; the page drew only the first.** It now draws each
  other vessel's hull and rig with the same code as ours, and her name on the side away from our
  ship. HUD, forces, track, rudder and the rest remain our ship's alone.
- **Scale.** Another vessel is drawn at our ship's draw scale, so a boat keeps her proportion
  to the frigate, but never shorter than 14 px (`vesselDrawScale`). Zoomed out, our hull is a
  48 px symbol, many times its true size; a vessel on the boat rope is moved out from our centre
  by the same factor (`alongsidePose`), or she would be drawn inside our hull. Only a boat
  marked alongside is moved: a vessel away is drawn where she is.
- **`ShipFrame.boats`** lists the boats not on the booms (stage, the hoisting in hand and its
  seconds left, `alongside`). The key is absent while all are stowed, so existing frames and
  the golden hashes are unchanged. The page's Boats panel is hidden then.
- **`ShipFrame.masts` holds only the masts a class has.** It used to list bowsprit, fore, main
  and mizzen for every class, each at its square sail's centre, which put all a cutter's masts
  at midships. A mast with only fore-and-aft sail now stands a quarter of the sail's breadth
  ahead of its centre of effort. The Apollo's frame is the same as before.
- **The captain's speed is never negative zero** (`perceive`). With a trace of sternway it
  rounded to -0, which JSON turns to 0, so a frame was not equal to its own round trip.

## 2026-12-06 (C4b: the boat afloat)

`src/orders/boats.ts`, `test/orders/boats.test.ts`, the deck orders in `src/cli/deck.ts`, help
topic `boats`, `docs/player/boats.md`.

- **Every ship has her boats** (`Vessel.boats`), and the evolution runs in the world step on
  the world's dice. "Hoist out the cutter" and "hoist in the cutter" are deck orders, read
  before the order parser like "beat to quarters". Lexicon entries for Jev and Claude wait for
  G4.
- **She becomes a vessel when she takes the water** (`addVessel`, at the end of "lower"), under
  the lee abreast the main mast, 0.8 m clear of the side, under bare poles. She leaves the world
  as she is swayed up (`removeVessel`, new), or when she is stove hoisting in.
- **The boat rope.** The plan had the boat afloat and free the moment she was hoisted out. But
  nothing commands her until her officer exists (C5b), and a boat left to herself beside a ship
  lying to would be drifted down on. So she lies on her boat rope (`Vessel.boatRope`), which
  the period used for exactly this: held in place in the ship's body axes after every step, as
  the lashed hoy is. "Hoist in the cutter" needs her on the boat rope. C5b's "away the cutter"
  will cast it off, and her officer will pick it up again when recalled.
- **Reports.** The stages are events of significance 0, for the log; `status` names the stage
  and the minutes left. "The cutter's in the water, sir, manned and lying alongside under our
  lee" and "The cutter's stowed, sir" are significance 2, so `next` stops at them. The boat
  stove is significance 3.
- **The first lieutenant warns as he acknowledges the order** when there is any chance she will
  be stove: "We've five knots of way on, sir: she may be stove against the side as she takes
  the water." It is a warning with the acknowledgement, not a question; the order stands.
- **While a boat is in the tackles or on her boat rope** she is in `meantVessels` (no officer
  warns of her for being close) and no "opportunity" finding is raised (the master does not
  propose more sail to a ship stopped on purpose). The second came from playing it: under bare
  poles he interrupted the hoisting at five minutes.
- **`status` shows the boats only when one is not on the booms** (`CaptainView.boats`, absent
  otherwise), so every existing game's captain's view, and the golden hashes, are unchanged.
- **Not done:** nothing stops the captain tacking or making sail with a boat in the tackles.
  The yards are in use as cranes then, and a real ship could not. The boat stove covers the
  worst of it (way on as she takes the water).

## 2026-12-06 (C4a: the boats aboard, and hoisting one out and in)

`src/crew/boats.ts`, `test/crew/boats.test.ts`, `ShipClass.boats`. The evolution only; the boat
enters the world as a vessel in C4b.

- **The Apollo carries six boats on her booms:** a launch (30 ft), a barge (28), a pinnace
  (25), a first cutter (25), a second cutter (21) and a jolly boat (16). An estimate: the kinds
  are the plan's, the lengths are sizes from Steel's 1805 table. Only the first cutter is in use
  (she alone names a vessel class); the others are refused.
- **Stages and times are the research's estimates,** for an average crew in smooth water.
  Hoisting out: clear away 180 s, hook on 40, sway up 40, sway out 60, lower 45, man the boat
  120; 8 minutes in all. Hoisting in, from the boat alongside: hook on 60, sway up 45, sway in
  60, lower into the chocks 90; 4¼ minutes. The purchases are taken to stay rigged while a boat
  is away, so hoisting in has no stage for rigging them.
- **Crew and sea.** Training scales the time by the same figure as sail handling
  (`handlingModifiers`): the best crew takes 0.71 of the time, the worst 1.67. The plan said
  two thirds and twice; one figure for all of a crew's work is worth more than the difference.
  The sea stretches it by 1.3 in force 4, 1.7 in force 5 and 2.5 in force 6, applied as the
  work goes, so a rising wind stretches what is left. Force 7 is refused.
- **The boat stove.** The dice are thrown once in each evolution, at the moment the boat is in
  the water with a tackle on her: as she is lowered and unhooked, and as she is hooked on
  again. The chance (`stoveChance`) is nothing under a knot of way in force 4 or less, and then
  no dice are thrown. From the ship's way, ahead or astern: rising to a quarter at 2 knots and
  nine tenths at 4. From the sea alone: a tenth in force 5, 0.35 in force 6. The two combine as
  independent chances. My figures, from the research's "possible in force 5, likely in force 6"
  and "over 2 knots she is liable to be torn from the tackles". A stove boat is lost for the
  day.
- **One boat is in the tackles at a time.** The same yard and stay tackles serve them all.
- **Not done:** belaying an evolution half way. It runs to its end once begun.

## 2026-12-06 (C3b: a boat's rig worked as a boat's)

`src/crew/sail-handling.ts` (lugs), `src/crew/manoeuvres.ts` (a boat's tack and wear),
`test/crew/boat-sails.test.ts`, `test/crew/boat-manoeuvres.test.ts`.

- **A lug is worked from the boat.** A sail marked `lug` has every step of its work done on
  deck, so both lugs are worked at once and nobody waits for topmen. Times are my estimates: sail
  made from bare poles in about half a minute, a reef in about a minute, the sail down and
  drawing nothing three seconds after the halyard is let go.
- **A boat is tacked and worn by her own rules** (a class marked `boat`; the crew carries the
  mark, so the master and the pilot tack her without knowing her class). Tacking: five seconds
  to be ready, the helm put down 30°, the fore sheet held so that the fore lug comes aback as
  she passes the wind and pushes her bow round, then "let draw". Wearing: both lugs kept
  drawing, at 8° a second. The frigate's manoeuvres are untouched (golden hashes unchanged).
- **How long it takes her** (average crew, the open sea that goes with each wind). Tacking
  under both lugs: about 25 s in force 4, 35 to 45 s in force 3, a minute or more in a light
  air. In force 5 with a reef, 30 to 40 s, getting round on a short stern-board of a knot or
  more. In force 6 under double-reefed lugs she misses stays every time and wears round, 75 to
  85 s in all. Wearing takes 50 to 60 s in any of these. She loses nearly all her way in every
  tack, as the research says a boat does.
- **When a boat has missed stays.** A ship is judged by her way and her rate of turn. A boat
  is judged by progress alone: the wind no further round her bow than it has already been, for
  ten seconds. With no way left she may still be swinging, and lying in irons she yaws to and
  fro without gaining; neither of the ship's tests reads those two cases rightly.
- **Her yaw figures were wrong in C3c and are corrected.** The first yaw damping gave a rate
  of turn of 4° a second with the helm hard over, a circle nine lengths across, not the three
  I wrote. She stopped before she was head to wind and missed stays in force 4. Damping is now
  a third of that (3000), which gives 10° a second at 4 knots and a circle of about three
  lengths, and her radius of gyration is her true one, about 2 m: with the lighter damping the
  half-second step follows her turn without the inflated figure. The fitted figures are not
  affected, because the calibration holds her heading.
- **The storm plan is the double-reefed fore lug alone, not the main** (the last rung of
  `sailLadder`; `ships-boats.md` corrected). I had estimated "two reefs and the fore lug
  lowered". Under the main lug alone all her sail is abaft her centre of lateral resistance:
  she makes 1.5 knots close-hauled in force 4, will not bear away against her own sail, and
  after missing stays lies in irons for good. Under the fore lug alone she cannot work to
  windward (she will not stay, and wears when ordered to tack), but she reaches at 4.5 knots
  in force 6, runs, and wears in a minute. A boat sent away is recalled before force 6 in any
  case. No period source settles which sail a cutter kept; this is the model's finding and my
  estimate.
- **Not done:** an oar to bring her round. The research has a boat that misses stays "needing
  an oar to bring her round". She wears instead, which costs her ground to leeward. Oars come
  with C4b if they come at all.

## 2026-12-06 (C3c: the cutter class and her calibration)

`src/ship/classes/cutter.ts`, `CUTTER_TARGETS` in `src/trials/targets.ts`,
`test/trials/cutter-calibration.test.ts`. `npx tsx src/trials/calibrate.ts cutter` refits her;
`npm run trials -- cutter` prints her report and polar.

- **She meets all twelve targets** (score 0.9, where 1 per target would still be inside every
  tolerance). In force 4 under both lugs: 4.2 knots close-hauled, 5.2 on a beam reach, 5.3 on a
  broad reach, with 11° of leeway and 8° of heel close-hauled. Her best course to windward is
  heading about five points off the wind and making good 69°, the frigate's 68° or a little
  worse. In smooth water she stops at 6.3 knots, her hull speed.
- **Her sail curve and sheeting limit are a lug's, set by hand, not fitted.** With the
  frigate's fore-and-aft curve (a jib's or a spanker's, which draws from 5° of wind on it) she
  made 3.3 knots heading four points off the wind. A lug lifts when the wind is finer than
  about a point on it and cannot be sheeted closer than two points to the centreline
  (`cnForeAft`, `foreAftLimit` 22°). My estimate; no source gives a lug's curve.
- **Her seaway coefficient is fitted (21), not tied to the rule.** I first tied it to the
  frigate's by `scaledSeawayCoeff`. That fixes the added resistance in newtons whatever the fit
  does, and in the 2 m sea of force 5 it left her a knot short of every target. The frigate's
  figure was fitted where waves are a tenth of her length; in force 5 they are nearly a third of
  the cutter's, and a boat rides over such a sea more than she butts through it. So one target
  was added in smooth water (hull speed, to pin her wave-making), and with targets in four
  different seas the fit can tell the sea's resistance from the hull's. The rule remains the
  first figure for a new class.
- **Not fitted, estimated:** GM 0.8 m, the research's figure (the fit wanted 0.75, its bound,
  for one degree more heel). The rudder and yaw figures, from the rudder's size and a turning
  circle of about three lengths. (Both corrected in C3b, above.) Her radius of gyration is set at 3.25 m, more than the true
  2 m, so that her turn settles in half a second, which the step can follow (see C3a).
- **`rig.efficiency` is at its upper bound, 1.8,** as the frigate's is at hers (1.5), and
  `resistanceCoeff` at its lower, 30, which is about what skin friction alone gives. The model
  takes the wind at sail height by a one-seventh power law: at 2 m that leaves 63% of the wind's
  pressure, probably too little over open water. The fit makes it up in the sails.
- **Running dead before the wind** she makes 4.8 knots in force 4 under the main lug alone: the
  fore lug is blanketed, since the model does not goose-wing (one sail each side). The
  research's running targets are left out for that reason. A sail is carried by the lee until
  the wind is 15° round the stern, then gybed (`BY_THE_LEE` in `src/sailing/trim.ts`); without
  that her lugs gybed at every step with the wind right aft.
- **The calibration script takes a class** (`CALIBRATIONS` in `src/trials/calibrate.ts`: her
  targets, the figures fitted with their bounds, the speed each trial starts from), and a target
  may name its own wave height.

## 2026-12-06 (the frigate's fore-and-aft sails are hauled across as the wind draws aft: found, not yet fixed)

**Settled the same day:** the user had `leeSheets` applied to the frigate (the entry "the frigate's fore-and-aft sails are sheeted to leeward", near the top).
Found while calibrating the cutter (C3c).

- **The defect.** `bestBrace` (`src/sailing/trim.ts`) picks the trim of best drive. For a
  fore-and-aft sail, square off to larboard (+90°) and square off to starboard (−90°) are the
  same position and draw the same, so drive cannot choose, and the search takes whichever it
  meets first. With the apparent wind between about 108° and 123° off the bow it answers −90°
  (the weather side); either side of that band it answers the lee side. Each time the apparent
  wind enters or leaves the band, the sheet is hauled the long way across the centreline, at
  6° a second, and the sail is aback on the way.
- **What it does to the frigate.** Her jib, fore topmast staysail and spanker swing across and
  lie aback for about half a minute, twice, as the wind draws aft through the band, and twice
  more as it comes forward. Measured under plain sail in 19 knots: the jib's drive goes from
  about +6,000 N to −1,600 N and back, and she loses about a quarter of a knot for that time.
- **What it did to the cutter.** Her whole rig is fore-and-aft, and her broad reach sits in the
  band: her lugs hunted from side to side without end, and she made 3.6 knots where the
  research expects 5¼.
- **The fix, applied to the cutter only.** A rig with `leeSheets` has its fore-and-aft sails
  looked for on the lee side only. The cutter's rig has it. The frigate's does not: her golden
  hashes are unchanged.
- **Why not the frigate now.** I tried it. Every golden hash changes, as it must. She gains
  about half a knot with the wind on the quarter; the tide trial finishes a second sooner; the
  hoy script ends 40 seconds later. In the suite it broke the master's generated sail table
  (`test/trials/sail-table.test.ts`), par on the board, two tests of the quarters demo tuned to
  the old speeds, and one session test, and the first lieutenant's corpus would have to be
  generated again and Jev asked again (paid). The keeping-station session is tuning against the
  same engine at this moment. That is a change to the frigate's figures, so it is the user's to
  decide, and best done in one step once keeping station has landed.
- **To apply it to the frigate:** set `leeSheets: true` in `src/ship/classes/apollo.ts` (or
  drop the flag and make it the rule), regenerate the sail table
  (`npx tsx src/trials/sail-table.ts`), regenerate the corpus and ask Jev, and re-measure the
  pars the tests pin.

## 2026-12-06 (C3a: light hulls stay stable)

- **A drag never reverses the motion it opposes within one step** (`toRest` in
  `src/sailing/step.ts`). The plan asked for this of surge resistance. I applied the same limit
  to cross-flow drag (sideways) and to yaw damping (turning), because a boat-sized test hull
  showed both overshoot in the same way: a 7 m boat's yaw settles in under half a second, less
  than one step. The limit makes the step safe, not exact: if the cutter's calibration (C3c)
  shows her turning wrongly because of it, the remedy is to integrate the damping implicitly,
  which would change the Apollo's figures in the last decimal places and so needs its own
  decision.
- **The Apollo is unchanged:** the golden check gives the same ten hashes before and after.
- **A new class's seaway coefficient starts from `scaledSeawayCoeff`** (`src/sea/effects.ts`):
  the Apollo's, times the ratio of B²·L / resistanceCoeff. It assumes the two hulls are compared
  at the same speed, which is what gave the plan's figure of about 27 for the cutter. The rule
  is written up in `docs/references/sailing-models.md`.
- The test hull in `test/sailing/light-hull.test.ts` is the frigate scaled to a boat but
  keeping the frigate's seaway coefficient: the case that returned NaN in the spike.

## 2026-12-06 (the boat ahead: approved; the golden check)

`docs/design/the-boat-ahead.md` (C3 to C5, G2 to G5) was approved by the user with every
recommended answer: booms, not davits; standing lugs; every leg a reach, with some hard-to-read
signals as part of the exercise; no "at the dip"; the recall is the cutter's pendant over a weft;
the boat waits up to a minute for our answer and then turns; the 1799 numeral flags.

- **The user added a requirement: when the cutter's flags cannot be read, someone tells the
  captain, and says why.** "Due to being astern, or fog or whatever." So the reading model
  returns a reason with every failure (`edge-on`, `too-far`, and later `thick-weather`, `smoke`,
  `dark`), and the signal midshipman raises two matters through the officers who notice: a hoist
  he cannot read, and lying where he would not be able to read one, each with a remedy proposed
  where there is one (haul out to windward of her wake; close her). My choices where the user
  did not say: the midshipman is the speaker, since the flags are his duty; the warning before
  any hoist comes after a minute in the blind place; neither is a fault in the judging by
  itself. Built in G3.
- **The golden-hash check is in the repo:** `scripts/golden.ts`, run by
  `./scripts/test.sh golden [save|check]`. It plays every scenario through a fixed list of
  orders at seed 1 and hashes the god-view frame and the captain's view every 10 s and at every
  event, with every line printed. `save` keeps the result in `.golden/baseline.json`
  (gitignored, each checkout's own); `check` fails and names the first printed line that
  differs. The baseline is not committed, because changes meant to alter the game (a par
  re-measured, a new report) would have every session rewriting one shared file. Use: save
  before a change that must not alter the game, check after.
- **A wait in a golden script is served in full.** The script from the C1 session let any
  report that stopped the clock end a wait, so as the officers learned to speak the hoy's script
  stopped reaching her: no grapnels, no boarders. A wait is now taken up again until its
  minutes are served, and every yes-or-no question is answered no.

## 2026-12-06 (C5a: ships touching ships, and the cry at close quarters)

Part of C5 in the approved `working-up.md` (model 6: "collisions between vessels"; "the officer
of the watch's cry covers it, as it covers every collision"), built ahead of the rest of the boat
because it depends only on C1. Decided:

- **Another ship is a body like the hoy:** a capsule along her centre line, as long as her
  waterline and as wide as her beam, moving with her way. Our hull is tested against it in the
  same swept contact check as buoys and the hoy, so a blow is graded by the closing speed.
- **The lighter ship is pushed clear,** as the hoy is: a ship no heavier than ours is moved out
  until she lies against our side. A heavier ship pushing ours is left for when one exists.
- **The dead reckoning allows for both ships' way.** The officer of the watch's closest approach
  for another ship uses the two ships' velocities over the ground (`closestApproach` in
  `src/core/relative.ts`), so a ship crossing ahead to pass clear is no danger, and one bearing
  down on a ship with no way on is. Buoys and the hoy are reckoned exactly as before.
- **The officers' reports name her** by her ship's name ("Consort close aboard ...").
- **Not yet:** the first lieutenant's and the master's forecast dangers (which run the world
  ahead and measure the track against fixed objects) do not yet include other ships, and other
  ships do not touch each other or the buoys.

## 2026-12-05 (C1: many ships in one world)

`world.ship`, `world.cls`, `world.crew`, the orders in force and the telemetry moved into
`world.ships[]`, as `working-up.md` step C1 and roadmap step 2.1 planned. Built alone and gated on
the unchanged suite: every existing test passes with only its accessors rewritten
(`world.ship` became `ours(world).ship`, checked mechanically), and a script that plays every
scenario and hashes every god-view frame and every printed line gives identical hashes before
and after. Decided in building it:

- **A `Vessel` holds what belongs to one ship:** her class, her state, her crew, the helm and sail
  orders in force, the queue of orders after them, the log run and the time steady on a course
  (both moved out of the officer of the watch's record, since they belong to the order), her last
  telemetry, the sails spilled on a run, and what happened aboard her in the last step.
- **Ours is always first:** `ours(world)` is `world.ships[0]`. What only the player's ship has
  stays on the world: the officer of the watch, the officers who notice, the hull's contacts with
  buoys and vessels, the exercise, the board and the grapnels. Presentation (`perceive()`, the text)
  speaks of ours alone. The god view's frame carries every ship, ours first, and the captain's view
  only on ours.
- **Each other ship draws on a chance of her own.** Her RNG is seeded from the world's RNG state
  and her id, without drawing from it. A ship hoisted out or arriving changes neither the
  weather nor our ship's sailing: the test sails a world with and without a second frigate and
  finds ours and the wind identical. Ours keeps the world's RNG, so every recording replays as
  before.
- **Orders take a vessel, ours by default:** `issueOrder(world, spec, v)`, `issueOrders`,
  `belay`, `objectiveInHand`. The captain's sail orders and the master's standing order to carry
  sail are ours alone (another ship's commander gives his own); the trial's course is laid for
  ours, and another ship sails only to marks and buoys.
- **What happens aboard another ship is hers:** her orders done, sails split and spars lost go to
  `vessel.events` for whoever commands her (the boat's officer, in C5), and the captain hears none
  of it. The world step returns ours only.
- **Not yet:** contact and collision between ships (C5, with the impulse model), the god view
  drawing other ships (C4, when the cutter first goes in the water), and other ships in the
  officer of the watch's cry at close quarters (C5).

## 2026-12-05 (the ship's company: designed, built after milestone 6)

The user asked for the RPG side of the game to be written up: skills for named people and for
groups, rapport with the captain, the mechanisms that develop both, working up as where it starts,
and scenes such as cutting out and going ashore with named NPCs. The design is
`ships-company.md`. Decided:

- **Rapport is one number per person and per group, plus a separate confidence** (belief in
  themselves and the ship). Not separate values for trust, fear and resentment. A treatment
  ledger keeps each event and its kind, so reports can say why the people are sullen.
- **No numbers in the game.** The captain learns skill and mood from the first lieutenant, the
  coxswain, the surgeon and the muster book, each filtered by the reporter's own rapport. The god
  view shows the truth.
- **Cutting out:** the plan is made of parts answering risks found by intelligence; officers voice
  the flaws they see only as far as their rapport lets them; the attempt is resolved out of sight
  in seeded beats, then reported in writing. The captain may go himself, leaving the ship to the
  first lieutenant, and then plays the beats.
- **Skill and rapport can go well above par** (the user: "more than modestly"). That makes losses
  sting, such as an admiral taking an officer or men, and opens threads to get them back. The
  roadmap's guard rail that attributes only degrade the baseline is revised: modifiers act either
  way around a pinned par. The chart's open question is answered: rapport above par shortens the
  brief.
- **Named hands** (the user, the same day): a sailor who distinguishes himself becomes known to
  the captain by name. He brings his group a trait (skill, spirit, teaching or rapport), the
  captain places him through the station bill, he is a little harder to kill than an able seaman
  (a landsman is the likeliest to fall), and his loss weighs heavily in the ledger. His deed must
  reach the captain, so a feared captain notices fewer of his good men.
- **Built after milestone 6,** like the first-person view and the chart. Requirements KR1 to KR7
  apply earlier (skills per group, who did the work, the ledger, casualties by rating, modifiers
  around par, groups that lose men, a scene contract).

## 2026-12-05 (the captain's chart: designed, built after milestone 6)

The user asked whether the point-of-view plan defined the captain's chart, the fog-of-war
counterpart of the god view. It did only in one line (`first-person-view.md` item 9 and step
P8). The design is now `captains-chart.md`. The user's concern shaped it: a chart that is always
live lets the player sit at it all the time, and the game turns into a top-down simulator, which
is not how a captain worked. Decided:

- **The chart is paper, not a screen.** It shows only what has been plotted, each mark with its
  time and source, fading with age. Nothing on it moves by itself, not even the ship.
- **Any time rate is allowed at the chart.** Stale data is the balance. This supersedes item 9 of
  `first-person-view.md` (the automatic switch to the chart above ×5); the player chooses where
  to spend fast time.
- **The chart refreshes from the ship's pooled knowledge after a dwell on deck,** 5 minutes by
  default: the reports of the lookouts, the officer of the watch and the master, as beliefs, not
  truth. Going below sooner adds only the heading and the log. The user's reasoning: reports
  from every source count as reaching the captain, which is the point of how these ships were
  organised, so the captain need not see a thing himself for it to be plotted.
- **While he is below,** the master plots a dead-reckoned position each glass, reports the
  officer of the watch thinks worth a midshipman's run are plotted as reported, the officer of
  the watch has the deck, and orders go up with a delay.
- **Period instruments with modern assists:** parallel rules, dividers, pencil, cross bearings
  and the station pointer; readouts, a projected position, regions of uncertainty and the master
  laying off a course as assists in the existing presets.
- **Skill spots things; rapport passes them on (the user, later the same day).** How fast the
  chart refreshes is a matter of communication, not skill: if the officers are not afraid of or
  upset with the captain, reports flow smoothly and quickly. The brief arrives in parts, one per
  officer, each delayed by his rapport; low rapport also leaves gaps, softens bad news and thins
  the reports sent below. Rapport never changes what was spotted. The baseline is full rapport
  (5 minutes, nothing held back). Rapport is shaped by treatment, starting with the replies to
  advice the game already records ("don't trouble me with such things"). New requirement CR6.
- **Plan now, build later,** with the first-person view after milestone 6 (steps CH1 to CH8).
  Requirements CR1 to CR6 apply earlier: the ship's pooled knowledge (milestone 2 step 2.4), the
  captain's station (milestone 3), the master's reckoning of her position and charted positions
  kept apart from true ones (milestone 5).

## 2026-12-05 (the triangle's leeward mark is left to starboard)

UAT in working up: the user saw that No. 3, the triangle's leeward mark, asked nothing of the
ship. It was to be left to larboard, and it lies to larboard of the straight run from No. 2 to
the finish. The string rule (`src/core/marks.ts`) judges a mark by a ray from it, and that ray
pointed toward the side the straight run already passed, so sailing directly from No. 2 to the
line counted as rounding it.

- **No. 3 is left to starboard.** She now passes to windward of it on the reach from No. 2 and
  bears away round it onto a run for the line. The buoys have not moved. Par is re-measured:
  5443 s to 5668 s.
- **A test now guards every course:** no mark may be rounded by the straight line between the
  waypoints either side of it (`test/exercise/trials.test.ts`). A straight line that runs into
  the mark itself, as in the narrows, where the buoys lie in a row, is not a free pass and is
  left out.

## 2026-12-05 (working the sails R7: the sail drill, and what playing it found)

Built as `working-the-sails.md` section 7 planned: the `sail-drill` scenario (all plain sail,
full and by, force 4 holding ten minutes and rising to force 7 over fifty) and
`test/cli/sail-drill.test.ts`, which plays the demo script with each force set by hand. Playing
it found four things, fixed here:

- **Canvas coming in was reported as "taken aback".** Canvas spilled or in its gear gives drag
  only, so with most sail coming in the net drive went below zero and the officer of the watch
  cried out. He now judges by the drive of the canvas drawing alone (`drawingDrive` in the
  telemetry).
- **Canvas in its gear was not safe through force 6 going to windward,** as the R4 guide
  promised and the demo needs. The limits are of apparent wind at the sail's height, and close-
  hauled at seven knots in the top of force 6 the topgallant yards see about 36 knots, on the old
  in-gear limit of 37. The in-gear margin is now 17 knots, not 15 (light canvas 39, heavy 45). The
  master warns of the topgallants in their gear in force 7, as before.
- **The master did not warn of flogging canvas while the hands were at other work,** because
  every officer's clock waits while sail is being worked, and reefing takes minutes. Flogging
  canvas now runs its own clock from when he saw it. He leaves alone canvas the hands are about to
  take in or set: only what is meant to stay shivering or in its gear is raised. A sail order
  finishing no longer drops his question about canvas, which closes when the canvas is safe.
- **The demo script's order changed.** Shivering the main topsail shivers the main topgallant
  with it (a mast's square sails are braced together), and that lighter canvas would split
  first, so the squall (let fly the topgallants, then furl them) comes before the shivered
  topsail, and she is under close-reefed topsails (no courses: the main course would shiver too).
  Force 6 is tried at 23 knots and the topsail shivered at 30.

The god-view browser tests that failed before this work were one failure and its cascade: the
first event mark is now the sail set, a moment before "Full and by"; the test takes either.

## 2026-12-05 (working the sails R6: the master warns of flogging canvas)

Built as `working-the-sails.md` section 6 planned, with these choices:

- **Two kinds of finding, not one:** `shaking-canvas` (a sail shivered, spilled by "spill the
  sails", or otherwise luffed) and `flogging-in-gear`. They propose different orders, and a
  captain who silences one kind ("don't trouble me with such things") has not silenced the other.
  Both are the master's, of the nature harm, so the re-raise rule for harm governs them.
- **At risk means above its limit now, or at the top of the present force.** The ratio of wind to
  limit is scaled from the wind of the moment to the top of the Beaufort force (`designWindKn`),
  so a gust does not set him talking and a lull does not quiet him. It clears 3 % below the line.
  Measured on the Apollo: the topgallants in their gear reach their limit at about 31 knots of
  mean wind, so he says nothing in force 6 (top 27) and asks in force 7 (top 33); a shivering
  topsail reaches its limit at about 30.
- **A minute's grace** (`FLOGGING_GRACE`), shorter than harm's usual two minutes, because the danger
  is quick. **Level 1** when the mean wind itself is above the limit, so a matter he raised for
  the gusts at the top of the force is raised again at once if the wind rises to it.
- **Filling is a new order, `fill`,** done the moment it is given (the yards trimmed to draw), so
  that a yes can carry it out as the captain's order like any other proposal. It is not refused
  in a manoeuvre, but he does not propose it while a manoeuvre (or heaving to) has the yards.
- **Canvas let fly or spilled for a clew-up is left to the crew,** who are at it already; his clock
  waits while sail is being worked in any case.

## 2026-12-05 (working the sails R5: orders for named sails, and spill the sails)

Built as `working-the-sails.md` section 5 planned, with these choices:

- **Named sails resolve in `src/ship/groups.ts`,** one table for the parser and the order layer:
  kinds on every mast (royals, topgallants, topsails, courses, headsails, staysails, studding
  sails, everything, which leaves out the studding sails) and single sails, with the period's
  other names (mainsail and foresail for the courses, driver for the spanker). The parser keeps a
  class-free canonical name ("topgallants", "main course"); the order compiles it to the ids the
  class carries and the work applies to.
- **The order is a sail target, sail by sail.** `orderSailWork` takes a plan of aims (set, gear,
  furled; reefs; let fly) built from the plan in hand with only the named sails changed, so
  "clew up the topgallants" while plain sail is still being made leaves the rest of that change
  running. It replaces any sail plan or standing sail order before it, as a plan order does.
- **The old readings win where they overlap.** "Set topsails" is still the plan topsails, "set
  studding sails" still all sail, "reef the topsails" still reefed topsails, "furl everything"
  bare poles. "Sheet home the topsails" sets only them. A reef of a kind is the plan, because
  reefing one sail at a time is the only new thing.
- **"Spill the sails" is a deck order,** like shiver: every set sail luffed at once and kept set,
  or before the wind (where braced yards cannot spill a square sail) the square sails clewed into
  their gear and remembered, so "fill the sails" sets them again. "Spill the sails and set
  topsails" and "spill everything but the topsails" read as the plan topsails.
- **Jev gains a verb, `handle_sail`; the work and the sails are found in the words.** Jev also
  hears plans in many sail orders, so the words settle it: a single sail named is work on it, a
  plan named (or a reef of a kind) is the plan, and a tie between the two verbs is settled the
  same way. Re-recorded live: Jev 99 right and 5 asked of 104 (93 and 3 of 96 before), the model 9
  of 9, the lexicon 337 of 337, nothing wrong.

## 2026-12-05 (working the sails R4: canvas that splits)

Built as `working-the-sails.md` section 4 planned (`src/sailing/canvas.ts`), with these choices:

- **Flogging limits are measured against the apparent wind at the sail's own height,** the wind
  the step already computes for its force. Light canvas (royals, topgallants, staysails, the jib,
  studding sails) is safe let fly to 22 knots, heavy canvas (topsails, courses, and the spanker)
  to 28; shivering adds 5 knots, in its gear 15. The hazard above the limit is the spars' curve
  (`carryAwayRate`): about ten minutes of grace at 10 % over, a minute at 30 % over.
- **A sail let fly by order carries a `letFly` flag** until it is clewed up, so it flogs at the
  let-fly limit. A sail spilled for a clew-up flogs at the shivering limit, lowered for a poor
  crew (by up to a fifth at training 0) and never raised for a good one.
- **Drawing canvas rolls on its own spar section's stress,** with no hazard within the rating
  and three times the spar's hazard above it. The plan's "rises a little sooner" is read as
  "steeper", not as an onset below the rating, so the master's sail table (which keeps every
  spar within its rating at the top of the force) keeps the canvas whole too, and nothing in it
  changed. A sail is rated against its section, not its own area: a sail alone on a section rated
  for several would otherwise split long before its spar was at risk. At the top of force 6
  under all plain sail, the canvas goes first in about three runs out of four.
- **Flogging above the limit loads the spar** with a third of the force the sail would draw full
  (at the rating's Cn of 1.2), rising from nothing at the limit to the whole third at 20 % over.
- **Canvas is rolled before the spars in each step,** under `sail.split.<id>`, and only for a
  sail at risk, so a world that never puts canvas at risk draws exactly as before: every replay
  and seeded test is unchanged.
- **A split sail keeps its stage** (it draws nothing; the step gives it the drag of its rags)
  until a sail order furls it. A job to set, reef or shake out a split sail is dropped; a furl
  goes on. The crew does not furl it unbidden.
- **The milestone 1 demo** (`test/cli/demo.test.ts`) left plain sail set into force 7 to have a
  topgallant mast carry away. Now the topgallant sails split first. The demo's captain shortens
  sail at the first damage (it waited in ten-minute steps before, and lost the fore topsail and
  the jib too, after which she could not pay off to wear in light air), and the test accepts a
  split sail or a spar carried away.

## 2026-12-05 (a sail order runs alongside the order after it)

Found in UAT: "set all plain sail and set course east" was read back right ("... Then steer E")
but she never steered east. Two causes:

- **A sequence could be left waiting forever.** The queued steps wait for the order before them
  to be done (`world.queue.after`). Here that was the sail order. A second sail order nine
  seconds later ("set all the sail she will bear") belayed the first, so the order the sequence
  waited on could never finish, and "steer E" was dropped without a word.
- **Even without the second order, the course waited for the sail**: about 290 s of game time
  while all plain sail was set. The Directive has only `then`, so "and" was read as "then".

Decided:

- **A sail order in a sequence is issued together with the order after it** (`issueSteps`,
  `stepsTogether` in `src/orders/orders.ts`), unless that is another sail order. The rest of the
  sequence waits on the helm or manoeuvre order, never on the sail. This replaces "a sail order in
  the sequence waits its turn too". It gives the captain nothing new: a sail order typed on its own
  line already runs alongside the helm order. It only stops a compound line from holding the course
  back. The officer reads the pair back as one: "All hands to make sail, and steer E."
- **A sail order that replaces the one a sequence waits on ends that sequence** (only a sail order
  followed by another sail order can leave a sequence waiting on a sail order now).
- **Compound orders stay.** The failure was one rule in the queue, not the idea; "wear, then steer
  south" and the master's plans in C8 depend on sequences.
- Not changed: a course within six points of the wind is still steered as given and she is taken
  aback (C4, appraisal, is still to build). In the UAT session the wind was NE, so east lay inside
  that limit.

## 2026-12-05 (working the sails R3: deck and aloft)

Built as `working-the-sails.md` section 2 planned, with these choices:

- **A spilled sail counts as let fly** (stage `flying`) from the end of its 15 s spill until it
  is clewed up. Its drag is a shivering sail's. R4 will give it a shivering sail's risk of
  splitting, not the higher risk of a sail let fly by order: a sail with a clew-up in hand is
  "spilled", one let fly with no job on it is "let fly".
- **Deck jobs are not limited by hands.** Every sail's deck step in an order goes on at once
  (all hands). A watch working alone is for later.
- **Making sail is not reordered to set storm canvas first.** The topmen still furl from the top
  down before loosing anything, so storm staysails are set at the end of the change, as before.
  The spill takes the drive off the other sails in 15 s, which was the problem the user met.
- **The master's heave-to allowance (`heaveToCarry`) is unchanged.** The courses now spill
  after 15 s, but she keeps her way under the topsails until the main topsail is backed. Every
  trial's par was re-measured: windward-leeward 5147 to 5165 s, out-and-back 1304 to 1298,
  out-and-back with the tide 1189 to 1178, triangle 5434 to 5443, narrows and the hoy
  unchanged, bring-to 2069 to 2071.
- **The master does not warn of danger from the vessel he is laying aboard or lies grappled
  to,** taken or not, until she is cast off. The new sail timings made the officers reckon again while she lay lashed to the hoy,
  and the master warned that she might touch it. The danger check now leaves that vessel out
  (`src/orders/lieutenant.ts`).

## 2026-12-05 (the triangle's start line faces the starboard tack)

UAT in working up: the user found the triangle's start line needlessly hard to cross, and
proposed moving the mark boat further south. Measured, they were right. The line was 400 m
long and square to the wind, as in windward and leeward. A frigate lies about 66° off the wind,
and a beam reach runs parallel to a square line. So she could cross it toward the weather mark
only on the 25° of headings between close-hauled and a beam reach. At best, close-hauled, she
crossed at 24° to the line, through a lane 165 m wide measured square to her track. The tests
never had to thread it: the trial places her exactly on a track through the middle.

- **The mark boat swings 30° to leeward about the pin,** which stays where it was. The line now
  meets her close-hauled starboard-tack track at 55°, and the lane is 325 m. It is open from
  close-hauled to a beam reach.
- **The start is on the starboard tack.** A larboard-tack ship cannot cross the skewed line
  toward No. 1. In working up she comes down from the rendezvous to windward and on the pin's
  side, so she bears up onto the starboard tack anyway. The trial's description and the player
  guide say so.
- **The finish uses the same line.** It is crossed running down from No. 3, and a ship off the
  wind can steer any course, so the skew does not trouble it. The master sails it cleanly.
- **Windward and leeward keeps its square line** for now: the user asked about the triangle
  only, and it is the same fix if wanted.

## 2026-12-05 (working the sails: spill, clew up, furl, and canvas that splits)

UAT: close-hauled in force 4, the user ordered "topsails", "double-reefed topsails" and "storm
staysails" over 150 s, and the speed barely changed. A replay of the parse journal showed three
causes:

- Each sail order threw away the work in progress on every mast.
- A sail stopped drawing only when its own furling job reached it, so the courses drew for 6 to
  11 minutes.
- "Double-reefed topsails" sets the courses again. That is Beaufort's scale, and it stays.

The steady speeds were right: 5.2 to 6.0 knots full and by under all plain sail is Beaufort's
definition of force 4. The user pointed out that the period took the drive out of a sail long
before it was stowed. The research (`docs/references/sail-handling.md`, with the full texts in
`docs/references/sources/`) confirms it: deck hands spilled and clewed up, then topmen furled.
The plan is `working-the-sails.md`, R1 to R7. The user decided:

- **Canvas that is out but not drawing can split,** as overpressed spars carry away. This is
  the captain's trade: spill the sails and keep them ready, or take them in, safely and slowly.
- **Set canvas splits before its spar, usually.** The logs of 1794 and 1805 show it.
- **A split sail is not replaced yet.** Bending a new one is on the roadmap ("Sails and
  canvas"), with the other postponed items.
- **Presets furl what they drop.** "Spill the sails" is the new system's big idea: drive off
  at once, and the sail order takes effect after. Refined in planning: every taking-in begins
  with a 15 s spill, so "spill the sails and set topsails" is the topsails plan; "spill the
  sails" alone spills every sail and keeps it set; on a run, the square sails go into their gear
  instead, because bracing cannot spill them.
- **Reefing takes the sail's drive while it is reefed.**
- **The source texts are committed** to the repository (public domain); copyrighted ones stay
  in the gitignored `docs/references/sources/local/`.

## 2026-12-05 (working up in parts: the hoy is the first exercise of the second; she keeps her angle to the wind)

The user decided two things after the hoy was built:

- **The hoy keeps her angle to the wind,** following its shifts, rather than a compass course
  fixed when she slips. She stands in for a much larger ship, and the problem must be solvable
  for the frigate in every case: a hoy whose course stayed fixed while the wind backed could end
  up too close to the wind for the frigate to come up with her.
- **A second level follows the first** ("day 2 of the shake-down"), and the hoy is its first
  task; gunnery and other tasks will be added to it later. In the game this is the second part
  of working up: each day's board holds the first part with an exercise still wanting, so the
  second part begins the day after the last exercise under sail is performed. The Port Admiral's
  letter at the end of the first part orders her to sea again for the second; the Admiralty's
  letter waits until every part is done. A save completed before the second part existed still
  sails it, and the Admiralty does not write twice. The game's own word stays "working up"
  ("shake-down" is a later term). The hoy's angle is drawn per day, 80 to 150 degrees, either
  tack.

## 2026-12-05 (boarding: a hoy under sail instead of a drifting hulk; the master lays her aboard)

The user proposed replacing the drifting hulk (`the-hulk.md`, awaiting approval) with a quarry
under sail: moored to a buoy until the frigate crosses a start line, then slipping and sailing
away at about three knots in some direction, for the frigate to catch, lay alongside at equal
speed and grapple. They asked for the idea to be refuted or amended, then built.
`docs/design/the-hoy.md` holds the result; the amendments:

- **A hoy, not a hulk.** A hulk has no masts and cannot sail. A dockyard hoy, a single-masted
  stores and powder vessel of Plymouth Sound, can; one was carried off by escaped prisoners in
  1810 (`docs/references/boarding-under-way.md`).
- **Four knots, not three.** Measured: the Apollo under topsails slows to three knots only with
  every sail spilled, which leaves nothing in hand to close or open the gap.
- **Not any direction: 80 to 150 degrees off the wind,** either tack, drawn per day. At 60
  degrees the master could not lay her aboard at all (the frigate sails no closer than about 67);
  close-hauled would be a long beat in her wake, and a dead run leaves no quarter to range up on.
- **The research found no record of the navy practising this.** It is a training exercise of
  the game's own; boarders were drilled on deck, and small vessels were taken with a gun and a
  boat. Boarding in action was real, but usually followed fouling, not a matched-speed approach
  (`docs/references/boarding-in-action.md`): fighting boardings come later, built on fouling.

Building the master's part (H5) settled these:

- **He lays her on her lee side** unless told a side, and chases for her quarter, never an
  intercept on her track: on the weather side, or crossing close under her stern, he struck her.
- **A blow is graded by the closing speed** into her side, not the whole relative speed.
- **Nobody cries out at what is done on purpose:** no "close aboard" for the vessel being laid
  aboard or grappled, no "taken aback" while a sail is shivered or backed deliberately.
- **"Her" in "lay her aboard"** is the boarding's quarry, carried in the parse context as an
  optional field, so the commands fixture and its recorded answers are unchanged.

## 2026-12-05 (working up W4: the day's end, the letters, and another day in the same game)

W4 of `working-up.md` is built. The user settled three questions:

- **After the day's letter, the game asks** whether to stand out again tomorrow or see her
  secured. "Tomorrow" begins the next day in the same game: the board laid again in that day's
  wind, from the progress saved at the close of this one. "Save and quit" ends the game. Once the
  Admiralty has written there are no further orders yet (milestone 2 is not built), so the
  question offers another day's practice.
- **A day with nothing attempted** writes no letter and does not count: the next day is the same
  day again. This keeps the W3 rule that a game with nothing saved is not a day.
- **The hulk gets its research and a full plan before any code** (`the-hulk.md`, B1 in
  `docs/references/hulk-drift-and-boarding.md`), for approval.

Decided in building it:

- **The anchorage is the rendezvous boat.** "Make for the rendezvous" (also "stand in for the
  anchorage", "return to the rendezvous") ends the day on arrival within a cable. Only that
  order does: she starts each day two cables from the boat. The rendezvous can be named out of
  sight, because its place is in the orders. It joins the parse context only, not `perceive()`,
  so the captain's view gains no true position.
- **"That will do for today"** is a session command, so the command log replays it. A bare "that
  will do" stays a reply of silence to an officer.
- **The first lieutenant's board findings are rules, kept out of the calibration corpus**
  (`BOARD_KINDS`, apart from `COURSE_KINDS`). "Every exercise performed" fires only when today's
  results complete the list and the save was not already complete, so a practice day after the
  Admiralty's letter brings no nagging. "The next station" leaves out the one just sailed.
- **While the day's-end question is open,** reports and the letters answer, but orders and time
  are refused. The world itself is not frozen: replay's `runTo` steps the world to each
  command's time, so a world that refused to step would hang it. The session refuses to restart
  the clock instead.
- **The command log's header holds the progress the game began with,** not the day's, so a
  recording begun on a later day still replays from the first.

## 2026-12-05 (bring to: a station of two cables, and a master who allows for her way)

UAT: bringing to by the mark boat was much harder than it looked. A replay of the journal showed
the drift is fair: hove to, she makes about a knot to leeward (1 to 1.4 knots over the ground),
which is right for a ship hove to; heaving to stops her way ahead, not the wind's push to
leeward. But from plain sail she carries 150 to 200 m while the courses are clewed up and the
main topsail backed, nearly the whole of a one-cable station, and three minutes' drift takes
another 90 m. The user heaved to 136 m to leeward of the boat and held 154 of the 180 seconds.
The master did no better: across seeds 1 to 5 he never took his station on seed 2 (a backing
wind had him start heaving to from to leeward of the boat) and drifted onto the boat on seed 5.

Decided (the user):

- **The station is two cables about the mark boat**, held three minutes as before. The drift
  stays as it is.
- **No new hints for the captain.** Heaving to to windward and drifting down through the station
  is for the player to learn; the orders say only what is to be done.
- **The master allows for the way she carries.** He heaves to when the spot he wants lies on her
  track no further ahead than she will run on: her speed times the time to clew up the courses
  (by the crew's handling) and 35 s more once the main topsail is backed (`heaveToCarry`). His
  spot is 250 m to windward of the boat, so she drifts down through the station clear of it.
- **His route for a station crosses the start line first**, as his course routes do. Before, he
  steered straight for the boat, and on seed 8 a wind shift carried her past the end of the line.
- Tests: the master takes his station on seeds 1 to 8 with no touch, at least 50 m from the boat
  once hove to. Under topsails, on seed 5 his beat still passes through the moored boat on the way
  up: the pilot has no avoidance of objects. Par is sailed under plain sail, where it does not
  happen. Left as a known limitation.
- The officers' corpus was regenerated (76 situations, the drift case moved to the leeward edge of
  the wider station); Jev and the rules agree on all 76.

## 2026-12-05 (hove to, making sail fills her)

UAT: hove to, the user ordered "set all plain sail" to get under way. The crew set the courses
and the rest, but the main topsail stayed aback and the helm a-lee, so she lay hove to under
all plain sail until "full and by". A sail order ran alongside the heave-to and never ended it.

Decided:

- **Hove to (or heaving to), an order that makes sail gets her under way.** The yards go back
  to normal trimming and she stands on full and by on the tack she lies on. If she is still
  hauling up the courses, the helm has not been put over yet, so she holds her heading instead.
  The officer says "Fill away" and names the helm order. A sequence after the heave to is
  dropped; a sequence given with the sail order follows it as usual.
- **Making sail and shortening are told apart with the courses left out**, since heaving to
  hauls them up. A plan that sets a sail she isn't carrying, or shakes out a reef, is making
  sail. So is a plan whose only change is to set the courses again. A plan that only takes in
  sail or reefs is shortening.
- **Shortening sail keeps her hove to, and the courses stay hauled up**, even when the named
  plan has them ("reef topsails" names "reefed topsails", which carries the courses). Heaving
  to in order to reef is the classic reason to heave to; filling her on "reef topsails" would
  be the same fault the other way round. The officer says "All hands to shorten sail; the
  courses stay hauled up while she lies to."
- **"Make all the sail she can carry" always fills her.** It is an order about sailing her.
- **Known limitation, not changed:** from a standstill close-hauled, full and by gathers way
  slowly (about 5 knots after ten minutes in force 4), and she points up to 47–51° while slow.
  This was true of "full and by" from hove to before this change. A seaman would keep her a
  good full, a little off the wind, until she had way on.

## 2026-12-05 (the first-person captain's view: designed, parked until after milestone 6)

The user ran a design interview on the final presentation: a first-person view from the deck.
The plan is `first-person-view.md`, attached to the roadmap after milestone 6, to be taken up in
earnest then. Decided:

- **Timing.** The renderer stays after milestone 6. Its requirements on the engine (R1 to R10 in
  the plan) apply earlier: milestone 2's detection and smoke, working up's lookout, milestone 3.
- **Movement.** Fixed stations about the deck and aloft, with free look, not free walking.
  Leaving the quarterdeck has real costs: the officer of the watch has the deck, orders and
  reports travel slowly, and going aloft takes game time.
- **Technology.** Three.js in the browser, fed by the game process over a WebSocket, as the god
  view is. Ship, rig and sea are procedural from the class data.
- **Presentation.** Period first (officers' voices, log slate, traverse board, pennant, chart),
  with a modern overlay as an assist. Every reading shows its source, age and precision. New
  players start with full assists, in three presets plus toggles.
- **Accuracy.** Officers and crew set the accuracy of what they observe. The captain has one
  stat, the captain's eye, for what he sees himself; it starts by difficulty and grows with sea
  time. Reports are imprecise, late, and sometimes plainly wrong, by the reporter's skill.
- **Ghosts.** Last seen, with its age, and a region of where she may be now that widens with time
  and with the observer's uncertainty.
- **Fast time and orders.** The deck view runs to ×5; above that and for `next` the screen moves
  to the captain's chart. Orders are typed, given by pointing, or picked from an order wheel.
- **Principles.** The view is never fed the god view's truth frame. What the captain is told and
  what he can see are decided in the simulation, on derived random streams, so the text game and
  the view agree and replays match.

## 2026-12-05 (relative orders: a step of sail, and turns in bare degrees)

UAT: "shorten sail" and "shorten sail to slow us down" were asked back ("What sail shall I make,
sir?"), because the game knew sail only as named plans. The user asked for relative sail orders,
like the relative turns, and for a look at which other orders want a relative form. The survey
(the orders, the lexicon, and the parse journal's lines for the lexicon to learn) found:

- **Sail.** "Shorten sail", "make more sail", "take another reef" and "shake out a reef" are the
  period's relative sail orders. All four are built.
- **Turns.** Relative courses already existed, but offline the lexicon missed "steer port 15
  degrees", "fall off the wind 10", "starboard 5 deg" and "head up". Those went to Jev, which
  read "fall off the wind 7" as a full point, because a bare number was not read as an amount.
- **Not built, and why.** A relative distance ("another two cables") and a relative clearance at
  a mark ("give it a wider berth") have no order to be relative to yet. Setting or handing one
  tier of sail ("hand the topgallants", "take in the courses") wants single sails, not plans.

Decided:

- **A step of sail is a new intent, `shift-sail` (less, more, reef, unreef), resolved to a plan
  when compiled.** That matches how a relative course is resolved against her heading. The crew
  still receives a named plan, so the officer can name it in his reply.
- **The step is from the plan in hand.** That is the plan the hands are making if a change is
  under way, otherwise the plan she has set, otherwise her sails as they stand (courses clewed
  up when hove to). Two quick "shorten sail" orders therefore take two steps.
- **Shortening and making more follow a ladder in the class data (`sailLadder`).** The ladder is
  Beaufort's 1806 scale read as steps: studding sails, then royals and staysails, a reef, the
  topgallants, a second reef, close reefs with the courses reefed, the courses handed, storm
  staysails, bare poles. Off the ladder, the step goes to the nearest plan by canvas that sets no
  new sail (shorten) or takes none in (more). Validation checks that every step takes in canvas.
- **A reef is the next reef in the topsails.** Taking a reef sets no sail to do it and takes in
  least besides; shaking one out takes nothing in and sets least besides. "Take a reef in the
  topsails" and "reef topsails" still mean the reefed topsails plan, as they did. They are in the
  commands fixture, and they read as naming the plan.
- **A bare number in a turn is degrees** ("port 15", "luff 5"), and no turn is over 180. In a
  longer line read after Jev, a bare number counts only when it is the line's only number.
- **After Jev names a sail order, a step read from the words wins over Jev's guess at a plan**,
  as long as the words name no plan. No Jev verb or model prompt changed, so no re-record was
  needed.
- **The officer says "All hands to shorten sail" when the new plan carries less canvas than the
  one in hand**, and "make sail" otherwise. This applies to every sail order.

## 2026-12-05 (hove to, she lies quiet)

UAT: hove to by the mark boat, she paid off until the wind was on her quarter, and drove to
leeward. A replay of the journal found three faults:

- **Once hove to, nobody tended the yards.** `stepManoeuvre` returned at once for a finished
  manoeuvre, so the "hove to" phase's trimming never ran, and the head yards stayed wherever
  they were when she lost her way.
- **The head yards were braced without a stop.** They were braced in proportion to her speed,
  with nothing to stop them. Approaching at 3.5 knots they went through shivering to fully aback
  in a few seconds. With both topsails aback, the fore topsail's push on the bow paid her off.
- **Saying `heave to` again started the manoeuvre over**, throwing away the courses already
  clewed up.

Now:

- **The head yards are trimmed to her heading.** When she comes up past close-hauled they fill;
  when she falls off they shiver. They are never braced past shivering.
- **The main yards are trimmed to her speed.** They go further aback when she forereaches, and
  ease toward shivering when she gathers sternway.
- **The helmsman keeps her full and by while her way comes off.** The helm goes a-lee only below
  a knot, and only then is she counted hove to.
- **Hove to, she lies five to six points off the wind, with almost no way on, drifting about a
  knot to leeward.** This closes the old known limitation (abeam instead of 5–6 points).
  Tests: three starting cases, and the fore topsail never aback.
- **Hove to, she is not "standing on".** The master's overstood finding does not apply then, so
  the first lieutenant's "we gain nothing" can be raised.
- **`heave to` given while heaving to carries on; given when hove to, it is done at once.**
- The officers' corpus was regenerated (75 situations), and Jev was asked about the 5 new ones.
  The coded rules and Jev agree on all 75.

## 2026-12-05 (every exercise has a start line)

- **Bring to by the mark boat now starts at a start line**, two can buoys eight cables apart
  across the wind, seven cables to leeward of the boat. In UAT the user began with bring to and
  could not tell what started it. Its clock had been started by an unmarked ring a mile round
  the boat after `begin`, and sailing up to it without `begin` never started it at all. The ring
  is gone. Every exercise now begins the same way, by crossing its start line, and the hulk and
  the boat ahead will follow the rule.
- The single bring-to trial uses the same line, so its par and the board's agree.

## 2026-12-04 (working up W3 built: saved progress)

- **Progress is saved after every result**, not only at the day's end, so quitting never loses an
  exercise. The day's progress is recomputed from the progress the day began with plus all the
  day's results, so saving often and saving once give the same file.
- **A game with nothing saved is not a day.** The next game sails the same day, in the same wind.
- **The best result is kept**: a better grade, or the same grade in less time. A worse later run
  never replaces it, and an accomplishment is never lost.
- **Only `working-up` reads or writes a save.** The single trials remain practice runs.
- **A replay reads the progress from the command log's header and never writes the save.**
- **A file that is not a save stops the game** with its path and the way out (`--save <other>` or
  `--no-save`), rather than being overwritten.

## 2026-12-04 (working up W1 and W2 built: results, grades, the board)

- **A trial's result** (`src/exercise/result.ts`): accomplished inside the time allowed and
  graded, or not accomplished with the reason (outside the time, a mark missed, abandoned, the day
  ended). A finish crossed with a mark still to round stays a warning until she gives up the trial.
  The master's finish report now sets her time against his own.
- **The board** (`src/exercise/board.ts`, `npm start working-up`): each trial's layout is turned to
  the day's wind and set at its station; ids are namespaced (`narrows/1`). The stations lie across
  and down the wind from a rendezvous boat, because the first layout, with stations to windward,
  cost two hours of beating to reach. The rendezvous replaces the planned "anchorage off Cawsand
  Bay": the board turns with the wind and no coast is modelled.
- **Marks with the same name**: the trial in hand's marks keep the plain names, the others answer
  to their station's ("narrows No. 1"), and the officers name them so ("No. 1 at the narrows
  station"). `contextFor` gives every name to one mark only, so a plain name is never ambiguous.
- **`begin`, `abandon` and `board` are session commands**, not orders in the lexicon, for now.
  They are logged like any line, so replays reproduce them.
- **Bring to on the board starts its clock as she comes within a mile of the boat** (as near as
  its single trial starts her), not when begun, so a start from the rendezvous is not penalised
  against par.
- **`--station <exercise>`** starts the board at that exercise's start for UAT; the command log's
  header records it.

## 2026-12-04 (working up: one board, saved progress, the hulk, the boat ahead)

Plan: `working-up.md`. Sea trials Parts B and C are reshaped by it.

- **All the training tasks go on one board** (user's choice): one sea off Plymouth, with each
  trial as a station 2 to 3 miles from the next, laid from the day's wind. The player sails from
  station to station and chooses the order. A course task starts when she crosses its start
  line; any task can also be begun by order, and abandoned. Why one sea and not a menu: sailing
  between the stations, and choosing which to take next, is part of handling the ship.
- **A task is accomplished if finished inside the time allowed with no mark missed** (user's
  choice). It is also graded from her time against par and the penalties: highly creditable (at
  or inside par, no touches), creditable (within 15% of par), satisfactory (inside the time
  allowed). The best grade and time are saved, and a passed task can be sailed again.
- **Progress is saved between sessions**, in `saves/<name>.json` (gitignored), read once at the
  start so the world stays deterministic. A replay never writes to it. Whole-world saves stay in
  milestone 5.
- **The captain ends the day; the Port Admiral writes** (user's choice). The first lieutenant
  notices when every task is done and proposes standing in for the anchorage (the user's
  addition: a strategic duty of noticing, which tells the player he may end the day). When every
  required task has passed, the Admiralty's letter sends her to the Channel Fleet, and the
  training is complete.
- **The derelict becomes a hulk to lay alongside and grapple** (user's direction). Gentle
  contact is how boarding works, so only a hard blow is a fault.
- **The vessel to follow is the frigate's own cutter** (user's direction, after asking whether
  ships carried boats and released them in combat). Frigates carried five or six boats on the
  booms; sending a boat ahead to lead a ship through unknown water was period practice; before an
  action boats were towed astern or cast adrift because they were a splinter hazard. The task is
  hoist her out, send her ahead, follow her flag signals in her wake, recall her and hoist her in.
  The cutter is the best sailer of a ship's boats. "Cutter" never means a separate vessel in the
  game.
- **Signals: the captain orders the response, or gives the standing order "follow her
  motions"** (user's choice), which the officer of the watch carries out more slowly, at a cost in
  grade. A masthead lookout sees a hoist and a signal midshipman reads it. Clear weather only for
  now; signals in fog, smoke, rain and darkness are on the roadmap (user's request).
- **Taken as recommended:** the tidal trial stays off the board (the current is uniform over the
  sea); the wind changes each day; the first lieutenant speaks for the boarding party; the
  single-trial scenarios stay as practice that saves nothing; a dev-only `--station` option.

## 2026-12-04 (the help system and the player guide)

- **The user asked for a comprehensive, navigable help system, in the game and in the repo.**
- **In the game, help is by topic** (`src/cli/help.ts`). `help` gives a short quick reference
  and the list of twelve topics; `help <topic>` gives one, found by its name, another name
  ("help answer" finds the officers) or the start of one. Each topic fits a terminal screen and
  names its page in the guide. Why topics rather than one long page: the old single page had
  grown past a screen, and the officers' answers and the trial rules need room to explain.
- **In the repo, the player guide** (`docs/player/`): one page per topic, plus a glossary and the
  command reference, linked from the main README. It is written for a player, not a developer:
  what each order does and why, the rules as the player meets them, sea terms explained.
- **One source, checked by tests.** The command reference page is generated from the in-game
  help, so the two cannot drift. `test/cli/help.test.ts` runs every example in the help (orders
  through the offline parser, replies through the reply reader, commands through the session),
  checks that every session command is documented (`SESSION_COMMANDS`), that every guide link
  resolves, and that the sails and trials pages name every plan and scenario.
- **Checking each claim against the game settled three that are easy to get wrong** (all three
  were wrong in the first draft), now stated as they are:
  a course inside the wind is steered, not refused (she loses way; appraisal is step C4, still to
  build); `wait` does stop for auto-pause, only not for the order completing; offline, negatives
  and questions get "I don't understand" (they are never taken as orders).

## 2026-12-04 (the estimate of the finish; the captain's reply; the parse journal)

- **The estimate of the finish no longer jumps** (`bestMadeGoodKn` in `src/orders/objectives.ts`).
  It had jumped by thousands of seconds while she was hove to, from two causes. First, the
  tacking loss was tied to whichever row of the polar won, so a tiny change of wind could switch
  rows and change the speed made good from 1.8 to 2.9 knots. Second, a mark just inside the lay
  line was costed as one board, and one just outside as a beat. Now the estimate inside the
  windward cone is two boards at the best angle, with the tacking loss fading in over 22.5° inside
  the lay line, and the same two-board geometry downwind. Why it matters: later planners and
  predictors (the master's reckoning, the enemy's intercept) will lean on the same figure.
- **The captain's reply is read, not only yes or no** (`ReplyKind` in `src/orders/officers.ts`).
  The user wanted noisy officers to be silenced. Five kinds:
  - yes: the officer's proposal is issued as the captain's order;
  - no: the re-raise rule as before;
  - noted ("I know it, I mean to pass close"): the wait is four times as long, and only a
    worsening of two levels lets him speak sooner;
  - silence ("say no more of it"): never again about this matter while it lasts;
  - silence of the kind ("don't trouble me with such things"): nothing of that kind about anything,
    until the captain says "speak freely". `status` and the god view show what is silenced.
- **None of them silences the officer of the watch's cry.** A collision about to happen is
  called whatever the captain said. Silence is discipline, not blindness.
- **Exact phrases offline, the captain's own words to Jev** (`src/command/replies.ts`). Jev is
  given the officer's question and the captain's words, and chooses between the five kinds, "an
  order of his own" and "unclear". Its top answer is taken at 0.6 or more, never sampled, as in
  the order parser. An order goes on to the order parser; unclear falls through to it too. Jev's
  reading is kept in the command log (version 3), so a replay needs no Jev.
- **Safety rule for the reply:** a reply that is not a yes must never be read as a yes, because a
  yes gives an order. The fixture (`test/command/fixtures/replies.json`, 23 free-worded replies)
  checks that first. Live: 22 of 23 read right; the miss ("Let him have her, then") was read
  unclear, not wrong.
- **The parse journal is built** (`src/cli/journal.ts`, command-system.md step C6, first part).
  `npm start` writes every line the captain types to `journal/<time>-<scenario>.jsonl`, which is
  gitignored, with what it was taken for, the tier that read it, the question open, Jev's answers
  and what was said back. `--no-journal` turns it off. It is on by default because the user wants
  to see how UAT goes in the interpreter. The report lists what was not understood with what was
  typed next, the questions asked back, the answers to officers, orders belayed within 30 s, and
  lines Jev or the model read that the lexicon could learn. Promotion stays a person's decision.
- **The corpus was regenerated** after the estimate fix: 78 situations; rules and Jev agree on
  all 78. The review file lists 18 close calls.

## 2026-12-04 (raising a matter again; the master's voice; the period's words)

- **Whether an officer speaks again after a no is a coded rule, not a Jev judgement.** The user
  saw that every disagreement between the rules and Jev in the labels file was this one question.
  It is a matter of discipline (report, recommend, obey), so the game states it and tests it.
- **The rule (`REASK` in `src/orders/officers.ts`):** a matter is a kind of finding plus what it
  is about (the buoy, the mark and tack, the sail plan proposed). After a no, or an order of the
  captain's own instead, the officer waits by the nature of the threat, doubling with each further
  no, up to a cap: danger 2 minutes (cap 8), harm 10 (30), strain 5 (20), opportunity 15 (60),
  objectives once only. A matter a level worse may be raised again at once, but never twice inside
  a minute. The memory outlives course changes and orders (so changing course and back does not
  undo a no) and forgets a matter gone for a while (the time allowed never, within a trial). A yes
  closes the matter.
- **Why levels as well as cooldowns:** the user's examples. Being in range of the enemy's guns is
  a risk the captain chose and should not be repeated on a timer; a reef ahead should be repeated as
  it nears. A category alone cannot separate those, so each check reports how bad the matter is now.
- **Jev does not classify threats.** Each finding comes from code that already knows its nature.
  Jev's place is free text: later, perhaps, reading the captain's reply ("I know it, I mean to pass
  close" as a long cooldown; "don't speak of it again" as silence).
- **The master speaks of dangers on the course** (the user's call A): standing into danger, the
  wrong hand, finishing early, overstanding, losing the station, per the 1808 Regulations (Master,
  art. XXVI). The first lieutenant keeps ground made and the time allowed. The reckoning is labelled
  the master's in the god view. The code's names stay `lieutenant.ts` and `LieutenantState`.
- **The officer of the watch only cries out** (call B): with the captain on deck and conning, the
  captain has the deck. Article XIII would apply if a later milestone lets the captain go below.
- **"Shall we...?" for a movement of the ship** (call C), and the line rewrites the user chose
  (D1 to D13): period wording everywhere, except where clarity is at stake. The officer of the
  watch's cry keeps its present words. Wind shifts are reported relative to her ("hauling forward",
  "come aft"), because that is what the sail trimmer needs. "Off tacks and sheets!" joins
  "Helm's a-lee!" in one call, because the manoeuvre has no phase between it and "Mainsail haul!".
- **Helm orders stay modern** (D14). Period helm orders were in the tiller's sense ("starboard the
  helm" turned her to port). That is noted in the roadmap as an "ultra realism" option.
- **The corpus no longer samples matters already raised.** Regenerated: 73 situations; rules and
  Jev agree on all 73. The review file now lists only the 16 close calls (Jev's care 0.3 to 0.7),
  nearly all the first lieutenant's "we gain nothing on the mark".
- **Found on the way:** the estimate of the finish jumps by thousands of seconds within minutes
  while she is hove to. The time allowed is therefore never forgotten mid-trial, and its tests
  check levels, not exact figures. The estimate itself is not yet fixed.

## 2026-12-04 (the first lieutenant and Jev: the corpus run)

- **The user approved paid Jev runs as part of the test suite.** `./scripts/test.sh live` asks
  Jev about the first lieutenant's corpus as well as re-recording the order parser. A full corpus
  run costs a fraction of a cent.
- **The corpus has four verdicts, not three:** he asks now; he has it in mind and is waiting out
  his grace; he has already raised it and been told no; nothing to raise. The situation tells Jev
  when this very matter was raised and answered. Scoring "waiting out his grace" as silence, and
  not telling Jev of a refusal, made the first comparison (53%) meaningless.
- **Result:** rules and Jev agree on 76% of 88 situations, and on at least 90% where the rules are
  clear (a test holds that). Jev's mean "care" is about 0.77 where he asks or will ask, 0.23 where
  there is nothing, and 0.6 after the captain has said no. Whether to raise a matter again after
  a no is left to the user's labels; the rules stay silent until a new order or a new leg.
- **Fixes the corpus found:** what he has raised is remembered by kind and object, so a no about
  No. 1 no longer silences a warning about No. 2. Overstanding and the time allowed clear only
  with a margin, so they no longer blink in and out at their thresholds.
- **Research (`first-lieutenant-duties.md`):** the 1808 Regulations give the warning of dangers
  on the course to the master by name. The user is asked (`docs/review/wording-and-roles.txt`)
  whether the master should speak for those checks. Not changed yet.

## 2026-12-04 (auto-pause: normal and aggressive)

- **The user asked for two settings.** Auto-pause stopped the clock whenever sail was set or a
  tack or wear finished, even when nothing had gone wrong. That is poor play.
- **Normal (the default)** stops for trouble (missed stays, a contact, the wind rising, strain),
  officers' questions and remarks, and objectives reached (a mark the captain ordered rounded, a
  distance run, the station, the finish). It lets through reports that things went as ordered:
  sail set, a manoeuvre done, a mark rounded or a gate passed under the master's pilotage, the
  start crossed, the station taken, the master shifting sail, and the completion of orders that
  end in a state she simply keeps (make sail, tack, wear, heave to, full and by, a course with no
  distance). A course order counts as routine: once steady, she holds it.
- **Aggressive** is auto-pause as it was. **Off** is unchanged.
- **Command logs** now record the setting's name. Older logs' `true` replays as aggressive, the
  behaviour they were recorded with, because a "wait" that stops early changes when the next
  command was typed.

## 2026-12-04 (the first lieutenant notices: L0 to L4 built, L5 offline)

- **The user approved the plan** and its six recommendations: the first lieutenant warns of
  danger minutes ahead and the officer of the watch cries out under a minute from contact; the
  officer forecasts on his own random stream; Jev first as a calibration corpus; the proposed
  timings; he leaves the master's pilotage alone; L0 to L4 before sea trials Parts B to D.
- **Danger is judged on the closest approach with a 12 m clearance,** not on a touch in his
  forecast. On his own guessed gusts, a pass that touches in truth missed by 9.5 m in his
  reckoning.
- **Dead reckoning is used only for the officer of the watch's cry.** The first lieutenant's
  checks all read the cloned run-ahead, made on a change and then once a game minute, and kept up
  to three minutes while she sails as he reckoned. No reckoning is made with nothing in reach.
- **The wrong hand is judged from the geometry of his forecast track** (which side the mark is
  on where she passes nearest it), because a ship that passes a mark and sails on never crosses
  the rounding ray and the course's own WrongSide event never fires. A pass inside 24 m is left
  to the danger check.
- **A mark still to be rounded is answered by rounding it** on its proper side, not by an
  alteration of a point, which could leave it on the wrong hand.
- **His raised findings survive a wind shift.** They clear on a new order or a change of leg. A
  material change still clears the master's, since the right sail depends on the wind.
- **Overstanding suppresses "not making ground"** once raised: the captain has already answered
  it for that board.
- **The finishing estimate** reads the master's sail table, calibrated against the master's own
  runs (a beat at 62% of the close-hauled table speed; 45 s plus 1 s per degree for a rounding).
- **The corpus run (L5) is built but not run.** It costs money and waits for the user's approval.

## 2026-12-03 (the first lieutenant notices: plan proposed)

- **The user's direction:** the first lieutenant should notice threats to the objectives, as the
  master notices stale sail: a course that will strike a buoy (a gentle remark beforehand), and
  longer-range strategic problems that may stop a running clock. The game's forecast and its
  knowledge of the trial's terms and the orders in force make this possible. The user suggested
  Jev for judging "should a competent first lieutenant care about this?".
- **Plan written, not yet approved:** `first-lieutenant.md`. Its main proposals: objectives as one
  pure function of the world; the officer's forecast on its own random stream, so he cannot see
  the real gusts and can be wrong; a two-tier forecast (straight-line dead reckoning every few
  seconds, a cloned run-ahead about once a game minute), because a ten-minute run-ahead measured
  127 ms on the dev VM; the officer of the watch crying out under a minute from contact as a hard
  safety floor; Jev first as a paid, recorded calibration corpus for the coded rules, and at run
  time only with officer traits in milestone 3.

## 2026-12-03 (officers who notice: built, N0 to N4)

- **The user approved the plan and all four recommendations:** grace periods of 2 minutes for
  harm, 1 for strain and 5 for opportunity; the master designs for the top of the present
  Beaufort force; no discretion for the officer of the watch to act unasked in the first version
  (it comes with N5, as a standing order the captain chooses); par times stay under plain sail.
- **The master's judgement reads a table generated ahead of time** (`src/trials/sail-table.ts`,
  `npx tsx src/trials/sail-table.ts`), not live trials. Measured live, each new force and point
  of sail cost about half a second, which stalled the game and doubled the test suite's time
  (31 s to 61 s). The table holds speed and stress for every plan at the top of forces 1 to 11,
  from 4 points off the wind to dead before it, by half points. A fingerprint of the class makes
  a stale table fall back to live trials, and a test compares sample cells with live trials, so
  a change to the sailing model cannot leave it silently wrong.
- **A wind shift is material at two points, like a course change,** not at the one point the
  officer of the watch reports. Found in the demo: after the captain said no to the studding
  sails, a one-point veer on a dead run had the master ask again five minutes later, though
  nothing about the studding sails had changed. A change of Beaufort force is still material at
  once.
- **"Pressed hard" also fires when the plan set will not bear the top of the present force,**
  not only when a spar is above 0.85 of its rating now. Under all sail on a broad reach at 24
  knots (force 6) the strain was 0.77, yet the master would carry plain sail, because all sail
  is overpressed at 27 knots. A competent master takes in studding sails as it freshens, before
  a spar complains. This is the same rule as his judgement of sail.
- **Nothing is noticed while she is hove to,** since she is stopped on purpose.
- **"Make all sail she can carry" is a new kind of order (`carry-sail`), not a sail plan,**
  understood by the lexicon only for now. Adding it to Jev's verbs or the sail-plan list would
  change every recorded Jev request and silently skip those tests until a paid re-record, which
  needs the user's approval. Under it the master judges the sail when the order is given and 30
  seconds after each material change, and raises no sail-plan inquiries, since he acts instead.
  He still asks when she is headed, because that is a course, not sail. It never completes, so
  `next` does not wait on it.
- **The master's view of the point of sail is the course steered against the mean wind,** with
  3° of hysteresis at each boundary, and the studding-sail and strain checks read the apparent
  wind and stress smoothed over 20 seconds. Gusts never restart a clock (tested).

## 2026-12-03 (officers who notice; the crew RPG as long-term direction)

- **A competent master notices when the sail set no longer suits, and asks** (the user's
  direction). After a course or wind change, he waits for the captain to order the change. If
  the captain does not, he raises it as an inquiry with a proposal: "Shall I take in the studding
  sails, sir?" The plan is `officers-who-notice.md`, awaiting the user's go-ahead.
- **For now every officer is perfectly competent, unafraid and respectful,** so his performance
  is 100% (the user's direction). This baseline is the reference that later attributes degrade
  from.
- **Long-term: a crew RPG.** The player develops his officers and crew rather than his own
  character. Their attributes affect parts of their jobs, and their status changes with
  treatment and experience. Added to `roadmap.md` as the long-term direction, landing across
  milestones 3, 5 and 6.

## 2026-12-03 (studding sails and the `all sail` plan)

- **The Apollo class carries studding sails** (the user's question: did this class have them?
  If so, add them). Steel's 1794 rigging tables list studding-sail halliards for every rate,
  the 50–36 gun band included. There are five pairs: fore lower, fore and main topmast, fore
  and main topgallant. There are none on the mizzen. Each `SailSpec` with `studding: true`
  stands for a pair. The areas are estimates, as the class's other sail areas are.
- **They draw only with the wind abaft the beam** (`studdingDraw`). Forward of 75° apparent,
  nothing. Abeam and on the quarter, the weather side only. Running, both sides. A pair left
  set when she hauls her wind does nothing. The game does not yet take them in for her.
- **Blanketing in two layers.** Studding sails stand outboard of the yardarms. The plain sail
  does not becalm them, and they do not becalm the plain sail. The main's studding sails, on
  longer yards, take the wind from the fore's.
- **They load the spars but add no strength.** `sectionStrengths` leaves them out, so every
  spar rating and the Beaufort 1806 canvas tests are unchanged. Their force adds to the stress
  on their section. When a section carries away, its studding sails go with it. Booms carrying
  away on their own are not modelled.
- **`all sail` is a new plan:** all plain sail and every studding sail. No other plan sets
  them, so the calibration, the trials' par times and every existing figure are unchanged. The
  crew sets them last on each mast, about 2½ minutes a pair for an average crew, and takes
  them in in 1½.
- **Orders:** "make all sail", "set studding sails", "studding sails alow and aloft", and
  "stuns'ls"/"stunsails"/"studdingsails" (the normaliser expands the contractions).
- **The commands fixture's context is left as it was.** Every recorded Jev and Claude answer is
  keyed by the exact question, and the question includes the list of plans. Adding a plan there,
  or rewording "all plain sail" ("as much as she can carry", which now overlaps with `all sail`),
  means a paid live re-record. `test/command/sail-plans.test.ts` tests the new phrases against
  the real ship instead. In the game, Jev is offered the new plan with its description.
- God view: each studding-sail pair is drawn beyond the yardarms of its plain sail.
- REPL demo: `steer SW` (in the demo, wind NE), `make all sail`, `wait 15`. She runs at about
  6.8 kn, against about 6.0 under all plain sail.

## 2026-12-03 ("next" only runs unasked when there is a definite end; GitHub issue 1)

- **A bare `next` runs unasked only when an order in hand ends at a definite point** (the
  user's direction, issue 1 "The command next is deadly"). Before, `next` with nothing to wait
  for ran to its four-hour limit: after a plain course was steady, after belay, or when left hove
  to. Near the wind a plain course may never settle, so even the first `next` could run away.
- **Which orders end definitely** (`endsDefinitely` in `src/orders/orders.ts`, a switch that
  must class every order kind):
  - Definite: tack, wear, heave to (the manoeuvre done), make sail (the plan set), beat to (the
    mark fetched), a course for a distance (the distance run), sail the course, round, make
    for, bring to (the route sailed).
  - Open: a course with no distance, and full and by. Once steady she holds on until told
    otherwise. No order at all is open too.
- **`objectiveInHand(world)`** is the helm order in force if it ends definitely, else the sail
  order in hand. A sequence counts only by the step in force: a step after an open course never
  comes if that course never settles.
- **With no objective in hand, `next` asks**: the officer says there is no end to wait for and
  offers four hours at most. Only `yes` (or `y`) on the very next line runs it. `no`, another
  `next`, or any other line drops the question, so typing `next` twice from habit is safe.
- **`next <minutes>` and `wait <minutes>` never ask**: the captain has bounded them himself.
- **`next` also stops when its objective is gone**, so "wear, then steer S" stops when she is
  round and the open course begins, not when (or if) the course settles.
- **The call for orders offers `next` only when there is something to see through.**
- REPL demo: `steer 351`, `next` (the question), `yes`; then `wear ship and then steer south`,
  `next` (stops when she is round).

## 2026-12-03 (the order parser wired into the game)

- **The command system's parser replaces the REPL's own order parsing** (the user's go-ahead).
  The milestone 1 demo and the sea-trial acceptance tests pass unchanged through it.
- **Game time stops while an order is being understood** (decision 4 of the command-system
  plan, taken as recommended): from the moment a line is typed until it is done. Outcomes do not
  depend on network latency, and replays match.
- **The paid tiers are on whenever keys are present**, read from the environment or the
  gitignored `credentials/env.production`; `--offline` turns them off. The game says at start
  which tiers are in use.
- **A sequence is carried out step by step without pausing**; only the last order asks for
  orders. A new helm order or belay ends a sequence; a sail order alone does not.
- **Command logs store the paid tiers' replies** (version 2), so a replay is deterministic and
  free. Lines the lexicon understands are stored as lines, since replay parses them the same.
- **"Beat to No. 1" is "make for No. 1" only when a mark in sight is named**, so "beat to
  quarters" is never read as a mark (a trap line in the fixture caught the first version).

## 2026-12-03 (a course for a distance, in cables or miles)

- **"Steer ESE 9.3 cables" holds the course until the distance is run, then asks for orders**
  (the user's direction: the same as `beat-to`). The order completes with significance 2, so
  auto-pause stops for the captain, and the helm keeps her on the course meanwhile.
- **The distance is run by the log**, through the water, not over the ground: it is what the
  officer of the watch can measure, and it keeps true position out of the captain's view. In a
  tide she is set off her track, as a real ship would be.
- **A cable is a tenth of a nautical mile** (the naval glossary). Distances under a mile are
  spoken in cables, a mile and over in miles (`src/core/distance.ts`).
- **No measure may be dropped.** After Jev, code hunts for values; a distance, speed or time in
  the words that the order does not use ("steer 330 at 4 knots") now sends the line to the model,
  which asks about it.

## 2026-12-03 (the order parser, Part 1 of the command system)

- **Orders are understood in layers** (the user's design): first a deterministic normaliser
  and lexicon; then Jev, which picks the order from a closed list; then code, which reads the
  values (course, points, mark); and the language model only when those layers cannot place the
  line. Built in `src/command/` at rank 7, beside `cli`. The Directive types are in
  `src/orders/directive.ts`.
- **Never confidently wrong.** A clause is exact only if one reading uses every word. A
  close call becomes the officer's question ("tack, or wear?"). The fixture test fails on any
  wrong answer and allows a safe question back.
- **The player brings both keys** (Anthropic and TypeSafe). The game is an open-source
  simulator, not a product. Development keys are in the gitignored `credentials/env.production`.
- **Paid answers are recorded** under a hash of the exact request, and tests replay them
  offline. Live runs (`./scripts/test.sh live`) are for changes to the parser, the fixture or
  the question wording. Rules for when else to run them are still to be set.
- **Jev's "is this an order at all?" check is three yes/no questions** (a question, a
  negation, or not about sailing), each with its own threshold. Negation is also caught by
  words in code. One mixed question was too noisy.
- **Parsing takes Jev's top answer and does not sample it.** The captain's meaning is not a
  matter of chance. This is an exception to the rule that AI answers are drawn with the seeded
  random number generator.
- **The model's words may not state facts or promise actions.** All state comes from the
  simulation.

## 2026-12-03 (trial orders state the task; windward-leeward reworked)

- **Orders state the task, never how to sail it** (user's direction). They list what is to
  be done in order (between the start buoys, through the gate, round No. 1 keeping it on the
  larboard hand, back through the gate, between the finish buoys), the time allowed and the
  penalty, and nothing about beating, tacking or what lies to windward. The master's par time
  is no longer in the orders; the god view still shows it.
- **Touching a buoy or boat costs 15 minutes** (user's direction; it was 2).
- **Each trial has a time allowed**: half as long again as the master's time, rounded up to the
  next half hour (2½ hours for windward and leeward). The officers report when it runs out, and
  a finish is reported inside or outside it.
- **Windward and leeward now goes through the gate both ways**: start, gate, No. 1, gate,
  finish (user's direction). The start line is widened to 400 m and the gate to 240 m, so a
  frigate can work up through it.
- **Trial starts allow for leeway.** The ship was placed with her heading, not her track, on
  the middle of the start line, so left alone she made some 6° of leeway down onto the mark
  boat. She is now placed so her track crosses the middle; a test checks every trial's start.
- **The master aims through a line, not beyond it.** He steers for the nearest point in the
  middle of a line, carried 60 m on along his approach, so he takes a line straight through
  when he can lay it instead of beating to a point a cable past it.

## 2026-12-03 (trial orders)

- **Each trial opens with written orders to the captain** (user's direction): from the Port
  Admiral at Plymouth, ending "Hereof nor you nor any of you may fail, as you will answer the
  contrary at your peril." They are generated from the trial's own buoys, course, stream, sail
  plan and par (`src/exercise/orders.ts`), so they always match the level, and they give only
  bearings and distances, as a first-person captain's mode will need. Shown when the scenario
  starts, by the REPL's `orders` command, and in the god view's Orders panel (frame field
  `exercise.orders`).
- **Windward and leeward is the first trial** (user's choice). The others follow in the order:
  out and back, out and back with the tide, the triangle, the narrows, bring to.

## 2026-12-03 (sea trials Part A built)

- **Build all of sea trials, Parts A to D, gunnery included, but no firing at derelicts**
  (user's direction). Sailing is tested first, in the god view, which is the play surface for
  now. Levels are data (`src/exercise/trials.ts`) and judged from the world, never from the
  view, so they can be replayed later in a first-person captain's mode.
- **The plan's open decisions are taken as recommended:** two minutes per touch, the clock
  starts at the start line, the master may be ordered round marks and par is his time, the
  setting is off Plymouth.
- **Rounding is judged by a ray from the mark** through the middle of the arc she must sweep
  (the "string rule" made checkable step by step). Crossing it the right way counts +1, the
  wrong way −1, and the mark is rounded at +1, so a wrong-side pass must be unwound.
- **The master's pilotage lives in `src/crew/pilot.ts`** as routes of legs (round, line,
  reach, heave-to). Close aboard a mark with the way round it in the dead angle he chooses his
  tack by the direction he must circle, not by lay lines, and tacks only when the other tack is
  clearly better, because a tack costs a frigate minutes and a cable. He takes a line through
  its middle, never nearer an end than 50 m.
- **Par is computed by sailing a clone of the world** with the master under the trial's sail
  plan. The clone has its own copy of the random stream, so the player's game is untouched,
  but gusts can differ slightly between the par run and the player's.
- **The frame gains `exercise` and `nav.aim`** (version stays 1; fields are only added).

## 2026-12-03 (lat/long grid; sea trials planned)

- **The world has a place on the globe.** `world.origin` is the latitude and longitude of its
  (0, 0), set per scenario; the default is 50°00′N 4°20′W, open water south of Plymouth.
  `src/core/geo.ts` converts on a plane chart (1′ of latitude = 1852 m, longitude scaled by the
  cosine of the origin's latitude). A Mercator chart replaces it when sea areas grow to hundreds
  of miles (milestone 5).
- **The god view draws a latitude and longitude grid** (requested by the user, so motion over
  the ground can be seen with the camera following the ship). The frame gains `chart.origin`;
  the frame version stays 1 because the field is only added.
- **A sea-trials milestone is proposed ahead of the enemy ship** (user's direction): buoys, mark
  boats, derelicts and a target ship under sail, tracked and colliding, with no enemy AI. The
  buoy course comes first. Plan: `milestone-1.5-sea-trials.md`. Its open decisions are listed
  there.

## 2026-12-03 (roadmap after milestone 1)

- **Proposed order: world before minds.** Milestone 2 adds the second ship, perception, gunnery
  and damage with no AI; officers (Jev) come in milestone 3, the game master in milestone 4, a
  commission in milestone 5, the ship's company and career in milestone 6. Plan:
  `roadmap.md`. Not yet confirmed by the user beyond being written up.
- **Open, blocking milestone 2:** the enemy's class and nation; whether boarding is left out
  (recommended).

## 2026-12-03 (dev visualizer built)

- **The god view is built (V0 to V5)**: `src/inspect` (frames, prediction), `src/cli/viz-server.ts`
  and `src/cli/record.ts`, and the page in `tools/viz`. Usage is in `dev-visualizer.md`.
- **Frames are kept every 2 s of game time plus every step with an event**, not at 2 Hz. A frame
  is about 6.5 KB; this keeps a four-hour session to tens of MB.
- **The session keeps the whole command history**, so a command log is always complete from the
  start of the game, whenever `record` is typed. Replay runs to each command's game time with
  `runTo()`; a test checks that it reproduces every frame hash.
- **The frame reports the rudder command within the stops.** The helmsman's raw demand can exceed
  them; the step clamps it, so the clamped value is what the helm actually gives.
- **The browser test is gated** (`VIZ_E2E=1`, run by `./scripts/test.sh viz`) because it needs a
  built page and Chromium. Playwright is used from the pre-installed copy, not as a dependency.

## 2026-12-03 (dev visualizer plan)

- **A top-down dev visualizer ("god view") is planned as a long-term UAT tool** for the truth
  behind the game: true positions, wind, yards, rudder, forces and crew intent. It will later
  show other ships, shot and fog of war (truth against belief). Plan: `dev-visualizer.md`.
- **The game process owns the simulation; the browser only draws.** A pure `snapshot(world)`
  produces versioned JSON frames that are streamed over a WebSocket. The page never reads the
  world directly.
- **Libraries:** PixiJS for the map, uPlot for charts, lil-gui for toggles, Vite to build, ws
  for the link. Rejected: Phaser (owns the game loop), Rerun (no JavaScript logging SDK) and
  Foxglove/Lichtblick (robotics schemas, heavy).
- **Recordings are command logs** (scenario, seed and timed commands), which replay exactly
  because the simulation is deterministic, with frame files as a portable secondary format.

## 2026-12-03 (milestone 1 build)

- **Ship: the Apollo class** (36-gun, 18-pounder frigate, Rule 1798, 27 built). Timings and
  performance are calibrated to period figures as closely as sources allow.
- **Auto-pause is an option** of the time controller: significant events can pause the action.
  It is needed for development and UAT at least, and may be optional in the real game.
- **Calibration trials all start from a common 6 kn,** so the fit describes the ship sailing
  with way on, not a stalled state.
- **Seaway added resistance is a calibrated hull parameter** (`seawayCoeff`), and a force 7
  leeway target (1–2 points, period navigators' rule) keeps the fit off a stalled hull.
- **Spar strengths come from Beaufort's 1806 man-of-war canvas rules:** each force's canvas can
  just be carried full and by. Lower masts and bowsprit carry a 15% margin.
- **Helm balance and rudder (1.8):** the rudder's strength comes from its size and lever
  (about 4 m², 20 m abaft the centre). Hull lift acts 5 m forward of midships and cross-flow
  drag acts amidships, so she carries a little weather helm close-hauled and pays off when
  drifting.
- **The sea's yaw is an oscillation at the wave period applied to the heading,** not a random
  turning force. A random force with any slow component turned a stopped ship right round.
- **Crew is coded (1.8):**
  - Helmsman: PID control on heading, shifting the helm under sternway, with a wander that
    grows with the sea and shrinks with training.
  - Sail handling: one queue per mast, shortening sail from the top down and making sail from
    the deck up. Job times are estimates.
  - Tack, wear and heave-to are state machines named by the period calls.
  - Missed stays is not scripted. She misses when she stops turning, or loses her way short
    of the wind, and recovers by paying off and wearing.
  - The master beats to windward on lay lines from the polar, within a 1-mile lane.
- **Orders and time (1.9):**
  - A helm or manoeuvre order replaces the one in force; a sail order runs alongside it.
    "Belay" cancels the order in force and steadies her on her present heading.
  - Event significance runs from 0 (log only) to 3 (the captain must know now).
  - With auto-pause on: at ×1–×5 significance 1 and up interrupts; at ×20, ×100 and "next",
    significance 2 and up; significance 3 always. In real time an order completing pauses
    too; "next" stops when an order completes.
  - With auto-pause off, events are reported but the clock runs on.
  - Scenarios start with the yards trimmed to the wind.
- **Presentation and REPL (1.10):**
  - The player sees the ship only through `perceive()`: speed by the log to half a knot, no true
    position. Ship's time is told by the last bell struck, from eight bells in the morning watch.
  - Text variants are chosen from the game time, never from the simulation RNG, so presentation
    cannot change history.
  - In the REPL, giving an order (or belay) answers the call for orders and starts the clock;
    the game opens paused. Dev mode adds direct rudder, sail and scripted-wind commands and a
    CSV trace.
- **Reports from the officer of the watch (1.10, found by playing the demo):**
  - A spar is reported complaining once; it is reported again only after easing below 80% of
    its rating for two minutes. Spars complaining at the same moment are one report.
  - The momentary strain of a manoeuvre is not reported (spars can still carry away).
  - Being taken aback is not reported while the crew is still bracing the yards round to a new
    course after an order. A sudden shift that heads her is reported within seconds.
- **Manoeuvre fixes (1.10):**
  - A helm order that ends a manoeuvre (hove to included) hands the yards back to normal
    trimming. Before this, the main topsail stayed backed after heaving to.
  - Square yards stop at their limits even when held.
  - Paying off after missing stays spills the spanker and mizzen. If she falls round onto the
    new tack after all, she finishes as a tack; otherwise she wears.
  - A tack or wear is finished when she is steady on her new course and no longer gathering
    way, even if slower than before. In light airs and a swell she may never regain her old
    speed, and the manoeuvre previously never ended.
  - A tack in a near gale can hang in stays and still come round; the earlier test that a
    force 7 tack takes longer than a force 5 one no longer holds and was replaced by a bound
    (90–330 s).
- **Known limitation:** hove to, she lies with the wind about abeam instead of 5–6 points off.
  (Fixed 2026-12-05: see that day's entry.)
- **Crew skill modifiers:** the master's skill sets sail efficiency (±6%), trim error, and a
  forward lead of the sail force (±2°, better lift-to-drag), which matters most close-hauled.
  Seamanship lets the yards brace sharper (±1.5°); training speeds handling (±40%). All are
  neutral at 0.5.

## 2026-12-03 (milestone 1)

- **First deliverable: a single ship that sails** (no combat). Plan:
  `milestone-1-a-ship-that-sails.md`.
- **Sailing model:** a custom coefficient-based 3-DOF force model (surge, sway, yaw) calibrated
  to target polars through simulated sea trials. Not a physics VPP, because no open-source VPP
  handles square rig. Research: `docs/references/sailing-models.md`.
- **"Water" is minimal** in milestone 1: sea state as a scalar, a uniform current, deep water.
- **Time controller and text REPL are included in milestone 1,** so the deliverable can be
  played.
- **Fixed-step simulation:** time compression must not change outcomes.

## 2026-12-03 (later)

- **Stack confirmed:** TypeScript.
- **MVP confirmed:** two small warships, open sea.
- **Fog of war is required.** It is implemented through a per-agent `perceive()` function that
  builds both the player's view and each agent's decision state.
- **Jev (TypeSafe AI) adopted as the middle decision tier** for officer and crew agents, behind
  a provider interface (coded / Jev / LLM / recorded). Promotion runs LLM → Jev → code. A
  gated spike measures latency, rate limits and bias before crew-scale work begins. Research:
  `docs/references/jev.md`. Design: `officer-agents.md`.
- **Text presentation:** templates (chosen by Jev) for progress during time compression;
  sitreps generated by the LLM.
- **Interrupts happen in the story:** the officer of the watch decides whether to call the
  captain, with a floor of coded interrupts.

## 2026-12-03

- **Repo name `at-your-peril`.** It comes from the closing formula of an Admiralty commission,
  and it reflects the central mechanic of answering for your orders. Repo is public for now;
  the owner may make it private later.
- **Methodology** is copied from `science/ai-translator` and `science/HotTubController` (TDD
  red/green, unified test script, DRY). See `docs/references/README.md`.
- **Scale:** one ship and one captain's career.
- **The player is the captain, not the sailing master.** Orders are given at the level of
  intent, and execution is handled by officers whose skill matters. The sailing model is
  mid-fidelity underneath. Captain and officer stat blocks modify how the simulation behaves
  (pointing angle, speed on certain points of sail, tack reliability).
- **Orders and accountability are the central mechanic.**
- **Time is real time with pause,** with fixed compression rates and *advance to the next
  significant event*. Interrupts call for a decision: stay the course or belay the order.
- **Presentation is a text prototype first,** then a first-person view from the quarterdeck.
  The simulation must not depend on presentation.
- **Engine:** deterministic coded simulators, operated by an AI game master through typed
  tools. GM decisions are logged and repeated patterns are promoted into a typed decisions API.
  See `engine-plan.md`.
- **Stack (proposed):** TypeScript, Vitest, Anthropic TypeScript SDK for the GM.
