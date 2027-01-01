# The Week Planned on the Chart, As Built (T290)

The plan, with the user's words, is `the-weeks-plan.md`. This page says how it is built. The first half was written before the code.

## The state that is kept

A week that goes by hours has `Week.hours`, and an older week has not. Nothing else tells them apart.

- **`at`** is the hour, counted from the midnight before the first day. Eight on the first morning is 8, and eight on the second is 32. One number is easier to add to than a day and a clock, and every rule below adds hours.
- **`day`** goes on as it was, and is worked out from the hour. A day of the week runs from eight in the morning to eight the next. A landing at two in the morning belongs to the day before, as it does now.
- **`legs`** is the plan: what is laid off and not done yet, in order. The leg that is being carried out is the first.
- **`here`** is where she is when she was stopped on a passage, between two places. It is absent when she lies off a place or in the offing.
- **`told`** is what has been told since he last gave the word to go on, so that a page loaded afresh can tell it again.

A week by hours has `three: {}` as well. That is the mark by which the newer rules are known: the feint, what is done with the dead, and no gales. Its three choices are not used where `hours` is there (`week-three.ts` asks for `hours` first).

**The end** is six in the evening of the 6th of December. It is the hour that the week has already as the last at which she may raise the cape (`AT_THE_COVE`, `week-day.ts`).

## The legs

- **`sail`** to a place, with an hour before which she is not to arrive, if he gives one.
- **`look`** at the landing, from well out or from close in.
- **`harbour`**, a look into a harbour, and **`show`**, the ship shown off a place. Both are as they were.
- **`wait`** until sunset, until it is dark, until the moon is down, until the tide serves, or until an hour.
- **`land`** the party against a battery, with the hours that he allows for it.
- **`boats`** sent in for a vessel.
- **`speak`**, a man put ashore with money at Le Portrieux (see "The jetty").
- **`home`**, back to the cove, and out of sight until she is wanted there. It is always the last.

A leg that is done at a place has that place in it. If the plan does not end there, the passage is laid off before it. If a passage is rubbed out, what was to be done at the end of it is rubbed out too.

He need lay off no more than the next thing, and the page says so (the user, 2026-12-31): `hintWords` over an empty plan, `untilWords` on the button and under the plan in the terminal (how far `carryOn` goes before it stops), `homeWords`, and `FIRST_PART` under the officers' plans. If what stops `carryOn` is altered, alter `untilWords` with it.

The way home is always reckoned, from wherever the plan ends, whether or not it is laid off. So the strip always shows what is left.

## What is worked out, and from what

- **Passages** are `passage` (`week-bay.ts`), from where the leg before ends, by the wind of the day that he is planning on. Those that begin on a later day are marked as reckoned by today's wind.
- **Sunset, dusk and dark** come from the almanac (`core/sky.ts`) and not from a table of hours: the sun's upper edge at the horizon, six degrees below it, and twelve degrees below it.
- **The moon** comes from the same place, and **high water** from `highWater` (`cutting-out.ts`).
- **A landing's time** is the march for that ground (`storming.ts`), the work, and half an hour in the boats each way.

## How it is carried out

`carryOn` does the legs one after another and tells each. At eight every morning the day turns, with everything that a day has done until now: the wind changes, the coast settles or does not, the patrols go out, the wounded mend, the dead are buried.

It stops where he is wanted:

- when anything has been done at a place, for he knows something that he did not;
- before a party or the boats go, to settle how it is to be done, or to leave it to them;
- when the wind has changed and something in the plan no longer fits;
- when there is nothing more laid off.

At every stop he may rub out and lay off again.

## The hours of a landing

`storming.ts` had three hours, and gave each a figure. The three are kept as points on a line, so that a landing at seven, at midnight or at four has the odds that it had. Between them the line is straight. What the light does is added to that, and is nothing when it is dark.

An older week asks for one of the three hours, and its odds and its words are what they were.

## What a look finds (T311)

The user looked at Bréhat from well out and was told nothing by it (2026-12-31). `src/exercise/week-look.ts` has what each landing shows: the ground of each place, from well out and from close in; the tide at that hour; the sea by that day's force; and what the first lieutenant makes of it. It is told after the report of the look, and stands in the place's notes (`looksAt`, read by `notesOf`).

