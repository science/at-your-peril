# The Command System: Orders in Plain Speech, Carried Out by People

Status (2026-12-03): Part 1, understanding, is built and wired into the game (C0, C1, C2, C3,
C5 and C7 below). Parts 2 and 3 are proposed. Research behind it:
`docs/references/language-understanding.md`.

This plan has three parts, matching the user's request:

1. **Understanding:** the captain can say an order many ways, and the game works out which order
   was meant.
2. **Complex orders:** one order from the captain can set several departments to work, in
   sequence and on conditions.
3. **Answering back:** the master and the other officers say what is wrong with an order, or
   what it will cost, often as a question, and the game pauses for the answer.

## The central idea: separate the words, the plan and the judgement

The three parts are three separate stages. Each has a typed boundary, so each can be built,
tested and replaced on its own.

```
 captain's words
      │
      ▼
 ┌────────────────────┐   "steer 330", "Master, nor'west by north a quarter north",
 │ 1. UNDERSTANDING   │   "Lay us alongside that frigate, as I intend to board her"
 │ layered: lexicon,  │   normalise → split clauses → classify the verb (lexicon,
 │ Jev, then LLM      │   then Jev) → code reads the values → LLM only if stuck
 └─────────┬──────────┘
           │  Directive (typed: who, what, target, when, why)
           ▼
 ┌────────────────────┐   the master, gunner, boatswain, first lieutenant and marines
 │ 2. PLANNING        │   each get tasks, in order, with conditions
 │ coded doctrine     │
 └─────────┬──────────┘
           │  Plan (tasks per department, the method chosen)
           ▼
 ┌────────────────────┐   "She won't lie closer than six points, sir."
 │ 3. APPRAISAL       │   "I'd have to overshoot her and wear, sir."
 │ coded checks       │   before the plan starts, and all the while it runs
 └─────────┬──────────┘
           │  Concerns (typed: what, how serious, who notices, the alternatives)
           ▼
 officers' replies, questions, auto-pause, then execution by the existing crew code
```

The rule that holds it together: **a language model only ever translates.** It turns words into
a `Directive`, and later turns a typed `Concern` into an officer's words. It never decides
whether something is possible, never moves the ship and never draws from the RNG. Coded game
logic decides feasibility and does the work. This is the pattern of Google's SayCan robot
research: the language model proposes, and a separate scorer decides what can actually be done
from the current state. For us, that scorer is the master's appraisal.

What this buys:

- **Determinism and replay survive.** The command log records the `Directive` that came out of
  understanding, not just the typed line. Replay uses the recorded `Directive` and never calls a
  model, so it reproduces the game exactly, as it does today.
- **Known phrasings need no key.** Every `Directive` can also be reached through the offline
  lexicon, using a canonical phrasing, so the commonest orders cost nothing and work without a
  network. Free-text play does need keys: the player brings an Anthropic key and a TypeSafe key
  (user's decision, 2026-12-03; see "Who holds the Jev key").
- **Tests stay offline.** Stages 2 and 3 are plain code. Stage 1 has an offline lexicon and
  recorded providers for Jev and the model.

## Part 1: Understanding

### Every order goes through the parser (the rule; the user, 2026-12-07; Jev alone, 2026-12-20)

Every order to the ship or to her people is understood by this layered parser: the offline
lexicon, then Jev. Claude is the third tier only with `--model`: since T148 (the user, 2026-12-20,
`jev-only-orders.md`) the model tier is frozen, and what Jev cannot place is mended in code
(`decide()`): the words a value reader left unread are read or asked about, a question back is
asked from Jev's top two verbs, a plain question is answered by code, and an order Jev is sure of
under a negation or several orders is asked about ("Beg pardon, sir: cease firing?") and carried
out on a yes. No order is matched by a fixed list of phrases anywhere else,
in the session or in `src/cli/deck.ts`. The orders on deck (the guns, quarters, the boarders,
the grapnels, the boats, the signals, shivering and filling) were built as fixed phrases. Since
`every-order-understood.md` O3 they are `Intent` kinds (`DeckIntent` in `src/orders/directive.ts`)
read by the lexicon (`src/command/deck-lexicon.ts`, tried before the other frames, as they were
read before the parser) and carried out at once by `carryOutDeck` in `src/cli/deck.ts`, which
keeps only their answers. O4 and O5 taught them to Jev and Claude, and no exception is left.
`test/command/coverage.test.ts` fails if any `Intent` kind has no fixture group, lexicon line, Jev
verb or model kind.

A new order is not finished until it has all of these:

1. its `Intent` kind (`src/orders/directive.ts`), compiled to an `OrderSpec` or carried out at
   once;
2. a lexicon frame with slot readers (`src/command/lexicon.ts`) that takes the order with its
   ordinary fillers and modifiers, not a single phrasing;
3. a group in the commands fixture with `lexicon` and `jev` lines, and trap lines that look alike
   and mean something else (no `model` lines: the model tier is frozen, T148);
4. a Jev verb option (`VERB_OPTIONS` in `src/command/jev.ts`), with its values read in code
   (`decide.ts`);
5. no model kind: the model keeps the kinds it had at the freeze, and `test/command/coverage.test.ts`
   fails if it gains one. With `--model` it answers an order it has no kind for with a question or
   "not understood";
6. a live re-record of Jev's recordings (`./scripts/test.sh live`, cents; the model's are left as
   they are, `./scripts/test.sh live-model` only before `--model` is to be used);
7. its help topic and player guide page.

