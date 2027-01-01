# Under way: the master as the captain's resource when she is stalled

**Status:** built (2026-12-08), U1 to U7 and the help and guide of U8, on the user's answers and
go-ahead (the section "The user's answers" below). "As built", at the end, says how each step
came out and what differs from the plan.

## The idea (the user, 2026-12-08)

> I think we should have a "get us out of irons" or "fill the sails" or "get us underway"
> commands that tell the master to execute sail plans that will resolve the situation: as you
> said the master should say what would serve, and do it if commanded. In the O'Brian books
> Aubrey is often issuing sail commands, and the master is almost non-existent. But that's very
> hard on a new player, and not how most ships functioned, so the goal is to have the captain
> remain strategically in charge, and have the master as a resource to get the ship functioning
> if taken aback or otherwise stalled (or any other situation).

So the captain says what he wants: get her moving. The master works out how, says so, does it,
and gives the ship back when she is under command. "Under command" here means what it meant
then: she has way enough on her to answer her helm, on a course she can lie.

This follows the con (`the-con.md`): an order that gives the master an aim and leaves the means
to him hands him the helm, the sails or both, and he says so. "Get her under way" is an aim for
both.

## What happens today (played at seed 1 in `sail-drill`, force 4, every sail whole)

- **Ordered onto a course she cannot lie** ("steer north" with the wind at north), she comes up
  into the wind and is taken aback. The game stops with "She's taken aback, sir!", then again
  with "She has sternway, sir: the helm is amidships." The helm stays amidships, as the rule for
  sternway says (`laying-aback.md`, L3), and nothing else is done: the captain has the helm and
  the sails. She swings to and fro across the wind, now and then making a knot and a half before
  she is taken aback again.
- **The master then says the wrong thing.** His finding "headed" fires: "The wind has headed us,
  sir, and the weather leeches are lifting. Shall we keep her full and by on the starboard
  tack?" The wind did not head her; the captain steered her into it. His proposal is close to
  right, but the reason is wrong, and "full and by" on the starboard tack was not the tack she
  was falling toward.
- **"Full and by" does get her out with a whole rig in a moderate breeze,** slowly: ten minutes
  later she was close-hauled at three knots. "Fill all sails" does not: she still lay in the
  wind's eye ten minutes later.
- **"Lay all aback" is not a stall.** It stops her, spills every sail and reports "The way is
  off her, sir: every sail spilled." That is the captain's intent, and "fill" gets her going.
- **With the master's own work in hand** (a route, or beating to a mark) he already boxes her
  off when she is taken aback (`out-of-irons.md`, "Boxed off on the new tack"). When the captain
  is conning her himself, nothing is done for him. That gap is what this plan fills.
- **With her jib gone in force 6** she will not keep a close-hauled course even under the
  master: she flies up into the wind, is boxed off, and does it again (`out-of-irons.md`, the
  last section, found and not mended). An order to get her under way would loop in the same way
  unless that is mended too (U5).

Everything the master would need to do already exists as pieces in `src/crew/manoeuvres.ts`:
boxing her off onto a tack (`startBoxOff`), paying her off and box-hauling her when she is in
irons (the phases "pay off" and "box-haul"), filling away from hove to (`fillAway` in
`src/orders/orders.ts`), and making sail by his judgement (`carry-sail`). What is missing is the
order that asks for them, the master choosing among them for the situation, and his offer to do
it when the captain has not asked.

## U1. The order: "get her under way"

The captain tells the master to get her under command. Plain forms the parser should take
(the lexicon offline, and Jev and the model online):

