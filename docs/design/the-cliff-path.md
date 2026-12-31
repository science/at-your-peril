# Lanterns on the cliff path: a prototype

2026-12-26. Built overnight as candidate A of "The two hours with the boat away" (`docs/review/overnight-2026-12-25.md`), for the user, who found the secret
mission "boring to sail ... it's not fun and it should be fun". It gives the captain something to decide while his boat is on the beach. It is a level of its
own: nothing in the `landing` level or in the career has changed. Whether it joins mission 2 is the user's decision.

## How to start it

    npm start cliff-path

By name only; it is not in the level menu. `--seed N` plays the same night again. `help cliff`, or [the guide's page](../player/cliff.md), gives the orders.

## What it is

Seven in the evening of the 29th of November 1796, dark, no moon. The *Pelican* lies at an anchor a mile off the cove with the four passengers. There is no lugger. The friends
show their light at a quarter past seven. A path runs along the top of the cliff, and the points hide it from the beach. So the ship sees a lantern on it long before the boat does, and
that is why the decision is the captain's.

**Who walks it** (`src/orders/cliff.ts`), drawn by the seed before the night begins:

- The round, every night: four men, one lantern, at a stroll, between the west post and the watch-house, resting twenty to forty minutes at each end.
- An officer, on one night in two, once, from the west: one lantern or two, quicker. One in three covers his light near the cove, to take the posts by surprise.
- A company, on one night in two, setting out within the hour after the friends' light first shows, because somebody saw it: thirty men, two or three lanterns, quicker still. Three in four
  cover them four cables from the beach. They go down on to the sand and stay an hour.

**What the captain is told** (`src/orders/cliff-watch.ts`, `src/present/cliff-words.ts`): how many lanterns; which way; after five minutes how fast, out by up to 15%; when one goes behind the
land, or goes out; and whether the round is due. Never whose they are. Of the boat he knows her officer's flashes, one on the sand and two when all are out, and the clock. The truth comes afterwards, in a letter from Jersey.

**What he can do:** leave her; show one light, and she comes off with whoever is still in her; send the jolly boat along the shore to draw them away with a blue light and muskets; or show three lights, lie close.

**What follows from the world:** one passenger over the bow every three minutes; each then has the sand to cross, 144 metres of it at seven and 312 at nine, and is not safe till he is off it. The boat's officer lies
close for any lantern near him, and shoves off if men come down (`src/orders/cliff-boat.ts`). The boat is seen by the game's one rule of sight. A company that sees her runs at her and fires. If nobody was landed the friends show their light again,
unless soldiers have driven them off: so the light, or its absence, is news of the beach.

**Every figure here is an ESTIMATE.** No source was found for the hours, numbers or pace of a night round on that coast. The figures were set before the first night was played, and none was changed after. Two were changed before it, and **one of them was a choice for the sake of play**: the company sets out within the hour after the light. I had first
written half an hour to two and a half hours, and by the clock a prompt captain would nearly always have been gone before they came. Nothing in the period says which is likelier. The other: some companies do not cover their lanterns and some officers do, since as first written the lights going out would have named
the company every time.

## Measured

Eight plans over the same 24 nights (`npx tsx scripts/cliff-plans.ts --seeds 1-24`), each acting only on what is told on deck. Soldiers came on 11 of the nights. "All four" is all four passengers safe inland. "Taken" counts passengers over the 24 nights. "Roused" is nights on which the coast was roused.

- **Leave her,** whatever is said: all four on 14 nights; 6 taken; roused on 9.
- **Call her off for any lantern coming:** all four on 10; none taken; roused on 2.
- **Call her off when the lanterns go out:** all four on 13; none taken; never roused.
- **Draw them off** when two or more come quickly, or go out: all four on 14; 6 taken; roused on 13. The jolly boat gets there too late.
- **Draw them off, with the jolly boat put off the point beforehand:** all four on 17; 1 taken; roused on 13.
- **Work the sum** (their time to the beach against the boat's), and call her off if it does not come out: all four on 14; none taken; roused on 4.
- **Work the sum with the jolly boat placed:** the same; it hardly ever came to using her.
- **Do not send the boat until a lantern has gone by, or an hour has passed; then work the sum:** all four on 17; none taken; roused on 2.

**Once the boat has gone in, no one answer is always right.** Leaving her was best on 14 nights: the 13 without soldiers, and one on which she was away before they came. Drawing them off was best on 4 (seeds 3, 6, 19 and 20), and only with the jolly boat placed beforehand:
15 people got inland, against 3, with 6 taken, if she was left. Calling her off was best on 5 (13, 16, 21, 23, 24), when soldiers were on the sand before anyone could be landed. On the last, 11, the friends were driven off before they ever showed their light.

**But the best plan of all is made before that: wait before sending her.** It costs nothing in this level but an hour of the clock, and it takes most of the danger away. It is not always right (it lost seeds 2 and 22, which a prompt captain won), but it is the plan that I would follow. I have not changed anything to
prevent it. A cause that would do it honestly: soldiers come because somebody has *seen the friends' light*, so each showing that goes unanswered should add to the chance of them. At present the chance is the same however long it shows. That is a question for the user, below.

**What waiting costs already.** The ebb is in the level and reaches it: a passenger put ashore at eight is off the sand in seven minutes, at nine in nearly nine, at midnight in nearly thirteen; and the boat, dried by it, is hauled down. An hour's wait therefore adds about two minutes to each passenger's danger, which is
too little to outweigh what it avoids. After midnight the flood shortens the walk again. **What does not reach it:** the friends' light shows every ten minutes until it is answered, and nobody ashore counts how often. That cost would be a true one, and it is missing.

**Drawing them off is too cheap here,** because this level does not count what a roused coast costs. The career has the means: the week keeps each district's alarm (`src/exercise/week-attention.ts`), and noise at Erquy, the cove's own district, counts against the pickup. If the level joined mission 2, that would be the price. It is not built.

**Since T288 (2026-12-30) the cutter is much quicker, and these figures are of the slow one.** The beach lies dead to windward. She took 58 minutes to pull in to it, because the wind was counted against her twice, and she takes 25 now. Sent at the first light she is therefore often off the sand before anyone comes. Three of the plans were measured again over the same 24 nights:

- **Leave her:** all four on 17 nights, where it was 14; 4 taken, where it was 6; roused on 4, where it was 9.
- **Call her off for any lantern coming:** all four on 11, where it was 10; none taken, and roused on 2, as before.
- **Call her off when the lanterns go out:** all four on 14, where it was 13; none taken and never roused, as before.

At seed 3 she is now on the sand by four minutes to eight, half an hour before the lanterns go out, and has one of the four ashore when they do. She had not reached it before. The nights below were played with the slow boat.

## Played by hand

Three nights, seeds 1, 2 and 3, without knowing what was drawn; seed 3 two ways.

- **Seed 1: quiet, and a little dull.** One lantern, the round, twice. The one judgement was easy, and it was right.
- **Seed 2: good.** The round went by, and five minutes later two lanterns came the same way, quickly. "So this isn't the same man." Half an hour by the watch against the twelve minutes that the boat wanted: I left her by that sum. She made her two flashes at 20:30 and the lanterns went out at 20:32, four cables from the beach.
- **Seed 3: tense.** Three lanterns, quick, going out at 20:26, over the beach by 20:38; the boat took the sand at 20:29. Called off, she brought all four back. Left, she was fired on, three were ashore and the count was taken.

**Tense, dull or unfair?** Tense on the nights when somebody other than the round comes while the boat is in: 10 of the 24 with soldiers, and a few with the officer. On the rest it is one easy judgement and a wait. The wait before the friends' light, and the pull in, are as long as they were.
It was unfair in three places as I first built it, and those are mended: the officer lay on his oars and drifted away for a lantern half a mile off; a boat called off while still alongside went in all the same; and nobody told the captain how long those landed take to be off the sand, on which the sum turns.

**A newcomer's verdict** (a fresh agent, seeds 3 and 19): it would not play the level again as it stands, and would play the patrol lugger again. The first twenty minutes of lanterns gripped it; then it was bored, since to call her off is safe and free. Told in full in the overnight notes, with what was mended after it.

## Questions for the user

1. **Should each showing of the friends' light that we leave unanswered add to the chance of soldiers?** Recommended: yes. Then waiting to watch the cliff has a price, and it is a real choice against going in at once.
2. **What should a roused coast cost?** Recommended: in the career, soldiers at the raid and at the pickup. Until it costs something, drawing them off is too good.
3. **Should this join mission 2's landing?** Recommended: only after a night's play, and then on some nights and not all, with the lugger or instead of her.
4. **Is the letter afterwards right,** or should he never learn who they were? Recommended: keep it; without it he cannot learn to judge.

## What stands in for something

- The jolly boat is a point that moves, not a vessel: she needs no hoisting out, cannot be seen or taken, and the stream does not touch her.
- The coast roused costs nothing yet but the soldiers it brings, forty to sixty-five minutes after. In the career it would count against the raid and the pickup.
- No musketry of ours, and no guns.
- `three lights` does little, because the boat's officer lies close of himself for anything he can see.

## Files

`src/cli/cliff-level.ts` (the level), `src/orders/cliff.ts`, `cliff-boat.ts`, `cliff-watch.ts`, `cliff-aims.ts`, `src/present/cliff-words.ts`; the intent `draw-off`; `World.cliff`. Tests: `test/orders/cliff.test.ts`, `test/cli/cliff-demo.test.ts`. The plans: `npx tsx scripts/cliff-plans.ts`.
In the god view each party is a mark with its name, filled while its lantern shows.