- **It is worked out from the log,** and not kept. `tellLooks`, called as the career opens its week, puts it after an old report that had nothing in it.
- **Nothing said from well out may turn on how awake the place is,** for that cannot be seen from there. A test plays it both ways.
- **A figure altered in `SITES` must be altered here too:** the hours of the way up are in the words.

## The older weeks

- A week with `three` and no `hours` goes by three choices to its end.
- A week with neither has a choice every morning.
- No save is changed when it is read.

## The order of the landings

1. The clock and the legs, as rules with tests. Nothing in the game uses them yet.
2. The week by typed orders, behind an option, `--by-hours`, that is gone since: `npm start the-week` is by hours.
3. The chart's page: the list, the line and the strip.
4. Every new week in a career goes by hours, and so does the week begun by its name.

## As built (2026-12-30, WP1 to WP5, and WP7)

- **Where it is:** the clock in `src/exercise/week-hours.ts`; the legs, and what does not fit, in `week-legs.ts`; carrying out in `week-carry.ts`; what is said of a plan in `week-plan-words.ts`; the strip's blocks in `week-strip.ts`. The typed orders are read by `src/cli/plan-said.ts` and answered by `plan-flow.ts`. The page is `tools/scene/src/week/`: `plan.ts` (the list), `strip.ts` (the hours) and `sheet.ts` (the line on the chart).
- **The men sleep.** This was not in the plan. Without it, a captain who asked nobody could land the same men at the same battery four times in one night, and made from six to twelve raids in a week. A party, or the boats' crews, want twelve hours of being back aboard before they are sent again (`RESTED`). It is said beside the leg when it is laid off.
- **Tired men, and the same battery again (the user, 2026-12-30).** The twelve hours are no bar any more. Asked about them the user said: "yes - that's required or the consequences are dire of pushing the men (solidiers, marines, sailors) too hard." And of a battery that has beaten them off: "Trying the same battery twice is warned as reckless and yields severe casualities and failure." Both are now as a landing by daylight is: warned of when laid off, asked about once more with the boats alongside, and done at his word (`week-reckless.ts`). The boats' crews who are sent in for a vessel are under the same rule of rest. The figures are ESTIMATES (`TIRED` and `AGAIN` in `storming.ts`), set to those words: at Saint-Quay with sixty sound soldiers, late at night, a rested party is beaten off 5 times in a hundred and has 16 killed and wounded; one three hours and a half back aboard, 63 times and 44; at a battery that has beaten them before, 91 times and 45. At Erquy, played, tired men are heard on the climb, are worth half at the bank, and lose twice as many; and a battery that has beaten them has sixty soldiers in it, and stands to its guns. The officers never propose either thing. In whole weeks (600 seeds, `scripts/royalist-weeks.ts --by-hours`) a captain who does both destroys 1.13 batteries with fifty soldiers aboard and has 70 of his own killed and wounded; one who lets them sleep, and goes to another place, 2.05 and 26.
- **The hole in her bow costs a day.** A ship holed on the rock at the landing gives her first day to the carpenter, as before: the week opens at eight on the second morning.
- **When she is wanted, she goes.** If six in the evening of the last day comes with legs still to do, the master puts her head for the cove. No morning is turned after the last.
- **What the council settles** is laid off in legs (`layAims`), each landing at an hour that the officers would choose (`lateHour`): dark, with water for the boats, and off again before first light.
- **The raid on the Cap d'Erquy, played,** has the level's own hours, by day or by night as the clock is. The hours that it takes in the week are the reckoned ones.
- **What a look at the landing is worth (WP4).** By dark lanes to a place that nobody has seen, a party with none of the country in it never finds it 14 times in a hundred, and 5 with a moon, as before. Looked at from well out it is a little under half of that, and from close in about a seventh (ESTIMATES). Soldiers of the country always find the way. But whoever is in them, boats take half an hour longer in the dark to find a beach that none of our own people has seen. A place where they have landed before is known. So is Erquy, where the captain was in March. A look into a harbour tells as much of the shore beside it as a look from well out.
- **What a look costs.** Time, and daylight. From close in she is seen, as when she is shown off the place: they are the more awake that night, a corvette may be sent there, and if they were sitting up for her elsewhere they march there. The first lieutenant counts who turns out. From well out she is noticed one day in ten (an ESTIMATE), and he says so.
- **With no look before it,** a landing in the dark has one plain line beside it, from the first lieutenant, or from the master if there are soldiers of the country to show the way on shore. It is not marked as wrong, and nobody says what a look would win.
- **Where there is no room for a name on the chart** it is left out and shown under the pointer. The six places are written first.
- **The officers' plans in legs (WP5)** are `src/exercise/council-legs.ts`. `legsOf` lays a plan off as he who proposes it would: a look at the landing first, if nobody has seen it and she would only be waiting for the dark (the second lieutenant would not have waited to look); a day out of sight ends at eight the next morning. It keeps no more of the plan than fits, and `proposals` puts nothing that does not. Nobody proposes the anchorage, or to stand for a place overnight: those were ways to spend a day.
- **They give their hours** as they put a plan: when she would be off the place, and when the boats would go in. The master opens with the nearest and the farthest place by the hours, where he had said what could be reached by dark.
- **Looked at before it is settled.** "Pencil them on the chart for me" ends the council with nothing settled. The plans are kept in `Week.put` until she is under way, and the page and the terminal list them, each to be laid off by one press. His own, if he had one, is in the list. To carry out the one that is on the chart settles it, with whoever spoke against it, as if he had taken it at the table.
- **His own plan** may be put to them: "I have laid something off already. What do you say to it?" What does not fit is said first, by the man who says it on the chart, and then what there is against each thing in it. Three men speak at most, each once.
- **Settling a plan at the table replaces what was on the chart.** It was laid off after it until now.
- **By its hours:** the master speaks against a thing when it would leave fewer than six hours over (`NEAR_THING`, an ESTIMATE), or when the passage is more than six hours.
- **When they come:** once in a day, from first light until noon. The plan has them meet when one is to be made or no longer fits. That is most often at four in the morning, after a raid, and the paintings of the council have daylight in the skylight and breakfast on the table. So he waits for the morning, and calls them then.
- **A plan that was settled, on a later morning,** has no day of its own: whether there is time for it is for the chart. It waits only for the sea, or for soldiers that a fisherman has told of.
- **Tomorrow's sea is nobody's to know.** A landing laid off for a later day is no longer marked for today's sea.
- **Jev has two more meanings to choose from by hours:** asking for the plans on the chart, and speaking of his own. The recorded lines are all from weeks without hours, and none of them changed. New lines for these two wait for a paid run.
- **ESTIMATES:** half an hour in the boats each way; a look, half an hour from well out and an hour and a half from close in; a look into a harbour, an hour and a half; showing her off, two hours; boats sent in for a vessel, an hour and a half to three hours; a party that loses its way, four hours; how likely a landing by daylight is to be beaten off.

