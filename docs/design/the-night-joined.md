# The channel's night joined to the career

Status: designed 2026-12-28, to be built behind a switch that is off. The user, 2026-12-28, on the career: "Build it, join after I replay." So the career plays the older landing until the user has played the channel and says so. Then the switch is turned, and in time the older night is taken out of the career.

It is R5 of `the-royalists.md`, and M4 of `mission-2-finished.md`. What each scene says today, and what is wrong with it once the night is changed, is in `mission-2-scene-by-scene.md`.

## The switch

`npm start -- --channel-night`, or `play.ts career new <name> --channel-night`. It is written into the career when mission 2 begins, so that a career goes on as it began. A career without it changes in nothing.

## The three nights

Worked out from the game's own tide and light, 2026-12-28. Nothing was fitted.

- **The 28th.** There is water on the bar from twenty to four, and the marks can be seen until a quarter to five. That is 65 minutes in which she can go in. The bar shuts at twenty past seven.
- **The 29th.** Water from a quarter past four, so 30 minutes. It shuts at five to eight. This is the night that `npm start pilots-channel` plays.
- **The 30th.** The water comes at ten to five, after the marks have gone. She cannot go in by them. She lies outside the sands and sends the boats, which is the safe way (T258).

So a captain who fails and comes back finds it harder each time, and the last night still serves for the four and a load of the soldiers. The master and the pilot say so when the night is told over in the morning.

## The steps

- **J1. The level on each of the three nights.** `pilotsLevel(seed, night)`: the date, the hour at which she begins (an hour before the water, on the 30th at dusk), and the orders' words, dated and true for that night. `npm start pilots-channel -- --night 28`. Played as told on each.
- **J2. What the night leaves behind.** The number brought off, whether the coast saw her by daylight, and the ground touched, from the level into `createWeek` (which takes `royalists` and `alarmed` already). The next night's attempt keeps the soldiers who are aboard already.
- **J3. The words before it.** The castle, the passengers and the council: the hundred and twenty men, the arms, the channel, the promise that nothing will be recorded, the three nights. Renouf comes whatever is said. The scenes keep their pictures.
- **J4. The pickup in the same bay** (being built as a level by its own name).
- **J5. What it all counts for.** The result of the mission, and Sir Edmund's letter, which may not know of any of it.
- **J6. Jersey again.** The false log is asked for, and is in order.
- **J7. Played whole,** offline and as told, on each of the three nights and both ways; then by the user.

## As built

- **J2 and J5** (2026-12-28): `channelNightEnded` and `pickupEnded` in `src/exercise/service.ts`, behind `Service.channel`; `menCount` in `royalists.ts`. Sir Edmund's letter tells of a service that d'Auvergne may not put upon paper, and not what it was. Nothing calls `channelNightEnded` yet: the level's end is to be written when the night is over, and not when the four are landed, for the boats are still at work then. Tests: `channel-night.test.ts`.
- **The career's side of J2** (2026-12-28): `src/cli/channel-night.ts` reads how the night stands when the captain leaves it, and `keepService` and the career played by moves (`play-career.ts`) write it then. A career has the channel's night when its save says so (`Service.channel`); nothing in the game sets that yet but `npx tsx src/cli/career.ts service --save <new name> --channel-night`, for trying it. Tests: `channel-from-career.test.ts`.
- **J7, in part:** the last night begun from the career and played on the page alone by a captain who does as he is told, to the first morning of the week: `./scripts/test.sh deck test/deck/e2e-channel-night.test.ts` (a minute and a half). The first night is played there the same way (three minutes): into the pool, the four landed, 76 men brought off. It showed that "What do I do now?" left out the course the pilot had called, and a captain on the page who asked nothing else went on the sand; now the first lieutenant gives it, until it is steered (`pilotsCourse`, `channel-aims.ts`).
- **One load from outside** (2026-12-28): `comeDown` and `Ferried.most` in `src/orders/ferry.ts`; `test/orders/ferry-outside.test.ts`. Played as told: 22 men on the 30th (two seeds), 60 by the pool on the 28th (two seeds).
- **J4** (2026-12-28): a career with the channel goes to `pickup-bay` for the pickup (`isPickup` and `royalistsAboard` in `src/cli/career-day.ts`; `nightLevel` in `career-flow.ts`), with the week's wind, the pilot, the nephew alive or dead, and the royalists still in the ship, fit and wounded. Every other career goes to the old cove. Tests: `test/cli/pickup-from-career.test.ts`, and on the page alone to the mission's last page, `./scripts/test.sh deck test/deck/e2e-mission2-pickup.test.ts`. **Left:** the week's chart still marks the old cove, half a mile from the pilot's bay, until the user has said where on that coast the bay lies.
- **J3:** the castle, the passengers and the council, by a fact of each book. Tried by themselves with `/scene.html?book=castle` and the title card's last way in. Tests: `channel-night-scenes.test.ts`.
- **J1, in part:** `npm start pilots-channel -- --night 28` (or 30), and `play.ts new pilots-channel --night 28`. Played as told on the 28th, seed 2: in the pool at five past four, thirty-two men from there, out at a quarter to seven, and twenty-eight more from outside by a quarter to nine. On the 30th the officers say that she cannot be taken in, have her anchored off the entry before dark, and offer the boats when the light shows (`src/orders/channel-outside.ts`).

## What the user is to settle

Each is built as recommended, behind the switch, so that nothing waits.

1. **What is the mission judged by?** Today the result counts only batteries and vessels, so a captain who brings off all hundred and twenty and destroys no battery gets the lowest. *Built as:* a hundred men brought off, and the four fetched again, count as much as the best week of raids, and fifty as much as one battery.
2. **What may stand on paper?** *Built as:* the royalists, the channel and the ground touched are in no letter and in no log. Going aground costs no regard and no reputation by itself. The user, of the level: "Failing the mission is what matters: touching or grounding only counts if the mission fails."
3. **May he refuse the pilot?** *Built as:* no. Whether he asked for one still counts with Captain d'Auvergne.
4. **The council before the night.** The hour of the boat no longer means anything. *Built as:* the two ways talked over, by Renouf and the master, and nothing chosen there.
