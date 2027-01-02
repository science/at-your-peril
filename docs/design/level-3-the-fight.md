# Level 3's fight, as a level by itself

2026-12-31. The story is in `mission-3-plan.md`. This is its opening and its fight, built first as a prototype: `npm start picket`, by name only, in no menu and no career.
It begins at daybreak and ends on paper. It is to be played from the deck page alone.

## The user's shape

- At daybreak on 17 December 1796, about thirty-five miles west of Ushant, a French corvette comes down on the *Pelican*. She has run ahead of her fleet, out of its sight, and in the night the *Pelican* has come between. She wants to get past.
- The captain stops her or lets her by.
- She hoists a signal and fires guns with no ball. A frigate stands between her and the fleet and repeats the signal. The message gets through whatever the captain does.
- What is at stake is the corvette herself: taken, and sailed off with, before the frigate is up. The frigate comes over the horizon if the fight goes on too long. It is no fault if she has to beat up to it.

## Decided

- **Guns first, and then board** (the user, by interview, 2027-01-01). The clever way to take her is to fight her with the guns, and to board when Mr Ashby says that she is ready. Running straight in stays possible, and stays dear. The figures are under "After the gunnery was mended" below, and the older ones above it. Mr Ashby's words, `help picket` and the player guide say the same. He no longer offers to board a ship that is hardly hurt when we have had the worst of it: he advises hauling off to refit.

## What the French would have done

- **Running for her friends with an enemy in the way is what her own books told her to do.** Audibert Ramatuelle, *Cours élémentaire de tactique navale* (1802), art. 121: a ship that finds the enemy makes every signal needed, and goes back to her army even at the risk of being taken.
- **Ships between repeat signals, and add guns when flags may not be made out** (the same, arts. 119 and 120). Light vessels form a chain to the general (art. 127).
- **Not found:** the instructions given to the captains of this fleet. That they followed the books is supposed.

## What was measured

Taken again on 2027-01-01, with her own class (`BRIG_CORVETTE`), and with her captain awake. The first figures in this plan were withdrawn. The level then began before the game's own zero, which is eight o'clock, and a French captain takes his first look at zero; so until eight she came straight down on us with nobody in command.

`npx tsx scripts/picket.ts` plays it. Eight mornings, each with its own wind, north-west round to north-east, 14 to 19 knots. That is few. It shows the shape and not the odds.

**How they find each other.** In the dark before sunrise, at 2.3 to 2.6 miles, between 7.17 and 7.20. That is what the rule of sight gives by the moon and the first of the light, in clear air. We lie between her and her friends, 22 degrees to windward of the line to them (`SEEN` in `picket-level.ts`).

**Her run past us.** On sighting us she bears away some fifty degrees. It costs her nothing toward her friends: dead before the wind she makes 6 or 7 knots, and with it on her quarter 9 or 10. She means to pass six cables (1,200 yards) off.

**What is counted.** Her captain gives up running and fights when we have been within three cables of her for three minutes. That is not the same as being stopped: a ship that goes by at ten knots can be as long as that about it. So a morning is counted only if she is *held*: still fighting, and within seven cables, twenty minutes later.

**What failed, and what was mended.** The first measure had her brought to action in three mornings of eight by Mr Ashby's offer. There were three causes.

- **The place.** We lay on the line to her friends itself, jogging across it. She bore away to the other side, and we had to turn, make sail and catch a ship as fast as our own. In the five misses we were two to five cables *abaft* her beam, on nearly her own course.
- **The order crossed her.** "Intercept" steered for the meeting place to the last. Coming from her own side of it, the master met her on the opposite course: one broadside, and she was by. Now he turns onto her course before they meet, going round before the wind, and edges in on her as she comes abreast (`ontoHerCourse` in `src/orders/chase.ts`).
- **The order tacked in her road.** When the meeting place moved to our other tack, he put the ship about with the corvette four minutes off or less, and lay stopped while she went by. Now, if there is no time to go about, he bears round onto her course at once and lets her come up.

That is what Mr Ashby had been advising in words all along, so his offer is not changed.

**Held, as the morning is played** (`scripts/picket-played.ts`): through the game's own session, with every officer speaking, and a captain who gives Mr Ashby's orders and says yes to whatever he is asked. Each morning has its own wind; fifty soldiers are aboard; she is of her own class.