### The jetty (2026-12-30, WP7)

The user: "Maybe for one of the raids, the french royalist leader should have knowledge of a fishing dock that could be used to land troops near the fort, if the right fishermen's palms are greased? That would make it more feasible to raid that location first?"

**Where it is:** the arrangement, its hours and its dice in `src/exercise/week-jetty.ts` (`Week.jetty`); what a landing there is worth in `storming.ts` (`JETTY`, `SOLD`, `landsBy`, `seenAtJetty`), and its words in `storming-words.ts`; the leg `speak` in the same modules as the other legs. Tests: `test/exercise/week-jetty.test.ts`, and one played through in `test/cli/plan-flow.test.ts`.

- **One place.** The stone causeway of Le Portrieux, by the battery of Saint-Quay (`the-weeks-plan.md` has the sources). It is the best part of a mile from the guns, by a made road.
- **Who knows of it.** M. de Kergoat, if he is aboard; if not, Renouf. If neither is, nobody does. It is said once, at the first council that the captain hears to its end while the battery stands and there are two nights left. He says it as a thing that he knows. It is on the chart after that. Without a council it is never heard of.
- **Arranged on one night, used on a later.** A man is put ashore after dark: three hours (`SPEAK`). He asks for a day. The boats' crew who took him are not counted as having been ashore, so the twelve hours' rest is not begun again. By daylight, or in too much sea, he is not put ashore, and the captain is told why.
- **Three hours on each side of high water** (`SITES["saint-quay"].jetty.afloat`). By night in this week that is from dark until half past nine on the first night, and half an hour or so later on each night after it, until midnight on the last. On the first three nights there is water again towards morning.
- **The money is the captain's own,** five louis or twenty-five, taken once from what the career says that he has (`weekKept`, `Service.jettyPaid`). In the week played by itself it is a choice and nothing more.
- **Whether he has sold them is thrown for when he is paid.** The captain is told that a man who takes our money may take theirs, once, when the leg is first laid off. Nothing that he is told afterwards differs, whichever it is: a test holds that.
- **The sign that may be had** is from a boat sent in first, when the raid is settled: half an hour, and one boat more to be heard. If the man has sold them, she sees or hears it seven times in ten. What she reports is what is there. Seeing nobody is reported as that, and not as safe.
- **Sold is not ruin.** A guard fires at a few yards from behind the nets, and some parties win through it. If they land elsewhere on that night the battery is awake all the same, for it was told too.
- **Called back before anybody has landed,** the men are fit to go again, and the jetty may be used on another night unless soldiers were seen there.
- **Left to the first lieutenant,** he uses it if it has water, has it looked at, and brings them all back if there is anything wrong.
- **An older week** has no hours, and no jetty.

