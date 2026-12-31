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
- **`home`**, back to the cove, and out of sight until she is wanted there. It is always the last.

A leg that is done at a place has that place in it. If the plan does not end there, the passage is laid off before it. If a passage is rubbed out, what was to be done at the end of it is rubbed out too.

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

## The older weeks

- A week with `three` and no `hours` goes by three choices to its end.
- A week with neither has a choice every morning.
- No save is changed when it is read.

## The order of the landings

1. The clock and the legs, as rules with tests. Nothing in the game uses them yet.
2. The week by typed orders, with `npm start the-week -- --by-hours`.
3. The chart's page: the list, the line and the strip.
4. Every new week in a career goes by hours.
