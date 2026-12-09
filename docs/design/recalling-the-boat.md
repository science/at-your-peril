# Recalling the boat: the cutter waits for the ship's signal, and the first lieutenant notices

**Status:** built (2026-12-08). R1 to R3 approved first, R4 to R7 the same day after the user's
second report, with R6 narrowed to the user's choice (the answers at the end). "As built" at the
end says how it came out.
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

## The user's second report: a recovery close under the lee

The user's words (2026-12-08): "I had placed the ship hove to in a perfect location drifting down
on the cutter and then when I ordered the cutter to be recovered, all that was needed was to
throw a line to the cutter and haul her in [...] the cutter wouldn't need to set sails. As it was
she drifted after and struck the stern at a very slow speed, which cost 15 minute penalty which
seems wrong since that was a recovery touch."

The journal (`journal/2026-12-09T04-32-16-boat.jsonl`, replayed from 3140 s) shows this, the
cutter lying to at the end of her course, the wind NE force 4, our heading about 110°, so our lee
side the starboard:

1. **Before the recall** the captain closed her from astern under easy sail and hove to at 3210 s.
   He tried "lay us alongside the cutter" (answered "I see no first-cutter hereabouts, sir": wrong,
   and the boat's id leaked into the words), "grapple the cutter" ("There's nothing to grapple")
   and "take in the cutter" ("The cutter's not alongside"). Nothing pointed him to the recall.
2. **At 3270 s, the recall just ordered,** the cutter lay abreast our main mast, 17 m from our
   centre line on the starboard side: about 11 m of water between her and our side, under the
   lee. That is the place the period wanted her (Brady: "get the boat to leeward").
3. **The recall's flag takes time to read:** 20 to 40 s to hoist, then 5 to 20 s to notice and 10
   to 30 s to read. Meanwhile the ship, hove to, forereached at 1.2 knots and drifted to leeward.
   She slid past the boat, and at 3320 s her starboard quarter touched the boat at about a knot.
   Because the boat had not yet read the recall, she was not a vessel "meant to be close"
   (`meantVessels` in `src/orders/world.ts`), so the touch was running foul of our own boat: a
   stop and 15 minutes added.
4. **At 3345 s her officer read the recall** and answered it. Then he made sail and went round to
   his gate (the point he runs in from), 120 m out, and came back: alongside on the boat rope at
   3555 s, three and a half minutes after he had been within a heaving line's throw. The line is
   only hove once a boat has come in from her gate (`comeAlongside` in
   `src/orders/boat-officer.ts`, `runIn`).

The assessment: the user is right on both counts.

- **A boat that close is hailed, not signalled to,** and a line is hove to her: no flags, no sail.
  The recall by flag is for a boat out of hail. The game has no hail, and no way for a boat that
  is already in place to be hauled in without sailing round.
- **The touch was part of the recovery.** The period's own reason for recovering a boat under the
  lee is that the ship drifts down onto her and holds her there (`recovering-the-boat.md`). A
  gentle touch then is a boat fended off with an oar, not a fault. A hard blow is still one.

The ship's forereaching hove to (up to a knot and a quarter, a fault already found and not mended
in this simulation) made it worse, by carrying her past the boat; that is a separate matter and
not part of this plan.

## What changes

### R1. She is said to be waiting

When she lowers her sails at the end of her course, the report says what she waits for (the
user's wording, put in the period's terms):

- now: "The cutter has lowered her sails, sir: she lies to."
- then: "The cutter has lowered her sails, sir: she lies to, waiting for our signal to come
  alongside and be hoisted in."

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

### R4. Within hail, the recall is a hail

Within a cable (about 185 m), "recall the cutter" is called to her by speaking trumpet instead
of hoisted: "Cutter ahoy! Come alongside!" Her officer answers at once ("Aye aye, sir!"), with no
time to see and read a flag. Beyond a cable it is the flag, as now. The order and its words in
the parser are unchanged; only how it reaches her differs. The first lieutenant's offer (R2)
says "Shall I hail her alongside?" when she is within hail.

The figure is the project's estimate. A trumpet carries further in a calm, and less to windward
in a breeze; one cable in force 3 to 4 is cautious.

### R5. A boat already in place takes a line

When her officer obeys the recall (by flag or hail) and she lies within a heaving line's throw of
the ship's lee side (25 m, the throw the code already uses), abaft the bow and not ahead of it,
she does not make sail. A line is hove to her and she is hauled in to the boat rope at once:
"The cutter's alongside, sir, on her boat rope." Further off, or on the weather side, she sails
round to the lee side as now.

