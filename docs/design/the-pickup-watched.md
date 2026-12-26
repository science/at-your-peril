# The pickup on a coast the week has roused: a prototype

2026-12-26. All week in mission 2 the officers warn that noise near Erquy will be paid for at the pickup. It is not true: the pickup never looks at the week's alarm. This is a trial of making it true, with
the people of [the cliff path](the-cliff-path.md). It is a level of its own. The career and the ordinary `pickup` are unchanged (the golden check). Whether any of it joins mission 2 is the user's decision.

**The verdict, before the detail: it is dull, and it should not go into mission 2 as it stands.** A roused coast makes the pickup later, and hardly more dangerous. One part is worth having, and is in "What I would do".

## How to start it

    npm start pickup-watched
    npm start pickup-watched -- --attention 0.7 --seed 3

By name only. `--attention` is Erquy's alarm at the week's end, 0 to 1 (`week-attention.ts`), and is kept in the game's log. Without it, it is 0.4: what the week's own rules leave two days after the battery there was blown up
(`raidedTwoDaysBefore`). `help pickup-watched`, or [the guide's page](../player/pickup-watched.md), gives the orders.

## What it is

A quarter to eight in the evening of the 6th of December 1796. The *Pelican* lies at an anchor a mile off the cove. The moon is a day short of the half, and sets at twenty-four minutes to eleven. The four who were landed are hidden among the rocks at the head of the beach.

**What the number sets** (`src/orders/cove-watch.ts`). Every figure is an ESTIMATE, chosen for what a district's officer would do with the men he has. The bands change at 0.3 and 0.5, where the week's own report changes its words.

- **Under 0.3, the ordinary watch:** one round of four men, resting twenty to forty minutes at each end. After a shot, soldiers in forty to sixty-five minutes.
- **0.3 to 0.5, uneasy:** two rounds of six, resting fifteen to thirty. Soldiers in twenty-five to forty-five.
- **0.5 and over, roused:** three rounds of six, resting ten to twenty. Soldiers in fifteen to twenty-five.
- **A picket at the cove,** a sergeant and eleven men by the path down: never up to 0.3, always from 0.7, and in between in proportion (one night in four at 0.4). They keep a fire until some time between half past nine and half past eleven, then sleep, with one sentry.
- **A light told of:** each showing of the friends' light that nobody answers may bring a company of thirty, by a chance of a fifth of what the alarm is over 0.2 (4 in 100 at 0.4; 12 in 100 at 0.8).

**What the four of them do** (`src/orders/cliff-pickup.ts`). They show no light while the picket's fire burns, nor for twenty minutes after it dies, and then only at every other time. They cover it for any lantern in sight. They come down when the
boat is on the sand and nobody is by, lie flat for a lantern, and get in one at a time, three minutes each. If soldiers come down they run for whichever is nearer, the boat or the rocks. If the boat goes without them they show their light again when they dare.

**What the captain is told.** The first lieutenant says what the week's signs come to, in words, as the night begins. The watch report the lanterns, a fire that does not move, and that it has gone out. The want of a light he must read for himself: the first lieutenant
says "They may have somebody near them that we can't see", and no more. Who was there comes afterwards, from those fetched, or in a letter.

## Measured

Six plans over the same 16 nights at each of four alarms (`npx tsx scripts/pickup-plans.ts`), each acting only on what is told on deck. Nothing was changed in the figures for what this showed.

**All four fetched, in nights out of 16,** at 0.2, 0.4, 0.6 and 0.8:

- **Send her at the first light and leave her, whatever is said:** 16, 15, 14, 13.
- **Call her off for soldiers** (two lanterns, or quick, or put out): 16, 16, 14, 13.
- **Send her only after a round has gone by:** 16, 15, 14, 14.
- **Wait for the moon to set:** 16, 16, 14, 13.
- **Draw them off, the jolly boat placed beforehand:** 16, 15, 14, 14.
- **Call her off for any lantern:** 16, 16, 1, 0. With three rounds there is always one, so she never gets them.

**The hour at which half of those nights were over,** leaving her: twenty to ten at 0.2, twenty to eleven at 0.4, nearly two at 0.6, twenty past two at 0.8.

- **The one plan that thinks about nothing does as well as the others.** Send her when the light shows, and leave her. No judgement of the captain's is worth more than one night in 16.
- **What the alarm costs is time.** At 0.6 the light first showed after midnight on 8 nights of the 16, and on one it never showed. While he waits there is nothing to decide.
- **What goes wrong is mostly not his to mend.** Seed 6 at 0.4: the light was told of, a company came and all four were taken; calling her off for soldiers saved them. Seed 9 at 0.6: the light first showed at twenty past five in the morning, and the picket's sentry saw the boat in the first grey.

**Why the picket does nothing.** I set the sentry to hear people at work within 200 metres, and he can see a working boat at about 185. That night is a neap tide, and the water's edge is never nearer to him than 300 metres. So in the dark he cannot
notice the boat at all. Of the nights I looked into where shots were fired, he saw her on one, seed 9, when the day was coming. I did not see that when I set the figures, and I have not changed them since. He was also set in the wrong place: a sergeant told to hold a landing place would post his man at the water's edge.

## The sentry put right

Decided on 2026-12-26, before it was built or measured, as a mistake of fact: a sentry set to watch a beach must be able to notice a boat on it. No other figure is changed.

- **How many.** The regulation of 1756 for the coast's militia gave a post four men to each sentry, and six where the post mattered, so that no man stood more than four hours (`docs/references/particular-service.md`, "The garde-côtes militia"). A picket of twelve therefore keeps **two
  sentries at a time**. I had written one. SOURCED for the militia of 1756; that soldiers in 1796 did the same is an ESTIMATE.
- **Where.** One stands over the sleeping men and the path up from the sand, as before: a picket surprised in its sleep is no use to anybody. The other is there to find a boat on the sand, so he is at **the water's edge**, and goes out and in with the tide. That people landing by night on this coast had to pass "les lignes de
  sentinelles" is SOURCED (Lenotre, in the same place). No source was found for where on a beach such a man stood: ESTIMATE.
- **How he walks.** He is one man and the cove has fourteen hundred metres of sand, on any of which a boat may land. So he walks all of it, from the rocks at one end to the rocks at the other and back, at the round's pace: about half an hour each way. ESTIMATE.
- **When.** From the start, fire or no fire. He is away from it and it does not blind him.
- **No lantern.** It would spoil his eyes, and show him to whoever he was looking for. So the ship cannot see him.
- **What he notices:** exactly what the one sentry could: a boat he can make out by the rule of sight, one minute in three; people at work at a boat within 200 metres, one minute in six.
- **What our people notice of him.** A man on the sand without a light is made out at 80 metres, as any soldier there is. Within that they do as they do for a lantern: the four lie flat, and the boat's officer lies still till he has gone by.

## Played by hand

- **Seed 5, at 0.4.** Two rounds, no picket. I watched both go by and sent her in between. She was on the sand 78 minutes, and I did not know why. (They had lain flat twice for lanterns. Her officer now says so.) Mild interest, then a wait.
- **Seed 9, at 0.6.** A picket. No light until 05:20. Nine hours of the clock with nothing to decide. **Dull.** I sent her in too late, and nobody warned me. (The first lieutenant does now.)
- **Seed 3, at 0.4.** The best of them. The light at eight; one lantern by at 20:39, the next due at about 21:05, and forty minutes to pull in. Sent then, she took the sand after he had gone by. It was a real sum with a right answer. But the measure says that a wrong answer would have cost nothing.

**Tense, dull or unfair?** Dull. It is not unfair: what goes wrong can be seen coming, or is said beforehand.

**Faults found by playing, and mended.** None of these touched the figures.

- The clock stopped for every lantern while nothing could be done.
- A lantern was taken for a man who could not have walked so far.
- "That lantern" was said with two in sight.
- The night was closed at daybreak with the boat still on the sand.
- Those in the boat were not counted when the rest had been taken.
- The letter said that the picket slept through a volley fired beside them.
- "What would you advise?" with the boat in had only a stock answer, here and on the cliff path.

## What I would do

1. **Do not put this level into mission 2.**
2. **Make the officers' warning true in the cheapest honest way:** on a roused coast their light comes late, or not that night, and the first lieutenant has said why. It needs only the alarm passed in. But it adds waiting to a mission that is already too slow, so it should
   come with the wait passed over: "Call me when it shows", and the next thing he sees is the light, at one in the morning. This build does that in one `next` where nothing can be done.
3. **If the beach is to be dangerous, two changes would do it,** and both are what a garrison would do: the picket's sentry walks the water's edge once the fire is out; and the pickup falls at any state of the tide, so that high water brings the boat close under the picket and low water hides her far out. Then *when* to send her has
   an answer that can be worked out, and being wrong costs something. Both would have to be built and measured before anyone promised that it is better.

## What the career would need, if it joined

- **The number passed in:** `pickupOptionsFor` (`src/cli/career-day.ts`) returns the week's last wind; it would add `attention: week.attention.erquy`. `CoveDay.attention` and the log's header carry it already.
- **`pickupLevel` to set the night up:** it begins at sea in the afternoon, and this begins at an anchor in the dark. The people would be drawn at dusk. All that has been tried here is a ship at an anchor in one place.
- **Some fetched and not others.** The career knows only "taken off" or not (`pickupEnded`). Two of four in the ship, one taken, or the boat lost with her crew would each need a line in the ledger and a letter.
- **The nights after:** he may come back on three more. The alarm would have to carry on from night to night, and fall if the coast is left quiet.
- **One account of the night:** `service-close.ts` already says at 0.3 that soldiers walked the cliff and the four lay in a wet ditch. The letter here must not contradict it.
- The deck page and the god view need nothing: both draw the lanterns, and the god view marks the picket and the people.

## Questions for the user

1. **Should the pickup answer to the week at all?** Recommended: yes, since the officers say so every morning. Otherwise their words should be cut.
2. **If so, by time or by danger?** Recommended: by time first (the light late, and why), with the wait passed over; danger only if the two changes above prove better when played.
3. **Should this level be kept?** Recommended: keep it by name until question 2 is settled, then keep it or take it out.

## What stands in for something

- The jolly boat is a point and not a vessel, as on the cliff path, and drawing them off costs nothing yet.
- The four go about as one body. The moon and the wide beach are the 6th of December's alone; other nights have not been tried.
- `three lights` does as little as it does on the cliff path.

## Files

`src/cli/pickup-watched-level.ts` (the level), `src/orders/cove-watch.ts` (the figures), `src/orders/cliff-pickup.ts` (the picket, the four, the boat fetching them), with `cliff.ts`, `cliff-boat.ts`, `cliff-watch.ts`, `cliff-aims.ts` and `src/present/cliff-words.ts`;
`CliffNight.pickup`. Tests: `test/orders/cliff-pickup.test.ts`, `test/cli/pickup-watched.test.ts`. The plans: `npx tsx scripts/pickup-plans.ts [plan...] [--attention 0.4] [--seeds 1-16] [--lines] [-v]`.
