# Mission 2's Week as Three Choices (T260)

The user, 2026-12-28, by interview: "Three choices (Recommended)": three mornings that matter, with the other days passing in a few lines. It changes how `the-week.md` is played, and not the days, the dates, the weather or the dice.

Status: designed 2026-12-28 while the user was away, on the user's word to go on with the mission. What is marked "Decided here" may be overruled.

## The rule

1. **A choice is two days' work** (Decided here). The captain chooses on the first, third and fifth mornings. The pickup's date stands.
2. **It is done on the first of its two days that allows it.** Near, and with the wind right, it is done today, and the next day passes. Too far for today, or with too much sea for a boat (or, in a week begun before the 29th, the wind on the land), she stands for it, and it is done tomorrow. So nobody spends a choice on getting there: "stand for Bréhat all day and all night" is no longer a thing to choose, but what the master says it will take.
3. **If neither day allows it,** the choice is spent, and the officer says why. The master says beforehand what he thinks of the chance, by this morning's wind alone. He does not know tomorrow's.
4. **How a raid or a cutting-out is done is settled on the day it is done,** as now: played, settled with the officers, or left to chance. If that is the second day, the morning opens on that question alone, with her off the place at daylight. There is no chart to choose from, and no council. He may still call it off.
5. **Looking into a harbour takes one day,** and what is found there may be tried for on the second. The officer asks, yes or no. So a look can lead to something, and is not a third of the week spent on news.
6. **The day between is told in one to three sentences** with the evening's report: her wounded mending, the dead buried, the soldiers sleeping on the deck, what was seen on the coast. No question is asked.
7. **The last choice's days end with her going back to the cove.** The hours too late for the passage home are kept from him as now (`tooLate`).

## What it changes

- **The state.** A new week says that it goes by three choices, and keeps what is in hand (the choice given, not yet done). A week in an old save, which says nothing, goes on a choice each morning.
- **The chart:** what may be done at a place is offered if either day would serve. The reason stands beside it: "off it at daylight tomorrow".
- **The council** is offered on the three mornings. Its plans, objections and lines count the choices as well as the days. No line may promise "tomorrow" what the next choice cannot do till the day after.
- **The end of the week** tells what was done in three heads, and not in six lines of which three are "lay in the offing".
- **The attention, the patrols, the warships and the wounded** go on by the day, as they do now.

## The feint (T278, as built 2026-12-29)

The user: "the best strategy, which can come up in war council, is conduct a surprise raid, then show the ship in on another location but don't raid it, then conduct a second raid in a different location. This scatters the defenses and confuses the defenders. Without that middle showing of the ship, the second raid should be harder." By interview: half as hard as a warned coast, which is one fifth less likely to succeed and half as many killed and wounded again.

- **The rule is `src/exercise/week-feint.ts`,** read from the week's log and kept nowhere. After a raid that was heard (carried, spiked, beaten off, or called off when they had been seen) every battery sits up for her (`sitUpFor`), and quiet days do not end it. She must have been shown since, and seen, at a third place: neither where the last raid was nor where the next is to be (`drawnTo`). Then there is no penalty.
- **What it costs.** On any battery but Erquy's, twenty times in a hundred those who sat up stand the party off, whatever the plan, and the killed and wounded are raised (`SAT_UP`, `SITTING_COSTS`, `storming.ts`). That holds for a night settled by the captain as for one left to the officers. At Erquy, left to chance, four fifths of the chance and the same losses (`week-day.ts`). The dice are drawn last, so no other die of a night is moved.
- **Never counted twice.** The noise of the first raid had raised the attention of the other districts already. While the rule holds, that part is taken out of it (`noiseCounted`), but not at the place that was raided itself, which knows her. On a coast that was warned the warning's own rule stands alone.
- **Weeks with a choice every morning,** in older saves, have none of this. 
- **A look into a harbour is a showing** (the user, 2026-12-30: "the people ashore see her either way"; `seenOff`). Every look is by day. With the coast sitting up, nobody at the council speaks against a look at a third place for waking them (`lookDraws`), and whoever proposes one says what it is worth.
- **At Erquy, played by the captain** (the user, 2026-12-30; `raid-warned.ts`, `RaidLevelOptions.sitting`), it is the half of a warned coast by causes, and no factor: half as many men again in the battery, and awake. The figures are in `batteries.md`, "Erquy sitting up for her".
- **The council.** The first lieutenant puts all three parts of it on the first morning, and after a raid the two that are left; the master puts it if he is hurt, and the second lieutenant would go straight in. A raid with no showing before it is spoken against (`sitting-up`). At the chart the first lieutenant says so once, before the raid is settled, if it was not heard at the council. The evening's report says that they had been sitting up, or that half the guard had been marched away.

**Measured** (`npx tsx scripts/feint.ts --seeds 1500`: about 6,600 second raids of each kind, at five pairs of places, her people made whole between, so that only the coast's watch is measured). A second raid against one with no other before it, with 120 soldiers aboard:

- **Before the rule** the attention alone gave next to nothing: straight after a raid, destroyed 1.02 times as often, 1.07 times the killed and 1.09 times the wounded; with a showing at a third place between, 0.98, 1.04 and 1.04; shown where the second was to be, 0.95, 1.12 and 1.12.
- **With it, straight after:** 0.84, 1.52 and 1.58. After two quiet days: 0.80, 1.51 and 1.57.
- **With it, shown at a third place between:** 0.99, 1.04 and 1.04. Shown where the second is to be: 0.77, 1.64 and 1.71.
- **With no soldiers aboard,** straight after: 0.85, 1.34 and 1.38. The losses fall short of one and a half times, because a small party cannot lose more than it has.
- **On a warned coast** nothing is added: 1.00, 1.04 and 1.05.

**Three whole weeks beside each other,** as they fall out with the weather and the losses of each raid felt in the next (1,000 weeks, 120 soldiers):

- Raid, showing, raid: 1.39 batteries destroyed, 8.2 killed or missing, 22.3 wounded.
- Raid, raid, and quiet: 1.35 destroyed, 9.8 and 27.7.
- Three raids, the last near the cove: 1.83 destroyed, 15.7 and 44.6.

So the feint is the better way to two raids, but by a little, for only the second is helped. Three raids destroy more than either, at twice the men. It is reported and not tuned.

**No gale.** A week of three choices has neither blow in it (`drawWeather`, `week.ts`). The week is drawn as it was, so every other day of a seed is what it had been, and on the day of the blow there is the ordinary wind that would have blown. "Ride out the blow" is therefore never offered in such a week, and is gone from the help and the player's page. The choice and its words stay in the code for the older weeks in saves. A week of three choices begun before 2026-12-29 keeps the weather that it was drawn with.

## How it is known to be right

- No line of the week, its council or its report says anything untrue of the two days (read whole weeks: a dozen seeds, by the first plan, by raids, and by looks).
- A choice made is always either done or accounted for.
- `npx tsx scripts/royalist-weeks.ts`, with 0, 20, 50 and 100 royalists: raids, batteries destroyed and losses for a week, before and after. They are reported and not tuned. The first raid of a captain with twenty must cost him so many that he has few for the second, which is the user's point about the safe way.

## For the user

- Is two days for each choice right, or should the three be on days of the captain's choosing?
- **Does looking into a harbour count as showing her?** She is seen there too. Only a showing counts now, since that is what the user named.
- **A raid at Erquy does not make the pickup any harder today.** The officers say that it will wake the cove, and there are soldiers on the cliff in the report and in the story afterwards; but the night of the pickup takes only its wind from the week. Should it be harder, or should the officers say less?