- **The first eight mornings:** 6 of 8.
- **The first twenty-four, those eight among them:** 19 of 24. The place and the order were mended by looking at these, with 0, 20, 25 and 40 degrees tried for the place. So they flatter it.
- **Twenty-four others, played once, with nothing changed afterwards:** 22 of 24. This is the figure to trust.
- **A captain who says no to everything** (the first twenty-four): 15 of 24. In four more she got away after being brought to action, and once the *Pelican* was taken.

**Held, by captains who do otherwise** (`scripts/picket.ts --held`, with the officers silent, the first eight mornings):

- **He holds his course:** none of eight. She passes nine to twenty-six cables off.
- **He heaves to when he sees her, and never stirs:** 3 of 8, and in a fourth she fought for nine minutes and then got away. This is not what was wanted. She runs down within a cable and a half of him, takes his broadside, and turns to fight. From the old place she was not once brought to action so.

**What the place was worth:** with the officers silent, and before the last mend to the order, 20 of 24 from the new place and 10 of the same 24 from the old one.

**How they met,** in the first eight mornings as played. The range and the angle between their courses when she was brought to action, and then how near they ever came:

- **1:** at 7.37, 1.7 cables off, 0 degrees. Nearest 1.0 cable. Held.
- **2:** never. Nearest 5.2 cables, 5 degrees, with the corvette ahead. Not stopped.
- **3:** at 7.33, 1.0 cable off, 1 degree. Nearest 0.8. Held.
- **4:** at 7.43, 1.8 cables off, 2 degrees. Nearest 1.0. Held.
- **5:** at 7.32, 0.7 cables off, 16 degrees, and no nearer. Held.
- **6:** at 7.26, 1.1 cables off, 8 degrees. Nearest 1.0. Held.
- **7:** at 7.33, 1.0 cable off, 2 degrees. Nearest 0.8. Held.
- **8:** never. Nearest 5.6 cables, 99 degrees: the master was putting her about at 7.28. Not stopped.

**Not mended:** he still goes about late in a few mornings (8 and 14 here). And once he is ahead of her on her course he does not check his way for her of himself. If she only followed him she would not come up; here she always tries to pass, and so she does.

- **A stern chase is not won by sailing.** Running free her class is the faster by three or four parts in a hundred.
- **The chase guns** fire and hit: in one chase 39 rounds in an hour, and 28 strikes on her. They are six-pounders, and did not bring her to.

**The frigate.** With no fight she hears nothing. A chase to the southward brings her in sight between 7.50 and 8.44.

**The two ways to fight her** (2027-01-01, her own class, fifty soldiers aboard). Twenty mornings, each fought both ways from the place where she was brought to action (`scripts/picket.ts --do order --fight`, and with `--board`). They were chosen before any fight was seen: of the first twenty-four, the twenty in which the script's captain had held her. Both ships are fought by the coded captains. Nothing was tuned. The middle figure of twenty is given, and then the least and the most.

- **Lying off with the guns:** won 20 of 20. 35 minutes (18 to 58). Our killed and wounded 24 (3 to 81). The frigate 6.9 miles off when it was settled (0.3 to 11.9).
- **Running in to board:** won 19 of 20, and in the other the *Pelican* was taken. 27 minutes (11 to 173). Our killed and wounded 56 (13 to 100). The frigate 6.0 miles off (0 to 11.7).

Morning by morning, running in was the quicker in 11 of 20, which is no better than chance. It was the cheaper in men in 4 of 20. So here **running in is not the quicker to be relied on, and it costs about twice the men.** Five of those fights went beyond an hour, and none of the others did. She was carried over the rail in only two of the nineteen: in the other seventeen she struck. The same forty had been fought once before the last mend to "intercept", and said the same: 31 minutes and 16 men lying off, 24 minutes and 47 men running in.

This goes against what was measured in `boarding-while-fighting.md`, that running straight in is quicker and costs fewer men.

**Guns first, and then in to board** (2027-01-01, the same twenty mornings; `scripts/picket.ts --do order --fight --ready near`, and `--ready off`). This is a captain who does what Mr Ashby and the history tell him. He fires until Mr Ashby calls her ready: a quarter of her people down by his eye, or a mast gone, and ours fit enough to go. Only then does he lay her aboard. He loads grape inside a cable and a half, has the soldiers lie down, and orders "stand by to board" a cable off. It was fought in two ways, by where he waits:

