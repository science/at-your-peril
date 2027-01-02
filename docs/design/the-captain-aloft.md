# The captain goes aloft

*T312. The user's go-ahead, 2027-01-01: "this set of missions creates an opportunity for our "crow's nest" idea, where the captain climbs the crow's nest to look in at Brehat (or elsewhere) for himself. Since it's non-combat, it seems reasonable to allow it."*

The captain says that he will go aloft. He climbs to the crosstrees with a glass slung, sees from there with his own eyes, and comes down again. In mission 2's week he may look into a harbour so, and what he finds with the glass is what the look gives.

## What he gains

Nothing but the height of his eye. In the Pelican that is 24 m at the masthead, where it is 2.7 m on the quarterdeck (`src/ship/heights.ts`).

- The horizon is at about 9½ miles from there, and at about 3 from the deck.
- He sees over low land, an islet or a mole, into the water behind it.

There is one rule of sight (`src/orders/clarity.ts`), and it has had a masthead in it from the first. The captain's frame asked it for the deck; while he is aloft it asks for the masthead. No second rule is added.

His glass is the same glass, of eight powers. A mark has its name on the page once he has found it in the glass, and a bearing is taken with Alt+B, as on deck. Of what he looks at in a harbour none is offered: nothing there is on his chart, and a bearing would be no use to him (2027-01-01).

## What it costs

- **Time.** The climb in the Pelican is two minutes in smooth water and twice that in a sea of two metres: `climbSeconds`, by her masthead's height and the height of the waves. The way down is the same.
- **His place.** While he is off the deck the first lieutenant has it. She goes on under the orders in force.
- **The chart.** It is below, and so are the sailing directions.

An order hailed down from the masthead is heard and obeyed, as one is from the cabin.

## When he does not go

- **At quarters, or with an enemy or a battery within gunshot,** the first lieutenant says once, and plainly, that his place is on deck. He is not taken up.
- **If an enemy comes within gunshot while he is up there,** the first lieutenant hails and asks him to come down. He may stay.
- **When the people go to quarters he comes down,** as the officer with a glass does (`src/orders/aloft.ts`).

The user's ruling is that it is for when there is no fight. A captain at the masthead in a chase would know more than the game's fights suppose of him.

## The words

A King's ship of 1796 had no crow's nest. The captain may say it, and is understood; the first lieutenant says "the crosstrees" back to him, and once in a game he says why. In what anyone else says it is "aloft", "the masthead" or "the crosstrees".

"Come down" and "come down from aloft" called the officer down who was sent up with a glass. They bring the captain down when it is he who is up there.

There is a lookout at the masthead already. When the captain reaches him he tells what sail he has in sight, and where.

## How it is built

1. **Where he is.** `Where` in `src/orders/cabin.ts` has a third place, `aloft`. The rules of going there are in `src/orders/captain-aloft.ts`.
2. **The order.** An intent, `go-aloft`, read by the lexicon and by Jev. On the page it has a key.
3. **The frame.** `captainFrame` takes each sight from the post that he is at. What only the lookout could tell him of before is now in front of him.
4. **The page.** His eye is at the crosstrees of the mainmast, in both views, and on the way up it climbs the weather shrouds. Our own sails are drawn thin while he is up there, and thinner in the glass: the topgallant is a yard from his face, and he leans out past it.
5. **A harbour to look into.** `World.look` holds a place and what there is to be found there: the battery, the houses, soldiers if they have turned out, boats, a vessel at anchor. They are found with the glass as the pilot's marks are (`src/orders/marks.ts`), and each is in the frame only when the line from his eye to it is clear of the ground (`landShuts`).
6. **The level.** `npm start look-in`, by name: the sloop hove to off Bréhat, outside the reach of its guns. `look-in-saint-quay` and the rest for the others.
7. **The week.** When the hour of a look comes he is asked whether he will go up himself, or leave it to his officers. What he found goes into the log of the week and into its notes. It counts as showing her, as their look does.

## What is not altered

What is in a harbour, how awake the coast is, and what the look does to the coast are drawn by the week's own rules before he goes up. Nothing is made likelier or plainer because he went himself. He may find less than his officers would have told him, if he comes down without having looked.

## Chosen, open to the user

1. **Who may take the deck.** The first lieutenant has it when he goes aloft. When he goes below it is the officer of the watch, as before.
2. **At quarters he comes down without being asked.** An enemy merely within gunshot only brings the hail.
3. **The climb's time** is an ESTIMATE: two minutes and a little for the sloop's masthead in smooth water, twice that in a sea of two metres.
4. **The mainmast.** T312 says the fore or the main. The main has the better view aft, and the foremast is a little clearer ahead. He goes to the main.
5. **Where things stand ashore** is an ESTIMATE at every place but Erquy. So is where she lies to look: off Bréhat it was chosen so that the land hides the road from her deck and not from her masthead. From four hundred yards farther east the deck sees into it too.
6. **The question is asked at each look,** and not laid off beforehand on the chart.
7. **Gunshot** is a mile and a half, as far as shot is thrown (`GUNSHOT`), and not the half mile within which she is fired at with any aim: he wants minutes to come down.

