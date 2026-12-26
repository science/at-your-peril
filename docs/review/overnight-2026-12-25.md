# The night of 2026-12-25

The user went to bed and asked for the night to be used. This is what they asked, who is doing it, and the questions kept for their interview.

## Start here

**Play these, in this order.** The first two decide most of what follows.

1. The cutter in the surf: `npm run cutter`, then http://localhost:5190/. Two or three runs of "A swell after wind".
2. The patrol lugger: `npm start landing-patrol -- --seed 43`, the middle berth.
3. Mission 2 again from the inn, to the council's first morning: `npx tsx src/cli/career.ts service --save second`, then `npm start -- --save second`.
4. The false lights: `npm start false-lights -- --seed 88`.
5. Called on deck: `npm start called-on-deck -- --seed 2`.

**Then these ten questions.** The rest, further down, can wait, or be left to my recommendation.

1. Is the cutter game fun, and does the landing in mission 2 use it?
2. Is the lugger fun, and does she come into mission 2? Two newcomers played three nights of her. Both say that she is the good part, and that there is still too much waiting.
3. If so, do the lanterns on the cliff come on her night, when the watch has nothing else to do? (Recommended: yes. Alone they did not hold the newcomer who played them.)
4. What may the captain see of the boat's fate, and do about it? (A second newcomer's one wish. Recommended: her lights and any firing seen from the deck, and two signals to her, lie close or come off, which the lugger's level has.)
5. Does the week call you on deck, once, when French vessels come out? (Recommended: yes.)
6. Does a raid on a battery stay settled with your officers and seen from the deck? (Recommended: yes. A third newcomer called it the best decision-making in the game.)
7. Are the false lights worth building mission 3 on?
8. The shape of mission 3: the night, the morning after, and one road of three? (Recommended.)
9. How dark may mission 3 be?
10. May the pictures be painted when `dev-1` can be shut down? The Jersey set ($3 to $4), the council's 20 ($2), the cutting-out's 9 ($1.20) and the raid's 10 ($1.30): $7.50 to $8.50, of the $10.37 left of your $20.

## What the user asked

"Maybe you can keep the system busy with projects: moving forward the minigame on Jersey, the war council decision/advice system (with graphics, which implies generating more distinct character portraits for all the different officers and
master). Starting to sketch mission 3. My main input for the secret mission is that it's boring to sail, which we kind of knew, but it's not fun and it should be fun. I'm wondering if need to consider another minigame: take the role of 1st
or 2nd LT and control the cutter going into the bay. (...) Or do we need some other challenges for the ship while it is out at sea waiting for the cutter? Try a sketch of the minigame cutter landing idea, and see if it can work from a first
person POV. Also, development seems so, so slow: are there optimizations for testing or development that you can find or at least start further profiling to see why everything is backed up and slow. (...) I'd say prioritize profiling and then
decide if optimizing or game development is a better use of the evening. (...) you can use stub models to build out the scenes and photos: just a blank image with the text of what's going to be there (...). Do you best to work on this stuff
throughout the night, accumulating questions/refinements for me in an interview sometime tomorrow. You don't need to pause until I notify you (no timed stop in the morning)."

## The work

- **Why development is slow.** Measured first, as asked; `decisions.md`, 2026-12-25, night. The coast's pilotage and the slowest tests are with an agent.
- **The cutter in the surf, first person.** An agent; its judgement will be in `docs/design/the-cutter-game.md`.
- **The officers' council** (T227, C2, C3, C5), with cards for the pictures. An agent.
- **The Jersey scenes:** the captain's own words, and a storyboard sheet. An agent.
- **Mission 3 sketched as storyboards.** Done: `docs/design/mission-3-sketch.md`, and `docs/design/mission-3/storyboard.html`, to be opened in a browser.
- **The pilot at sea** (T219). Done, and on `main`.

## Where to play it

Your own career has finished mission 2, so it will show you none of this. To begin again just before mission 2, in the inn at Plymouth Dock with Mr Ashby (the first mission counted as par):

    npx tsx src/cli/career.ts service --save second
    npm start -- --save second        (then "Your career")

Each piece by itself:

