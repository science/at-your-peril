# Mission 2 played whole, the night of the 28th (28 December 2026)

An agent played the finished shape of the mission (`docs/design/mission-2-finished.md`) in Chromium, from the page alone, offline. Each step was decided by what the page showed.

**One thing was not a newcomer's.** Before playing I had read the first section of the play sheet, and a note naming the plan of putting to sea while the boats still fetch men, to be met outside. I used it in the first play. The last section but one says what in the game points to it.

## What was played, and how each ended

**1. The whole mission, the ship taken into the pool** (about an hour).

- The four were landed unseen, and 98 of the 120 royalists brought off. Twenty-two were left: some shot at Saint-Brieuc, the rest marched to Brest.
- The week: the batteries at Saint-Quay and Bréhat were both blown up. The gun-boat was tried and not taken (six wounded). A blow was ridden out in the cove. None of ours was killed. Two Bretons were, and 96 went home.
- The pickup brought back all four between half past six and a quarter to ten.
- D'Auvergne was grave about the log and what was not in it. Sir Edmund wrote "the best letter I have had about one of my commanders this year", and it was burned as he asked.

**2. The landing again, anchored outside, and the first choice of the week.**

- Four landed; 22 brought off, which was all who came down; 98 left in the wood. Over by eight minutes past eight.
- The battery at Bréhat was carried all the same: two of ours wounded, one Breton killed and four wounded, seventeen fit.

**3. The landing played badly, three ways.**

- **In too early.** Warned three times in two minutes, in plain words, then aground at three o'clock. She came off, went in again in the dark and grounded again. The four were landed at last, near four in the morning. None of the 120 came off.
- **Never in at all.** Called back three times, then told at nine that the friends had gone home. "The service has failed", and the 120 are shot. It is clear why. The night is offered again from the afternoon.
- **In at six knots, neither steering nor anchoring as told.** Warned each time, then aground from four o'clock. "The night on the sand": the four still aboard and nobody brought off.

**Is it fair?** Yes, as far as the grounding: he is told in time, more than once, and what to do about it. After it, the game fell silent or talked nonsense for hours. That was the worst of what I found, and it is mended below.

## Mended

On the sand, or at the end of a cable:

- **One question silenced everybody.** "Shall I darken ship?" was left unanswered, and from then nobody spoke for hours: not of the friends' light, which showed for three and a half hours, nor of getting her off. That question now gives way to any that matters.
- **The friends' light is spoken of,** and that the boats can go in from where she lies.
- **A ship held fast is not tacked.** She was "in irons" on dry sand for twelve hours, with the master box-hauling her every half hour and the leadsman calling "No water!" every five minutes.
- **She lay two hours and twenty minutes tied to her own stream anchor,** trying to sail away, and nobody said why. The master now offers to weigh it.

Far off the land:

- **"Shall we anchor her here, and wait for their light?"** was asked ten to twenty-five miles out. He now says how far off she is, and offers to stand back and anchor outside the sands.
- **"Shall we stand in for it?"** was asked when she could not be there by the light. He says so, and that the boats can do it from outside.
- **The night could not be left.** The first lieutenant advised "stand out to sea", and the master answered that there was no land near to stand off from, again and again. It now ends the night.

Small things:

- The entry was announced twice in a minute, and the pool called abeam by a master who would "not swear to it within a mile", over the pilot's better marks.
- "Yes" to the pilot was answered "I have the helm" by the pilot. It is the master who has it.
- `next`, with the master bringing her to an anchor, was told "there are no orders in hand". It now sees it through.
- "Hoist out both boats" hoisted out one. At three o'clock, the flood was to float her "at about three o'clock".
- Now understood offline: "how long till there is water on the bar?", "when does the tide serve?", "which are the marks?", "why are we aground?", "what is holding her?", "how do we get in?" and a few like them.

## Left, the most important first

