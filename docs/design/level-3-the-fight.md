# Level 3's fight, as a level by itself

2026-12-31. The story is in `mission-3-plan.md`. This is its opening and its fight, built first as a prototype: `npm start picket`, by name only, in no menu and no career.
It begins at daybreak and ends on paper. It is to be played from the deck page alone.

## The user's shape

- At daybreak on 17 December 1796, about thirty-five miles west of Ushant, a French corvette comes down on the *Pelican*. She has run ahead of her fleet, out of its sight, and in the night the *Pelican* has come between. She wants to get past.
- The captain stops her or lets her by.
- She hoists a signal and fires guns with no ball. A frigate stands between her and the fleet and repeats the signal. The message gets through whatever the captain does.
- What is at stake is the corvette herself: taken, and sailed off with, before the frigate is up. The frigate comes over the horizon if the fight goes on too long. It is no fault if she has to beat up to it.

## What the French would have done

- **Running for her friends with an enemy in the way is what her own books told her to do.** Audibert Ramatuelle, *Cours élémentaire de tactique navale* (1802), art. 121: a ship that finds the enemy makes every signal needed, and goes back to her army even at the risk of being taken.
- **Ships between repeat signals, and add guns when flags may not be made out** (the same, arts. 119 and 120). Light vessels form a chain to the general (art. 127).
- **Not found:** the instructions given to the captains of this fleet. That they followed the books is supposed.

## What was measured

**Withdrawn, 2027-01-01: every figure in this section, and item 2 of the next, is to be taken again.** The level then began at a time before the game's own zero, which is eight o'clock, and a French captain takes his first look at zero. So until eight her captain gave no order, and she came straight down on the *Pelican*. That is why she was brought to action just after eight in every wind. The level now counts from the morning before, and her captain is awake from the first. In the first games so, one in each of four winds, she bore away about fifty degrees on sighting the *Pelican*, lost nothing toward her friends by it, and passed 8 to 14 cables off a captain who steered to meet her. She was never brought to action. The fights below all began from the false meeting.

`npx tsx scripts/picket.ts` plays it with coded captains. The corvette here is a stand-in: the *Pelican*'s own hull with a French crew and the *Pelican*'s guns. Her own class is being made, and these figures are to be taken again with it.
The samples are small: one game for each wind and plan, and ten different fights with three different French crews. They show the shape and not the odds.

**Her run past him.** She is first seen at about 7.28, three or four miles off, and she sees him in the same minute.

- **He goes to meet her:** they are within three cables (600 yards) of each other at about 8.00, and she is brought to action between 8.03 and 8.09. This was so with the wind north-west, north, north-east and east-north-east, at 16 knots.
- **He holds his old course for ten minutes first:** he still meets her, in the same four winds.
- **He lies to and waits:** she passes two and a half to three miles off and is gone between 8.01 and 8.41. He never gets a shot.
- **In a strong wind it is less sure.** With 19 knots from the north-west she once passed him at three and a half cables and was not stopped. In another game on the same wind, after a change to the level, she was.
- **How she passes:** she steers straight for her friends and gives way only when he is close. With equal speed, no course that still takes her home keeps her out of his reach.

**The frigate.** She starts thirteen and a half miles to the south-south-west, and turns toward the sound of guns.

- **Seen from the masthead** at 7.45 with the wind north-west, 8.13 to 8.15 with it north, and 8.23 to 8.28 with it north-east. So she is hailed in the first twenty minutes of the fight, or, with the wind north-west, about a quarter of an hour before it.
- **Her speed to the smoke:** with the wind north she makes good about three and a half miles an hour, because she must beat. Left alone with the prize, she was within gunshot of her at 9.48, an hour and fifty-five minutes after she first turned.
- **The quickest way to meet her** is to chase the corvette south in a strong north-west wind. That fight ran down on the frigate, and she was within gunshot forty minutes after she was first seen. (She then began a mile and a half nearer than she does now.)

**The fight.** The wind was 14 knots. Each line is how long it took, the *Pelican*'s seamen killed and wounded, and how far off the frigate was when the corvette gave in.