A middle case, a boat between 25 m and a cable off pulling in under oars instead of sailing, is
left out: it would need the boat under oars, which the boats plan puts out of scope. She sails
in from there as she does now.

### R6. A touch while recovering her is not running foul of her

The boat is "meant to be close" (a gentle or firm touch is told once and the game runs on; a hard
blow is still running foul, with its 15 minutes) from the moment the captain orders the recall,
whether or not her officer has seen it yet, until she is hoisted in. Before, it was only from
when her officer had read it.

Proposed too, and not chosen by the user: the same while she lies to at the end of her course
and the ship is hove to within a cable of her, with no recall made.

### R7. The orders a captain reaches for, answered with the way to do it

The user tried three orders before the recall. Each is answered with what would serve, and the
first lieutenant's offer:

- "Take in the cutter" or "hoist in the cutter" when she is not alongside: "The cutter's not
  alongside, sir. Shall I hail her alongside?" (or "make her recall?", out of hail). Yes does it.
- "Lay us alongside the cutter" and "grapple the cutter": "We don't lay our own boat aboard, sir:
  she comes to us. Shall I hail her alongside?" This also mends the boat's id appearing in the
  words ("I see no first-cutter hereabouts").

These are answers to orders already read by the parser, so no new order and no re-record.

### R8. The first lieutenant asks to heave to for her (added 2026-12-08, the user's request after R1 to R7)

The user: "if the cutter is recalled but the ship is not hove to, the FL might ask about if or when
the ship will be hove to, perhaps inquiring about which side will be lee, so as to direct the
cutter there". The cutter picks the lee side herself, so the first lieutenant does not direct her;
his reason to know the side is his own work, the boat rope and the tackles rigged on it. A minute
after the recall (time for her to answer and turn), with the ship not lying to for her, he says:
"The cutter's coming back to us, sir, and we're not hove to. Hove to on the larboard tack she'll
come to our starboard side, and I'll have the boat rope ready there. Shall we heave to, sir?"

- The side is the lee side if she heaves to as she heads now: the heave-to keeps her side to the
  wind.
- Not lying to for her: no heave-to under way or done, not laid aback to stop, not every sail
  spilled, and over half a knot of way.
- If the master offered to heave to at the recall and was told no, he waits his re-ask time
  (three minutes) before he asks; after a no he asks again at 3, 6 and 12 minutes, as R2.
- Once she stands by under the lee for our way he says nothing more: the master's R3 has it.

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
4. **R4:** the hail within a cable (a test that she answers at once, and that beyond a cable the
   flag goes up as now); its words in `src/present/text.ts`.
5. **R5:** a boat within a heaving line's throw of the lee side when she obeys takes the line
   (`obeyRecall` in `src/orders/boat-officer.ts`); a proving test from the user's journal: the
   ship hove to with the boat 11 m off her lee side, recalled, alongside within a minute without
   making sail.
6. **R6:** `meantClose` and `meantVessels` take the two new cases; a proving test of the user's
   touch: a gentle touch of the quarter while recovering her adds nothing; a hard blow still adds
   15 minutes.
7. **R7:** the answers to hoisting in a boat not alongside, laying her aboard and grappling her,
   each with the first lieutenant's offer; the boat's id never in the words.
8. **Help and guide:** the boats and signals topics, `docs/player/boats.md`,
   `docs/player/boat-ahead.md`, the officers topic and `docs/player/officers.md` for the new kind;
   regenerate `docs/player/commands.md`.
9. **God view:** the finding shows in the officers' panel as every other does; no new layer.
10. **Logs:** this file's "As built", the decision log and the handoff log.

## The user's answers (2026-12-08)

