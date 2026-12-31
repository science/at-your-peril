# Mission 2 played boldly by a newcomer, from the pages alone (30 and 31 December 2026)

One career, from the Fountain at Portsmouth to the last page of the mission, offline and with no graphics card. The player skims the papers, goes on when an officer advises against it, and wants to win: soldiers off, two batteries or a prize, and a clean pickup. Two hours and seventeen minutes at the clock on the wall. What stood in the way in Gorey and the raiding week was mended afterwards. The channel's night and the pickup had workers of their own, and what was found there was sent to them.

## What was played

- **To the deck:** 19 minutes. Laying off the entry on the chart, with the three ticks, was understood at once and is a pleasure.
- **The channel's night, twice.** The first was lost: "Shall we weigh?" was answered "yes", nothing was done, and the bar shut. The second brought off 84 hurt out of 180 waiting; one died, and 83 were landed. An hour and a quarter for the two.
- **Gorey and the first council.** Mr Sayle's plan was taken: the battery at Bréhat.
- **Thursday, three in the morning:** Bréhat blown up, one killed and three wounded, with the carronade in the launch. The best quarter of an hour of the week. She was then shown off Saint-Cast, a landing at Saint-Quay was put off, and a man was put ashore at Le Portrieux with twenty-five louis.
- **Friday** was lost to a strong breeze. **Saturday** a gun-boat was seen in Le Légué, and a second council was argued with.
- **Sunday, four in the morning:** the gun-boat not brought out, for she was on the sand (two killed, one wounded). **Half past seven in the evening:** Saint-Quay by the jetty, beaten off, with five killed and forty-two wounded of about sixty-nine.
- **Monday:** a second try for the gun-boat, left to Mr Sayle, failed. **Tuesday:** shown off Saint-Quay.
- **The pickup:** clean, from 18:30 to 21:50, all four in one boat. Then the farewell, the castle, the stair, Sir Edmund's letter, and under way.

One battery, no prize, nine killed, and 49 on the surgeon's list at the worst of it.

## Found in Gorey and the week, and mended

1. **The gun-boat was gone for at dead low water, and nobody had said so.** The council's plan put the boats alongside at an hour at which she sat on the sand, and the chart said only that it would be dark. The boats are now laid off for an hour at which she floats, and the master says so if it is put to another.
2. **The days were wrong for anything done before eight in the morning.** A raid at three on Thursday was dated Wednesday on the chart, at the council, in the scene and in the week's report; what had been seen at seven that morning was "on Friday". Days go by the calendar now, and what was seen the same morning is seen "this morning".
3. **The hour on the chart was not the hour in the scene.** The boats were laid off for two, and the only choice was "Three o'clock in the morning, then, as we settled it." It names the hour, and says how long it is from now.
4. **The tide was given for hours that had gone by,** at the raid and at the cutting out, and the moon was spoken of when it had set. They tell of the water that is to come.
5. **"With the last of the light, at seven o'clock in the morning,"** and "we hauled off before the light went" at noon.
6. **The hours to a place, asked at the council,** were not the chart's hours (ten and a half against fifteen and a half). They are reckoned the same way now, from where she is.
7. **A plan to lie in the offing,** put to him at six or seven in the morning, was for the hour or two until eight. It is for the day.
8. **In a sea in which no boat could land** the raid's leg also said that there would be water at the jetty, "if you mean to use it".
9. **"Land the party at the jetty" laid off a second raid,** and "use the jetty at Le Portrieux" and "show her" were not understood. All three are read. If the landing is laid off already, or nobody has spoken to the man who keeps the jetty, he is told so.
10. **The answer to a typed line stood below the foot of a low window,** so that nothing seemed to happen. It is brought into view.
11. **After a heavy loss nobody said that she had too few hands for another raid.** It was found when the next was laid off. The first lieutenant says it as they come back.
12. **"The man who did not come back"** had been brought off and buried that morning.
13. **The soldiers left on shore were "on that beach yet"** at the castle, and were "found there by the dragoons". They had gone back into the wood.
14. **Small words:** "I looked at that beach through the glass" when nobody had seen it by day; "blowing fresh again" when it was the first time; three plans told in one line with a comma astray; the same date written three times beside a place; Renouf's "you have not been to see about Saint-Quay" when the battery there had just been attacked and he meant the gun-boat; "the game goes on at the terminal" on the chart's page.

Each has its test: `test/exercise/week-newcomer.test.ts`, `test/cli/plan-flow.test.ts`, `test/scene/week-sheet.test.ts`, and the browser's `test/deck/e2e-week-hours.test.ts`.

## What a player would still stumble on

- **He does not learn whether the showing drew the soldiers.** Mr Sayle's plan was to be seen off Saint-Cast so that they would march there. At the raid nobody says whether they did.
- **The raid that nobody but the first lieutenant led is reported by the master,** with Mr Sayle whole and aboard, and Mr Sayle is not mentioned.
- **A day may be spent on the way to a landing that the sea has already forbidden.** At nine on Friday morning it could be seen that no boat would land that night, and it was said at half past seven in the evening. The leg on the chart is struck through in red, but the plan may still be carried out.
- **The words on the deck's page** are full of the pages' own answers ("> 2", "Your career").

## Where it drags, and where it is good

It drags in the pickup, between the boat's going in and her coming back: 100 minutes of the game and five at the clock, with one line in them. The lost Friday is the only dull day of the week, and it is over in a minute.

It is good in these places. The raid seen from the ship: lanterns, then muskets with no lanterns, and "They may have broken the lanterns, sir", which is kindly meant. The fisherman of the jetty, who counts the money twice. What was done being answered for later: the gun-boat was awake the second time, and the guard had been marched off the bridge at Lamballe because Bréhat had been blown up. And the chart's page itself: the legs, the strip of hours and the tides upon it were understood without reading how.

## Lines not understood, as they were typed

- The channel: "keep the rock and the mill in one"; "bring off the hurt first" (answered "Steer what course, sir?"); "send the cutter in once more for the soldiers"; "are they ready on the beach?"; "make north by west".
- The week: "use the jetty at Le Portrieux"; "show her"; and half understood, "land the party at the jetty" and "land the marines at the jetty". Mended.
- The pickup: "wait till the way is off her"; "send the cutter in with the light south by east"; "send the cutter in to the cove by the channel".

## For the user

1. **How heavy is a beating?** Forty-two wounded and five killed of about sixty-nine. The user's rule is five killed and fifteen wounded on the average, one to three, and more for a party that is beaten off (`TOLL` in `storming.ts`). The killed and the wounded are thrown for apart, each from half to half as many again, and so one night can come out at one to eight. The size of the loss is also near the most that the rule allows (`MOST`, four fifths of a party). Another newcomer found nearly all of the wounded on their feet again in four days. Recommended: keep the size of the loss, let one throw settle both so that they stay near one to three, and let half of the wounded stay on the list to the week's end.
2. **Are we to be told whether a showing worked?** Recommended: yes, afterwards and only as far as it was seen. The officer who led says that there were fewer in the guardhouse than he had looked for, or as many.
3. **Warned twice of a reckless raid:** when it is laid off, and again with the boats alongside. The rule elsewhere is that an officer warns once. Recommended: leave it, for the two may be two days apart, and the user asked for the second.
4. **Mr Sayle proposes showing the ship elsewhere so that the soldiers march.** Does that give away the clever way? Recommended: leave it. It is his plan to put, and the captain may alter it.
5. **Who reports?** Recommended: the officer who led, if he is whole, whatever his rank.
6. **The council's picture** shows chairs of a later make. Recommended: to be mended when that picture is next painted.