**ESTIMATES,** each with its reason beside it in the code: the hours; three hours for the errand; that he sells them thirty times in a hundred for five louis and ten for twenty-five, and up to twenty-five more on a roused coast; seven in ten that it is seen; and what the jetty is worth to a party, and costs it when it has been sold. None was changed after it was measured.

**What it is worth.** `npx tsx scripts/jetty.ts`, fifteen seconds: Saint-Quay, 4,000 nights, an ordinary coast, landing at seven in the evening, the guns to be burst, ten men with the boats. For each: destroyed in a hundred, then killed or left behind, and wounded. First with none but our own people, then with fifty sound royalists.

- **The strand:** 38, 5.2, 15.6; with fifty 67, 5.4, 16.4.
- **The northern cove:** 42, 4.1, 12.3; with fifty 72, 4.3, 13.0.
- **The jetty, if he keeps his word:** 51, 4.5, 13.7; with fifty 82, 4.4, 13.3.
- **The jetty, if he has sold them:** 13, 7.2, 22.0; with fifty 32, 8.9, 27.5.
- **For five louis, straight in:** 40, 5.3, 16.1; with fifty 67, 5.7, 17.5. Looked at, and called back if there is anything wrong: 37, 4.0, 11.9; with fifty 60, 4.1, 12.4.
- **For twenty-five louis, straight in:** 48, 4.8, 14.4; with fifty 77, 4.8, 14.7. Looked at, and called back: 46, 4.4, 13.3; with fifty 74, 4.4, 13.5.

So for five louis the jetty is worth no more than the strand, and less than the northern cove. For twenty-five it is the best way in. To look first saves men and not batteries.

**Found, and mended: the tide of a landing.** The plan reckoned the water at a landing about fifty minutes wrong for each day of the week that had gone, so that by the fifth night it was some three hours out. The raid itself had the right tide. `water` in `week-legs.ts` gave `waterAt` the hour of the day with a high water counted from the week's beginning.

