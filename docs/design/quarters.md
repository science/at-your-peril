# Quarters: noticing in action

**Orders understood by the parser** (2026-12-07, `every-order-understood.md`): the orders on deck this
plan names by their phrases are `Intent` kinds read by the layered parser (`command-system.md`, "Every
order goes through the parser"). The phrases here are examples the lexicon reads, not a fixed list; Jev
and Claude take other wordings. A new phrase or order goes in `src/command/deck-lexicon.ts` with lines
in every tier of the commands fixture, never in `src/cli/deck.ts`.

**Status:** built (2026-12-06; Q1 to Q5), as approved 2026-12-05 (the user's decisions below).
The demo is `test/cli/quarters-demo.test.ts`. Where the build differs from the plan below: the
master's hard-blow warning reads the blow from his forecast's own `Struck` events rather than
from a closing speed of its own (Q1), and its proposal falls back to the next topsail still
drawing, then heaving to.

## The problem

Playing the hoy, the user steered for her by hand. The master asked again and again whether to
alter course, because she was "very close aboard". The officer of the watch cried out every time
a small alteration brought her back onto the course. But closing her was the point of the
exercise. The parse journal (`journal/2026-12-06T07-10-19-hoy.jsonl`) shows four `resume`s in
about two minutes of game time at the end.

There were three causes.

1. **The forecasts treat the hoy as anchored.** The master's forecast (`runAhead` in
   `src/orders/reckoning.ts`) sails a copy of the world forward, and the hoy moves in that copy.
   But `closestAlong` measures the forecast track against `world.objects`, which are the objects
   where they are now. The officer of the watch's dead reckoning (`closestApproaches`) uses the
   ship's velocity alone. For buoys this is harmless. For a moving vessel, steering at where she
   is now always looks like a collision. In a scratch run the master's forecast had the ship
   touching the hoy in 253 s. Sailing the same course in the world itself gave a closest approach
   of 347 m between the centres, because she had moved on.
2. **The hoy was "meant to be close" only while the master was conning.** That meant during "lay
   her aboard", or while she was grappled. A captain steering for her himself got no exemption.
3. **Danger is the one nature the officers repeat for.** A danger less than 120 s off is a level
   worse, and may be raised again after 60 s. The officer of the watch's cry is re-armed whenever
   the course stops touching her.

## The decisions (the user, 2026-12-05)

- **Being at quarters is the main gate.** In action, noticing works differently. The captain
  enters quarters by an order ("beat to quarters", "clear for action") and leaves by an order
  ("beat the retreat", "secure from quarters").
- **Remarks at quarters still stop the clock.** Auto-pause is unchanged.
- **Clearing for action takes time now:** ten minutes, a fixed figure for the present. When the
  ship's company comes (`ships-company.md`), it becomes a figure that depends on the crew's skill.
  The time is named when the order is given: "She'll be cleared for action in ten minutes, sir."
  (Six minutes since every-order-understood.md O2, 2026-12-07: the user's figure for a skilled
  company, 8 average and 12 raw to come with the skills plan. Clearing now casts every gun loose
  from its sea lashings and has the officers of the quarters draw the stale charges and load fresh:
  `clearGuns` in `src/orders/guns.ts`.)
- **The first lieutenant notices both ways.** He asks "Shall I beat to quarters?" when an action
  is in hand and the ship is not at quarters. He asks "Shall I beat the retreat?" when she is at
  quarters with nothing left to engage.
- **The forecasts are fixed in the same piece of work.**

## The rules at quarters

The officers' noticing changes from the moment the drum beats. The officers are at their stations
at once, so the change does not wait for the clearing to finish.

- **The vessel being engaged is meant to be close.** For now that is the quarry of the boarding
  exercise in hand, until she is taken. In milestone 2 it will be the enemy. Neither the master's
  "standing into danger" nor the officer of the watch's cry is raised about her for being close.
- **The one warning about her is a hard blow.** The exercise calls a blow hard above 1.5 knots of
  closing speed into her side (`HARD_KN` in `src/exercise/exercise.ts`), and it costs fifteen
  minutes. The master's forecast sails a copy of the world, so it already holds the blow the
  exercise would judge, with its speed. When his forecast shows a hard blow, he says so: "We're
  coming up on the hoy too fast, sir. As she goes, we shall run aboard of her hard. Shall I shiver
  the main topsail?" This is a new finding, `coming-up-hard`. The officer of the watch cries out
  for the quarry on the same test.
- **Every other matter is raised at most once,** unless it grows a level worse. The re-ask wait
  becomes infinite at quarters. The exceptions:
  - **More sail she could carry** is not raised at all. In action the captain's fighting sail is
    his own choice.
  - **Danger from anything else** (a buoy, the hoy's own buoy, later a shoal) keeps its usual
    re-ask rule. Keeping her off the ground in action is the master's most important duty.
  - **The officer of the watch's cry** is unchanged for everything but the quarry. It stays the
    safety floor.

## What depends on being cleared for action

**Boarders away needs it.** The boarders are armed and mustered as the ship clears for action.
Without this, the ten minutes would change nothing.

- Before she is at quarters: "We're not at quarters, sir: the boarders aren't called."
- While she is clearing: "We're not cleared for action yet, sir: four minutes more."
- Grappling needs no quarters. The grapnels are thrown by the hands on deck.

When gunnery comes (Part D), casting loose the guns will need it too.

**Par:** the master's own run beats to quarters as the exercise starts, before the start line.
The run in to the line takes about four minutes, so the clearing goes on into the chase. If his
run would reach "boarders away" before she is cleared, par waits for the clearing. A captain who
beats to quarters at the start loses nothing against par, and one who leaves it late does. Par is
measured again in Q2, and the decision log records any change.

## The first lieutenant's prompts

These are outside the calibration corpus, like the working-up board's prompts (`BOARD_KINDS`).
They are rules, not judgement.

- **`to-quarters`:** a boarding exercise is in hand (laid and not finished), and she is not at
  quarters. After 60 s: "We shall be closing the hoy, sir. Shall I beat to quarters?" Its nature
  is "objective", so he asks once. A no stands for as long as the matter lasts.
- **`stand-down`:** she is at quarters, and nothing is engaged (no boarding in hand, or the
  quarry is taken), and no boarders are across. After the usual 120 s: "The hoy is ours, sir.
  Shall I beat the retreat?" Or, with no action at all: "There's nothing to engage, sir. Shall I
  beat the retreat?" He asks once.

Yes issues the order. The orders are an `OrderSpec`, `{ kind: "quarters"; beat: "to" | "retreat" }`,
that is carried out at once, like `fill`. The typed forms are deck orders (`src/cli/deck.ts`),
like "grapple her". They are read before the order parser, so neither the lexicon's verbs nor
Jev's need a paid re-recording. A form of words outside the deck order's list goes to Jev, which
reads beating to quarters as off-topic today. That is acceptable until milestone 2 teaches it the
verb.

## What the player sees

- `status` names the state: "At quarters, clearing for action: six minutes more", or "At
  quarters, cleared for action".
- The god view's officers panel shows the same, and draws no danger ring on the quarry at
  quarters.
- The help gains the orders under its deck-orders topic, and the player guide says what changes
  at quarters.

## Work breakdown

1. **Q1, the forecasts move the vessels.**
   - `runAhead` records each moving object's position at each track point, from the copy of the
     world it sails.
   - `closestAlong` measures the gap between the ship and each vessel at the same moment. Between
     two track points both move in a straight line, so the gap is taken exactly along that line
     and a fast crossing is not missed. Where the track would touch, the time given is the first
     touch.
   - `closestApproaches` uses the ship's velocity relative to the object's. A vessel lashed
     alongside moves with her and is never closing.
   - The closing speed of a blow needs no measure of its own: the forecast's events hold the
     exercise's `Struck`, with its speed and how hard it was.
   - Tests: a hoy crossing ahead, with the ship steered at her present position, is no danger in
     either forecast. A stern chase that will touch her is found, with its closing speed. Buoys
     give the same answers as before. The full suite stays green.
2. **Q2, quarters.**
   - The state is `world.quarters: { since, readyAt } | null`. The orders, the event
     `ClearedForAction` (routine, so normal auto-pause lets it pass), `status`, and the god view.
   - Boarders away is gated on being cleared for action. Par beats to quarters at the start.
   - The hoy demo beats to quarters.
3. **Q3, noticing at quarters.**
   - One shared helper names the vessels meant to be close. It replaces the copies in
     `lieutenant.ts`, `world.ts` and `inspect/frame.ts`.
   - Re-asking is once only at quarters, and more sail she could carry is never raised.
   - The new `coming-up-hard` finding, with its proposal (a new `OrderSpec`, `shiver`).
   - The officer of the watch's cry for the quarry only on a hard blow.
   - Tests: steering for the hoy by hand at quarters raises no "standing into danger" about her.
     Ramming her stern raises `coming-up-hard`, and the cry. The hoy's buoy is still warned of.
     Out of quarters, nothing changes.
4. **Q4, the first lieutenant's prompts:** `to-quarters` and `stand-down`, their words, and
   their tests.
5. **Q5, the demo and the docs.**
   - A REPL demo plays the hoy by hand at quarters, from the drum to the retreat
     (`test/cli/quarters-demo.test.ts`).
   - The help topic, the player guide, `docs/player/commands.md`, the decision log, the hoy's
     design note, and CLAUDE.md's handoff and test counts.