- **Lying off with the guns:** 10 minutes, 3 men, 9.5 miles. 11 minutes, 11 men, 9.3 miles. 19 minutes, 3 men, 7.1 miles. 22 minutes, 8 men, 9.6 miles.
- **Running straight in, no soldiers:** 16 minutes, 21 men, 8.8 miles. 25 minutes, 7 men, 5.9 miles. 16 minutes, 13 men, 9.8 miles, and this one was carried by boarding.
- **Running straight in, fifty soldiers:** 28 minutes, 13 men, 7.8 miles. 18 minutes, 26 men, 5.9 miles. 16 minutes, 24 men and 7 soldiers, 9.9 miles, carried by boarding.

**Sailing off with her.** With twenty men put into her and the two brigs steering east or so, close to the wind, they made seven to eight knots. The frigate stayed nine to ten miles astern and gained nothing. She gives up three hours after she turned, and then the day is won.
Twice the prize was never secured: nobody was put into her after she struck. In both, the coded captain had been wounded and his order for the boat was not carried out, which is a fault of the script and not of the game.

## What does not work as hoped

1. **The frigate is a threat more than a danger.** In none of these fights was she within five miles when the corvette gave in. She matters to a captain who is slow to take possession, who leaves the prize, or who chases south.
2. **Lying off was not slower than running in.** The earlier measure of forty fights each way (`boarding-while-fighting.md`) had the guns alone taking an hour. Three crews are too few to overturn that. It must be measured again with her own class, whose guns throw a lighter shot than these.
3. **The choice to let her by costs nothing that the player can see** in the level alone. The ending can only say what he did not learn.
4. **Nobody could say that her signal had been answered** until the frigate was seen. Ours would not hear the frigate's guns from twelve miles to leeward.

None of these has been tuned away. The first is what the user asked for: she appears if the fight goes on too long. So she stays where she is, and the master tells what is seen of her, how far off, and when she would be up, and advises nothing. For the third, the ending says what came of it: the soldiers landed at Plymouth, and some days later what the corvette had been looking out for. Then the morning is offered again. There is no score and no scolding.

**Played as a player would type it, by a captain who takes what Mr Ashby offers and no more,** two games went quite otherwise. In one she struck after five minutes, her captain shot and six of ours hurt. In the other it took ninety-nine minutes and forty-eight men, and the frigate was eight miles off when she was ours. So the coded captains above fight it better than a plain player may.

## The morning, minute by minute

- **7.20.** The written orders are laid on paper. It is not yet sunrise.
- **7.27.** A sail. Mr Ashby says that she is a French brig, that she has seen us, and that she does not run. **First choice: stop her or let her by.**
- **7.28 to 7.33.** Her flags go up and six guns are fired with no ball. Mr Ashby says it is strange, and that she may be signalling to somebody to the southward.
- **About 8.00.** They meet, or she is past. **Second choice: lie off, or run straight in, with the soldiers or without.**
- **7.45 to 8.30.** A sail is hailed from the masthead, flying the same flags. The master says how long she will be.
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

- **Why he is there:** he carries letters to Admiral Colpoys's rendezvous, eight leagues west of Ushant, and has lain there a night and found nobody. Then Plymouth.
- **Fifty soldiers are aboard** unless the level is started with `--soldiers 0`.
- **The frigate** is a 32 called the *Cocarde*, thirteen and a half miles off. That is out of sight from the masthead in this weather. At ten miles, by reckoning and not by measure, she would be in sight as the two ships met and up about an hour sooner with the wind north: near nine o'clock, and so upon a captain who was slow to win or slow over the prize. She gives up after three hours, because she is wanted in the chain.
- **She hears** a single gun at ten miles and broadsides at fourteen. Tyndall's trials (1873) had an 18-pounder heard at eight and a half to ten and a half miles on fair days, and at two on a bad one. The figure for broadsides is an estimate.
- **The prize crew** is twenty men when the ships are fast together, and five by boat.
- **Sight** is ten miles. The wind is drawn for each game, from north-west round to east-north-east, force 4 to 5.
- **The corvette taken is worth her signal book** in the ending's words, and nothing more until the roads are built.
