# Jev-only orders: a study and a plan (2026-12-20)

**Status: a study for the user's decision. Nothing here is decided or built.**

The user asked whether to go Jev-only for orders: the model costs nearly all of each re-record ($3 to $5 a run, against
Jev's cents, and most of its six to eight minutes), and every new order needs a model kind and model lines as well as a
Jev verb. This study measured, offline and with no paid calls, what the player would lose with the model tier off, what
cheap mends would win back, and what a Jev-only default would change in how orders are added and re-recorded. Every
line that changes, with Jev's answer and the model's, is in `docs/review/jev-only-lines.md`.

## The parser today, in one paragraph

An order goes first to the offline lexicon (`src/command/lexicon.ts`, `deck-lexicon.ts`). What it cannot place goes to
Jev, a cheap classifier that returns a probability for each verb and some flags (is it a question, is it negated, does it
hold several orders, is it about sailing at all). Code (`decide()` in `src/command/decide.ts`) turns Jev's answer into an
order when it is sure, into a question back ("Beg pardon, sir: cease firing, or belay?") when two verbs share the
probability, or escalates it. Escalated lines go to the model (Claude), which returns an order, a question back, or a
reason it is no order. With the model off, an escalated line is answered "I don't understand, sir."

## What was measured

1. **The UAT journals** (`journal/`, 40 files, 4 to 19 December). Each order line records which tier answered it and,
   for Jev, its top verb, the probability, and why it escalated. Every line the model answered was asked again of
   today's lexicon, in its own level's context (the level started at the journal's seed; the ships as at the start, not
   as at the moment, which may miss a line naming a ship not yet known).
2. **The commands fixture** (`test/command/fixtures/commands.json`), every line run twice through the whole parser from
   the recorded answers (`test/command/recordings`): with Jev and the model, and with Jev alone. Each line was scored as
   the pipeline test scores it: right, asked (a question back offering the right kind of order), unresolved, or wrong.
   26 lines have no recording and were left out.

The scripts are not kept in the repository; the method above repeats them.

## What the figures say

**The journals: the model answered 49 of 1,296 order lines (3.8%), and Jev-only loses 11 of them (0.85%).**

- Tiers: lexicon 937, Jev 310, model 49.
- Of the 49, today's lexicon reads **21** itself (most were the model refusing an order the lexicon has learnt since,
  such as "fire on the cask as they bear").