- "get her under way", "get us under way", "get us moving", "get way on her"
- "get us out of irons", "get her out of irons", "pay her off"
- "fill away" (the period's word for bracing the yards round to fill after lying hove to or
  aback; it is already the name of one of the master's phases)
- with a tack: "get her under way on the larboard tack", "fill away on the starboard tack"
- with a course after: "get her under way and steer west", "get us out of irons, then make for
  the hoy" (the sequence already works with "then" and "and")
- addressed: "master, get her under way"

"Fill the sails" is not one of them, by the recommendation in question 1: it already means the
hand order (every yard trimmed to draw), and a captain who says it means that.

**What he says when it is given** (the con's words, `the-con.md`, C1 and C4): "Aye aye, sir. I
have the ship now, sir. I intend to box her off onto the larboard tack and fill on her." The
sentence names what he is doing, from U2.

**When she is under command he gives the ship back,** and the game stops, as it does whenever
the master's task ends and he hands back what he held (C1): "She's under command, sir: full and
by on the larboard tack, NE by E, three knots. You have the ship." If a course was given after
the order ("and steer west"), the next order in the sequence is put in hand instead, and the
game runs on.

**Under command** is judged as the master already judges the end of a manoeuvre: on the course
he means her to lie (U3), within 10° of it, with headway of at least a knot and a half (or half
her speed close-hauled for the wind, if that is less) held for thirty seconds. The numbers are
the proposal's; the tests fix them.

**Where she is left:** on the course the captain named with the order, if any. Otherwise on the
captain's last course order, if she can lie it. Otherwise close-hauled on the tack she has
fallen off onto (question 2).

## U2. What the master does, by situation

He looks at how she lies and picks the first that fits. Each is a piece that exists, started
from a new entry point.

1. **She is already under command** (headway as in U1, her head outside the close-hauled angle,
   no yard aback): "She's under command now, sir." Nothing changes and nothing is taken.
2. **She is fast to something** (lashed alongside, grapnels holding, a boat hooking on): "Not
   while she's fast to the hoy, sir." Nothing is done.
3. **There is no wind to fill her** (under a knot of wind, Beaufort's calm): "There's
   not a breath to fill her, sir." Nothing is done. Towing her by the boats is a later order
   (`towing.md`).
4. **A manoeuvre of his is already getting her out** (a tack that missed stays, a box-haul): "I'm
   about it, sir: box-hauling her." The con is his already; he goes on.
5. **She is hove to:** he fills away, as making sail from hove to does now (`fillAway`), onto
   the course of U1.
6. **No canvas set to drive her** (everything furled or clewed up, or only the staysails): he
   sets topsails first, or as much as his judgement of the sail allows in the wind (`carry-sail`'s
   judgement), and says so: "I'll set the topsails, sir." Then the rest of this list.
7. **Her head is off the wind further than close-hauled, but sails are shivered, spilled or
   aback:** every yard filled and the helm on the course of U1.
8. **Her head is within the close-hauled angle of the wind** (in irons, or nearly), headway or
   sternway: he boxes her off onto the tack he chooses (`startBoxOff`, extended to take the
   tack). The tack is the one the captain named; otherwise the one her head is already falling
   toward; otherwise the one nearer the course the captain wants.
9. **Boxing off has made no progress for two minutes:** he box-hauls her, as he does now when
   paying off fails (the phase "box-haul"), and says so.
10. **Box-hauling has failed too** (ten minutes from the order, not under command): he says so
    once and gives the ship back: "She'll not come round under the canvas she has, sir. You have
    the ship." The game stops. This is the rule of `out-of-irons.md`, I4, applied to his own
    attempt: the captain is never left watching her lie still in silence.

The con through all of it is the master's. Any other helm or sail order from the captain takes
it back, as every order does now.

## U3. He says what would serve, before he is asked

The user: "the master should say what would serve, and do it if commanded."

A new finding of the master's, `stalled` (one entry in `src/orders/findings.ts`, nature `harm`,
about `handling`, closed by `cause`). He raises it when all of these hold:

- the captain has the helm (the con is his);
- the captain's orders mean her to sail: a course, full and by, a sail plan set to draw. Not when
  he stopped her on purpose: hove to, laid all aback, every sail spilled or shivered by his
  order, lying to by a vessel or a boat;
- she has had no headway, or her head inside the close-hauled angle with the yards taken aback,
  for a minute.

He says what is wrong and offers the order of U1, with the tack he would choose:

- in irons: "She's in irons, sir, and won't pay off with the helm amidships. Shall I box her off
  onto the larboard tack?"
- lying with no canvas to drive her: "She's no canvas to drive her, sir. Shall I set the
  topsails and get her under way?"

"Yes" issues the U1 order. Any other order closes it. "Don't trouble me with such things"
silences it, as for every finding. It is raised again as the re-raise rule allows for harm
(after ten minutes, then twenty).

It replaces the wrong "The wind has headed us" when the captain has steered her into the wind
(the first finding of "What happens today"). "headed" stays for a true heading shift of the wind,
when the captain's course was one she could lie when he gave it.

## U4. A course she cannot lie, questioned when it is given

The master already questions a tack he thinks she will not stay through, before it is put in
hand (`questionOrders` in `src/orders/officers.ts`). The same place takes one more case: a
course ordered inside the close-hauled angle, which she cannot lie at all.

"She'll not lie north, sir: the wind's dead ahead. Full and by on the larboard tack, NE by E, is
as near as she'll go. Shall I keep her so?" Yes gives "full and by" on that tack. Any other
answer steers the course as ordered, with "We'll try her, sir." The words follow how far inside
the angle the course lies ("dead ahead", "too near the wind").

This keeps her out of irons in the first place, which is cheaper than getting her out. It is
the noticing the user asked for in `out-of-irons.md`, applied to a course rather than a tack.

## U5. With her jib gone, she is eased by the helm she carries

The remedy `out-of-irons.md` proposes for the fault found and not mended: while she carries
much weather helm, close-hauled, the master brails up the spanker, and lifts the mizzen topsail
after it if that is not enough; he fills them again when the helm comes back toward amidships.
He already eases her so for a speed he keeps (`byLadder` in `src/crew/speed-keeper.ts`). Here
it applies while the con is his for U1, and after the hand-back only if the captain agrees
(question 4).

Without it, the order of U1 in force 6 with the jib split loops for as long as the game runs:
boxed off, flies up into the wind, boxed off again. With it, the test is that she holds
close-hauled for ten minutes and makes ground to windward.

## U6. "What would you advise?" (a question, optional)

The user's "(or any other situation)". The officers already carry a proposal with most of their
findings (the sail he would set, the course, heave to for the boat). A general question to the
master, "what would you advise?" ("what would serve?", "master, your advice?"), would answer
with his open finding and its proposal, or with what he sees now if none is open, and leave it
open for "yes" or "make it so". It takes no time and changes nothing, like "what are your
intentions?".

It reuses what exists: the findings and their proposals. Where he has no advice: "She's doing
very well as she is, sir." Proposed as a small last step, or later (question 5).

## U7. The parser

A new order is not finished until it has everything `command-system.md` lists under "Every
order goes through the parser". For this plan:

1. **`Intent`:** `{ kind: "under-way"; tack?: Hand }` in `src/orders/directive.ts`, compiled to an
   `OrderSpec` of the same shape in `src/orders/types.ts`. A course after it rides on the
   sequence the directive already has ("then", "and"). U6, if built, is `{ kind: "ask"; about:
   "advice" }` on the existing `ask` intent, and "make it so" is an answer, like "yes".
2. **The lexicon frame** in `src/command/lexicon.ts`, taking the forms in U1 with their fillers
   ("master,", "if you please", "at once") and the tack.
3. **The commands fixture:** a group with lexicon, Jev and model lines, and traps that look alike
   and mean something else: "fill the sails" and "fill the main topsail" (the hand order), "make
   sail" (a sail plan), "heave to", "get the boat under way" (the boats).
4. **A Jev verb** in `VERB_OPTIONS` (`src/command/jev.ts`), its tack read in `decide.ts`.
5. **The model's kind** and its field in `src/command/model.ts`.
6. **A live re-record** (`./scripts/test.sh live`): paid, the user's approval needed. Until it
   runs, the order works offline through the lexicon, and the recorded answers for Jev and the
   model do not know it.
7. **Help and the player guide:** `help sails` (or a new `help irons` topic) and
   `docs/player/orders.md`, then `npx tsx src/cli/help.ts --write`.

## U8. The god view, the demo and the words

- **The god view** already shows the con and each manoeuvre phase. The con line reads "both the
  master (getting her under way: box off, larboard tack)".
- **A demo script** in `sail-drill`: "steer north" (the master questions it, U4; the captain
  insists), she is taken aback, the master offers to box her off (U3), "yes", and she is handed
  back close-hauled. Played through the REPL in a test, as the other demo scripts are.
- **The words** go in `src/present/text.ts`, beside the out-of-irons lines.

## Tests (each written first, red then green)

- From head to wind with sternway, the captain conning: "get her under way" has her
  close-hauled on the tack chosen with headway inside five minutes, at four seeds, in force 3
  and force 5. The master says he has the ship, and gives it back with the game stopped.
- With a tack named, she ends on that tack, even when her head was falling toward the other.
- From hove to: she fills away onto the captain's last course.
- With every sail furled: he sets topsails first, then gets her moving.
- In a calm, and lashed to the hoy: he says why not, and takes nothing.
- When she is already under command: he says so, and takes nothing.
- Box-off with no progress for two minutes leads to a box-haul; ten minutes without success, he
  gives the ship back and says so.
- U3: the offer comes a minute after she is stalled under the captain's orders, never when he
  stopped her on purpose (hove to, laid all aback, spilled), and "yes" gets her under way.
- U3: steered into the wind, "headed" is not raised.
- U4: "steer north" with the wind at north is questioned; "yes" gives full and by; any other
  answer steers it as ordered.
- U5: with the jib split, force 6, under topsails, close-hauled under the master: she holds the
  wind for ten minutes and makes ground to windward.
- The parser: `test/command/coverage.test.ts`, the fixture group, and the traps.
- The golden hashes: the order is new, so nothing moves where it is not given. U3 and U4 change
  what the master says in any recorded game where the captain steered into the wind, and U5
  changes her sailing wherever she is close-hauled under the master with much weather helm. The
  golden check is run before and after each step to see which.

## Questions for the user

1. **"Fill the sails": the hand order, or this one?** Today "fill all sails" trims every yard to
   draw, and nothing more. Recommended: keep it so, since a captain who says it means the
   yards; when she is in irons and it will not serve, the master says so and offers U1 ("They'll
   not fill head to wind, sir. Shall I box her off onto the larboard tack?"). "Fill away" (the
   period's word for getting her going again) is the new order.
2. **Where she is left when he hands back.** Recommended: the course named with the order; else
   the captain's last course, if she can lie it; else close-hauled on the tack she fell off on.
3. **When he offers unasked (U3).** Recommended: a minute with no headway, or in irons, while the
   captain's orders mean her to sail; never when she was stopped on purpose. A less able master
   later might wait longer or never notice (`ships-company.md`).
4. **The remedy for the jib gone (U5): only while the master has the ship, or always?**
   Recommended: while he has the ship for U1, and whenever his own work has the sails (a route, a
   station). When the captain has the sails, the master offers it as a finding instead ("She's
   griping up, sir: shall I brail up the spanker?"), because the sails are then the captain's.
5. **"What would you advise?" (U6): now, or later?** Recommended: now, as the last step. It is
   small, it serves "any other situation" with what the officers already know, and it makes the
   master a resource the new player can call on at any time.
6. **The paid live re-record** at the end of U7 (Jev and the model, a few dollars): to be asked
   for when the offline work is green.

## The user's answers (2026-12-08)

1. Keep "fill the sails" as it is (the yards trimmed to draw): "Yes - you can keep current
   meaning."
2. Where she is left: as recommended, "and it can be simple for a captain so call for a course
   bearing while in irons and the master takes control of helm and sail to accomplish it."
3. The offer unasked: "Agree, but it's a noticing, and the captain might be in irons for a
   reason, so continually bugging him every minute is a problem in some circumstances. I think
   the noticing system already handles this so this notice event should be in that system."
4. The jib-gone remedy with the sails the captain's: "Yes, asks first."
5. "What would you advise?": "Yes build U6 now."
6. The paid re-record: approved. The user asked what one really costs (the answer is in "As
   built", U7).

## Work breakdown (test-first, in order; land after each)

1. **U2's core, offline:** the `under-way` order in the engine, from head to wind and from hove
   to, the con taken and given back, the hand-back stopping the game. The lexicon frame and the
   fixture's lexicon lines with it, so the order can be typed.
2. **U2's other cases:** no canvas, a calm, fast to something, already under command, a manoeuvre
   in hand, box-haul and the give-up.
3. **U5:** the spanker eased by the helm, so step 1 does not loop with the jib gone.
4. **U3:** the `stalled` finding, its offer and "yes"; "headed" not raised when the captain
   steered into the wind.
5. **U4:** the course she cannot lie, questioned when it is given.
6. **U6,** if the user wants it now.
7. **U7's online tiers:** the Jev verb, the model's kind, the fixture's Jev and model lines,
   then the paid re-record when the user approves it.
8. **U8:** the help, the player guide, the demo script and its test, the god view's con line.
   The handoff log's entry, this plan's "As built", and the CLAUDE.md line.

## As built (2026-12-08)

**U1 and U2, the order.** `src/crew/under-way.ts` is the master's task (`UnderWayTask` on
`CrewState.underWay`), stepped from `stepCrew` after any manoeuvre. Its plan each step
(`planOf`): in irons (her head more than 5° inside close-hauled with no headway, or within 30° of
the wind: `inIrons`, the one rule used by his work, his offer and a course ordered as she lies) he
boxes her off onto the chosen tack (`startBoxOff`, which now takes the tack); on the wrong tack he
wears her once she has a metre a second of way; otherwise he fills every sail and steers. Two
minutes of boxing off with no progress and he box-hauls her (`startBoxHaul`), once. She is under
command after thirty seconds held within 10° of her course at a knot and a half or more with less
than 18° of weather helm (`UnderCommand`); at ten minutes he gives up (`UnderWayFailed`), every
sail filled and the helm on her heading. The order (`underWayOrder` in `src/orders/orders.ts`)
refuses at once with a reason (`Order.why`) in a calm (under a knot of wind), fast alongside, with
a manoeuvre out of irons already in hand, or when she is under command already; otherwise it
stops the master's other work, sets topsails if no topsail or course is set, and starts the task.
The tack (`chooseCourse`): the one named; else that of the course named; else the side her head is
falling toward. Every other order but quarters, the guns and hooking on takes the ship back.
- The answer to question 2, a course ordered in irons: `underWayOnto` turns "get her under way"
  followed by a steer into one order with the heading, and turns a plain steer she can lie, given
  while she is stalled (in irons or with sternway, no manoeuvre, not hove to, not calm), into the
  same: "W, aye aye, sir. She'll not answer her helm as she lies: I'll box her off onto the
  starboard tack and fill away and steer W." Ordered when she is already under command, the course
  is simply steered.
- The con (`src/orders/con.ts`): both helm and sails are the master's ("under-way") while the
  task runs; the hand-back stops the game as any other. `underWayAim` (`src/present/con.ts`) says
  what he will do.
- Measured: from head to wind in 9 and 18 knots at four seeds each, under command within seven
  minutes (light air is the slow case); with her jib gone at four seeds, within eleven.

**U3, the offer.** A finding of the master's, `stalled` (`src/orders/findings.ts`), raised in
`handlingChecks` (`src/orders/officers.ts`) when the captain has the helm and steers a course or
by the wind, the master has no work in hand, and she is in irons, held inside the wind by a course
she could not lie when given, or has under a quarter of a knot of way. (Since 2027-01-01 a course
inside the wind does not count while she answers her helm on it, `answersHelm`: a knot and a half
on her, and her head within ten degrees of it. She is only pinched then.) It waits a minute (its own
grace) and then follows the noticing system's rules, as the user asked: after a no it is not asked
again for ten minutes, longer each time. Not raised when she was stopped on purpose: hove to,
every sail lifting, no topsail or course set (bare poles), a yard aback by order or waiting to be
backed, a boat of hers away. "Headed" is no longer said of a course that was inside the wind when
the captain gave it (`Officers.courseLay`); the wind heading her is still "headed".

**U4, a course she cannot lie.** `questionCourse` in `questionOrders`, a finding `cannot-lie`:
"She'll not lie N, sir: the wind's dead ahead. Full and by on the starboard tack, NW by W, is as
near as she'll go. Shall I keep her so, sir?" Yes gives full and by on that tack; any other answer
steers the course as ordered (`regardless`, so it is not asked again). Judged in the mean wind.

**U5, the jib gone.** While the master has the ship he eases her by her helm (`easeHer`): over 18°
of weather helm for ten seconds the spanker lifts, thirty seconds more and the mizzen topsail; each
fills again after a minute under 6°, four times sooner with lee helm. With the sails the
captain's, the finding `griping` asks first (the user's answer 4): "She's griping up, sir, and
carries her helm hard a-weather. Shall I brail up the spanker, sir?", with a grace of fifteen
seconds, since she flies up into the wind within the minute. The fault at the end of
`out-of-irons.md` is mended this way under the master; with the sails the captain's it is his to
accept.

**U6, "what would you advise?".** A question, not an order (`ask: "advice"`). `adviseCaptain`
gives the question already put, or the master's most pressing matter with a proposal, asked at
once without its grace and left open so that "yes" (or "make it so") does it; the game waits on
it. With the work his, he says what he is about; otherwise "She's doing very well as she is,
sir."

**U7, the parser.** The intent `under-way` (with a tack) and the question `ask advice` in every
tier: lexicon frames (`get her under way`, `get us out of irons`, `fill away`, `get way on her`,
`pay her off`...; `what would you advise`, `what would serve`, `what do you recommend`), Jev's
verbs `under_way` and `ask_advice`, the model's kinds, fixture lines in each tier. The live
re-record ran 2026-12-08: 2565 of 2566 lines right. The one wrong was an old line, "take the way
off her": Jev was already unsure of it, and the model, which before had asked "heave to, or throw
all aback?", now chose laying all aback. It is now read by the lexicon as heave to.
- **What the re-record cost,** measured from each answer's token counts (a temporary log, not
  kept) and the published prices: Claude Opus 5.5, 48 calls, 13,484 input tokens, 6,273 written
  to the cache, 294,831 read from it, 7,732 output: about $0.30 (output $0.15, cache reads $0.06,
  input $0.05, cache writes $0.03). Jev, 263 calls, 985,500 input tokens at $0.042 a million,
  output free: about $0.04. **The whole re-record: about 34 cents.** Most of Claude's input is
  read from the cache, since the system prompt is the same for every line.

**U8.** The help (`help orders`, `help con`, `help officers`) and the guide (`orders.md`,
`officers.md`) are written. **Not done:** a REPL demo script of its own (the words are tested
through the REPL in `test/cli/under-way-words.test.ts`), and nothing new in the god view beyond
the con line it already shows.

**Tests:** `test/orders/under-way.test.ts` (the order, U1, U2, U5), `test/orders/stalled.test.ts`
(U3, U4, U5's finding), `test/cli/under-way-words.test.ts` (the words at the REPL, U6).
Old tests that steered into the wind by chance, to test the parser or the clock, were moved to
courses she can lie, since the master now questions such a course.
