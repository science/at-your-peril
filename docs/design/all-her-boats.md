# All her boats, in the pool and in a raid, by one rule (T289)

The user, 2026-12-30, having brought off all hundred and twenty soldiers with the cutter and the jolly boat: "How can we send 70 men on a raid with two boats, if we could only pull
off 20 royalists in one (presumably with 8 sailors on the oars) and 6 in the other"; and: "If I had four boats available for the pool then why wouldn't I have used all four boats for
the pool? ... Or historically would four have been right ... If there's a smaller launch, we should use it in the pool and it makes the mission easier."

Then, the same day: "I think we should limit this ship to 3 boats. Launch, cutter, jolly boat. I think the way to win the channel/landing mission would be to hove to and tow all three
boats behind the ship well before entering the channel. Then it's fast to pull boats forward, load them, and send them ashore. That should be possible in the game engine, so please
check that it's possible to tow multiple boats. Also, if we aren't going to show all 3 boats being towed, we should give indication that it's occurring via label when looking to the
rear (it would be nice to tow them all visibly if that's feasible). And definitely the 1st LT should notice that we could use the launch once we get into the pool and send the cutter
in to drop off the french spies and gold. Basically as soon as the cutter casts off with to land, he can suggest that he could put the launch in the water to move soliders faster. It
takes a while to put in the water especially if it wasn't readied in advance, so more competence about the ship yields an easier mission."

## What a boat holds

One rule, `boatHolds` in `src/ship/boat-holds.ts`, for the pool and for a raid.

- May (*The Boats of Men-of-War*, p. 87, at second hand) gives the *total* that cutters carried in moderate weather: 66 men in one of 34 feet, 36 in one of 26, and 21 in one of 20.
  `ships-boats.md` had it right. `ferry.ts` had 26 for the boat of 20 feet, which is not in May. "A total" is taken to count the crew.
- The Navy's list of 1905 gives the number whom each boat could save: 66 in a cutter of 34 feet, 14 in a dinghy of 16 and 10 in one of 13½. It is the same rule carried on to smaller boats.
- Between these lengths a boat holds by the square of her length, because she grows broader as she grows longer. A launch is broader than a cutter of her length, by a sixth in Steel's table,
  and holds so much more. ESTIMATES.
- So: the launch 30, the cutter 23, the jolly boat 14, their own people among them: 67.

**In the pool** her crew pull her in and off: she brings what is left of that when they have their places. The launch 19, the cutter 13, the jolly boat 9: 41 a round.

**In a raid** the people of ours who land are at the oars going in, so no crew is counted besides. Some stay with each boat to keep her afloat and bring her in again: a third of her crew. ESTIMATE.

## 1. Three boats, and all of them towed

1. The *Pelican* has a launch, a cutter and a jolly boat. The frigates keep theirs. The cutter keeps her id (`first-cutter`) for old games. A log that names a second cutter plays on: he says that
   we carry none.
2. Every boat may be towed astern at once, each on her own painter and in a place of her own, each with her drag on the ship. They are drawn, and each is named when the captain looks aft.
3. "Tow the boats", "tow all three boats", "hoist out all the boats and tow them". The hands take them in turn, and the answer says so.
4. From in tow a boat is hauled up, manned and loaded without waiting on another boat's place.
5. Coming to anchor, turning with the sweeps and going astern, no boat is lost, and none is drawn through the hull.

**As built, 2026-12-30.** The acceptance test is `test/cli/three-boats-towed.test.ts`.

- One boat is in the tackles at a time, and any number wait behind her (`BoatsState.next` and `after`). The answer gives each her place: "The launch after the jolly boat". It takes about a quarter of an hour
  to have all three out from their stowage and astern.
- Each lies a painter and a boat's length further aft than the one before, in the order in which they were veered. When one is hauled up, those astern of her come up to their new places at a
  metre a second (ESTIMATE). Veered again, she lies last.
- "Hoist in all the boats" has them in one after another. Two could not be ordered in before: the second lay alongside for ever.
- Nobody is in a boat towed, and no oars are out in her. The label by her says "in tow", by day and by night, and stays when she is hidden behind the taffrail. The painters are drawn on the
  deck and in the god view.
- What they cost under topsails in force 3: 5.21 knots with none, 5.17 with the cutter, 5.11 with all three. The drag of each boat was there already, and nothing was tuned.
- Hauling up is still to the one place on the boat rope. A second place, on the other side, comes with the pool. (Since 2026-12-31 she has four places at anchor, two on each side: `berths.md`.)

## 2. The pool

1. A boat sent for the soldiers besides the one on the boat rope is a `Shuttle`, whichever she is. `Ferried.jolly` becomes one entry for each boat, and `boat-at-work.ts` takes the
   boat's name. Each has a place of her own at the ship's side and at the beach.
2. A boat still aboard is got out by the hands in her turn, by the evolution there is already (`crew/boats.ts`), and goes from the tackles to her place at the side.
3. **The first lieutenant offers the launch at one moment:** when the cutter casts off with the four in her to land them, with soldiers to come off and the launch aboard, or in the water and
   idle. One question, which "yes" answers, once in a night, and not if the captain has ordered her or refused her. He says how long it will take: her full time from the booms, less if she was
   cleared away, and least from in tow. Before that he goes on as he does now, with the two.
4. His counts and the orders for "all the boats" take in every sound one.
5. The launch is wanted first for an anchor: she is not sent while one is to be laid out, and he says so.

**What nobody tells the captain:** that towing all three in from outside is the good way. Not an officer, nor help, nor the guide. Help says that more than one boat can be towed, how it is
ordered, and that boats in tow cost her way.

**As built, 2026-12-30.** `test/orders/launch-at-work.test.ts` and `launch-offer.test.ts`.

- `Ferried` keeps `boat` (the one on the boat rope) and `jolly`, and has `launch` beside them; `shuttleOf`, `shuttles` and `atFerry` (`ferry.ts`) are how they are asked for. Old saves are read as they were.
- What each brings off is what she holds less her whole crew at the oars: nineteen, thirteen and nine, forty-one a round. Before, the cutter took sixteen and the jolly boat six.
- At the ship the launch lies ahead of the jolly boat on the side away from the boat rope; at the beach she goes fourteen metres along the sand from the others.
- She is got out by the tackles like any boat, in her turn. In the water already, she is manned in two minutes.
- He offers her when the cutter has cast off with the four (`launch-offer.ts`), if she can bring a load off and the ship be got out by the tide. After a no he names the cutter and the jolly boat, and not all. Unasked, he does not name her while she
  lies on the booms: what he counts for "how many trips?" and "how many can the boats carry?" takes her in, with the time she needs to be got out.
- From outside the sands nothing is changed: as many soldiers come down as the cutter and the jolly boat hold, twenty-two, and he speaks of those two. The launch may be sent, and finds no more to bring.
- With an anchor to lay out she is kept for it, and the order waits: "She'll go for the soldiers as soon as she's back from it."
- When her work is done she drops astern on her painter, for nobody has ordered her hoisted in.

The rule of the boats before the light (T287) does not change: a boat with none of the four in her may be sent in before it, and nobody proposes it.

## 3. The raid

The user, 2026-12-30, shown that three boats land fifty-seven: "57 in one trip, but more royalists make up the total group and fewer sailors. The raids are scaled to make them about the same difficulty as
now when faced with 57 soldiers."

**Who goes.** The boats have 67 seats. Four men stay with the launch, four with the cutter and two with the jolly boat: ten, who are not of the party. The other 57 land.

- **Ten of ours** (`OURS_WITH_THEM`, ESTIMATE): the officer who leads, and nine to carry the powder and the tools, lay it, and spike the guns.
- **Forty-seven royalists** (`MOST_ROYALISTS`).
- **The marines who were lent stay in the ship.** They are for the fighting, and the royalists are soldiers. If the sergeant leads, he goes himself, as one of the ten.
- **The oars.** The three boats want twenty-two men at the oars and three to steer. The ten keepers and our ten are twenty of those, so five of the royalists pull (ESTIMATE that there are five who can: they are of
  a coast of fishermen).
- **With fewer royalists** ours make up the number as they did, to fifty in the week and to thirty seamen and the marines at Erquy. The marines go first, as far as there is room beside the ten.
- **With none**, a party of our own goes in the cutter and the launch, which land 45 (it was forty). So with twelve marines lent, thirty seamen go with them at Erquy and not twenty-eight.

**The launch's carronade** (T292, `boat-guns.md`) takes the room of eight of the forty-seven when the captain has it shipped.

**One trip.** The first lieutenant names the boats and gives his reason: "The launch, the cutter and the jolly boat hold fifty-seven, and to go back for more would keep the first of the party about an hour upon that
beach." In the week he says it at the council. The second trip that there was already is left: it is wanted when a boat is stove, or when the captain sends more of ours.

**As hard as before.** Two things carry the user's scaling, and nothing else was touched.

- At Erquy, played: a royalist is worth 1.3 seamen in the assault (`ROYALIST` in `raid.ts`), which is what a marine is worth. Ten and forty-seven then come to what eight seamen, twelve marines and fifty
  royalists came to. The leader who asks himself whether there are too many against them reckons by the same figure.
- In the week: a full party of 47 does all that 50 did (`helpOf`), and is as much more likely to be hit as seventy were (`tollOf`).

Measured 2026-12-30 and 31, four hundred raids on Erquy of each kind, to destroy the guns. The guns left standing in a hundred raids, before and now, with as many royalists as go:

- An ordinary coast: the strand by day, 13 and 12; the cove by day, 6 and 6; the strand by night, 8 and 6; the cove by night, 5 and 5.
- Sitting up for her: 26 and 23; 15 and 14; 17 and 14; 13 and 10.
- A coast that was warned: 78 and 77; 24 and 22; 38 and 35; 20 and 17.
- The killed are fewer by about one in ten, for there are fewer to be hit: at the cove by night, 3.2 and 2.9 in all, ours 0.3 and 0.2.
- With sixteen royalists nothing moves by more than two in a hundred, and with none nothing moves at all, where no marines are lent.

A week, fifteen hundred of each, with 120 aboard: 1.40 batteries destroyed on an ordinary coast, before and now, with ours 0.7 killed and 2.7 or 2.8 wounded; on a warned coast 0.90 before and now, ours 2.0 killed before
and 1.8 now. By whatever number are aboard the difference is less than the chance of the dice.

**The party in the night scene.** The twenty who may be sent after them wait in the cutter, which comes back for them when she has landed hers. No boat is left over for them to wait in.

## Not to be built

More than fifty royalists landed, or a hundred and twenty in several trips. It is asked of the user.

## Measured before and after

By `scripts/channel-as-told.ts` and `scripts/channel-all-boats.ts`, seeds 1 to 3; the seeds differ by a minute or two. Nothing was tuned.

- **A captain who does only what his officers put to him,** the whole night from the offing: 64 of the 120 before. Now all 120, the last at between nine minutes past six and twenty-three minutes past. He says yes to the launch, and she and the
  other two are at it together.
- **The same, begun at anchor in the pool at a quarter past five:** 32 before, the last at half past six. Now 73, the last at twenty-eight minutes past six.
- **Every boat sent in as early as may be,** at anchor at a quarter past four. With the cutter and the jolly boat, and a yes to his offer of the launch at five: 120, the last at 5.45 (it was 6.10, when there was no launch to be had). With all three sent early: 120, the last at 5.29 from the
  booms, 5.26 to 5.28 with them cleared away, 5.26 to 5.31 from in tow.
- **From outside the sands:** twenty-two, as before.

The raid is measured by `scripts/raid-royalists.ts` and `scripts/royalist-weeks.ts`, under its own heading above.