- **Close, a cable and a quarter off on her beam:** won 20 of 20. 35 minutes (14 to 84). Our killed and wounded 24 (5 to 88). The frigate 7.3 miles off. He went in to board in 16 of the 20, after 22 minutes, and she was carried over the rail in 5.
- **Farther off, by the coded captain's rules, as in lying off:** won 20 of 20. 38 minutes (21 to 155). Our killed and wounded 43 (8 to 84). The frigate 3.6 miles off. He went in in 14, and she was carried in one.

Taken morning by morning against the other two plans, by the average:

- **Against running straight in, waiting close saves 24 men of 56,** and was the cheaper in 15 mornings of 20. That is well beyond chance. It was the quicker in 8 of 20.
- **Against lying off with the guns, waiting close gains nothing that can be seen:** 2 men more, give or take 6, and the quicker in 8 of 20.
- **Waiting farther off is worse than lying off:** 13 men more, give or take 6.

So the user's plan for the clever way, to come close to boarding as quickly as possible with few losses, **holds for the losses and not for the time.** Done well it is as good as the guns alone, and no better. Most of these fights are decided by the guns before anybody is on her deck. In sixteen mornings he went in, and in eleven of those she struck first. What it does offer is the other kind of victory, over the rail, at no more cost than the safe way.

After the fight it was the worse for getting clear. Waiting close, the script's captain got away with the prize in 7 mornings, against 13 lying off. In 5 he left her, and in 6 the *Pelican* was taken by the frigate.

**Why running in costs more here** (2027-01-01). The same twenty were fought again with each loss set down where it fell (`scripts/losses.ts`), and so were twenty of the earlier level, `hand-to-hand`, with fifty soldiers, run in at once by the same rules (`scripts/hand-to-hand.ts --only once --soldiers 50 --losses`). Averages, seamen and soldiers killed and wounded, here and then there:

- **On the way in, more than a cable off:** 7.3 and 0.3 here; 3.1 and 0.1 there.
- **Within a cable, not yet touching:** 30.8 and 2.7 here; 15.8 and 1.1 there. The time was the same, 12 minutes and 13.
- **Touching, before anybody crossed:** 0.8 and 2.8 here; 1.1 and 2.6 there.
- **On deck, hers or ours:** 0.1 and 0.5 here; 0.1 and 0.5 there.
- **After the ships parted again:** 10.6 and 0.5 here; 1.5 and 0.1 there. A third of it here was with the frigate within six cables, all of it in one fight.
- **In all:** 56 here, 26 there.

So the men are lost to her guns, and not in boarding her. What was found of the cause:

- **Her own guns, and the stronger wind.** In `hand-to-hand` she is a copy of our own brig, with 32-pounder carronades, and it blows 12 knots. Here she has long 8-pounders, and it blows 14 to 19. Put into the earlier level one at a time, each raised our loss in running in: her class from 26 to 42, and 17 knots of wind from 26 to 51. Together they gave 42, so they do not add up, and how much belongs to each is not settled (the error of each average is 4 to 7 men). With both, lying off cost 25 in the earlier level, where it had cost 41. So **the cheaper way turns over with her class and the wind, and not with the chase.**
- **For her guns there is more to go on.** A copy of our brig put into level 3 was fought in eleven of the twenty mornings: it cost 28 of ours, against 50 in the same mornings with her own class. And of her long 8s' balls that struck our side within a cable, four in five went through it. Of the carronades', one in three did.
- **The ships do not hold together, and then it is the guns again.** They touched in 12 of the 20. In 10 of those they came apart, or she struck, before anybody had crossed, mostly within a minute or two. In four fights the guns then cost us 31 men or more.

Her captain was made by the same rule in both, and our fifty soldiers were placed alike. Her speed, and the beginning from a chase, were not tried by themselves.

**What is done against the advice, or against the history.** Nothing here was mended.

