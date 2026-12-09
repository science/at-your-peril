# Recalling the boat: the cutter waits for the ship's signal, and the first lieutenant notices

**Status:** R1 to R3 approved (2026-12-08, the user's answers at the end). R4 to R7, added after
the user's second report the same day, proposed and waiting on the go-ahead.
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
blow is still running foul, with its 15 minutes) in two more cases:

- once our recall or hail has been made, until she is hoisted in (today only from when her
  officer has read it);
- while she lies to at the end of her course and our ship is hove to within a cable of her: the
  captain is plainly recovering her, as the user was.

### R7. The orders a captain reaches for, answered with the way to do it

The user tried three orders before the recall. Each is answered with what would serve, and the
first lieutenant's offer:

- "Take in the cutter" or "hoist in the cutter" when she is not alongside: "The cutter's not
  alongside, sir. Shall I hail her alongside?" (or "make her recall?", out of hail). Yes does it.
- "Lay us alongside the cutter" and "grapple the cutter": "We don't lay our own boat aboard, sir:
  she comes to us. Shall I hail her alongside?" This also mends the boat's id appearing in the
  words ("I see no first-cutter hereabouts").

These are answers to orders already read by the parser, so no new order and no re-record.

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

## Questions for the user (R4 to R7)

1. **Go-ahead for R4 to R7?** Recommended: yes, all four, built with R1 to R3.
2. **The hail's reach (R4):** recommended one cable. Two would cover a ship hove to a little
   further off, but a trumpet against a force 4 wind is doubtful at that range.
3. **R6's second case** (a touch with no recall made, the ship hove to within a cable of the
   boat lying to): recommended yes, as in your game. The stricter choice counts it as meant only
   once the recall or hail is made.
