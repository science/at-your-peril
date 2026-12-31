# The channel's night joined to the career

Status: designed 2026-12-28, to be built behind a switch that is off. The user, 2026-12-28, on the career: "Build it, join after I replay." So the career plays the older landing until the user has played the channel and says so. Then the switch is turned, and in time the older night is taken out of the career.

It is R5 of `the-royalists.md`, and M4 of `mission-2-finished.md`. What each scene says today, and what is wrong with it once the night is changed, is in `mission-2-scene-by-scene.md`.

## The switch

`npm start -- --channel-night`, or `play.ts career new <name> --channel-night`. It is written into the career when mission 2 begins, so that a career goes on as it began. A career without it changes in nothing.

## One night

The user, 2026-12-28, in the evening: "this mission can no longer be "three nights, captain picks" -- it has to be "be at this location at this night and this time, and you can attempt the pickup - later nights means destruction of the 120 man military unit and failure of the mission. So the weather on this particular night needs to be acceptable to reach shore (...) the military unit certainly can't just wait around nearby and hope not to be discovered."

So T263 took out the 29th and the 30th, which had been built the same day.

- **The night is the 28th.** There is water on the bar from twenty to four, and the marks can be seen until a quarter to five. That is 65 minutes in which she can go in. The bar shuts at twenty past seven. She begins at twenty to three.
- **Why no other.** The night was settled with them three weeks ago and cannot be settled again, and the Republicans have been hunting them along that shore since October. D'Auvergne does not know what will become of them if the ship is not there: he supposes that many would be caught or give themselves up, and hopes at best that they would scatter, which loses the King the company all the same (the user, 2026-12-30: "he can't know when they will be captured or shot"; until then he had it from a clerk that the wood was to be beaten on the 29th). It is said at the castle, and by the first lieutenant if the captain would give the night up. That the wood was beaten at daybreak is what happens, and is heard of afterwards. It is no surprise sprung on him as he sails. It also leaves the shore quiet again by the 6th of December, when the four are fetched from the same bay.
- **The weather serves.** A light wind from west by south and a smooth sea all the evening, whatever the dice: `scripts/one-night-sea.ts`.
- **The night lost.** The captain calls off the landing, or the water leaves the beach (about half past seven, T277) with the four aboard. On the third day a fishing boat tells him what became of the men (`nightLostWords`). In the career it is an attempt: played again from the 28th, or that night alone skipped (`channelNightEnded`, `landingSkipped`; the user, 2026-12-30), which counts as an ordinary good one, with sixty-four soldiers brought off, and the week begins.
- **Two lights mean nothing** on that beach. They were the signal for "tomorrow".
- **Men left behind** when the four are landed are taken the next morning, and he hears of it in the week (`leftWords`).
- **The rule in the code** is `oneNight(world)` in `src/orders/surf-counsel.ts`: a landing with a pilot's channel. The older cove keeps its three nights, and the pickup its four.

A career saved while there were three nights is at the 28th, and nothing that an earlier night left is carried over.

## The steps

- **J1. The level on its night:** the date, the hour at which she begins (an hour before the water), and the orders' words. Built for three nights, and since T263 for one.
- **J2. What the night leaves behind.** The number brought off, whether the coast saw her by daylight, and the ground touched, from the level into `createWeek` (which takes `royalists` and `alarmed` already). (Shut in, she is fired into by a field-piece there and then, and her killed and wounded go into the week. The coast is warned only if she was on the sand when day broke: `the-pilots-channel.md`, "On the sand at daybreak".)
- **J3. The words before it.** The castle, the passengers and the council: the hundred and twenty men, the arms, the channel, the promise that nothing will be recorded, the one night. Renouf comes whatever is said. The scenes keep their pictures.
- **J4. The pickup in the same bay** (being built as a level by its own name).
- **J5. What it all counts for.** The result of the mission, and Sir Edmund's letter, which may not know of any of it.
- **J6. Jersey again.** The false log is asked for, and is in order.
- **J7. Played whole,** offline and as told, both ways; then by the user.

## As built