- **She is boarded whole.** Mr Ashby said, in all sixteen fights read for it, that it was too soon, that she had hardly been hurt, and that he would give her some broadsides first and grape at the last. The script's captain runs in all the same, for that is the plan measured. `docs/references/boarding-cases.md` is on Mr Ashby's side: of 27 first rushes that succeeded, about 17 were on a crew already broken, and what wins is what is done to her deck before the rush. Guns first and then across is measured above: it saves 24 men of the 56.
- **No grape.** Our guns fired round shot alone in both levels, because the script does not order grape in those two plans. She fires it at us.
- **Nobody is told off to board till the ships touch.** The script does not give "stand by to board", which the game has. In the fights read, the first party was formed about a minute after touching, when the ships were already coming apart. Both levels are alike in this, and it matters more here.

**After the gunnery was mended** (2027-01-01, by the user's word; `docs/review/shot-through-the-side.md`). A ball that skips off the water now keeps more of its speed, and a brig's side is thinner at her guns. All the figures above are from before it. Twenty mornings were fought again in the three ways. In three or four of them they never came to action. The middle figures:

- **Lying off with the guns:** won 16 of 17, in 31 minutes, with 44 of our men killed and wounded. The *Pelican* taken in 2.
- **Guns first, and in when Mr Ashby says:** won 17 of 17, in 28 minutes, with 41. The *Pelican* taken in 2.
- **Straight in:** won 15 of 16, in 30 minutes, with 60. The *Pelican* taken in 8.

So the order of the three stands. All of them cost more than they did. **Straight in now costs about half as many men again, and no longer twice as many,** and it is no quicker.

**When her captain's own order to board stands** (2027-01-02, by the user's word; `docs/review/level-3-her-captain-boards.md`). He had always judged for himself whether to board us, and the rule for a beaten sloop took the order from him at its next step. So in this level he never came. Now it is his to give up. Thirty-two mornings in which she was brought to action were fought four ways, before and after. The averages:

- **Lying off with the guns:** won 30, then 31. Our killed and wounded 29, then 28. The *Pelican* taken in 5, then 5.
- **Guns first, and in when Mr Ashby says:** won 32, then 30. 29 men, then 33. The *Pelican* taken in 6, then 9.
- **Straight in:** won 31, then 31. 44 men, then 44. The *Pelican* taken in 8, then 9.
- **No more orders once he has opened fire:** won 13, then 14. 41 men, then 40. The *Pelican* taken in 7, then 6.

He means to board in 50 fights of the 128, and is fast to us in 8. He carried us in none. No plan moved by more than chance would move it. Straight in is still the dear way. Guns first and then in, which waits where he can reach us, was as good as lying off and may now be a little dearer: 5 men more, give or take 4. **Left as it is, till the user has played it:** he sets only plain sail when he means to board, and so seldom comes up with a ship that runs on.

**A doubt under all of it,** looked into the same day, and since mended: `docs/review/shot-through-the-side.md`. Most 32-pound carronade balls fired within a cable stick in our side in the game, where most 8-pound balls go through. That was put down here to the thickness of our side. It is mostly something else: three in four of those that stuck had skipped off the water first, and the game takes four tenths of a ball's speed at each skip. Of the balls that came straight, four in five went through. The side is too thick as well, and a ball strikes as many men whatever its weight, for which there is no source. The review has what the record gives. Both plans were fought again there with all three changed: running in cost 42 men and lying off 24, so the order stands.

**Sailing off with her.** After the twenty fights lying off, the script's captain got clear with the prize in 13; after the twenty running in, in 9. The *Pelican* was herself taken in 3 and in 8, every time with the frigate come up by then. Once the frigate took the prize back. What a player would do may be better or worse.

## What does not work as hoped

1. **A captain who only lies hove to stops her in three mornings of eight.** It was wanted that he should not. Her own rule brings it about: with a brig lying in her road, every course is near enough to be cut off, so she takes the quickest, which goes close by him.
2. **The frigate is a danger to the slow.** She is six or seven miles off when most fights are settled, and up with them in a few.
3. **The choice to let her by costs nothing that the player can see** in the level alone. So the ending says what came of it: the soldiers landed at Plymouth, and some days later what the corvette had been looking out for. Then the morning is offered again, with no score and no scolding.
4. **Nobody can say that her signal has been answered** until the frigate is seen.

Her captain has not been tuned to be caught, nor her class weakened. There is no haze, and the berth that she wants is six cables as before.

## Mended on the way, for every level