What an officer says when the words are no order is written in code, in every tier: the model
returns only a reason (`question`, `greeting`, `negated`, `not-an-order`, `not-understood`), and
`refusal()` in `src/command/model.ts` writes the answer, so no fact or promise it invents reaches
the player.

The game's own controls are not orders given in the game and stay typed commands (the user,
2026-12-07): pause, resume and the time rates (x1 to x100), and with them help, status and the
other reports, go, next, wait, autopause, dev, record, quit, and the working-up board's
commands. Answers to an officer's question have their own reader
(`src/command/replies.ts`, offline then Jev).

### The Directive (the order as the game understands it)

The Directive is the typed form of an order. It follows the "five Ws" used by C-BML, a NATO
language for making military orders unambiguous in simulations: who, what, where (the target),
when and why. The *why* matters most for complex orders, because the purpose changes the plan.

```ts
interface Directive {
  to?: Role;              // who: "master", "first-lieutenant", "gunner", "boatswain",
                          //      "officer-of-the-watch", "all-hands". Defaulted by the doctrine.
  intent: Intent;         // what: a closed vocabulary (below)
  when?: Trigger;         // when: at once (default), or a condition ("when she bears",
                          //       "when we're two cables off No. 1", "at four bells")
  purpose?: Purpose;      // why: "board", "rake", "escape", "keep-the-gauge", "speak-her", ...
  then?: Directive;       // a sequence: "tack, then make for No. 1"
}

type Intent =
  | { kind: "steer"; course: Course }           // absolute, or relative: "a point to starboard",
                                                //   "luff", "bear away", "steady", "meet her"
  | { kind: "full-and-by"; tack?: Tack }
  | { kind: "tack" } | { kind: "wear" } | { kind: "heave-to" }
  | { kind: "sail"; change: SailChange }         // a named plan, "more sail", "shorten sail",
                                                //   "set the topgallants", "reef the topsails"
  | { kind: "beat-to"; target: Place }
  | { kind: "make-for"; target: Ref }            // sea trials, Part A
  | { kind: "round"; target: Ref; side: Side }   // sea trials, Part A
  | { kind: "lay-alongside"; target: Ref; side?: Side | "windward" | "leeward" }
  | { kind: "close"; target: Ref; range: RangeBand; quarter?: Quarter }
  | { kind: "beat-to-quarters" }
  | ...;                                         // grows with each milestone

type Ref = { kind: "mark" | "contact" | "object"; id: string };  // only things the captain perceives
```

Today's `OrderSpec` (`src/orders/types.ts`) stays as the executable layer underneath. Simple
intents compile straight to an `OrderSpec`. Complex intents compile to a Plan (Part 2).

Besides orders, the captain says other things, so understanding returns one of five replies:

