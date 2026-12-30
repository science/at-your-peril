# All her boats, in the pool and in a raid, by one rule (T289)

The user, 2026-12-30, having brought off all hundred and twenty soldiers with the cutter and the jolly boat: "How can we send 70 men on a raid with two boats, if we could only pull
off 20 royalists in one (presumably with 8 sailors on the oars) and 6 in the other"; and: "If I had four boats available for the pool then why wouldn't I have used all four boats for
the pool? ... Or historically would four have been right ... If there's a smaller launch, we should use it in the pool and it makes the mission easier."

## How it stands

- The *Pelican* carries four boats: a launch of 22 feet, a first cutter of 21, a second cutter of 18 and a jolly boat of 16. The second cutter is in no use.
- In the pool the first lieutenant speaks of two of them. One boat, the cutter, lies on the boat rope and is sent by the landing's errand (`landing.ts`). The jolly boat is a
  `Shuttle` (`ferry.ts`) and lies on the other side. A second boat that wants the boat rope waits for it, and loses her order.
- A raid counts its seats by another rule (`boatCarries`: two men for each foot over eleven, and forty for the cutter and the launch together).

## What a boat holds

One rule, `boatHolds` in `src/ship/boat-holds.ts`, for the pool and for a raid.

- May (*The Boats of Men-of-War*, p. 87, at second hand) gives the *total* that cutters carried in moderate weather: 66 men in one of 34 feet, 36 in one of 26, and 21 in one of 20.
  `ships-boats.md` had it right. `ferry.ts` had 26 for the boat of 20 feet, which is not in May. "A total" is taken to count the crew.
- The Navy's list of 1905 gives the number whom each boat could save: 66 in a cutter of 34 feet, 14 in a dinghy of 16 and 10 in one of 13½. It is the same rule carried on to smaller boats.
- Between these lengths a boat holds by the square of her length, because she grows broader as she grows longer. A launch is broader than a cutter of her length, by a sixth in Steel's table,
  and holds so much more. ESTIMATES.
- So: the launch 30, the first cutter 23, the second cutter 17, the jolly boat 14, their own people among them.

**In the pool** her crew pull her in and off: she brings what is left of that when they have their places.

**In a raid** the people of ours who land are at the oars going in, so no crew is counted besides. Some stay with each boat to keep her afloat and bring her in again: a third of her crew. ESTIMATE.

## The pool

1. A boat sent for the soldiers besides the one on the boat rope is a `Shuttle`, whichever she is. `Ferried.jolly` becomes one entry for each boat, and `boat-at-work.ts` takes the
   boat's name. Each has a place of her own at the ship's side and at the beach.
2. A boat still aboard is got out by the hands in her turn, by the evolution there is already (`crew/boats.ts`), and goes from the tackles to her place at the side.
3. The second cutter has a vessel, a crew of eight and a midshipman.
4. The first lieutenant's offers, his counts and the orders for "all the boats" take in every sound one.
5. The launch is wanted first for an anchor: she is not sent while one is to be laid out, and he says so.

The rule of the boats before the light (T287) does not change: a boat with none of the four in her may be sent in before it, and nobody proposes it.

## The raid

`tripCarries` counts the seats of every sound boat by the rule, less her keepers. The council names the boats, and the first lieutenant says why one trip.

## Not to be built

More than fifty royalists landed, or a hundred and twenty in several trips. It is asked of the user.

## Measured before and after

`scripts/channel-as-told.ts` (seeds 1 to 3); a night with every boat sent as early as may be (`scripts/channel-all-boats.ts`); `scripts/raid-royalists.ts`.