- **Intercepting a ship** (`src/orders/chase.ts`). The master reckoned where they would meet by the speed he could make toward where she *was*. With her to windward and coming down, he said that she was drawing ahead or could not be met. He now reckons by the speed he can make to the meeting place. Before the watch has her course, he holds his tack and does not go about for where she lies. And when she is a little too fast to be met, he steers for where he would come nearest to her. The last of the three was measured by itself over the same eight mornings: he came nearer in seven and as near in the eighth, by one to four and a half cables.
- **A prize that fired into us** (played from the page, 2027-01-01). Carried over her rail at 8.42, the corvette fired into the *Pelican* from 9.13 to 11.04, with twenty of our own people in her. A ship's captain stills her guns when he strikes. Hers had been taken from his guns when the ships were made fast, and was not given back, so his last order to fire stood. Now a ship whose fight is over fires no more, whoever commands her (`doneFighting`, `src/orders/strike.ts`). `hand-to-hand` had the same fault. In the first command and the sham fight the captain keeps his place, and stands down himself.
- **The closing orders turned back to meet her** (the same play). With the *Pelican* ahead on the corvette's road and the corvette coming up astern, "keep her on our starboard beam", "close the brig to a cable" and "lay her aboard" each had the master wear round and meet her head on. Now he takes her course, eases sail and lets her come up on the side he is on, until she is nearly abreast or turns off. Then the ordered work goes on (`letHerUp`, `src/orders/let-her-up.ts`; `src/crew/her-up.ts`). It is for an armed enemy and our own master only. Replayed from the player's own games, each of the three orders brings her from six cables to two. There she swings across our stern to rake, as her captain did before, and the fight begins. Mr Ashby's offer now names the beam she is on, where it always said starboard.
  - **The same rule in the sham fight** (2027-01-01). Its first form was ejected from staging by the sham fight's demo, and rightly: it also let her "come up astern" when she was right ahead and meeting us, when she was crossing us on our beam, and while she turned across our stern to rake. Now she must be two points or more abaft our beam, and her head within four points of ours, for it to begin. It ends when she is nearly abreast, or when her head swings more than four points from how she has been heading. Her head is judged as it is seen, because the watch's figure of her course is up to two minutes behind a turn. Once it has ended within reach of her guns it is over for that order, and he says it once an order.
  - **Measured** over the sham fight's seeds 1 to 24, by the demo's own orders, without the rule and with it. Won: 22, then 24. Our men put out of action: 897, then 754. Mean time of the fights won: 3,532 s, then 3,251 s. Time lying open to her raking fire: 3,700 s, then 3,909 s; within two cables, 1,288 s, then 1,879 s. By seed, our losses fall by 6 men with a standard error of 3.6, and the raking time rises by 9 s with one of 44 s, so neither is sure. Of the raking time 33 s falls while he is letting her up. Par is the same at every seed: the captain who fights it does not use the rule.
- **Nobody spoke of the frigate when it mattered** (the same play). The master now tells how long she needs to be up with us as it shortens: an hour, half an hour, a quarter, and within gunshot, each once (`src/orders/picket-friend.ts`). The time is judged by how the range has come down over ten minutes, because in a fight both ships turn every way. If he has given a time and she then comes no nearer for ten minutes, he says that too. He gives the fact and what it means, and no advice. With her guns on us Mr Ashby no longer advises putting people into a corvette that has struck. He names what can be done: fight the frigate, or get clear. With the corvette still fighting he says that there are two of them. His question "Shall we engage her?" came half an hour into her fire because our guns were busy with the corvette until then. That is left as it was: asked outright, he now gives the choice at once.
- **One `next` ran from 8.48 to 10.39** in a chase that gained nothing. The master now says, once, that we have been half an hour after her and are no nearer, in every level. If he had already said that she was leaving us, he says it half an hour after that. `next` stops for it, as it does for everything told of the frigate. That player's own `next`, replayed, now stops at 9.08 for the chase and at 9.42 for the frigate, who comes no nearer.
- **"Will bear on our starboard side in two minutes", twenty-five times in one fight.** The two ships circled, and each turn was a new coming. Now it is said again of the same side only when she has borne on the other side since, or a quarter of an hour has gone by (`SAID_AGAIN`, `src/orders/gun-reports.ts`). In the same fight, replayed, it is said fifteen times of the two enemies in nearly three hours.
- **What the frigate is, by stages** (the user, 2027-01-01: "From the telescope, the lookout would say 'I think she's a three master but I can't swear to it' or something similar. Then as she gets closer, she rises"). When she was nine miles and a half off, the master had counted her masts and read her flags. Now each thing is told once, when it can be seen (`nextStage`, `src/orders/picket-friend.ts`):
  - **A sail.** The masthead hails her, and two minutes later the lookout thinks that she is a three-master and won't swear to it. Till the next stage everybody calls her "that sail", and the time she needs is given only when she has been watched for three minutes.
  - **A frigate by her sails.** When her rig can be made out by the rule for every strange sail (`stages.ts`), about five miles and a half off in this weather, or at four miles by her height and spread, if she is end-on till then. There are two paintings of her through the glass, shown with the first stage and this one while the clock stands still (`night-pictures.md`).
  - **Her flags.** Read with a glass inside 3.3 miles, and nearer the more they blow along the line of sight. If ours had read the corvette's, Mr Ashby says that they are the same three. At two miles and a half with the flags still end-on, he says that he cannot make them out. She keeps them flying now till she is a mile from us, where she used to haul them down at three miles, before anybody could have read them.
  - The advice, the aim, the day's paper and the road home speak of a frigate, and of her signal, only if he was told. She fires no guns of her own: to windward of her, as we mostly are, they would not be heard at nine miles, nor their smoke seen.
