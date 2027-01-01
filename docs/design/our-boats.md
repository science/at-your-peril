# Our boats in the world (T288)

The user, 2026-12-30, playing the pilot's channel: "we need to develop the system for seeing the jolly boat as an object in the world. The cutter and jolly boat should
be rendered as full fledged 3d objects just like ships and we should see them interact with the world (wind, sea, shore). They should have oars/sweeps that can pull them
into the wind or turn them quickly, when needed too."

## How it stood

The cutter is a vessel with an officer. The jolly boat was one only while she lay alongside or in tow. Sent for the soldiers, or to the bar with the lantern, she was
taken out of the world and became a point that slid along a straight line at a fixed speed. Nothing was drawn, and neither the wind nor the stream moved her.

## What changes, in order

1. **The jolly boat at her work is a vessel** (`src/orders/boat-at-work.ts`). What she is about stays where it is: `Shuttle` in `ferry.ts` for the soldiers, `Guide` in
   `channel-lead.ts` for the light. Those two decide where she is to go. Her place now comes from the vessel, which is pulled there and is moved by the wind and the stream
   on the way. Her boat's officer has a duty of his own, `at-work`, so that what is asked of a boat on a landing or coming back is not asked of her.
   At the ship's side she lies on the side that the cutter does not have. Both views of the deck and the god view draw her, because they draw every vessel.
2. **The light at the bar is on her.** She lies there on her oars against the stream, and pulls out of the way of a ship that would run her down.
3. **Pulling and turning.** Each side's oars give a push of their own, ahead or astern. The push, the hull's resistance and the wind on her decide her speed. With one side
   pulling and the other backing she turns where she lies. The frame says what each side is doing, and the page draws it. This is for every boat of ours that is pulled.
4. **At the water's edge.** Pictures of the whole round trip, by day and in the dusk. Then: held bow-on at the sand, backed off before she is turned, deeper when laden, the
   people in her drawn, and lifted by the sea.

## What it must not do

- How long a trip takes, and how many men come off, follow from this. No figure is fitted to the old ones. `scripts/channel-as-told.ts` is run before and after, and the
  difference is reported.
- By night she thins into the dark as the cutter does. Our people go on saying where she is from what they know, in the same words.
- Steps 1 and 2 may change only the levels in which the jolly boat is away. Step 3 changes every level in which a boat is pulled, and is landed by itself for that reason.

## What could break

- Much of the code asks "is there a vessel called the jolly boat?" and means "is she lying at the ship?". Each such place is looked at. `jollyAt` (`boat-errand.ts`) goes
  on saying whether she is at her work.
- She can now be struck, set down by the stream on a bank, or be too weak to pull to a ship that goes away from her. A test follows her whole trip and holds that there is
  water under her all the way.
- An order given while she is being manned, or is half-way, has to leave her where she is and not make her vanish or leap.
- The boat rope has one place on it. Two boats alongside must not lie in each other. (At anchor there are four places since 2026-12-31: `berths.md`.)

## As built (2026-12-30)

**The jolly boat is a vessel at all her work in the pilot's channel.** She is held at the ship's side while she is manned and while her soldiers climb out, pulled in and off, held at the sand, and kept on her station at the bar. The orders to her, and what our people say of her, are as they were.

**Rowing before and after.** The figures are knots made good, and seconds, on a sea with no swell:

- The cutter in a calm: 2.62 before, 2.99 after. Into 16 knots of wind: 1.04 before, 2.60 after. Into 25 knots: 0.37 before, 1.77 after.
- The jolly boat in a calm: 2.07 before, 2.49 after. Into 16 knots: 0.79 before, 1.87 after. Into 25 knots: 0.15 before, 1.17 after.
- Three hundred metres across a stream of one knot: the cutter 237 s before and 204 s after, the jolly boat 314 s and 252 s.
- Turned end for end where she lies: 17 s before, 15 s after.

**The night before and after,** played as it is told by the officers (`scripts/channel-as-told.ts`, seeds 1 to 3). From the pool: 48, 64 and 64 men brought off before, and 64, 64 and 64 after. From outside the bar: 22 each time, before and after.

**Who is in a boat** is counted by one function, `inHer` (`src/orders/in-the-boat.ts`), a man at a time. Her weight under oars, how deep she floats and who is drawn in her all come from it.

**What looked wrong in the pictures, and was mended:**

- The land was sent to the page in blocks of fifty metres, each at its highest point. The edge of the water was therefore drawn twenty metres to seaward of where the game has it, and every boat at the beach lay on dry sand. The beach at the cove is now sent closer (`LandSheet.beach`, `src/present/land.ts`), and agrees with the game's depth to a hand's breadth.
- The jolly boat was drawn as a cutter seen small, four feet five inches broad. By Steel's table a boat of sixteen feet was six feet broad (`smallerBoat`, `src/ship/shape.ts`).
- The older view drew nobody in a boat. It draws her crew and those she carries now.
- At the sand her oars are in, two of her men stand in the water at her bows and hold her, and whoever is getting in or out wades.

**What differs from the plan, or is not done:**

- The jolly boat of the cliff-path prototype is still a point.
- Only the pilot's cove has the closer beach. The other coasts are sent in blocks of two hundred metres, and a boat at Erquy or at the old landing is still drawn some way up the sand.
- The soldiers who wait on the beach are not drawn. Two at most are seen, wading to the boat.
- A man climbing the ship's side out of a boat is not drawn. He is gone from the boat, and is counted aboard when the whole load is up.