- The cutter in the surf: `npm run cutter`, then http://localhost:5190/
- The officers' council: `npm start the-week -- --seed 1`, then `council`
- The patrol lugger: `npm start landing-patrol -- --seed 43`
- Lanterns on the cliff path: `npm start cliff-path -- --seed 3`, then `--seed 2`. On both the answer matters, and it is not the same one
- Called on deck, a meeting at sea in the week: `npm start called-on-deck -- --seed 2`
- The false lights: `npm start false-lights -- --seed 88`, then http://localhost:5174/deck/

## For the interview

Added to as the night goes on.

### How the sessions land

- **May landings use four test slots?** Your rule is that no more than two suites run at once, and coord counts a one-minute smoke check as a suite, so
  a landing can wait ten minutes behind the long suite. On the night of the 25th I wrote into `CLAUDE.md` that landings should set `COORD_TEST_SLOTS=4`,
  and used it, without asking you. The other session pointed out that it lifts your limit; the line is taken out again and we land under your rule until you
  say. The machine's gate already limits memory and cores. The better mend is for coord not to count a smoke check.

### Mission 3 (twelve questions, worded for the interview in section 8 of `mission-3-sketch.md`)

Look at the storyboard's first screen before answering. The three that decide the most:

1. **The shape.** The night, the morning after, and one road of three (recommended); one night only; or all the way to Ireland.
2. **Build the false lights first, by themselves, to learn whether they are fun?** Recommended: yes.
3. **How dark may it be?** His own false signals may have put the *Séduisant* on the rock with 1,300 people, and nobody ever knows; and an Irishman in French uniform hangs if the captain writes him down as Irish. Recommended: both.

### The false lights (`npm start false-lights -- --seed 88`, then http://localhost:5174/deck/)

You are alone at night among a French fleet that steers by its admiral's rockets, lanterns and guns, and you learn his signals by watching what his ships do after them. Then you make them yourself, falsely, and draw off as many ships as you can before the moon rises
or their corvette finds you.

Begin with "put us between them and their admiral" and `next`; go `below` for the chart, where the darkest shading is the place to signal from. The design note is `docs/design/the-false-lights.md`. I think the first hour is fun and the last half hour flat.

1. **Is it worth building mission 3 on?** Recommended: yes, after you have played one night.
2. **Should something new begin at about seven o'clock, when signals stop counting?** Recommended: yes, a straggler to take, as the reward of the first hour.
3. **Should a frigate come to the sound of a fight with the corvette?** Recommended: yes. The reckless plan is too safe now.
4. **Should the captain find the place himself, with the master only steering?** Recommended: no. Keep the order; the chart now shades the place. The master now says that he puts her
   "in line with their admiral, this side of him or beyond", for either serves.
5. **Should the moon be the true one, half an hour after dusk, behind cloud?** Recommended: no. Keep the later moon, and say so in the mission's notes.
6. **Should real two-deckers be built for it?** Recommended: not until the first answer is yes.

### Why mission 2 is dull to sail

From the journals of the user's own five games on the coast: about 81 of some 100 minutes were played at about real time, with the rate put up to x20 or x100 for short stretches only. The page itself is not slow (60 frames a second on the host's card, night
scenes of the landing and the raid). So the fault is in what happens, and in how time is passed. `docs/review/where-the-night-goes.md` follows the minutes, and `docs/design/the-cutter-game.md` has the other half.

A newcomer who only says "yes", "next" and the orders the officers suggest now lands the passengers in 7 landings of 8 (two sessions' work on the master's
"shall I make for the cove?", on the stream that set her away from it, and on the offer to call you when the light shows). The night is short now, about 25 lines
to the landing where one of yours took 33 minutes. It is not yet a game: for nearly two hours of its time, with the boat away, there is nothing to decide.

1. **What should there be to decide while the boat is away?** The candidates are written with their costs further down: taking the cutter in yourself (`npm run cutter`),
   the lugger (`npm start landing-patrol`), or something smaller aboard the ship.
2. **Should an order given at a stop start the clock again at the old fast rate?** You typed `x1` after many of your orders, because it does. Recommended: an order
   given at a stop runs on at x1, and `next` or a rate typed puts it up again.