**A landing over the dry sand** (the user's coordinating session, the same day). A place may be dry when they land, if the tide will have floated the boats by the time that they are back: they walk in over the sand, and the boats lie off and come in after the tide. The officers propose such an hour, and "until the tide serves" ends at one. The master says so beside the leg, with the hour at which there will be water and the hour at which the party would be back by the longer way (`sand` in `week-legs.ts`, `floatsAt`), and whoever puts the plan at the council says it too. It was marked as a fault until now. What still is one is to find no water both when they land and when they come back, which may be at the Roselier and not at Saint-Quay. By the shorter way they are back sooner, and may be before the water: the master gives that when the raid is settled. The walk over the sand is not reckoned in the raid's hours or its odds. It is some five minutes each way.

**The same 600 weeks three times** (`scripts/royalist-weeks.ts --came 0,50,120 --by-hours`), with 120 soldiers: raids, batteries destroyed, and our wounded. First with the tide wrong; then with the tide right, and no landing on dry sand; then as it is now.

- **The officers' first plan:** 2.06, 1.41, 3.7; then 2.07, 1.37, 4.1; now 2.00, 1.41, 3.5.
- **Looked at from well out, and landed at late:** 3.49, 1.97, 12.5; then 3.49, 1.86, 13.1; now 3.36, 2.06, 11.3.
- **No look, and landed at late:** 3.60, 2.12, 12.3; then 3.73, 1.99, 14.0; now 3.51, 2.17, 11.6.
- **Looked at from close in, and landed at late:** 3.04, 1.60, 11.9; then 2.32, 1.16, 9.1; now 2.64, 1.56, 9.7.
- **He who spares nobody:** 4.56, 1.28, 38.8; then 4.42, 1.26, 37.4; now 5.20, 1.10, 52.4. More of his landings are to be had, and he makes them.

With nobody aboard the officers' first plan destroys 0.89, then 0.88, and now 0.92.

### Whole weeks, before and after

`npx tsx scripts/royalist-weeks.ts --seeds 600 --came 0,50,120`, and the same with `--by-hours`. A raid is counted when a party was landed. Each line gives raids in a week, batteries destroyed, and our killed and wounded.

- **Three choices, the officers' first plan, a quiet coast:** nobody aboard 1.82, 0.90, 8.0 and 24.3; with 120 soldiers 1.79, 1.36, 0.7 and 2.8.
- **By hours, the officers' first plan:** nobody aboard 2.13, 0.91, 9.7 and 29.1; with 120 soldiers 2.00, 1.48, 0.9 and 3.4.
- **By hours, the nearest battery looked at by day and landed at late in the night, again and again:** nobody aboard 3.39, 1.18, 19.1 and 58.8; with 120 soldiers 4.03, 2.16, 4.2 and 23.4.
- **By hours, in the first dark hour and with no look:** with 120 soldiers 4.32, 2.00, 5.9 and 32.7.
- **By hours, at whatever hour he comes to it, by day too:** nobody aboard 3.06, 0.23, 25.7 and 77.6; with 120 soldiers 4.38, 0.82, 8.0 and 55.0.
- **On a coast that was warned, with 120 soldiers:** the first plan destroyed 0.90 by three choices and 0.86 by hours. A raid with every choice destroyed 1.19; the patient captain by hours 1.31.

**With the look worth something (WP4), by hours, a quiet coast,** and the same captain three ways, landing late in the night:

- **A look from well out first:** nobody aboard 3.31, 1.23, 18.9 and 57.8; with 120 soldiers 4.01, 2.11, 4.2 and 24.1.
- **A look from close in first:** nobody aboard 2.85, 0.94, 18.7 and 56.8; with 120 soldiers 2.65, 1.48, 2.4 and 14.3. The corvette comes to where she was seen, and one raid in three is given up for her.
- **No look:** nobody aboard 3.56, 1.26, 20.1 and 62.1; with 120 soldiers 4.08, 2.25, 4.2 and 23.2.

A look makes each raid the likelier to succeed (with nobody aboard, 37 in a hundred against 35), and takes time in which another might have been made. Over the week the two come to much the same.

**With the officers' plans in legs (WP5), by hours, a quiet coast.** The captains who lay off their own are not touched by it. The script takes the plan as `legsOf` lays it off.

- **The officers' first plan:** nobody aboard 2.11, 0.90, 10.1 and 30.2 (before it 2.14, 0.91, 9.7 and 29.0); with 50 soldiers 2.13, 1.43, 1.4 and 6.8 (2.00, 1.43, 1.0 and 4.7); with 120 soldiers 2.13, 1.49, 1.0 and 4.2 (2.00, 1.48, 0.9 and 3.4).
- **A raid whenever one is put to him:** with 120 soldiers 2.57, 1.70, 1.4 and 6.0 (before it 2.44, 1.68, 1.1 and 5.2).

They land a little oftener than before, one week in eight at Fort-la-Latte, and lose a few more for it.

**With fifty-seven landing (T289) where seventy did, by hours, a quiet coast.** With nobody aboard nothing moves.

- **The officers' first plan, 120 soldiers:** 2.13, 1.49, 1.0 and 4.3.
- **The nearest battery, looked at from well out, late in the night, 120 soldiers:** 4.06, 2.12, 3.9 and 21.9 (with seventy 4.01, 2.11, 4.2 and 24.1).
- **On a coast that was warned, 120 soldiers:** the officers' first plan 2.20, 0.90, 2.0 and 13.6; the patient captain 4.15, 1.31, 6.8 and 40.5.

So a captain may land four times in the week if he spares nobody. He then carries about two batteries, for twenty-eight killed and wounded if he looks first and thirty-nine if he does not, where the officers' plan has four. Those captains are rules in a script and not players: they go back to a battery that beat them off, and send in a party that is much reduced.
