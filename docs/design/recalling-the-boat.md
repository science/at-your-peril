# Recalling the boat: the cutter waits for the ship's signal, and the first lieutenant notices

**Status:** proposed (2026-12-08). Waiting on the user's go-ahead and the questions at the end.
It follows [`recovering-the-boat.md`](recovering-the-boat.md) (built), which made the officers
speak of the ship's way when a boat is recalled and hoisted in.

## What the user saw

From the user's UAT of following the cutter (2026-12-08):

> I believe historically a ship would heave to and then the smaller vessel would manoeuvre with
> sails to reach the lee side of the ship and from there it could be made fast and hauled out. In
> this game it seems like the cutter heaves to and then the ship needs to drift down towards it,
> and this seems much harder and ahistorical. [...] The ship can set a flag to order the cutter to
> sail up and be recovered. [...] The first lieutenant might notice if this hasn't happened and
> suggest it, if the ship doesn't send the flag or doesn't heave to near the cutter after a
> reasonable period.

## What the game does today

The procedure the user describes is the period's, and it is built. It starts only when the
captain hoists the recall, and nothing in the game tells him to.

1. **At the end of her course** the cutter signals number 70, "my course is completed: prepare to
   hoist me in", lowers her sails at her last point and lies to, her crew holding her with the
   oars (`src/orders/boat-officer.ts`, duty `lying-to`). She stays there until she is recalled.
   She does not come back on her own, and nothing says she is waiting.
2. **The master, if he is keeping station on her,** heaves to astern of her: "The cutter lies to,
   sir: I'll heave to here, astern of her." The ship hove to drifts to leeward at about a knot. If
   she lies to windward of the cutter she drifts down toward her. That looks like the ship working
   down to a boat that is waiting for her, which is what the user saw.
3. **The recall is the flag the user proposes.** "Recall the cutter" hoists her pendant over a
   weft at the main. A weft is a flag tied at its head so it cannot spread. The 1796 signal book
   gives a weft "for the particular Ships Boat to return on board", shown at the main topgallant
   masthead or the ensign staff (`docs/references/signals.md`, "The weft").
4. **Once her officer reads the recall** he answers it, makes sail and comes back to the ship's
   lee side by himself. He comes up ahead and to leeward, rounds to, lowers his masts and drops
   down under her lee. A line is hove and she is hauled in to the boat rope: "The cutter's
   alongside, sir, on her boat rope." This is Boyd's and Brady's procedure
   (`docs/references/ships-boats.md`, "How a boat came alongside to be hoisted in"). Played at
   seed 1, she was alongside six minutes after the recall, from two and a half cables off.
5. **With over two knots of way on** she stands by under the lee quarter until the way comes off,
   and at the recall the master offers to heave to (`recovering-the-boat.md`).

So the user is right about the history, and the game already follows it once the recall is
made. What is wrong is that the waiting is silent. A captain who does not know the recall
exists, or forgets it, sees a boat lying still and a ship drifting, while the trial's clock runs.
In a test game at seed 1, with no recall made, the time allowed ran out with both vessels lying
to two and a half to four cables apart.

## What changes

### R1. She is said to be waiting

When she lowers her sails at the end of her course, the report says what she waits for:

- now: "The cutter has lowered her sails, sir: she lies to."
- then: "The cutter has lowered her sails, sir: she lies to and waits for our recall."

The words change only when it was the end of her course (not for a boat lying to because she was
told to stop). The signal midshipman's reading of number 70 is unchanged.

### R2. The first lieutenant offers to make the recall

A new kind of finding, `boat-waiting`, the first lieutenant's: boats are his evolution, as
hoisting in is in `recovering-the-boat.md`. It goes through the officers' findings system, so it
has a grace period and is raised again by the same rule as every other matter (each "no" doubles
the wait before he raises it again).

- **When:** the boat has lain to at the end of her course for 3 minutes, no recall is flying, and
  she is within reach of the recall (1.7 miles, where her officer can see it).
- **Words:** "The cutter has finished her course and lies waiting, sir. Shall I make her recall?"
- **Yes:** the recall is hoisted, exactly as "recall the cutter". If the ship has more than two
  knots on, the master's offer to heave to follows, as it does today after the recall.
- **No:** he says nothing more until the REASK wait has passed (3, then 6, then 12 minutes), in
  case the captain has a reason to leave her there.
- **Closed** by the recall hoisted by any means, the boat returning or alongside, or the trial
  ending.
- **Beyond the recall's reach** he does not ask. A ship that far off has been sailed away on
  purpose. The midshipman's report of a recall unanswered after a minute and a half already
  covers a recall made out of reach.

### R3. The master asks again when she stands by for our way

Today the master's offer to heave to (`way-on-for-boat`) is made once, at the recall, and the
boat's "standing by under our lee" is said once. A captain who says no, or misses it, hears
nothing more while the boat waits.

The change: while the boat stands by because of the ship's way, the master raises
`way-on-for-boat` again by the REASK rule: "The cutter's still standing by under our lee, sir: we
have three knots on. Shall we heave to?" The first time stays as now, at the recall.

### Not changed

- **The boat's approach** to the lee side, the boat rope, the limits on the ship's way and the
  hoisting in. They follow the sources, and seed 1 shows them working in six minutes.
- **Par.** The master's own run (`leadingOrders` in `src/exercise/par.ts`) already heaves to when
  she lies to and recalls her once hove to. A captain who recalls her at once loses no time to
  par; one who waits for the first lieutenant loses about three minutes.
- **The recall itself.** The weft and the pendant are the period's signal, the order "recall the
  cutter" (and now "call her back", "recall the boat") is read by every tier of the parser, and no
  new order or re-record is needed for R1 to R3.

## Work breakdown (test-first)

1. **R1:** a test that the report at the end of her course says she waits for our recall, and one
   that a boat lying to for another reason does not. Change the event's data and its words
   (`BoatLyingTo` in `src/orders/boat-officer.ts`, `src/present/text.ts`).
2. **R2:** the kind's entry in `src/orders/findings.ts`; the check, beside the first lieutenant's
   others; tests of the grace, the yes (the recall flies), the no and the REASK wait, the closing
   conditions, and no question out of reach. A play-through in `test/cli/boat-ahead-demo.test.ts`
   in which the captain forgets the recall and says yes to the first lieutenant.
3. **R3:** `way-on-for-boat` raised again while she stands by; tests of the second asking and of
   its closing when the way comes off.
4. **Help and guide:** the boats and signals topics, `docs/player/boats.md`,
   `docs/player/boat-ahead.md`, the officers topic and `docs/player/officers.md` for the new kind;
   regenerate `docs/player/commands.md`.
5. **God view:** the finding shows in the officers' panel as every other does; no new layer.
6. **Logs:** this file's "As built", the decision log and the handoff log.

## Questions for the user

1. **Who speaks for R2?** Recommended: the first lieutenant, as you suggested, since boats are his
   evolution. The other choice is the signal midshipman, whose business is the flags.
2. **The grace before R2:** recommended 3 minutes after she lies to. Shorter feels like nagging;
   longer costs a captain who forgot more of the trial's time.
3. **R3, the master asking again** while she stands by: recommended yes.
4. **R1's words** ("she lies to and waits for our recall"): recommended yes. It tells a new
   player what the recall is for without a question.