## As built

All seven parts, 2027-01-01.

**A harbour looked into.** `src/orders/harbour-look.ts` (what shows, and what is made out), `src/exercise/look-places.ts` (what stands where in each of the seven harbours), `src/cli/look-in-level.ts` (the level, and the week's look as a level), `src/present/look-words.ts`. On the page `tools/deck/src/ashore3d.ts`, and the vessels from the ships' own models.

- **What the land hides is said to be unseen** (the coordinator's ruling, 2027-01-01). With only her masts over the land he has her masts in the glass and how she may be rigged, and is told that her hull is not to be seen; nothing of her guns or ports (`rig`, `HarbourLook.rigs`, `mastsOnly`). She is made out when all but the lowest metre of her hull shows (`HULL`), the curve of the sea counted and the line looked along every 15 m.
- **Off Bréhat the tide and her drift decide it.** On the flood her hull is in sight for an hour together; on the ebb of a forenoon it may never be; at high water it opens for a few minutes at a time. The lookout says when it opens (`HullOpens`), to a captain who has had her masts in his glass. With masts only in the notes, they say that there will be more on the flood, or when the flood has made (`mastsOnly`); so it came out on every one of 42 hours tried over six days.
- **In the new view a vessel before the land is a dark shape with little of the air over her** (`beforeLand` in `tools/deck/src/fine/clear.ts`, `airBetween` in `light.ts`). The pale air that suits a ship against the sky brought her to the shore's own tone. Our own sails are not drawn in the glass from aloft, in either view.
- The page draws it the same: the land before the harbour is sent at 25 m, and `test/present/land-look.test.ts` holds the picture to the rule along her drift. Small things, men and boats, go by the rule's smallest size in the air, and by their true height against the land.
- **The officers' look goes by the same rule** (the user, 2027-01-01: "officers are held to tides"). `officersLook` (`look-in-level.ts`) puts a man at the crosstrees, after the climb, for an hour of the hour and a half. He makes things out as the captain would (`makeOut`), from where she drifts to. She is drifted and not sailed, which takes a quarter of a second in place of several. Against the same hour stepped through, it agreed in 39 of 42 hours at Bréhat; the other three are hours in which her hull opens for a moment or just does not.
- **A thing has a name once his glass has been held upon it, and not before** (the user, 2027-01-01: "If you hold your telescope over a significant point of interest for long enough, you get it labeled, which is the equivalent of an officer telling it to you"). It is the landing night's own system (`landmarks.ts`, `MarkInGlass`, T255). Till then the page is sent "something ashore" for it, and puts neither name nor arrow. The name is what he was told and no more: "two masts over the land", and "the lugger" when her hull has opened and the glass has been held on her again (`more`). It goes into his notes at that moment, and the line of what he is to do says what he has made out.
- **What he never had in his glass is not in his notes,** though it stood in sight. The lookout says where the place lies, and no more.
- **By words alone,** `study` the shore, or the place by name, runs the glass along it and gives shapes: a bank of earth, two masts, some houses. `study masts` holds the glass on one. He is told once, as he first goes up, that holding the glass on a thing is how it is made out.
- The pilot and the first lieutenant do as they always do. She drifts with the stream as she lies to, half a mile in twenty minutes, and the pilot says when it is setting her on a shoal. Lost on the rocks, she ends the look, and in a career the career.
- After an hour up there he is asked whether he will come down.
- A clear day is ten miles. The level's own four would have hidden most of what he came for.

**The week.** `carryOn` in `week-carry.ts` stops at a harbour with `why: "look"` when it may be his (`himself`, `plan-flow.ts`): in a career, by daylight, and with no corvette there to be kept away from. `lookDayOf` carries the week's day, hour, wind, guns, soldiers, vessel and guard craft into the level, `lookResult` carries back what he made out, and `lookPlayed` (`week-day.ts`) writes it, by the same dice and at the same cost as the officers' look (`theirLook`, the same `LookPlayed` with `theirs`). What lay there and was not made out is `missed` in the log, and that is said in the same words whether anything lay there or not. Where her masts were seen, `masts` has the words, for the notes, the chart and the council. Left before its end, the look is offered again, or the officers make it.

**Not done.** A look at a landing, from well out or close in, is the officers' still, and goes by no tide. A week that goes by mornings (a save from before the hours) has no look for himself.

**The view.** At the crosstrees his head goes to the side of the mast that he looks out on, past the topmast shrouds (`sideFor`, `AT_CROSSTREES`, `stations.ts`). Our sails are all but clear to him at the horizon and for fourteen degrees under it, and cover the sea from there down, as they do in truth, but for enough to see the deck by (`ALOFT_SAILS`, `ALOFT_BELOW`, `sail-fade.ts`).

- `npm start` any level, and "go aloft" or F7. `status` says "Aloft, at the crosstrees." In the shrouds he has the deck's sight and no glass.
- The crosstrees at which he stands are the lookout's too. On the page that man is on the starboard side, and is not drawn while the captain is there.
- Jev has no verb for it yet: it is in `docs/review/rerecord-queue.md`.