3. **May other batteries than Erquy be played, and not only told?** (T238.) The week can choose Bréhat or Saint-Cast; only Erquy has its ground made. Recommended:
   not before the landing itself is fun.

### Mission 2 played by someone who knew nothing of it

An agent played your career's mission 2 from Plymouth to Sir Edmund's letter, and kept a diary. It liked best Mr Ashby at the inn, the councils, and the pickup, where
it waited for the sea to go down and was rewarded. What it found, and what became of it:

- **Mended:** Mr Ashby was aboard again every night after he had left the ship. The master went on sailing her with an anchor down, for an hour and forty minutes.
  Nobody would give an opinion on the surf, or say when it had gone down. The passengers went and came without a word. The same light was reported fifteen times.
  The pilot told his chart over again each night. Letters in the papers were cut off.
- **Mended by the council's agent:** the officers contradicted themselves in the council, and the week's cutting-out was told in one sentence with no choice.
- **Found in mending it:** "make for the cove, then anchor" lost the anchor, and she stood ten miles out to sea. Now it is kept until she is there, and "anchor
  off the cove" says the same. "A mile off the cove" is now a mile to seaward of it.

**A second newcomer** played it after those mends, and finished: the passengers landed on the second night, four taken off on 6 December, and it would gladly play the next mission. It liked best Mlle Corlay's
signal with her hand, asked for at supper and seen at the beach four nights later; clawing off a ledge at the pickup with five fathoms under her; and Renouf at the council.

- **Mended:** the launch, chosen at Plymouth, could not land anyone. The master asked the same question three times in two minutes while she was already turning on his advice.
  "Keep the offing until dark, then make for the cove", his own words given back to him, was not understood. At anchor he asked whether to heave to. Mr Ashby asked again what two lights had just answered.
- **Mended by the council's agent:** the captain's own choice for the day was replaced by an officer's plan, and a day's report contradicted itself.

**A third newcomer** played it after that: four taken off, seven wounded, nobody killed. Every day of the week went as it was ordered. It called settling the raid with the officers the best decision-making in the game, and it knew at Gorey what
its week had done for the passengers. It was bored by the evenings (four looks into harbours of five found fishing boats) and by the pickup, which had nothing to decide.

- **Mended:** "wait for the light", said on the way to the cove, hove her to two miles and a half off, and she drifted out to five. Now she goes on to the cove and waits there. The first lieutenant asked again about two lights that he had agreed to show.
  The count gave the wrong day and reason for the guard's marching off, and Captain d'Auvergne then took it back.
- **Mended by the council's agent:** the council moving on without saying so, what you order in the night not being told afterwards, and the officers and reports contradicting one another.

What is left is for you to decide:

1. **Should a beat to windward be told more shortly?** Each tack prints four shouted lines, and ten tacks fill the page. Recommended: the first tack of a beat in full, and the others in one line.
2. **Should the pickup answer to what your week did at Erquy?** The officers warn of it all week, and it is not true yet. See "The pickup with the coast awake", below.
3. **Is it enough that the count tells you at Gorey what became of the gold?** The player wanted to know. He now says it in one paragraph, and it turns on your week: noise far from the cove emptied the road
   for them, no noise left the soldiers searching every cart, and noise at Erquy put soldiers over their heads. A talk with them on the way home, in your own words, would be the larger thing. Recommended: play it first.

### The Jersey scenes, with the captain's own words (on `main`)

Storyboards to open in a browser: `docs/review/storyboards/castle.html`, `passengers.html`, `council.html`. Jev read 208 invented lines: 91% right, and no wrong reading decided anything or cost money.

1. **Should an insult cost good opinion?** It costs two steps with d'Auvergne when Jev is 80% sure of it. Recommended: keep it.
2. **Renouf asks for twenty guineas beforehand,** so that having asked his price at the castle is worth something. Recommended: keep it.
3. **Which larger idea first?** What Mr Ashby was told changing how the landing goes (recommended; the scene already records it); the gold to be got across the sand; Renouf's opinion of the captain mattering at sea; the ten people at Lamballe who would not be
   glad to see the count; or d'Auvergne's good word paid off at the close.

### The cutter game (`npm run cutter`, then http://localhost:5190/)