- Of the other 28:
  - 9 were game controls and typos ("unpause", "save", "x20'", "resme"), where "I don't understand" serves as well as the
    model's "that is not an order I can carry out";
  - 6 the model did not help either ("go to the crow's nest", "where is the cover?");
  - 2 the model only answered "You'd best ask that of the officer who keeps that reckoning" ("are we at quarters yet?",
    "has Vigilante struck"): code could answer these, a gain over the model;
  - **11 are real losses**: 3 questions back the model asked well ("cut loose the cutter": "hoist out the cutter, or
    send her away?"), 5 orders Jev had right at 0.99 to 1.0 but escalated for a word the value reader did not use ("set
    speed half a knot faster than the hoy" four times, "lay the yards aback"), 2 questions the model answered ("what
    about Vigilante", "what distance is the new sail?"), and 1 compound order ("set 065 with all the sails she'll
    carry").

**The fixture: 85 of its 2,571 lines change result without the model; with the mends below, 71 of them are won back, 55 of those as a question back.**

- The 1,889 lexicon lines are untouched. Of 487 Jev lines, 49 that the model now rescues become unresolved. Of 195
  model lines, 149 are right without the model (the lexicon or Jev reads them now), 10 are asked either way, and 36
  become unresolved.
- Another 14 lines keep their score but lose the model's kinder words: "don't tack" gets "Very good, sir." from the
  model and "I don't understand, sir." from Jev-only.
- The 85, by the cheapest mend that would win each back (the mends are described in the next section):
  - **(a) a question back from Jev's top two verbs: 32.** In every one the right order is one of the two, as in "let
    her fall off a little" (bear away 0.21, keep station 0.14) or "slip the hawser now" (tow 0.44, slip the cable 0.32).
    Each becomes a question, not an order carried out.
  - **(b) the unused words: 12.** Jev's verb is right, at 0.94 to 1.0 in all but two, and the line escalates because a
    value reader leaves a word unread: cables, knots, minutes, miles, yards. Nine would be right with the reader taught
    the word; three ("steer 330 at 4 knots", "steer ESE for twenty minutes", "shadow that lugger, a cable or so astern")
    want a question back, as the model gives.
  - **(c) questions answered in code: 7.** Jev's top verb is the right `ask_*` at 0.44 to 0.60 ("have we touched
    bottom": ask aground 0.60), and only the question flag sends it up.
  - **(d) a negation or "several orders" flag over a sure verb: 20.** Jev's top verb is right at 0.97 to 1.0, and the
    line escalates on a negation word or the several-orders flag: "no more firing" (cease fire 1.00), "open the ports
    and run the guns out" (run out 1.00), "not a glimmer to show from this ship tonight" (darken ship 0.97).
  - **Negation or several orders, Jev unsure: 10.** The right kind is among Jev's top two in each, so a question back
    would offer it, but the values are often what the negation carries ("don't waste shot beyond effective range" is
    fire only within effective range, not fire as they bear). Counted as lost.
  - **Lost: 4.** Jev's top two do not hold the right order ("get all the canvas off her", "shape a course for number
    one", "get us a couple of cables off the pin", "put one into the water under the hoy's forefoot").

So Jev-only with the four mends gets right first time about 16 of the 85 (most of (b) and (c)), asks a question in about
55, and loses about 14. The model gets nearly all 85 right first time. The cost of going Jev-only, for a player using
fixture-like language, is more questions back, not more wrong orders: no line in either run was carried out wrongly.

## The mends

Each is in `decide()` and its value readers, written in code, tested offline from the recordings, and asked of Jev at no
new cost. None needs a new Jev verb except the two new `ask_*` verbs in (c).

- **(a) A question back from Jev's top two when unsure.** Today `decide()` asks only when the top two together reach
  `T.pair`; below it, it escalates. With the model off, ask from the top two whenever the top verb is at least, say,
  0.2 and the top two are of different kinds: "Beg pardon, sir: bear away, or keep station on her?". The player answers
  by naming one (as `CHOICES` does) or gives the order again. Risk: a question to a line that is no order at all
  ("save", "resme"); keep the escalation for lines whose top verb is under the floor, and leave game-control typos to
  "I don't understand".
- **(b) The unused words read, or asked about.** The value readers learn speeds over or under a vessel's ("half a knot
  faster than the hoy"), distances in a station ("a couple of cables back"), and "yards" in sail work; a time or a speed
  on a course ("for twenty minutes", "at 4 knots") gets a coded question, as the model asks now: "Steer 330, sir; and
  the four knots: shall I keep that speed?". Every journal loss of this kind (5) and 9 of the fixture's are values the
  readers already almost handle.
- **(c) Questions answered in code.** Accept an `ask_*` verb as the top choice at a lower floor (0.4) when the question
  flag is up, or ask between two `ask_*` verbs. Add `ask_quarters` ("are we at quarters yet?") and `ask_struck` ("has
  the Vigilante struck?"), answered from the game's state as the other `ask_*` verbs are; and read "what distance is
  the new sail?" and "what about the Vigilante?" as `make_of`. This wins 7 fixture lines, 2 journal losses, and 2
  journal lines the model only deflected.
- **(d) A confirming question for a sure verb under a negation or several-orders flag.** When Jev's top verb is at 0.95
  or more and the line escalates only for a negation word or the several-orders flag, ask "Beg pardon, sir: cease
  firing?" rather than escalate. **It must stay a question**: the negation flag also catches "don't fire", where Jev may
  be sure of a firing verb, and carrying out the top verb would then do the opposite of the order. The question names
  the order, so a no costs the player one line.

## What a Jev-only default changes

- **The flag.** The model tier is off by default, behind a flag (say `--model`, or `ORDERS_MODEL=1`), and used only
  with an Anthropic key present, as now. `ClaudeInterpreter`, its schema, its recordings and the model's lines in the
  fixture are kept, and the pipeline test keeps running them offline, so turning the flag on later is not a rebuild. The
  opposing captain's Claude mind (`--live-captain`) is a different use and is not touched.
- **The rule "every order goes through the parser"** (`command-system.md`) keeps its sense: no order matched by a fixed
  list of phrases. Its checklist changes in two items:
  - item 3, the fixture group needs `lexicon` and `jev` lines and its traps; `model` lines become optional;
  - item 5, a model kind is no longer required for a new order. `test/command/coverage.test.ts` stops requiring a model
    kind for every `Intent` kind; the kinds the model has stay. With the flag on, the model cannot give an order it has
    no kind for: it answers with a question or "not understood", which is safe.
- **The re-record** becomes Jev's alone: `LIVE_JEV=1` for the Jev half, cents and a fraction of today's minutes, still
  paid and still the user's to approve, and so cheap that it can be run whenever orders land rather than batched before
  each UAT. The model's half is run only when the flag is to be used, for example before a playtest by someone new.
  The queue (`docs/review/rerecord-queue.md`) lists Jev verbs and Jev lines only.
- **The journal report** (`src/cli/journal.ts`) already lists lines not understood and what the player typed next.
  Without the model those lines are the lexicon's and Jev's to-do list, and the report should be read after each
  playtest.

## Risks for a new player

- **The journals are mostly one player who has learnt the words.** 937 of the 1,296 lines were read by the lexicon; a
  newcomer types more lines like the fixture's Jev and model lines, which are written to be varied. The fixture's
  figure is the better guide for them: about one line in eight that gets past the lexicon fails Jev-only today, and
  with the mends most of those become a question back rather than an order.
- **Long and compound sentences** ("don't chase her tail, steer to fall in with the hoy where she'll be in an hour",
  "she's dry enough now, stop pumping and send the men back to their guns") are where the model is strongest and Jev
  weakest. The lexicon splits "and" and "then"; a sentence held together by a negation or a condition is not split.
- **Questions** are more varied than orders, and Jev knows only the `ask_*` verbs it has. The model's answers to them
  were mostly deflections in the journals (11 of its 49 lines were "You'd best ask that of the officer who keeps that
  reckoning"), so little is lost there now, but a new player asks more.
- **Courtesy.** "Very good, sir." to "don't tack" and the officers' polite refusals become "I don't understand, sir."
  for 14 fixture lines. A coded reply for a negated line with no order in it would keep the tone.
- **Mitigations:** the mends; a line in the help and the first page of the guide that the officers understand plain
  orders best, one at a time; the landsman's words (`src/command/landsman.ts`), which already turn "speed up" into the
  sea's; the flag, for a playtest by someone new.

## For the user's decision

1. Whether to make Jev-only the default for orders, with the model behind a flag.
2. Which mends to build first. In return for the work: (b) and (c) win back nearly all the journal losses; (a) and (d)
   turn most of the fixture's losses into questions back.
3. Whether new orders still get model lines and a model kind when they are cheap to write (keeping the flag useful), or
   none.
