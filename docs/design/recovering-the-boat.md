# Recovering the boat: the officers speak of the ship's way

**Status:** built (2026-12-08), on the user's answers of that day. The part that needs a new
order, taking the boat in tow, is not built: it is sketched in [`towing.md`](towing.md) and is on
the roadmap.

## The problem

A boat sent away has to be got back: recalled, brought alongside, and hoisted in. Two limits on
the ship's own way govern it (`src/orders/boat-officer.ts`, `src/crew/boats.ts`):

- **The boat will not come alongside** a ship with more than two knots of way on, ahead or
  astern. She stands by under the lee quarter until it falls to a knot and a half.
- **A boat with a tackle on her may be stove** (her planking broken in) if the ship has way on as
  the hands hook on. The chance rises with the way, and with the sea from force 5.

Only way ahead or astern counts. A ship hove to drifts bodily to leeward, and the boat's officer
allows for that: he steers for where the ship will be. The boat comes to the lee side, always.
That is the period's rule (Boyd 1860, Brady 1848, in `docs/references/ships-boats.md`), and the
reason is the drift: the ship, with far more windage, comes down onto a boat under her lee and
holds her there in sheltered water, while a boat on the weather side is left behind and has the
sea breaking on her.

What was wrong was that nobody told the captain in time (the user, 2026-12-08):

1. **At "recall the cutter" nothing was said about the ship's way.** The captain heard of it only
   when the boat had sailed back and stood off: "she'll not come alongside while we have this way
   on".
2. **The master, keeping station on the boat, went on keeping it after she was recalled.** The
   boat steered for the ship and the ship for her station on the boat. In the master's own run
   one seed in eight took two hours (`the-con.md`, "As built").
3. **At "hoist in the cutter" with way on, the first lieutenant named the danger and began
   anyway.**
4. **A frigate hove to in this simulation fore-reaches at up to a knot and a quarter,** which was
   inside the band where the boat might be stove (a knot to two knots), though hove to is exactly
   how a boat is hoisted.

## What was decided

The user's answers (2026-12-08), to the four changes proposed and two left out:

1. At the recall with too much way on, the master says so and offers to heave to. Yes. (When
   towing exists he offers the tow as well: `towing.md`.)
2. Keeping station on the boat when she is recalled, the master heaves to of himself and says so.
   Yes.
3. At hoisting in with too much way on, the first lieutenant asks whether to wait until the way
   is off her. Yes. (When towing exists he may offer a tow in place of hoisting in: `towing.md`.)
4. The safe limit for hooking on is a knot and a half, not a knot. Yes. Both figures are the
   project's estimates: the sources give no number, only "as soon as the vessel's headway has
   sufficiently ceased" (Totten).
5. Boyd's rule that a boat never goes alongside a ship making sternway is left out. Yes. The
   frigate hove to here swings half a knot ahead and astern, and the rule would only add waiting.
6. Taking the boat in tow goes on the roadmap, with a sketch of its plan. Yes.

Who speaks follows whose business it is. The ship's way is the master's, and the remedy (heaving
to) is his to carry out. Hoisting boats in and out is the first lieutenant's evolution, and the
boat at risk is in his charge.

## As built

- **The recall, with way on** (`wayAtRecall` in `src/orders/officers.ts`, called by the deck's
  answer in `src/cli/deck.ts`). After "Recall the cutter, aye aye, sir. Her pendant over the
  weft, at the main." comes a line of the master's:
  - with more than two knots on, and the ship not heaving to: "We've four knots of way on, sir:
    the cutter will not come alongside with more than two. Shall we heave to, sir?" Yes heaves
    to. The question is of a new kind, `way-on-for-boat`, offered as the first lieutenant's offer
    to run out the guns is. It goes of itself when the ship heaves to, when her way falls to two
    knots, or when the boat has our line;
  - keeping station on that boat (the master or the officer of the watch conning): "I'll heave
    to for her here, sir. I leave off keeping station on the cutter: you have the ship, sir."
    The order to heave to is given for him, and it ends the station as any heaving to does.
    Matching her speed with the captain steering is not a station he cons, so there he asks.
- **Hoisting in, with way on** (`askHookOn` in `src/orders/officers.ts`). With more than a knot
  and a half on, the hands go to the tackles and make ready, and the first lieutenant asks:
  "We've two and a half knots of way on, sir: she may be stove against the side as we hook on.
  Shall I wait until the way is off her?"
  - Yes, or no answer at all: they hook on when her way is a knot and a half or less
    (`BoatWork.hookOn: "way-off"` in `src/crew/boats.ts`; no dice are thrown while they wait).
    Ready and still waiting, he says once, as a report that stops the game under normal
    auto-pause: "The tackles are overhauled, sir: we'll hook on the cutter when the way is off
    her."
  - No: "Hook on at once, aye aye, sir.", and she takes her chance as before.
  - The answer is an order of a new kind, `hook-on` (`when: "way-off" | "now"`), carried out at
    once alongside the orders in force, as running out the guns is. It is not an order the
    captain can type: it exists to carry the answer. The question's kind is `hook-on-with-way`.
- **Hoisting out is unchanged.** With way on, the first lieutenant names the danger and begins,
  as before. The danger there comes at the end of six stages, and the captain has those minutes
  to take the way off her.
- **The safe limit** is `SAFE_WAY = 1.5` knots (`src/crew/boats.ts`), for hoisting out and in.
  At two knots the chance is one in four, as before, so it now rises more steeply between.
- **Where the master's words about the ship go.** When the master has a line of his own in the
  answer to an order on deck, what he leaves off and who has the ship now are joined to that
  line, not to the first line of the answer (`src/cli/session.ts`).
- **Not changed:** the master's own run after the cutter (`leadingOrders` in
  `src/exercise/par.ts`) still heaves to when she lies to and recalls her once hove to.

## Tests

- `test/crew/boats.test.ts`: the limit; the hands waiting to hook on (said once, no dice, the
  sternway counted, stowed when the way comes off); told to hook on at once after all.
- `test/cli/deck.test.ts`, "the ship's way and the boat": the master's offer at the recall and
  yes to it; no question lying to or heaving to; the master heaving to of himself from his
  station; the first lieutenant's question, yes and no; the report when held; nothing asked at a
  knot and a quarter.
- `test/cli/boat-ahead-demo.test.ts`: working up's second part, where the recall now comes
  before the master has reached his station astern of the boat lying to.
- `test/orders/findings.test.ts`: the two new kinds in the table.

## Not done

- **No new order for the player.** "Hook on at once" and "wait for the way" are answers, not
  orders. An order would need the parser's whole chain and a paid re-record
  (`command-system.md`, "Every order goes through the parser").
- **A captain who neither heaves to nor answers** is told once that the hands are waiting. The
  boat hangs on her rope until the way comes off.
- **Sternway** is treated as headway (answer 5).
- **Taking her in tow:** `towing.md`.