- **directive:** an order, as above.
- **answer:** a reply to a question an officer has just asked ("yes, wear her", "the second
  one", "carry on").
- **query:** a request for a report ("what's she making?", "where away?", "how's the wind?").
- **clarify:** the order is understood in part, and an officer needs one more fact. This
  carries a typed question with options ("Which side, sir: larboard or starboard?").
- **unknown:** not understood. The officer says so, offers the nearest canonical phrasings, and
  the clock does not start.

### Reading the order back

The officer repeats the order in his own words, as a helmsman repeats a course. This is period
practice, and it is the player's check that the game understood.

- "steer 330" → "Three-thirty, sir. Nor'west by north, a quarter north." A period compass was
  read in points and quarter-points; 330° is NW by N ¼ N (329°). Degrees stay accepted for
  convenience, and the readback gives both.
- Note that "north-north-west" is 337.5°, not 330°. The readback is where a slip like that
  becomes visible.

### A layered parse (recommended; revised 2026-12-03 at the user's direction)

The order is not interpreted as a whole sentence. It is broken into small decisions, and each
decision is made by the cheapest thing that can make it reliably.

- **Closed choices go to a classifier:** which order verb, which side, which purpose, which
  mark, which contact, which sail plan. Each is a pick from a list. The lists of marks and
  contacts are built fresh from what the captain can see.
- **Open values are read by code:** a course, a number of points, a distance. Once the verb is
  known this is easy, because the code knows what kind of value to look for. If the verb is
  "steer", the job is only "find a compass course in the rest of the line".

The steps:

1. **Normalise (code).** Lower case. Remove addresses ("Master,", "Mr Hale,"), politeness ("if
   you please", "thank you", "sir") and filler ("let's", "I want you to"). Turn number words
   into digits ("three-three-oh", "three-thirty", "three hundred and thirty").
2. **Split into clauses (code).** Split on "then", "and then", "when", "as", "so that", and
   commas between commands. "Lay us alongside her, as I intend to board" becomes an order
   clause and a purpose clause. A classifier question, "this contains more than one order"
   (a Noul), catches splits the code missed.
3. **Identify each clause's role and verb (classifier).** Role: an order, a condition or a
   purpose. Verb: a Choice among the order verbs, each option described with worked example
   phrasings ("steer a course: 'head NNE', 'course 330', 'lay her nor'west'"), as Jev's docs
   recommend. A "none of these fit" Noul goes with it. Providers, tried in order:
   - the **lexicon** (code): an exact match on a known phrasing. Free and instant.
   - **Jev:** all the questions for a clause go in one request, since Jev evaluates them in
     parallel at little added latency. About 100 ms.
   - later, if wanted, a **local embedding classifier** (offline) in the same slot.
4. **Extract the slots (code, one extractor per verb).** `steer` looks for a compass course;
   a relative steer looks for a number of points and a side; `sail` for a plan name or a change;
   `round` for a mark and a side. Verbs such as `tack`, `wear` and `heave-to` have no slots.
   Closed-set slots try a lexicon match first and fall back to a Jev Choice built from the
   current options. Open values are code only.
5. **Validate and read back (code).** The Directive is checked against the schema and the
   captain's perceived situation, then read back.
6. **Escalate when unsure.**
   - The verb is a close call: the officer asks, using the top two answers. "Beg pardon, sir:
     tack, or wear?"
   - "None of these fit" is high, or the slots cannot be found: the line goes to the language
     model if the player has an Anthropic key (below). Without one, the officer says he does not
     understand and offers the nearest canonical phrasings.

**Take the top answer here; do not sample.** Rule 1 of the decision specs in
`officer-agents.md` says to sample Jev's answers with the seeded RNG, so officers vary. Parsing
the captain's meaning is the exception: the top answer is used when Jev is confident, and the
officer asks when it is not. A dull officer who sometimes mishears could be added later as a
deliberate feature.

Worked through: "Master, head to course NNE, thank you."

- Normalise: "head to course nne".
- Split: one clause.
- Verb: no exact lexicon match; Jev gives `steer` at 0.94.
- Slots: the steer extractor finds "nne", which is 22.5°.
- Readback: "Nor'nor'east, sir. Two-two and a half."

**The language model (the player's own Anthropic key)** is the top tier, for what the layers
below cannot place.

- It is called only when step 6 escalates. It returns one of the five reply kinds, as structured
  output validated against the same Zod schema as the layered parser's output.
- The cached prefix holds the Directive schema, the order vocabulary with examples, a short
  period glossary and rules ("Only refer to marks and contacts listed in the situation; ask if
  more than one fits"). After the cache breakpoint come the captain's perceived situation (from
  `perceive()`, so fog of war holds), any open question, the last few exchanges and the line.
- The engine checks the reply again: an unknown mark or contact id becomes a clarify ("Which
  mark, sir?").
- Model: the engine plan's default, `claude-opus-5-5` at low effort. Whether Claude Haiku 5.5
  is accurate enough is measured on the order corpus, and switching is the user's call. Roughly,
  an escalated order costs about a cent on Opus 5.5 and a few hundredths of a cent on Haiku 5.5
  (estimates in the research note). Server-side refusal fallbacks are enabled, as the engine plan
  specifies.
- Credentials come from the environment: `ant auth login` on a development machine, or
  `ANTHROPIC_API_KEY`. They are never committed and never asked for in chat. A later browser
  build would take the player's key in a settings field and call the API directly (the SDK's
  `dangerouslyAllowBrowser` option), which is acceptable only because the key is the player's.

**The order of resolution:**

1. If an officer has asked a question, try the line as an answer first (yes, no, an option
   number or name, "carry on"). Code.
2. The layered parse (steps 1 to 5 above): lexicon first, Jev when the lexicon has no match.
3. The language model, when the layered parse escalates and a key is set.
4. Otherwise the officer asks about the missing part, or says he does not understand.

### Learning the lexicon from the classifier

Telemetry from play turns Jev's answers into deterministic lexicon entries. This is the promotion
path from `engine-plan.md` (language model → Jev → code), applied to parsing.

- **Every parse is journalled** (JSONL, local): the normalised text, the clauses, which provider
  answered each step, Jev's probabilities, the slots, the readback, and what the captain did
  next.
- **The captain's next action is the label.** Carrying on after the readback marks the parse
  right. An immediate belay, a "no, I said…", or a rephrase within a few seconds marks it wrong.
- **A promotion script mines the journal.** Phrasings that Jev classified the same way, with
  high confidence, and that were accepted repeatedly become candidate lexicon entries. A person
  reviews each one. An accepted entry goes into the lexicon and into the corpus as a test line.
  From then on the lexicon answers that phrasing without a Jev call.
- Over time Jev calls fall and the lexicon covers the common phrasings. Jev stays for the long
  tail, and the language model for what Jev cannot place.
- **Promotions are never automatic.** A lexicon entry answers before Jev is asked, so a wrong
  entry would stay wrong silently. Review plus a corpus test guards against that.
- **Telemetry from players needs their consent.** The developer's own play writes a local file.
  Anything collected from players, rather than from the developer, is opt-in.

### Who holds the Jev key

**Decided (user, 2026-12-03): the player brings all keys.** At Your Peril is an open-source
simulator, not a product for sale, so requiring an Anthropic key and a TypeSafe key to play is
acceptable. For development, testing and the user's own UAT, both keys live in
`credentials/env.production`, which is gitignored and never committed. The loader reads its
`CLAUDE_API` and `TYPESAFE_API` entries and never prints them.

The options that were considered, for the record:

- **The player brings a TypeSafe key.** Chosen.
- **The game carries the cost through a small proxy.** At about $0.00006 per call, a thousand
  orders cost about 6 cents. Rejected: it means running a server, with rate limits and abuse
  protection, for an open-source project.
- **No Jev.** The lexicon, perhaps with a local embedding classifier, fills step 3 offline. Kept
  as the fallback when a key is missing or the service is down: the lexicon still answers known
  phrasings.

### Other options considered

- **A local small language model** (node-llama-cpp with schema-constrained output) is the only
  free path to open phrasing of whole sentences. It costs a 1–3 GB download and seconds per
  order, and its schema support is weakest on unions, which is the shape of our Directive. A
  candidate for a later "offline free-text" mode, not the first build.
- **RAG** (looking up relevant examples and putting only those in the prompt) solves a problem we
  don't have at the language-model tier: the whole vocabulary and glossary fit in one cached
  prompt. The layered parse already does the useful part of the idea, by giving each classifier
  question only the options and examples relevant to it.
  
### Time while an order is being understood

A model call takes a second or more. The proposed rule is that **game time stops while an order
is being interpreted, and the order takes effect at the game time it was typed.** This keeps
outcomes the same whether the model answered in 0.5 s or 5 s, which determinism requires, and
it is fair to a player at ×100. The alternative, time running on during interpretation, is
more realistic at ×1 but makes outcomes depend on network latency.

### Building Part 1 test-first: the commands fixture

Part 1 is built against one fixture file, `test/command/fixtures/commands.json`. It holds the
orders the game understands, many ways of saying each one, and what each one must mean. Every
line's meaning is known in advance, so each layer of the parser can be proved line by line.

**The sequence (user's direction, 2026-12-03):**

1. **T1, canonical orders.** One group per order and slot shape: "steer 330", "steer NNW",
   "two points to starboard", "full and by on the larboard tack", "tack", "make sail topsails",
   "round No. 1 to larboard", and so on. Each group records the expected reply as data (the
   `Directive`, or "clarify", or "no order"). Canonical phrasings are the existing REPL syntax,
   so the expected meanings are not in doubt.
2. **T2, equivalent phrasings.** For each group, many other ways a captain might say the same
   thing, written during development with a language model's help and reviewed: plain speech,
   period speech, addresses and politeness, number words, abbreviations, typos. Also trap lines
   that look alike but mean something else ("attack her" is not "tack"; "don't tack" is not an
   order to tack), and ambiguous lines whose right answer is a question.
3. **T3, train and held-out lines.** Each line is tagged with the lowest tier that must handle it:
   - `lexicon`: the offline parser must get it exactly right. These are the "training" lines
     the lexicon is written against.
   - `jev`: deliberately held out from the lexicon. The offline parser must never get it wrong:
     it either gets it right by generalising or escalates. With Jev in the loop it must be
     right. These lines test the user's claim that the layered parse handles phrasings nobody
     wrote rules for.
   - `model`: needs the language model (compound or unusual phrasing). Every tier below must
     escalate rather than answer wrongly.
4. **T4, one group at a time, red then green.** Each group carries a status. A `todo` group is
   listed as a pending test. Turning a group `active` makes its lines real tests, which fail
   (red); the parser is extended until they pass (green). The fixture file thus records how far
   the parser has come.
5. **T5, the paid tiers.** Live runs against Jev (`LIVE_JEV=1`) and Claude (`LIVE_GM=1`) score
   the `jev` and `model` lines, measure latency and confidence, and save every answer to
   `test/command/recordings/`. Offline runs replay the saved answers, so the whole pipeline,
   providers included, is tested on every ordinary run for free. A changed question or prompt
   misses its recording; the test says so and asks for a live run.
6. **T6, rules for when to run what** (proposed; to be confirmed once the parser is stable):
   - Every run (`./scripts/test.sh`): the offline parser on the whole fixture, and the pipeline
     against the recorded answers. Free and fast.
   - Live runs (`./scripts/test.sh live`): when anything under `src/command/`, the Directive
     types, the fixture or the recordings' question wording changes; before a release; and on
     request. Not when only unrelated systems change (hull damage, gunnery, the god view).
   - A script can decide from `git diff` whether a live run is due, so the rule is mechanical.

The corpus is also the evaluation set for the threshold settings (how confident Jev must be
before its answer is taken) and for the language model choice. Lines from the telemetry journal
that pass review are added to it, so it grows from play.

During this development phase the user has authorised live runs freely, to build the system.
Credentials for them live in `credentials/env.production` (gitignored; never committed).

An example group, all expecting `{ steer, absolute 330° }`: "steer 330"; "course 330"; "course
three-three-oh"; "bring her round to three-thirty"; "make your course three hundred and thirty";
"Master, lay her on 330 if you please"; "come to 330"; "steer nor'west by north a quarter north"
(329°, close but not equal, so this belongs in its own group); "NW by N ¼ N" likewise. And
`337.5°`: "steer NNW"; "Master, set a course north-north-west"; "nor'nor'west, Mr Hale".

## Part 2: Complex orders carried out by officers and crew

### Intents, doctrine and plans

The words for this come from hierarchical task network (HTN) planning, a technique used for
squad AI in games: a compound task is broken into subtasks by one of several methods, each with
preconditions, until only tasks the crew already knows how to do remain.

- **Intent:** what the captain wants, from the Directive ("lay alongside, to board").
- **Doctrine:** coded knowledge of how a King's ship does that intent. Each doctrine has one or
  more **methods**, each with preconditions. "Lay alongside a ship to leeward of us" is one
  method. "Lay alongside a ship to windward of us" is another, and "run past her and wear" is a
  third. Doctrine also says which department does what, in what order, and where the sync
  points are.
- **Plan:** a doctrine applied to the current situation. It holds the method chosen, a task for
  each department, the order and conditions between tasks, and each task's state (waiting,
  active, done, failed, blocked).
- **Departments** are crew modules. The sailing master exists (`src/crew/master.ts`). The gunner,
  boatswain, first lieutenant, marine officer and others are added as their systems arrive.

The purpose clause selects the doctrine. "Lay us alongside that frigate" is a sailing task.
"Lay us alongside that frigate, as I intend to board her" is the boarding doctrine, of which
laying alongside is only the master's part. Stating intent lets officers adapt when the method
fails, which is how mission command works in military doctrine, and how the novels' captains
work with their officers.

### Resources settle conflicts between orders

Today a helm order replaces the order in force, and a sail order runs alongside it. That
generalises cleanly. Each task claims **resources**: the helm, the sail trimmers, each mast's
sail-handling queue, the larboard guns, the starboard guns, the boarders, the marines, the boats.

- A new task that claims a resource another task holds supersedes it. If the old task belongs to
  a larger plan, the officer asks first: "That'll mean breaking off the approach, sir. Belay the
  boarding?"
- Tasks with disjoint resources run together. "Load with grape" and "lay us alongside" do not
  conflict.

### Conditions and standing orders

- **Triggers** come from a closed, coded set over the perceived state: when a range is reached;
  when a bearing is reached ("when she bears"); at a lay line; at a time or bell; when a task
  ends; when the wind shifts by an amount. The model may only choose from this set.
- **Standing orders** are directives that persist until belayed: "call me if any sail is
  sighted", "fire as she bears", "keep the weather gauge". They already exist in the
  officer-agents design (the officer of the watch's call-the-captain decision).

### A worked example (the design target, built in stages)

"Lay us alongside that frigate, as I intend to board her."

1. **Understanding.** Intent `lay-alongside`, target the one frigate in the captain's contacts,
   purpose `board`, side not stated. If two frigates are in sight: "The Frenchman to leeward,
   sir, or the one fine on the bow?"
2. **Planning (boarding doctrine).**
   - Master: choose a method and side, then lay her alongside. Shorten to fighting sail inside a
     few cables.
   - Gunner: the guns on the engaged side load grape over round shot and hold for one
     close-range broadside. The disengaged side's gun crews are released to the boarders.
   - First lieutenant: call away the boarders, armed from the arms chests.
   - Marine officer: small-arms men to the gangway and tops.
   - Boatswain: grapnels ready.
   - Sync point: alongside and grappled. The officer reports "Alongside, sir!", and "Boarders
     away" waits for the captain unless the purpose already authorised it (to be decided).
   - The period division of these duties (who called away boarders, who issued arms) is to be
     checked against Lavery's *Nelson's Navy* before the doctrine data is written.
3. **Appraisal** (Part 3) runs on the master's methods. If she is ahead, to windward and as fast
   as we are, the only feasible method is to overshoot and wear, and the master says so.
4. **Execution.** Each department works its task and reports. Appraisal keeps running: "She's
   bearing away, sir. I believe she means to run."

What exists today covers only the master's part, and only against fixed marks. The other parts
arrive with milestone 2 (a target ship under sail in sea-trials Part C; the gun in Part D;
gunnery and damage) and with boarding (milestone 4, adjudicated). The framework can be built and
tested now with sailing-only plans, for example:

- "Beat up to No. 1, round her to larboard, then bear away for the gate."
- "Shorten sail and heave to when we're two cables off the mark boat."
- "Make all sail, and wear when we reach the lay line."

### What the player sees

- `status` shows the plan: each department's task and its state.
- **The god view gains a plan layer:** the task list per department, the method chosen, the
  trigger points drawn on the chart (a lay line, a range ring around the target), and the
  concerns raised. The user does UAT in the god view, so this lands with the first plan.
- The REPL demo script for each step plays through the god view, as with milestone 1.

## Part 3: Officers who answer back

### Concerns

An appraisal is a set of coded checks over a Directive or a Plan. Each check can raise a
**Concern**:

```ts
interface Concern {
  kind: string;                 // "dead-angle", "too-much-sail", "may-miss-stays",
                                // "must-overshoot-and-wear", "cannot-catch", "wrong-side-of-mark", ...
  severity: "note" | "caution" | "objection" | "impossible";
  raisedBy: Role;               // who would notice: the master for sailing, the gunner for guns
  facts: Record<string, string>;// qualitative descriptors, not raw numbers ("six points",
                                //   "she has the legs of us", "force 7")
  alternatives: Directive[];    // what the officer would suggest instead, in order of preference
}
```

What each severity does:

- **note:** logged; mentioned in the next report. The order goes ahead.
- **caution:** the order goes ahead, and the officer says his piece: "Aye aye, sir. She'll be
  pressed in this."
- **objection:** the officer asks before starting, with the alternatives as options. Time
  pauses (event significance 2). Example: "She may miss stays in this sea, sir. Shall I wear
  her instead?" The captain answers "carry on" (stay the course), picks an alternative, or
  gives a new order.
- **impossible:** the order is not started. The officer says why and offers the alternatives.
  Example: "She won't lie closer than six points, sir. Full and by on the starboard tack gives
  you nor'nor'west at best. Shall I beat up to it?"

This uses the interrupt the game already has ("⚑ Your orders, sir?", stay the course or belay)
and the existing significance levels, so auto-pause needs no new rule.

Concerns raised over time, when the situation changes after an order was given (a new course,
a wind shift), are planned separately in `officers-who-notice.md`. They reuse the `Concern`
type with a severity of `inquiry`.

### First checks, using what exists now

- **Dead angle:** a course inside close-hauled. The master's weatherliness figures already come
  from the ship's polar (`estimateWeatherliness`). Alternatives: full and by on the nearer tack;
  beat to it.
- **Too much sail for the wind:** the rig-load model already has each spar's rating from
  Beaufort's 1806 canvas rules. A sail plan that would load a spar past its rating at the
  present wind is a caution or an objection. Alternatives: the largest plan she can carry; set it
  and stand by to shorten.
- **Sails wrong for the point of sail** (the user's example): headsails or staysails that do no
  work on a run; studding sails close-hauled. A note or caution with the corrected plan.
- **May miss stays:** a tack ordered in light airs, a heavy sea, or with too little way on. The
  tack state machine already shows when this happens. Alternative: wear.
- **Wrong side of a mark,** and **standing into danger** near a mark or object (sea trials).
- **Conflicts with the plan in force** (Part 2's resources).

### Checks that look ahead: the master's reckoning

Some concerns need a forecast, for example "can we lay her alongside from here, and how?". The
game already has a forecasting tool: the god view's prediction ghost runs a cloned world ahead
(`src/inspect`). Appraisal can do the same: clone the world, run each candidate method ahead for
some minutes, and compare where she ends up. At about 18,000 steps a second, ten minutes ahead is
about 70 ms per method.

Two rules keep this honest:

- **The clone draws only from its own copy of the RNG,** never the world's, so looking ahead
  cannot change history.
- **Officers forecast from what they know.** Their own ship is known exactly. Another ship is
  forecast from the captain's perceived contact (estimated course and speed), not from the
  truth, so fog of war holds and a forecast can be wrong. This needs the contacts of milestone
  2. Against fixed marks it works now.

The forecasting code currently sits in `inspect` (rank 6), above `orders` (rank 4). The shared
part (clone and run ahead) moves down to `orders` or `time` so appraisal can use it. The god
view keeps drawing the ghost from it.

### Whether the officer speaks up (milestone 3)

At first every concern that a check raises is voiced. The design is ready for officers who are
people:

- **Noticing** depends on skill. A green master may not see that she'll miss stays. (Coded, a
  seeded roll against seamanship.)
- **Speaking up** depends on nerve, temperament, the relationship with the captain, and how the
  captain took the last objection. A captain who snaps at his master hears less. This is a Jev
  decision with a coded fallback, under the `DecisionProvider` interface from
  `officer-agents.md`.
- **Being wrong:** an officer can raise a concern that is not real, or misjudge a forecast.
- **Accountability:** every concern and the captain's answer go in the decision journal. A
  court-martial in milestone 5 can then cite "the master warned you".

### Words for concerns and reports

- Offline: templates per concern kind, filled from the concern's facts, with variants chosen by
  game time (never the simulation RNG), as reports are chosen today.
- With a key: the model writes the officer's line from the typed concern, in period voice, in
  the same call style as the planned sitreps. The options offered stay the typed alternatives, so
  the captain's answer still resolves in code.

## Where the code goes

Following the layer rule in `CLAUDE.md` (a module imports only from its own or lower ranks):

- **`orders/` (rank 4):** the Directive types; compiling a Directive to an `OrderSpec` or a
  Plan; doctrine data and methods; plan execution and resources; the appraisal checks and
  concerns. All pure, all deterministic.
- **`time/` or `orders/` (rank 4–5):** the shared run-ahead forecast, moved down from `inspect`.
- **`command/` (new, rank 7, beside `cli`):** the normaliser, the clause splitter, the lexicon,
  the slot extractors; the classifier interface with lexicon, Jev, stub and recorded
  implementations; the model interpreter with its recorded implementation; the parse journal and
  the promotion script; the order corpus loader; the officers' wording (templates and the model
  writer). It reads the world only through `perceive()`. The Jev client follows the
  `DecisionProvider` interface in `officer-agents.md`, so milestone 3 reuses it.
- **`cli/` (rank 7):** the session calls `command/` instead of its own `parseOrder`. Because the
  model call is asynchronous, `execute` gains an asynchronous path. Command logs store
  `{ t, line, reply, source }` (the parsed reply and which tiers produced
  it), and replay applies the stored reply.
- **`tools/viz`:** the plan layer and concerns.

## Progress (2026-12-03)

Built in `src/command/`, not yet wired into the REPL:

- **C0, the fixture:** `test/command/fixtures/commands.json`, 56 groups, all active. Its lines
  divide into 291 `lexicon` lines (the offline parser must get them right), 92 `jev` lines
  (held out, needing the classifier) and 7 `model` lines (needing the language model).
- **C2, the offline parser:** `normalise.ts`, `clauses.ts`, `compass.ts`, `slots.ts` and
  `lexicon.ts`. All 272 lexicon lines are right. Of the held-out lines, 15 are right and the
  rest are left unresolved; none is wrong. A trap test ("don't tack") was checked by breaking
  the parser on purpose.
- **C5, Jev:** `jev.ts` (the questions and the TypeSafe client) and `decide.ts` (thresholds,
  values read in code, questions back). One request per clause asks seven things at once:
  - which of 16 orders it is;
  - three yes/no questions: is it a question, is it negated, is it about something other than
    sailing;
  - whether it holds several orders;
  - which mark it names;
  - which sail plan it calls for.

  A single "does none of these fit?" question was tried first. It was too noisy: 0.43 on a
  clear order. The three narrower questions separate far better. Negation is also checked in
  code, by looking for words such as "don't" and "not", because Jev's own sense of it scores
  plain orders such as "hold her right there" as high as 0.75. Thresholds are tuned per
  question on the recorded answers.
- **C7, the model:** `model.ts`, Claude `claude-opus-5-5` at low effort, structured output in a
  flat schema, refusals turned into "Beg pardon, sir?". Its replies may not state facts or
  promise actions. A first version made up the weather ("a fresh breeze"), which the game must
  never do.
- **Recorded answers:** `recorded.ts` stores each paid answer under a hash of the exact request,
  so a changed question misses its recording rather than replaying a stale answer. The
  recordings are in `test/command/recordings/`. `./scripts/test.sh command` replays them
  offline. `./scripts/test.sh live` calls the services and re-records.
- **Keys:** `keys.ts` reads `credentials/env.production` into `ANTHROPIC_API_KEY` and
  `TYPESAFE_API_KEY`.

**Scores on the fixture** (jev-1.14.0 and claude-opus-5-5, 2026-12-03):

- Lexicon lines: 291 of 291 right.
- Jev lines: 89 of 92 right. The other 3 were questions back offering the right order, which is
  a safe miss: "bear away, or luff?", "reefed topsails, or close-reefed topsails?", "make for
  the mark, or bring to by the mark?". None was wrong.
- Escalated lines: 18 reached the model, all handled correctly. They were 10 traps
  (questions, negations, gunnery, greetings), 2 compound orders, 4 hard phrasings, and 2
  measures no order can hold (a speed, a time), which the model asks about.

The test enforces safety: no line may be wrong. The scorecard it prints measures accuracy.

**Latency:** Jev takes about 80 ms per clause. The model takes about 2 s per line. Its system
prompt is about 1,000 tokens.

**A course for a distance** (added the same day). In the REPL now: "steer ESE 9.3 cables",
"steer 330 for 2 miles", "beat to NE 5 cables". The master holds the course until the log shows
the distance run, then reports "We've run our 9.3 cables, sir" and the game pauses for orders.
The god view shows the order with the distance run so far. The parser reads the same orders in
free text ("set a course ESE 9.3 cables", "run two miles on 330"), and a guard sends up any line
whose distance, speed or time the reading would drop. Six fixture groups cover it.

Demo script for UAT: `npm start -- --viz`, then `steer ESE 9.3 cables`, `next` (again if a
report stops her), and watch the order line count up the cables run.

**In the game (C1 and C3, 2026-12-03).** The REPL and the god view's order box now go through
the parser. How a line is handled:

1. The session's own commands come first, matched as whole commands, so orders that begin
   with the same word still reach the parser ("go about" is not `go`, "course 330" is not
   `course`, "set a course" is not dev mode's `set`).
2. The offline parser (`interpretOffline`, synchronous) reads the line from the captain's view
   (`contextFor`: the class's sail plans and the marks in sight).
3. If it cannot place the line and the player has keys, `submit` sends the line to Jev, then
   Claude. Game time stands still from the moment a line is typed until it is done, and lines
   are taken in the order typed. Without keys, or with `--offline`, the officer says what he
   did not follow ("Steer what course, sir?").
4. The Directive is compiled to `OrderSpec`s (`src/orders/compile.ts`). Relative courses are
   off the course the helmsman is steering, and luffing or bearing away turns toward or away
   from the wind on whichever side it is.
5. A sequence ("wear, then steer south") is issued one order at a time (`issueOrders`,
   `world.queue`): each step is reported ("She's round, sir, on the larboard tack. Now steer
   S.") without pausing, and only the last order asks for orders. A sail order step is issued
   together with the step after it ("make sail topsails and steer 330": both at once). A new
   order or belay ends the sequence; a sail order alone runs alongside it, unless it replaces the
   sail order the sequence waits on.

Command logs are version 2: an order a paid tier understood is logged with its reply, and
replay applies the reply without calling the service. Version 1 logs replay unchanged.

**Next:**

- C4, appraisal, starting with a course whose short turn lies through the wind. Found in UAT of
  the integration: hove to heading N by W with the wind NE, "steer ESE" has the helmsman hold
  full rudder trying to turn through the wind at 1.5 knots, where a seaman would wear. This
  predates the parser (the old `steer ESE` did the same).
- **Turns of phrase (2027-01-01), `src/command/phrases.ts`.** An order with its verb at the end ("get the royals furled"), one given to the man whose work it is, a question inside an order, and the same order with another verb. `freeWords` tries them last of all, after the habits, and takes one only if the lexicon then reads the whole of it. A "not", an "or" or an "if" in the line, and it is left.
- **Each step in its turn (2026-12-31).** A step that must wait for the one before carries `turn`, the captain's words for it (`orders/in-turn.ts`, `markTurns`), and the session keeps it till then.
- "And" versus "then": the Directive has only `then`. A sail order and the order after it now go
  together (decisions.md 2026-12-05), which covers the common case. "Tack and make for No. 1"
  is still read as a sequence, which is what it means at sea anyway.
- Answers to the officer's questions ("bear away, or wear?" → "wear") are parsed as fresh
  orders, which works for the questions asked so far; the design's "try the line as an answer
  first" is still to build. Answers to the officers' inquiries are built: exact phrases offline,
  Jev for the captain's own words (`src/command/replies.ts`, decisions.md 2026-12-04).
- C6: the parse journal is built (`src/cli/journal.ts`): every typed line, its kind, tier, Jev's
  answers and the reply, under `journal/`, and a report (`npx tsx src/cli/journal.ts`). Still to
  build: labelling a parse by the captain's next action beyond "belayed within 30 s", and the
  promotion script that writes candidate lexicon entries for review.

## Work breakdown (test-first, in order)

Each step lands green, with its god-view layer where it has one and a REPL demo script.

- **C0, the commands fixture.** Steps T1 to T3 above: canonical orders, equivalent phrasings,
  train and held-out tags; the loader and its schema check. No behaviour change.
- **C1, the Directive.** Types, the schema, and compiling simple intents to today's `OrderSpec`.
  The current `parseOrder` is rewritten to produce Directives. Gate: the milestone 1 suite,
  including the demo acceptance test, passes unchanged.
- **C2, the layered parser, offline.** Normaliser, clause splitter, lexicon verb
  identification, one slot extractor per verb (compass forms with quarter points, relative helm
  orders, sides, sail changes, marks), readback in points and degrees, and the officer's
  question when the verb is a close call (tested with a stub classifier). Built group by group
  (step T4). Gate: every `lexicon` line right, and no `jev` or `model` line answered wrongly.
- **C3, the log records the reply.** Command-log format version 2 stores the parsed reply;
  replay applies it. Gate: the record test reproduces every frame hash, and version 1 logs still
  replay.
- **C4, appraisal, first checks.** Dead angle, too much sail, sails wrong for the point of sail,
  may miss stays. Concerns with severities, templates, questions with typed options, answers,
  auto-pause through significance. Gate: the corpus's infeasible section, and a demo script in
  which the master objects to a course in the dead angle and the captain takes his alternative.
- **C5, Jev as the verb and slot classifier (needs a TypeSafe key for live runs).** This is
  the roadmap's Jev spike, done on a small, useful task. The classifier interface, the Jev
  implementation (one request per clause, all questions in parallel), the recorded provider, and
  the gated script that scores the corpus and measures latency and the first-option bias. Gate:
  every `jev` line right in a live run (step T5); offline tests with the recorded answers; a
  report to the user.
- **C6, the parse journal and promotion.** Journal every parse with the captain's next action as
  its label; a script that proposes lexicon entries for review. Gate: a seeded journal fixture
  produces the expected candidates.
- **C7, the model interpreter (needs an Anthropic key for live runs).** The escalation tier,
  its recorded provider, and a gated score on the lines Jev escalates. Gate: offline tests with
  the recorded provider; a live score, reported to the user for the model decision.
- **C8, plans with sailing tasks.** Sequences, triggers, resources, plan state in `status`, the
  god-view plan layer. Gate: "beat up to No. 1, round her to larboard, then bear away for the
  gate" runs from one order. This needs sea-trials step S6 (orders that take a mark).
- **C9, the master's reckoning.** Run-ahead moved down a layer; forecast-based concerns against
  marks ("you'll not fetch No. 1 on this tack, sir"). Later against contacts.
- **C10 onward, with milestone 2 and later:** the boarding doctrine and its departments as
  gunnery, a target ship and boarding arrive; officers' noticing and speaking up with
  milestone 3.

C0 to C7 depend on nothing in sea trials, and could run alongside it. C8 waits for sea-trials
S6.

## Decisions needed

1. **The layered parse:** normalise, split clauses, classify each verb (lexicon, then Jev),
   read the values in code, and escalate to the language model only when stuck. Proposed by the
   user; recommended. Telemetry promotes Jev's answers into the lexicon, with review.
2. **Who holds the Jev key.** Decided: the player brings both keys (see "Who holds the Jev
   key").
3. **The escalation tier's model.** Recommended: start on `claude-opus-5-5` at low effort, as the
   engine plan specifies for the game master, then measure Claude Haiku 5.5 on the corpus. The
   switch, if any, is the user's choice once the scores and costs are in.
4. **Game time stops while an order is being interpreted.** Recommended, for determinism.
5. **Courses in degrees are accepted, and read back in points and degrees.** Recommended.
6. **What each severity does** (note, caution, objection, impossible), as described in Part 3.
   Confirm, especially whether "impossible" refuses outright or offers to try anyway.
7. **Whether a stated purpose authorises the next step** (for example, does "as I intend to
   board her" mean the first lieutenant sends the boarders away when grappled, or waits for the
   captain?). Proposed: it waits, unless the captain says "board her when you're alongside".
8. **Where this sits in the roadmap.** The roadmap puts free-text orders in milestone 4. This
   plan brings the Directive, the layered parser and appraisal (C0 to C4) forward to run
   alongside sea trials. C5 doubles as the roadmap's Jev spike, which was due alongside
   milestone 2 anyway.
9. **Coordination with the sea-trials work.** C1 to C4 change `src/orders/types.ts`,
   `src/orders/orders.ts` and `src/cli/session.ts`, which sea-trials step S6 also changes. Two
   sessions editing the same files and running git in the same repo at once risks conflicts.
   Proposed: build C0 (the corpus, a new file) and the offline parser in `src/command/` now, since they
   touch no shared file, and do C1's switch-over of `session.ts` after S6 lands.

## Risks

- **The lexicon's coverage.** Players will phrase things nobody thought of. *Mitigation:* Jev
  classifies the verb for unfamiliar phrasings, and the journal promotes its confirmed answers
  into the lexicon (the promotion path from `engine-plan.md`, LLM → Jev → code).
- **Wrong promotions.** A lexicon entry answers before Jev is asked, so a bad one stays wrong.
  *Mitigation:* every promotion is reviewed by a person and added to the corpus as a test.
- **Jev's availability to players.** Early access, a second vendor, unpublished rate limits.
  *Mitigation:* the classifier interface; the lexicon and the language model both work without
  it.
- **Model latency at high time compression.** *Mitigation:* game time stops while interpreting.
- **The model referring to things the captain cannot see.** *Mitigation:* it is given only the
  perceived situation, and the engine rejects unknown references.
- **Appraisal checks that nag.** Too many cautions will annoy a player. *Mitigation:* tune the
  thresholds by play, keep notes out of the way, and later let officer temperament decide.
- **The boarding example depends on systems not yet built.** The framework is proven on sailing
  plans first. Each department's part lands with its system.