1. **Any other open question still silences the officers.** Only the lights were mended, because the rule is the game's own and is for you to change (question 1).
2. **The anchorage day in the week breaks the spell.** It ends "The level is over: (The level is over…". Nobody mentions the hundred soldiers aboard. From half past eight to a quarter to five there is nothing to decide.
3. **The week is still the old week.** Seven mornings came up in play, with three council matters among them, and one of the days was a whole level at anchor. The shape says three choices, and the other days in a few lines (T260).
4. **The night of the two groundings never says why the 120 were lost.** The last page does not speak of the sand. The log says that she "stood off and on all night", which may be meant (question 2 of the play sheet).
5. **At anchor in the pool, her head never came round** to north by west as ordered, and nobody said that it could not, or why.
6. **Two officers against each other on the way out:** at 18:27 the master wants the sweeps first, or she will be on the sand; at 18:28 the first lieutenant wants the topsails set now. *Mended 2026-12-29 (T277): while the master has the line in hand, by order or by a question still open, his is the only counsel (`hisLine`, `to-the-line.ts`).*
7. **The jolly boat** was settled at Gorey as the second boat. Nobody offers to hoist her out before the light shows. *Mended 2026-12-29: the first lieutenant offers both boats, once.*
8. **The chart** says "Click where the lines cross, and name it the entry", and not that the Waypoint tool must be taken first. *Checked 2026-12-29: a click where two lines cross marks the place under the rule and Move too, so the words are right.*
9. **At the anchorage:** ordered to anchor and then to "make for the anchorage", he gives up the anchoring (*mended 2026-12-29*). "The cove" means two places in the week.
10. **An open question is dropped without a word** when time runs on. My "yes" to "Shall I let go the anchor, sir?" was then not understood. *Mended: a yes within five minutes of the lapse is taken for the answer (`takeUpAgain`, `heard.ts`).*
11. **Small and wrong:** "Clew up the courses!" with only topsails set; "nobody left on the beach" beside 22 left; "they've gone home", said of soldiers in a wood; the lead giving "less water than the chart: seventeen and a half where the chart gives fifteen, twenty with the tide"; bare numbers after "Your career" in the words; the last lines of the F1 card hidden on a screen 900 pixels high.

**Not understood offline, and not taught.** *All mended 2026-12-29 (`test/orders/channel-weigh-by.test.ts`).* Jev was not asked, so he may read them: "can we anchor outside the sands?", "how many men can we bring off from here?", "how long is a trip from here?", "how long will it take us to get out?", "can the cutter catch us up under way?", "one boat more", "anchor when we are in the pool", "is her head round yet?", "stand in to the cove" (when the officers' words are "make for the cove"). "When must we weigh?" is answered with the water on the bar.

## Did anything point to the best plan?

The plan: weigh while a boat is still ashore for one load more, and pick her up outside. It gave 98 men. The play sheet expects 54 to 70 for a captain who does as he is told.

Before the event, hardly anything. At 18:23 the first lieutenant spoke against another trip ("we might not get the ship out"), though he said how to order it. At 18:35, with the ship already under way, he said that the cutter would "have to follow us out, and we can take her people in there". It is the first hint, and it comes when the thing is done. "Have the boats meet us outside" is understood, but only somebody who has the idea will type it.

## Against the shape settled

- **Jersey, by day:** as written. The inn, the castle, the four at supper and the orders.
- **One night, two ways:** as written. Anchored outside gives 22, near the "about twenty" asked for. Going in early or not at all fails as it should.
- **Three choices:** not yet (above).
- **The pickup, simple:** as written, and the best paced piece of the mission.
- **Jersey again, with the false log:** as written.

## Where it drags, and where it is good

It drags at the anchorage day, and from about seven to twenty past eight on the way out, hove to with a boat away, when one `next` runs 88 minutes with nothing to decide.

It is good, and I wanted to know what came next, nearly everywhere else:

- the inn, Sir Edmund, and the supper with the four;
- the chart work, and the white rock coming in under the mill with the lead going over the bar;
- Kergoat's plea for one boat more, which is a real choice;
- the pages that end a night, the bad ones above all;
- the raids, the farewell, and the letter.

The safe way is honest: he is told what he gives up when he chooses it, and it costs what he was told.

## Questions for the user

1. **Should danger always speak over an open question?** Now one unanswered question keeps every other officer silent, whatever happens. Recommended: anything that threatens the ship or the night's work is said over any question.
2. **Should an officer hint at the best plan before the anchor is up?** Now nobody does. It may be the discovery that you want left to the player.
3. **On the sand all night, what becomes of the 120?** The page says that their officer "takes them home before low water". The rule for this night is that, missed, they are destroyed, and that is what the other failed night says.
4. **The day at anchor in the week:** cut it to a few lines with T260, or give it something to decide?