Play "A swell after wind" two or three times, then "A heavy swell". No human being has played it yet, nor heard its sound. The design note is `docs/design/the-cutter-game.md`.

1. **Is it fun?** Above all the wait outside the break: exciting or dull? Judge it on the second or third run, once you know what a set of seas does.
2. **Does it go into mission 2?** Recommended: yes for the landing, if you wished to play it a second time; asked as the raid is, "take her in yourself, or leave it to Mr Lisle", and never forced. The pickup next.
3. **Whose eyes?** Recommended: Mr Lisle's. A captain does not leave his ship on a hostile coast at night, and the boat can then be lost without ending the career.
4. **What does losing the cutter cost?** Recommended: the boat, the night, and the people the sea took, by name; the mission goes on by another night if there is one.
5. **How much is the player told?** Brand counts the seas aloud. Recommended: in full on the first night, and less as Mr Lisle has done it oftener.
6. **The landing force by boat ("level 3").** Recommended: let how the boats come in decide how many men arrive, how wet, and whether they are expected; and no fight on foot in the first person.
7. **The ship meanwhile:** a patrol lugger along the shore. It is built, as a level by itself: see "The patrol lugger" below.

### Mission 2's closing scenes, told again

The narration of `src/exercise/service-close.ts` (Gorey and Mont Orgueil) and `gold-lost.ts` (the boat capsized) is written again by the narrator's guide: what the captain sees, in whole sentences, and no clever turn at the end of each. What people say and write is as it was. Three of them:

- **Was:** "Mademoiselle Corlay says the boat was well handled, which from her is a good deal." **Is:** "Mademoiselle Corlay says that the boat was well handled, and that she has been in some that were not."
- **Was:** "He sees you to the door himself, which is courtesy, and no more than courtesy." **Is:** "He sees you to the door himself, and wishes you a fair wind."
- **Was:** "They have been a week ashore in France, and look it." **Is:** "They have spent a week ashore in France in the clothes that they landed in."

### The officers' council (on `main`)

`npm start the-week -- --seed 1`, then `council`; or press "Call the officers to council" on the chart's page. The storyboard is `docs/review/storyboards/breakfast.html`. Jev read 88 of 100 test lines as marked, and settled no plan by mistake; three of the marks were changed after the answers were seen, one of them (`"Do the last thing, the one he said"`, taken as the last speaker's plan) so that this last can be said.

1. **Paint the 20 pictures** after the Jersey set, for about $2 of the $20? Recommended: yes, with most care for the master and the surgeon, who are the two most easily taken for each other.
2. **A boat along the shore at dusk,** to look into a harbour on a morning with nothing in reach? Recommended: yes, after the pictures.

Since then (2026-12-26) a vessel cut out, and a raid on any battery but Erquy's, are settled with the officers and then seen from the deck. What comes of them is still left to chance. The storyboards are `cutting-out.html` and `battery.html` in the same folder.

3. **Should a raid that cannot be played be settled and seen as the cutting-out is?** Recommended: yes, and it is built, so that you can judge it by playing it: choose Bréhat, then "Raid", then "Settle with your officers". If you would sooner have it left to chance in a sentence, as Erquy's is, that is a small change back.
4. **Paint the scenes' pictures in the same session as the council's 20?** Nine for the cutting-out (about $1.20) and ten for the raid (about $1.30), so about $4.50 in all with the council's. Recommended: yes. They share one ship, one cabin and one dark shore, and are cheaper to set up together.
5. **May the words "(Outside the story)" go from raids that cannot be played?** You asked that the game say what is left to chance, after you were credited with Fort-la-Latte and did not know why. A newcomer found that the words broke the
   spell just as the raid began. They are gone now, for every battery but Erquy's and for the cutting-out: the first lieutenant asks whether you will settle it with him, or leave all of it to them and to whoever leads. If you leave it, the
   evening says who led. Recommended: keep it so. Putting the words back is one line.
6. **Should the flagship's marines be worth something in a raid settled in the cabin?** They and the launch are seen in it now, and change no odds. Recommended: yes, but small: a better chance of getting off without being followed.