- **J2 and J5** (2026-12-28): `channelNightEnded` and `pickupEnded` in `src/exercise/service.ts`, behind `Service.channel`; `menCount` in `royalists.ts`. Sir Edmund's letter tells of a service that d'Auvergne may not put upon paper, and not what it was. Nothing calls `channelNightEnded` yet: the level's end is to be written when the night is over, and not when the four are landed, for the boats are still at work then. Tests: `channel-night.test.ts`.
- **The career's side of J2** (2026-12-28): `src/cli/channel-night.ts` reads how the night stands when the captain leaves it, and `keepService` and the career played by moves (`play-career.ts`) write it then. A career has the channel's night when its save says so (`Service.channel`); nothing in the game sets that yet but `npx tsx src/cli/career.ts service --save <new name> --channel-night`, for trying it. Tests: `channel-from-career.test.ts`.
- **J7, in part:** the last night begun from the career and played on the page alone by a captain who does as he is told, to the first morning of the week: `./scripts/test.sh deck test/deck/e2e-channel-night.test.ts` (a minute and a half). The first night is played there the same way (three minutes): into the pool, the four landed, 76 men brought off. It showed that "What do I do now?" left out the course the pilot had called, and a captain on the page who asked nothing else went on the sand; now the first lieutenant gives it, until it is steered (`pilotsCourse`, `channel-aims.ts`).
- **One load from outside** (2026-12-28): `comeDown` and `Ferried.most` in `src/orders/ferry.ts`; `test/orders/ferry-outside.test.ts`. Played as told: 22 men on the 30th (two seeds), 60 by the pool on the 28th (two seeds).
- **J4** (2026-12-28): a career with the channel goes to `pickup-bay` for the pickup (`isPickup` and `royalistsAboard` in `src/cli/career-day.ts`; `nightLevel` in `career-flow.ts`), with the week's wind, the pilot, the nephew alive or dead, and the royalists still in the ship, fit and wounded. Every other career goes to the old cove. Tests: `test/cli/pickup-from-career.test.ts`, and on the page alone to the mission's last page, `./scripts/test.sh deck test/deck/e2e-mission2-pickup.test.ts`. **Left:** the week's chart still marks the old cove, half a mile from the pilot's bay, until the user has said where on that coast the bay lies.
- **J3:** the castle, the passengers and the council, by a fact of each book. Tried by themselves with `/scene.html?book=castle` and the title card's last way in. Tests: `channel-night-scenes.test.ts`.
- **J1, in part:** `npm start pilots-channel -- --night 28` (or 30), and `play.ts new pilots-channel --night 28`. Played as told on the 28th, seed 2: in the pool at five past four, thirty-two men from there, out at a quarter to seven, and twenty-eight more from outside by a quarter to nine. On the 30th the officers say that she cannot be taken in, have her anchored off the entry before dark, and offer the boats when the light shows (`src/orders/channel-outside.ts`).

## The two esteems (T279, built 2026-12-29; the levels and the weights of T295, 2026-12-30)

The user, 2026-12-30: "The admirality will consider "adequate" an attempted raid with no losses and showing the ship along the coast to draw attention here. "Par/good" would be a successful raid, and Two successful raids would be extraordinary. Getting all the wounded to Jersey would also be par. Getting 66% of the wounded would be adequate. Getting all the soldiers off the beach would be extraordinary. I guess these different tasks need to be merged into an overall score: with perhaps the admiral who sent the captain and the Jersey captain being weighted more on the soldiers getting off (75/25) and the others in the admirality (the elite scuttlebutt) would depend on 75% of raids quality and 25% of shore landing and retrieval."

The rules are `src/exercise/esteem.ts`, for a career with the pilot's channel. A career with the older cove, where there are no soldiers, is judged as it was. The four landed and fetched again are the duty itself: without them there is nothing to reckon.

**Two things are weighed, and each comes to one of four levels.**

- **The men brought off the beach** (`beachLevel`). All 180 are more than anybody hoped. All 120 of the hurt are what was asked. Eighty, two thirds of them, are enough. Fewer are nothing. A night from before the hurt were told apart keeps its own marks: a hundred, fifty and twenty.
- **The raids** (`raidsLevel`). Two batteries destroyed, or one and a prize, are more than anybody hoped. One battery is what was asked. Enough is a party landed against a battery with nobody killed or left behind, in a week in which she was also shown off the land or in a harbour's mouth. *Estimates:* guns spiked, or a prize and no battery, are enough by themselves; men wounded in a raid that failed do not spoil it.