- **The name nobody has read.** "The Hermine as she looks, sir", the master's word of what is shot away from her, and his word that the frigate had opened fire, gave the name of a ship that nobody had made out. All three now call her what our people know her as.

## Played from the page

Three mornings were played from the deck page alone, each to its ending on paper (`test/deck/e2e-picket.test.ts`, 2027-01-01), first against the stand-in for her class, and again with her own. **The two with a fight were picked:** they are mornings on which she can be stopped. They show that the level can be played through, and not how often she is taken.

- **Straight in to board:** up with her at 7.38, and she struck after forty-eight minutes. Ours at 8.35, with the frigate ten miles off, and away with her. Three killed and twelve wounded.
- **Lying off with the guns:** she struck after seventy minutes. Ours at 9.01, and the frigate gave up at 10.38. Four killed and sixteen wounded.
- **Let by:** over in seven turns, with what came of it.

What the page showed, and what was mended:

- **Mr Ashby's advice for getting away with the prize did not move our own ship.** "Signal her to follow us, then steer so, then make all sail" is read as three signals to the prize. Our course and sail now come first.
- **Three of his offers made no button.** An offer of more than twelve words makes none, nor does one with a colon in it. They are now written by steps, and a test holds that each makes its button.
- **The ending said that the frigate never came up,** on a morning when she had, and had struck the captain down.

Left as it is, for every level: an order for sail puts an end to "board her" or "keep station on her". The master says so, and the order must be given again.

## After she strikes: one thing after another (2027-01-01)

An independent player had sixty men in the prize, and was told to put his people into her. What is to be done now goes by stages (`prizeStage`, `src/orders/picket-aims.ts`), and the aim on the page and Mr Ashby's answer (`prizeAnswer`, `src/present/prize-answer.ts`) are both taken from the same stage:

1. Nobody is in her: a boat, or lay her aboard. With the frigate's guns on us (`frigateUpon`) neither is said, by the aim, by the cry that she has struck, or by the word that she is left behind: it is to fight the frigate or get clear, as Mr Ashby has it when he is asked (2027-01-02).
2. A boat is on its way, or our people are going through her: stay by her.
3. She is ours and has no orders: signal her to follow, and stand away. The course is the one the master would give.
4. She follows, and we have no way on: make sail.
5. Both are going: hold on until the frigate is out of sight, or until he is sure that nobody is after him. What the frigate does is told, and nothing is advised upon it.

Each order that he offers is one the parser reads, and a test gives them. Nobody cries out that she is close while our people go through her, while a rope holds the two ships, or for ten minutes after she is ours (`meantVessels`; the ten minutes are an estimate). "Make for Plymouth" is answered by `homeAnswer`. An aim is written to the captain, and is turned into an officer's words by `asOurs`, in every level.

## The fleet, and running down to it (T324, 2027-01-02)

The user, 2027-01-02: "The fleet must be run down to to be realistic, and presumably the frigate will not like that, and will want to pursue to prevent it". Until now the fleet was words: it was hailed a quarter of an hour into the fight, wherever the ships lay. Now it has a place, a course and a speed, and is seen only from where it can be seen.