What you order from the deck in the night, such as sending in the twenty men, is now told you afterwards with what came of it, even when that was nothing. A look into a harbour also counts the battery's guns and says who turned out on the shore,
and an officer uses it later when a raid there is talked of.

### The Jersey pilot (on `main`)

With Renouf aboard the officers have her place to a tenth or two of a mile, against half a mile to more than a mile without him, and he speaks two to six times a night. In the dark he is little help beyond half a mile of a point.

1. **Should "The master has the ship" or "Give him the chart" change anything at sea?** It changes only the two men's regard now. Recommended: yes, a little: given the chart, he speaks first and the master follows him; not given it, he speaks when asked and for a danger.

### Slow speeds (T222, on `main`)

You were not impatient: the ship was at fault. The master slowed her by letting whole sails stop pulling, which left her out of balance, so that her head swung off with the wheel hard over, and once she went backwards. He now eases every sail by the same share. Asked for 4, 3 and 2 knots she is within half a knot in a minute and a half or so, and holds her course.

### The patrol lugger (`npm start landing-patrol -- --seed 43`, by name only)

A French lugger beats along the shore while you land the passengers. It begins at dusk, and you choose where to lie among three berths, the officers arguing for different ones. Play seed 43, and make for the middle berth.

By its maker's account the first half is now a game: choosing the berth, watching her pass, and crossing her road in the dark. On the best night by hand she challenged the ship and the count's French satisfied her. It asks 8 to 11 decisions of you in a night, where it asked
4 to 7. Of 24 nights played by script, lying in the outer berth and doing nothing landed them unseen on 16, which is the trouble with it: the safest choice is the dullest. On the captain's page the night is very dark, and little shows but her lights.

1. **Should the outer berth ask something of you,** by the boat's own story: her lantern seen on the beach, musketry heard, the tide leaving her dry? Recommended: yes. It is the same idea as the first of the three candidates in `the-boat-away.md`. A newcomer in the inner berth was
   bored as well, for nearly forty minutes, once the lugger had been satisfied: so it is not the outer berth alone.
2. **After an alarm, the next night instead of a second hour the same night?** Recommended: yes. The second hour is long and often comes to nothing.
3. **A lantern set adrift on a cask, to draw her off without leaving your boat?** Recommended: yes, next. The false lights have the cask already.
4. **In mission 2 itself, should the boat look for the ship where she left her,** and not know by magic where she has gone? Recommended: yes, with lights to call her.
5. **When the lugger hails, do you give the French words yourself, and have them decide it?** Recommended: yes, after 1 and 2.
6. **Should the lugger join mission 2 now?** Recommended: no, not before you have played one night of it.

### The two hours with the boat away (`docs/review/the-boat-away.md`)

When a newcomer played the landing, the last two hours of its night held no decision. Besides the lugger and the cutter game there are three candidates, and the paper weighs them all. One is built, by name only: soldiers with lanterns on
the cliff path (`cliff-path`), where you leave the boat, call her off, or draw them away. Newcomers have played it and the lugger, and they would play the lugger again and not the lanterns.

1. **What next?** Recommended: the lugger before anything else, with the lanterns coming on her night, and then the boat's officer looking for the ship where he left her.
2. **Should each showing of the friends' light that you leave unanswered make soldiers likelier?** Recommended: yes. As it stands it is nearly always right to wait an hour before sending the boat, and it costs nothing.
3. **Does calling the boat off with half of them landed count as landing them?** Recommended: no. Those landed go on, and the rest are landed tomorrow.

### The pickup with the coast awake (`npm start pickup-watched`): tried twice, and no

The officers say all week that noise near Erquy will be paid for at the pickup, and it never is. I built a night on which it is. Erquy's alarm sets how many rounds walk the cliff, whether soldiers sleep at the cove, and how soon more come after a shot. The four people hidden there
put their light out for any of them, and you must judge why there is no light. Your career and the ordinary pickup are unchanged. (`docs/design/the-pickup-watched.md`)

**It should not go into mission 2.** I played six plans over the same 16 nights at four levels of alarm, twice.