**Two weights.** Each judge's level is the two levels weighed three parts to one, to the nearest, and from half way downward.

- **Captain d'Auvergne and Sir Edmund Carrow, who lent him the ship,** go three parts in four by the men. Sir Edmund's level is the mission's result: *distinguished* moves his regard two steps, *approved* one, *adequate* none, and *empty* takes one away (ESTIMATE). D'Auvergne's own scale is finer, from two steps down to four up.
- **The rest of the service** goes three parts in four by the raids, for those are talked of. Its level is the number of steps by which the captain's name as a seaman rises. From what was asked upward, the service is spoken of (`Career.esteem`), and below that it is not.

**What it comes to:**

- All 180 and two batteries: the best with everybody. All 180 and one battery: the best with Sir Edmund, and good with the service.
- The 120 hurt and one battery: good with both. The 120 hurt and an idle week: enough for Sir Edmund, and the service has heard nothing.
- All 180 and an idle week: good with Sir Edmund, enough for the service.
- Nobody and two batteries: enough for Sir Edmund, and good with the service.

**Nobody brought off, and the four landed,** is no failure: the career goes on to the week, and d'Auvergne is cold (the user, 2026-12-30). Whatever was blown up he calls it "a part of what I asked of you", he does not say that he meant to ask for the Pelican again, and on the stair he speaks of the bread that he had had baked. No officer of theirs sits at the council, and the raids are made with fifty of our own.

**What costs nothing.** The men who fell in the raids take nothing from d'Auvergne's esteem, for he goes by how many came off the beach. Heavy losses still cost what they did with the captain's own officers and in Sir Edmund's letter. Going aground costs nothing by itself.

**How the player hears of it.** No figure and no level is told. D'Auvergne says what he thinks on the stair, and what the captain answers moves nobody. Sir Edmund's letter names the batteries and the prizes only. Of the men it says that the officer who brought d'Auvergne's letter "had something more to tell me of you, which is not to be put upon paper, and I have heard it", and that he sets more store by d'Auvergne's being satisfied than by anything else. When there were none and batteries are down, he says that the raids are spoken of at Plymouth, "But I lent you to him for another thing as well, and I observe that he does not say whether it was done" (`channelBody`, `service-close.ts`).

## Where the bay lies (T279, built 2026-12-29)

The pilot's bay is on the empty beach between Dahouët and Erquy, at 48.599 N, 2.53 W (`PILOTS_ORIGIN`). The beach is there on the survey: sand that dries below it, and land behind. It is a little over three miles from the guns at Erquy, and seven or more from every other battery. The castle, the week's chart, the council, the first lieutenant's warning about Erquy, and the ship's reckoning in the bay itself all use that place (`coveOf`, `week-bay.ts`).

- It is still in Erquy's district, as the older cove was. So a noise at the western end of the bay or at Saint-Cast draws the soldiers away, and one near Erquy brings them, by the same rules as before.
- The pickup is in the same bay already (J4), so the four are fetched from where they were landed.
- The bay is all sand and is no anchorage. In a westerly blow she lies "close under the land", and nobody calls that the cove.
- A career with the older cove keeps it, under the cape.
- *A question for the user:* the castle said "the south side of the bay" until now. The head of the bay, off Saint-Brieuc, would suit those words and the great sands better. It is within a few miles of the soldiers at Saint-Brieuc and of the Roselier's battery, and every rule about what is near the cove and what is far from it would change.

## What the user is to settle

Each is built as recommended, behind the switch, so that nothing waits.

1. **What is the mission judged by?** Today the result counts only batteries and vessels, so a captain who brings off all hundred and twenty and destroys no battery gets the lowest. *Settled 2026-12-29 (T279):* by two people, who want different things. See "The two esteems" below.
2. **What may stand on paper?** *Built as:* the royalists, the channel and the ground touched are in no letter and in no log. Going aground costs no regard and no reputation by itself. The user, of the level: "Failing the mission is what matters: touching or grounding only counts if the mission fails."
3. **May he refuse the pilot?** *Built as:* no. Whether he asked for one still counts with Captain d'Auvergne.
4. **The council before the night.** The hour of the boat no longer means anything. *Built as:* the two ways talked over, by Renouf and the master, and nothing chosen there.