**Where it lies, and why.**

- **The record.** Seventeen of the line came out of Brest and one was lost that night. Bouvet had nine with him at daybreak. That leaves seven whose place nobody wrote down, and they are ours to put somewhere. Like Bouvet, they stand to the westward so as not to be seen from Ushant, and turn for Ireland later.
- **The place.** At five minutes past seven they are fourteen miles from the *Pelican*, south and a little east of her. They steer west at four knots under their topsails, the speed of ships that wait for others. Bouvet's part ran five or six knots that day, with its course settled. By the hour at which most fights are over they bear south-southwest, twelve or thirteen miles off, which is where the corvette has been running all the time. The place, the four knots and the order they sail in are estimates.
- **The ships.** Seven two-decked ships in one line, two cables apart, and two frigates to leeward of them. If the wind is so far round to the west that they cannot lie west, they steer as near to it as they can.
- **The wind** is northerly, so they are to leeward of the fight, and it would take them most of the day to beat up to it. To look at them is to run down before the wind. To come away again is to beat, or to reach off to the eastward or the westward.
- **The frigate** is where she was, between eight and nine miles west of them: out on their weather bow, with the corvette farther out again.

**What is seen of it,** in air of ten miles, as before. The rule is the one for every strange sail (`stages.ts`), with a 74's height and her two rows of ports.

- **From the fight,** nothing. If the fight is carried a long way to the southward, what is there is seen.
- **At ten miles,** from the masthead and the deck alike, since it is the air that hides them and not the horizon: sails, and more than one.
- **Under six miles:** three masts to each, and so "a great number of large ships".
- **Under about four miles,** and not from ahead of them or astern: two rows of ports. They are ships of the line, and can be counted.

Each thing is told once, when it has been in sight long enough to be read, and the frigate is told first if she is in sight and has not been spoken of. The page draws the same ships at the same places, so what the captain sees through the glass is what he has been told.

**Too near.** Their frigates make sail for a stranger who comes within three miles, and he is told so. Within long gunshot of the line itself, a mile and a quarter, he is taken.

**What the frigate does.** Her business is that nobody shall look at the fleet and go home with it. If she sees the brig standing toward the fleet, she leaves whatever else she is about, unless the corvette is still fighting, and steers to get between. She does not give that up after three hours, as she gives up going to the smoke. Once the brig stands away she is as she was before. She acts upon what she can see and upon where she knows her own fleet to be. What comes of it is measured and not tuned.

**After the fight.** The morning no longer ends by itself when the fight is settled and the frigate is gone. Mr Ashby says how it stands, and the captain does as he likes:

- **He goes home.** "Head to port" or "head out to sea" ends the day, as everywhere. It is refused only while an enemy is still at him.
- **He runs down for a look,** with the prize or without her, and goes home afterwards.
- It still ends by itself when the *Pelican* is taken, and at dark.

**Mr Ashby's one suggestion.** If the captain stands to the northward, or gives the order for home, with nothing of the fleet seen and no frigate pressing him, Mr Ashby says once that he can hardly believe the corvette made such a racket for the sake of one frigate, and asks whether they might look a little farther over the horizon. He does not know what is there, and does not say that he does. A captain who gives the order for home again is obeyed, and nobody mentions it afterwards until somebody in London or Plymouth asks what was there.

**The corvette's papers.** If she is taken, Mr Lisle finds her captain's orders, and sends across a fair copy in English that he has made at the French captain's own table. They are the orders of a small ship, mostly about other things: water, prizes, neutrals, what to do in a fog. That she is to keep her station to windward of a squadron, and warn it by guns and by signal, is one article among the rest. Nobody points it out.

**What he brings home is what he saw.**

- **Nothing of the fleet seen.** With the papers, he knows that she was out on picket for a number of ships, and can only guess how many. Without them he has a corvette that made signals to somebody. His letter says so, and is read as a guess.
- **A great number of sail, or of large ships.** His letter says that, and that he could not say what they were.
- **Seven of the line, steering west.** As the road home has had it until now.

The letters and the people of the road home follow from these, and nobody in them takes a count for granted. A captain who let the corvette go by and saw nothing else has nothing to carry, and his morning ends on its own paper as it did.

## The morning, minute by minute