1. **Who speaks for R2:** the first lieutenant.
2. **The grace before R2:** 3 minutes.
3. **R3, the master asking again:** yes.
4. **R1's words:** yes, "something like 'cutter standing to waiting for our signal to recover'".
   Put as "she lies to, waiting for our signal to come alongside and be hoisted in" ("lies to" is
   the period's phrase for a vessel stopped with her sails down or balanced).

## The user's answers on R4 to R7 (2026-12-08)

"Yes to all points and questions." So R4 to R7 are approved, and the hail reaches one cable.
On R6: "once the order to recall the cutter is given, regardless of whether the cutter has seen
it, a touch of gentle force would not count as a foul." So the touch is forgiven from the order
to recall her, and the second case (hove to near her with no recall made) is not built. The
re-record with "what was her signal?" was approved in the same message and made before this work.

## As built (2026-12-08)

All seven, test-first. The session tests are `test/cli/recalling-the-boat.test.ts` (what the
captain hears and what his answers do) and `test/orders/recalling-the-boat.test.ts` (the boat's
behaviour); the shared fixture `cutterLyingBy(along, out)` in `test/orders/support.ts` puts the
frigate hove to with the cutter lying to at a given place off her side, the wind from the north,
her lee side to starboard.

- **R1.** `BoatLyingTo` is said "The cutter has lowered her sails, sir: she lies to, waiting for
  our signal to come alongside and be hoisted in." The duty `lying-to` is set only at the end of
  her course, so no second test was needed for a boat lying to for another reason: there is none.
- **R2.** A new kind of finding, `boat-waiting` (the first lieutenant's, an objective), seen by
  `boatChecks` in `src/orders/officers.ts`: she lies to, in sight, with no recall ordered
  (`BoatOfficer.recalled`), for `BOAT_WAITING` (180 s). He offers "Shall I make her recall?", or
  within hail "Shall I hail her alongside?". A finding's spec may now carry its own `reask`
  (`FindingSpec.reask` in `src/orders/findings.ts`), read by `reaskWait`: this one and R3's are
  asked again after 3, 6 and then every 12 minutes, where an objective otherwise is asked once.
  Yes is a new `OrderSpec`, `recall-boat`, done at once and leaving the orders in force alone;
  the session carries it out as the deck order "recall the cutter", so the captain hears the same
  words and the master's offer to heave to as if he had said it.
- **R3.** `way-on-for-boat` is seen again while she stands by (`BoatOfficer.standingSince`), due
  three minutes after she began, and said "The cutter's still standing by under our lee, sir: we
  have N knots of way on. Shall we heave to, sir?".
- **R4.** `HAIL` is one cable (`src/orders/boat-officer.ts`). Within it `recallBoat` makes no hoist
  and she obeys at once; the deck says "Recall the cutter, aye aye, sir. “Cutter ahoy! Come
  alongside!” She answers the hail, sir."
- **R5.** `inReachOfALine`: clear water to her side between 0 and 25 m (`HEAVE`), abreast the
  hull, her speed over the ship's under the heaving limit, the ship's way two knots or less. Then
  `takeLine` puts her on the boat rope under bare poles and she is hauled in; the deck adds
  "She's close under our lee, sir: they're heaving her a line." The user's case (11 m off the lee
  side, abreast) is alongside within a minute without making sail.
- **R6.** `meantClose` is true from `recalled`; the exercise's `judgeLead` passes over a meant
  touch at or under `HARD_KN` (1.5 knots). Note that this forgives a firm touch as well as a
  gentle one, as the meant-touch rule already did alongside: the user asked for gentle. A blow
  over a knot and a half is still running foul, with its fifteen minutes.
- **R7.** "hoist in the cutter" (and the new "take in the cutter", "take the cutter aboard") while
  she is away: "The cutter's not alongside, sir. Shall I make her recall?". "lay us alongside the
  cutter" (compiled, `OWN_BOAT` in `src/orders/compile.ts`, a new `Compiled` result `offered`) and
  "grapple the cutter" (the grapple intent may now name a boat; the deck lexicon's
  `GRAPPLE_FRAMES`): "We don't lay our own boat aboard, sir: she comes to us." with the same offer.
  No offer once she is recalled or returning. An unseen target is said in words: "I see no first
  cutter hereabouts", not the id. The new phrases are read by the lexicon alone; Jev and the
  model were not re-recorded for them.

- **R8.** Built as written above: the kind `boat-coming-back` (the first lieutenant's), seen in
  `boatChecks` (`COMING_BACK`, `lyingToForHer`, `heaveToSide` in `src/orders/officers.ts`); the
  master's offer at the recall (`wayAtRecall`) records the first lieutenant's matter as raised, so
  his question waits three minutes after it. Tests: the "R8" block of
  `test/cli/recalling-the-boat.test.ts` (a knot on and the master silent, yes heaves her to; the no
  and its re-ask; after the master's no; nothing hove to).

Not done as the breakdown wrote it: no play-through was added to the boat-ahead demo; the session
tests play the forgotten recall and the yes instead.
