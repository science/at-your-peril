# Her boats alongside, and who goes in them (T305)

The user, 2026-12-31, playing the pilot's channel with all three boats towed in to save time:

- "I'm fighting the automation with the french party again. I think we need to back this off entirely and not auto-load the french. We should get a boat ready and the first LT asks 'should we load the french comrades' or whatever once it's ready to go. Answer 'no' and then that boat can be sent off without them."
- "I asked to get the cutter ready and the first LT says it is already working, which is wrong b/c it's towing behind the ship now."
- "at anchor it should be possible to pull up boats on both sides of the ship and load them, and likely load two boats on each side at a time without much difficulty."
- "the cutter was towed, then sent to shore, then apparently it came back and was put on a painter to tow again, and I had to order to go back to shore ... now the jolly boat is in tow! Something is just generally messed up and not tested."

One cause stood behind most of it. There was one place at the ship's side, the boat rope, and a boat wanting it had the other veered astern, with her men in her or her order forgotten.

## The places

- **Riding to her anchor, four:** two on each side, one abreast of the main mast and one 8½ m forward of it. Boats lie, are manned, loaded, emptied, hoisted in and hoisted out in any of them, all at once. The hands still work one boat at the tackles at a time.
- **Under way or hove to, one,** under the lee, as it was. The jolly boat and the launch, when they are at the soldiers' work, have the other side besides, as they had.
- A boat keeps the side she comes up on, if there is a place on it. One hauled up from astern goes to the first free place, the lee side first.
- When the anchor is up, idle boats but one are veered astern.
- **Who gives way** (`givesWay`): only a boat with nobody in her but her crew, no order, and nothing in hand. One with people in her, or with an order, is waited for, and the captain is told for whom.

`src/orders/berths.ts` is the one place where this is decided: `berthFor` finds a place, `ropeOf` and `inPlace` say where a boat lies, `makeFast` and `castOff` put her there and take her from it. `Vessel.boatRope` is the boat made fast first, as in old saves, and `Vessel.berths` are the others.

## Each boat has her own order

- What is to be done with a boat once she lies alongside is kept for that boat (`BoatsState.landAfter`, a list), and so are the men who are coming up out of her (`Ferried.sides`). Each was one for the ship, so that a second boat's overwrote the first's.
- A boat told to go for the soldiers goes to and fro until they are all aboard, the tide shuts, or the captain says otherwise. Found in tow with that order standing, she is hauled up and goes.
- The jolly boat and the launch keep the order too while they land the four, and go on with it from the ship.
- **A boat that comes free with nothing ordered, and men on the beach:** the first lieutenant asks once, of her, whether she is to go for them (`boat-idle`).
- **A boat done with her work at anchor** stays alongside, manned (`workOver`). The launch had been veered astern and the jolly boat hoisted in, with no order and no word of it (2027-01-01).
- **A boat that lies alongside, manned, with no orders** for five minutes while men wait on the beach is spoken of once in the night (`stepLain`).
- **A boat that the captain called back from the beach himself** (T313; the user, 2026-12-31: "Yes, he asks once"): when she has lain idle five minutes, with men on the beach and water for a trip, he asks once whether to send her in again (`BoatsState.calledBack`, `idleChecks` in `seats.ts`). One question for each recall. Any other order of her ends it, and so does "keep her alongside", which is understood for this.
- `beginToComeUp` (`ferry.ts`) is where men begin to come up out of a boat, whichever she is.
- **While M. de Kergoat waits for the captain's leave** (T307) the men in every boat alongside sit where they are. Refused, every boat with men in her takes them back to the beach, and the order to go for them is ended for all the boats (`answerLeave`, `takeThemBack` in `kergoat-leave.ts`). `test/orders/leave-three-boats.test.ts` plays it with all three boats at the side.

## The four go by the captain's word

- They go down into a boat when the order names them ("put the four into the jolly boat", "send the passengers in the cutter"), or when the captain says yes to the first lieutenant. "Load the cutter", "ready her", "man her" and "send her ashore" do not name them.
- **He asks of a boat made ready by order,** when she lies alongside and manned: "The cutter's manned, sir. Shall the four go down into her?" **And of one ordered in** when their light has been answered: "The four are aboard yet, sir, and could go now. Are they to go in the cutter?" Several boats sent at a word are one question, for the first of them, and the others go.
- **No** frees that boat for this trip. After two noes, or after "keep the four aboard", he does not ask until their light shows.
- A no given since their light was answered ends the level's own reminder too (`fourRefused`, read by `landing-aims.ts`): "next" does not put the same thing again in other words. A no from before it does not, and he is asked when they can go.
- Before the light is answered, a boat sent in with nothing said of them goes with her crew alone.
- "Keep the four aboard", "not the French", "without them", "take the four out again": they stay, or come up again. No boat is moved by it.
- Where there are no soldiers to fetch (the landing by itself) "send the cutter ashore" lands the passengers, as it did: there is nothing else that it could mean.

## What is said of a boat

"At it" is said only of a boat that is away from the side for the work. Of any other he says what she waits for, and on which side she is being hauled up.

## The test

`test/orders/three-in-tow.test.ts`: the night played from three boats in tow, by the user's own orders and by other captains', and after every half second of it: no boat with an order lies without working; none with men in her is veered, hoisted in or left; men are counted aboard only out of a boat alongside; the men on the beach, in the boats and aboard always come to the same number; no two boats lie in one place. `npx tsx scripts/three-in-tow.ts [plan...] [--seeds 1-3] [-v]` plays all the plans.

## Measured (2026-12-31, seed 1, the ship at anchor in the pool at about a quarter past four)

When the last man was up, by the code before this and after it. One seed: other seeds have not been measured.

- **The user's own orders:** before, 143 aboard by 18:59 and 37 left on the beach; the cutter was veered astern at 17:27 with thirteen men in her. After, all 180 by 18:49.
- **The four loaded in the cutter first, and the other two boats sent fifty minutes in:** before, 76 aboard by 18:30; after, 154 by 18:52, when the tide shut on the rest.
- **The launch in first, and the cutter when she has met them:** 130 aboard by 18:54 and 50 left before; all 180 by 18:31 after.
- **The cutter called back in the middle and sent again:** 18:50 before, 18:27 after.
- **All three boats sent by one order:** 18:27 before, 18:26 after.
- **The four kept aboard, all three boats sent:** 18:10 before, 18:07 after.

Where no boat lost her order or her place, the hour is the same within three minutes: places on both sides do not by themselves make the night easier. The first two were measured "after" by the code as landed, and the others by the code as first written, before small mends.
