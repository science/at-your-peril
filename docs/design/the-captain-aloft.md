# The captain goes aloft

*T312. The user's go-ahead, 2027-01-01: "this set of missions creates an opportunity for our "crow's nest" idea, where the captain climbs the crow's nest to look in at Brehat (or elsewhere) for himself. Since it's non-combat, it seems reasonable to allow it."*

The captain says that he will go aloft. He climbs to the crosstrees with a glass slung, sees from there with his own eyes, and comes down again. In mission 2's week he may look into a harbour so, and what he finds with the glass is what the look gives.

## What he gains

Nothing but the height of his eye. In the Pelican that is 24 m at the masthead, where it is 2.7 m on the quarterdeck (`src/ship/heights.ts`).

- The horizon is at about 9½ miles from there, and at about 3 from the deck.
- He sees over low land, an islet or a mole, into the water behind it.

There is one rule of sight (`src/orders/clarity.ts`), and it has had a masthead in it from the first. The captain's frame asked it for the deck; while he is aloft it asks for the masthead. No second rule is added.

His glass is the same glass, of eight powers. A mark has its name on the page once he has found it in the glass, and a bearing is taken with Alt+B, as on deck.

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
5. **A harbour to look into.** `World.look` holds a place and what there is to be found there: the battery, the lookout post, the houses, soldiers if they have turned out, a vessel at anchor. They are marks on the land like the pilot's (`src/orders/marks.ts`), and each is in the frame only when the line from his eye to it is clear of the ground (`landShuts`).
6. **The level.** `npm start look-in`, by name: the sloop hove to off Bréhat, outside the reach of its guns. `-- --place saint-quay` and the rest for the others.
7. **The week.** When the hour of a look comes he is asked whether he will go up himself, or leave it to his officers. What he found goes into the log of the week and into its notes. It counts as showing her, as their look does.

## What is not altered

What is in a harbour, how awake the coast is, and what the look does to the coast are drawn by the week's own rules before he goes up. Nothing is made likelier or plainer because he went himself. He may find less than his officers would have told him, if he comes down without having looked.

## Chosen, open to the user

1. **Who may take the deck.** The first lieutenant has it when he goes aloft. When he goes below it is the officer of the watch, as before.
2. **At quarters he comes down without being asked.** An enemy merely within gunshot only brings the hail.
3. **The climb's time** is an ESTIMATE: two minutes and a little for the sloop's masthead in smooth water, twice that in a sea of two metres.
4. **The mainmast.** T312 says the fore or the main. The main has the better view aft, and the foremast is a little clearer ahead. He goes to the main.
5. **Where things stand ashore** is an ESTIMATE at every place but Erquy: the post at the place's own spot, the battery near it over the water, the houses behind.
6. **The question is asked at each look,** and not laid off beforehand on the chart.

7. **Gunshot** is a mile and a half, as far as shot is thrown (`GUNSHOT`), and not the half mile within which she is fired at with any aim: he wants minutes to come down.

## As built

Parts 1 to 4, 2027-01-01. Parts 5 to 7 are to come.

- `npm start` any level, and "go aloft" or F7. `status` says "Aloft, at the crosstrees." In the shrouds he has the deck's sight and no glass.
- The crosstrees at which he stands are the lookout's too. On the page that man is on the starboard side, and is not drawn while the captain is there.
- Jev has no verb for it yet: it is in `docs/review/rerecord-queue.md`.