- **7.05.** The written orders are laid on paper. It is dark.
- **About 7.18.** A sail, two miles and a half off. Mr Ashby says that she is very likely a Frenchman, that she has seen us, and that she does not run. **First choice: stop her or let her by.**
- **7.27 to 7.33.** It is light enough to read flags. Hers go up and six guns are fired with no ball. Mr Ashby says it is strange, and that she may be signalling to somebody to the southward.
- **7.40 to 8.15.** They meet, or she runs by within long gunshot and the chase goes on. **Second choice: when to board. Guns first, and in when Mr Ashby calls her ready, is the clever way; to run straight in is possible and dear; to lie off and never board is as good as the first.**
- **7.45 to 8.30.** A sail is hailed from the masthead. The lookout thinks that she is a three-master; as she rises the master has her for a frigate, and says how long she will be; and her flags are read last.
- **When the corvette gives in:** our people must be got into her, over the side if the ships are fast together, or by boat. **Third choice: how long to stay.** The master says how the frigate comes on, and nobody tells the captain what to do about it.
- **Then** a signal to her to follow, a course away from the frigate, and the two of them run.

## How it ends

Each ending is told on paper.

- **Away:** she is his, and the frigate has given up or been out of sight for twenty minutes.
- **Left:** she struck and nobody was put into her, and the frigate has her again.
- **Retaken:** the frigate took her back, with our people in her.
- **By:** she got past him, or he let her go.
- **Taken:** the *Pelican* is.

## What exists, and what had to be made

- **Exists:** the open-sea fight with boarding (`hand-to-hand`), soldiers, the French captains' rules, prizes and prize crews, signals to a prize, the masthead's hails, the orders and endings on paper.
- **Made for this:** the corvette's run and her blank guns, the frigate that hears and comes (`src/orders/picket.ts`); what our officers see of it, the prize taken over and the endings (`picket-watch.ts`); their words (`src/present/picket-words.ts`); the level (`src/cli/picket-level.ts`).
- **Made for this and for any ship:** signal flags drawn on the deck page, in both views (`tools/deck/src/hoist.ts`). They run up to the end of her main topgallant yard on the side nearer the player, fly, and come down. They are drawn once her rig is made out; before that she is a far sail, and he is told of the hoist and cannot see it. A gun with no ball makes its smoke at her lee side, forward, and is heard. Her flags come down when she is brought to action.

## Steps

Each is test-first and landed by itself.

1. The run, the signal, the frigate, the prize and the endings, with their tests.
2. The level by name, with its orders on paper, help and the player guide, and a played test.
3. Played from the deck page: once running straight in, once lying off, once letting her by.
4. Her own class in place of the stand-in, and the short measures again.
5. The hoist and the blank gun drawn, in both views of the deck page.

## Chosen, open to the user

- **An enemy coming up astern is let come from either side of the wind**, if she will be up within twenty minutes. The user's rule of 2026-12-11 had the master turn toward her unless he held the weather gauge. That rule still stands for a ship coming on slowly, one not astern of us on our course, and one that is no armed enemy.
- **Why he is there:** he carries letters to Admiral Colpoys's rendezvous, eight leagues west of Ushant, and has lain there a night and found nobody. Then Plymouth.
- **The *Pelican* lies 22 degrees to windward of the corvette's road** at first sight. It is the place of an officer who waits for somebody, since he can come down to her from there. On the road itself she is held half as often, and lying hove to there never stops her.
- **Fifty soldiers are aboard** unless the level is started with `--soldiers 0`.
- **The frigate** is a 32 called the *Cocarde*, thirteen and a half miles off. That is out of sight from the masthead in this weather. At ten miles, by reckoning and not by measure, she would be in sight as the two ships met and up about an hour sooner with the wind north: near nine o'clock, and so upon a captain who was slow to win or slow over the prize. She gives up after three hours, because she is wanted in the chain.
- **She hears** a single gun at ten miles and broadsides at fourteen. Tyndall's trials (1873) had an 18-pounder heard at eight and a half to ten and a half miles on fair days, and at two on a bad one. The figure for broadsides is an estimate.
- **The prize crew** is twenty men when the ships are fast together, and five by boat.
- **Sight** is ten miles. The wind is drawn for each game, from north-west round to east-north-east, force 4 to 5.
- **The corvette taken is worth her signal book** in the ending's words, and nothing more until the roads are built.