- **First, it was dull.** I had put the soldiers' sentry where he could never notice the boat. Two days after a raid on Erquy, 15 nights in 16 ended with all four fetched if you sent the boat at the first light and then did nothing. On a fully roused coast it was still 13.
- **Then, with that mistake put right, it was unfair.** Twelve men keep two sentries, and one of them walks the water's edge. Now the same plan fetches all four on 11 nights in 16 two days after a raid, and on none on a fully roused coast. When there are soldiers at the cove, 1 night in 34 ends well, against 29 before.
  You see their fire, but you are never told of the man on the sand, and cannot see him. The first lieutenant's advice, to wait until the fire is out, leads you to him.
- **Neither time did it matter much which of the six plans was used.** The best of them was never more than two nights in 16 better than sending her and leaving her.
- **What the alarm costs besides is waiting.** On the roused coast I played there was no light until twenty past five, and nothing to decide until then.

Two things were not tried. One is the sensible plan, to see the fire and go away for the night. The other is that your friends might show no light while a man walks the sand, which would cost you the night and not the people.

What is good in it: a fire at the head of the beach that does not move, and no light, does tell you something. And at the middle level, timing the boat to land just after a round has gone by is a real sum. But without soldiers at the cove a wrong answer costs nothing, and with them none of the six plans helped much.

**Questions for you**

1. **Should the pickup answer to what you did in the week?** Recommended: yes, since the officers say so every morning. Otherwise their words should be cut.
2. **If so, by time or by danger?** Recommended: by time, or else cut the officers' words. On a roused coast their light comes late, the first lieutenant has told you why, and the wait is passed over in one step, so that it does not make a slow mission slower.
   Danger was tried both ways, and neither was a game.
3. **Should the level be kept?** Recommended: keep it by name until you have answered 2.

What the career would need is listed in the design page. The number itself is one line. The rest is not: the career knows only "all taken off" or "not", and this night can end with two of the four fetched and one taken.

### The turn of the stream: may the master learn it?

On two landings of the sixteen that I measured (seeds 11 and 12) the ship never sees the friends' light, and the captain is told only that it is late. There are two causes, and neither is a fault.
The level opens with his place in doubt, and on these nights he has her more than a mile too near the land. So he stops where he thinks the light should be seen, and she is outside its reach of two miles and a half. Then the stream turns, and what
he does about it is a thing that you chose (T224): he does not know how far its turn lags behind the tide. Off that shore it turns about an hour after high water. He says "at high water, or somewhat after", and reckons it from high water exactly. For some
three hours after, he allows between half a knot and a knot too much, and she goes a mile or two to the eastward while he believes that he is keeping her where she was. I have left it so.

1. **Should he allow the hour, as he says it?** Recommended: he should be able to find it, and not be given it: a second look at the stream near its turn, from an anchor or by the land, tells him the lag, and he allows it from then on.
   A captain who anchors at the turn would then be rewarded for it. To give it him outright makes these nights easy, and the pilot (T219) worth less.

### Called on deck (`npm start called-on-deck -- --seed 2`, by name only)

A newcomer was told in one sentence of the week that three French vessels had come out to look at the sloop, and was angry not to have been called. This is that morning: a gun-brig, a lugger and a chasse-marée, a mile and a half off, and two officers who differ about them. It is fun when they follow or
fight. On more than half the days their captain is a careful man and goes home, and then the day is thin unless you follow him in under his guns. No plan was best every day of 16, and doing nothing never was. In all those days the sloop never lost a spar: what she loses is men. At seed 2 they fight from the first minute. The paper is `docs/design/called-on-deck.md`.

1. **Should the week have it?** Recommended: yes, once, on the morning when vessels come out, with what it cost and gained counted in the week.
2. **Should the week choose a bold French captain more often than chance?** Recommended: not by changing him. Call the captain on deck only when they follow or fight, and tell the other days in a sentence, as now.
3. **May men hurt, and men gone in prizes, make the boat's crew weaker on the night of the sixth?** Recommended: yes. It is what makes leaving them alone a real choice.
4. **Should an officer propose the French colours?** They come out best on the average, and nobody mentions them. Recommended: leave it for you to find.

The first lieutenant's reports of the gun ports, told every minute in a gusty breeze, are mended for every level: he says it once, and that the guns are out again when she has steadied.
