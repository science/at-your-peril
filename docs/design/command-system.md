# The Command System: Orders in Plain Speech, Carried Out by People

Status: proposed (2026-12-03). Nothing here is built. It waits for the user's go-ahead and the
decisions at the end. Research behind it: `docs/references/language-understanding.md`.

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
 │ grammar, then LLM  │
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
- **The game stays playable with no key.** Every `Directive` can also be reached through the
  offline grammar, using a canonical phrasing. This keeps milestone 4's promise ("still plays
  with no API key").
- **Tests stay offline.** Stages 2 and 3 are plain code. Stage 1 has an offline grammar and a
  recorded provider for the model.

## Part 1: Understanding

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

### Two interpreters, one Directive (recommended)

**The grammar (offline, always on).** A normaliser and a lexicon-driven parser in plain
TypeScript, with no new dependency.

- The normaliser lowers case and removes addresses ("Master,", "Mr Hale,"), politeness ("if
  you please", "sir") and filler ("let's", "I want you to"). It turns number words into digits
  ("three-three-oh", "three-thirty", "three hundred and thirty").
- The lexicon holds synonyms for each order verb. For steering: "steer", "course", "lay her",
  "bring her to", "come to", "make it", "keep her", "head". It holds compass forms (degrees,
  "NNW", "north-north-west", "nor'nor'west", "north by west", quarter points); relative helm
  orders ("luff", "bear up", "bear away", "keep her away two points", "a point to starboard",
  "steady as she goes"); sides (larboard, starboard, port, windward, leeward); the names of
  marks and contacts the captain can see; sail-plan names and changes.
- A typo match (edit distance) catches "starbord".
- It returns a Directive with a confidence: **exact** (the whole line parsed), **partial** (an
  order verb and some slots, but leftover words) or **none**.

**The language model (needs the player's own Anthropic key).** Called only when the grammar is
not exact, or when the line has words the grammar cannot place.

- One request per order. The cached prefix holds the Directive schema, the order vocabulary
  with examples, a short period glossary and rules ("Only refer to marks and contacts listed in
  the situation; ask if more than one fits"). After the cache breakpoint comes the captain's
  perceived situation (from `perceive()`, so fog of war holds), any open question, the last few
  exchanges and the line itself.
- The reply is one of the five reply kinds, as structured output validated against the same Zod
  schema the grammar's output passes. The engine checks it again: an unknown mark or contact id
  becomes a clarify ("Which mark, sir?").
- Model: the engine plan's default, `claude-opus-5-5` at low effort. Whether a cheaper model
  (Claude Haiku 5.5) is accurate enough is measured on the order corpus (below), and switching
  is the user's call. Roughly, an order costs about a cent on Opus 5.5 and a few hundredths of
  a cent on Haiku 5.5 (estimates in the research note).
- Server-side refusal fallbacks are enabled, as the engine plan already specifies.
- Credentials come from the environment: `ant auth login` on a development machine, or
  `ANTHROPIC_API_KEY`. They are never committed and never asked for in chat. A later browser
  build would take the player's key in a settings field, keep it in the browser, and call the
  API directly (the SDK's `dangerouslyAllowBrowser` option). That is acceptable only because
  the key belongs to the player.

**The order of resolution:**

1. If an officer has asked a question, try the line as an answer first (yes, no, an option
   number or name, "carry on"). This is coded.
2. Grammar. If it is exact, use it. No model call.
3. Model, if a key is set. Use its reply.
4. No key: if the grammar was partial, the officer asks about the missing part. Otherwise,
   "I don't understand, sir", with the nearest canonical phrasings.

### Why not Jev, a local model or RAG for this

- **Jev** can classify the kind of order, but it cannot extract values ("330", "No. 2") or
  compose sequences, so the grammar would still do the slot filling. It also needs a second
  vendor key. Jev is planned for the officers' judgements in milestone 3 (Part 3 below), where
  it fits well.
- **A local embedding classifier** (Transformers.js, about 20–30 MB) widens the phrasings
  recognised for the order kind, but does not help with compound orders. Add it only if the
  grammar's miss rate on the corpus is high.
- **A local small language model** (node-llama-cpp with schema-constrained output) is the only
  free path to open phrasing. It costs a 1–3 GB download and seconds per order, and its schema
  support is weakest on unions, which is the shape of our Directive. It is a candidate for a
  later "offline free-text" mode, not the first build.
- **RAG** (looking up relevant examples and putting only those in the prompt) solves a problem we
  don't have. The whole vocabulary and glossary fit in one cached prompt.

### Time while an order is being understood

A model call takes a second or more. The proposed rule is that **game time stops while an order
is being interpreted, and the order takes effect at the game time it was typed.** This keeps
outcomes the same whether the model answered in 0.5 s or 5 s, which determinism requires, and
it is fair to a player at ×100. The alternative, time running on during interpretation, is
more realistic at ×1 but makes outcomes depend on network latency.

### The order corpus (written first)

A fixture file of a few hundred captain's lines, each labelled with the expected reply. It is
the specification for Part 1, the unit-test input for the grammar, and the evaluation set for
the model.

- Sections: conning (steering), sails, manoeuvres, marks and routes, queries, answers,
  compound orders, ambiguous orders (expected: clarify), infeasible orders (expected: a
  concern, used in Part 3), and future orders the vocabulary does not have yet (expected:
  unknown, with the right suggestion).
- Each line is tagged with the interpreter expected to handle it: grammar, or model only.
- An example section, all expecting `{ intent: steer, course: 330° }`:
  "steer 330"; "course 330"; "course three-three-oh"; "bring her round to three-thirty"; "make
  your course three hundred and thirty"; "Master, lay her on 330 if you please"; "come to
  330"; "steer nor'west by north a quarter north"; "NW by N ¼ N".
  And `337.5°`: "steer NNW"; "Master, set a course north-north-west"; "nor'nor'west, Mr
  Hale".
- The model is scored on the corpus by a gated script (`LIVE_GM=1`). Its answers are saved and
  become the recorded provider's fixtures.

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
- **`command/` (new, rank 7, beside `cli`):** the normaliser, lexicon and grammar; the
  interpreter interface with grammar, model, stub and recorded implementations; the order
  corpus loader; the officers' wording (templates and the model writer). It reads the world only
  through `perceive()`.
- **`cli/` (rank 7):** the session calls `command/` instead of its own `parseOrder`. Because the
  model call is asynchronous, `execute` gains an asynchronous path. Command logs store
  `{ t, line, reply, source }` (the parsed reply and whether the grammar or the model produced
  it), and replay applies the stored reply.
- **`tools/viz`:** the plan layer and concerns.

## Work breakdown (test-first, in order)

Each step lands green, with its god-view layer where it has one and a REPL demo script.

- **C0, the order corpus.** The fixture file and its loader. No behaviour change.
- **C1, the Directive.** Types, the schema, and compiling simple intents to today's `OrderSpec`.
  The current `parseOrder` is rewritten to produce Directives. Gate: the milestone 1 suite,
  including the demo acceptance test, passes unchanged.
- **C2, the grammar.** Normaliser, lexicon, compass forms with quarter points, relative helm
  orders, sides, sail changes, readback in points and degrees. Gate: every grammar-tagged line
  of the corpus.
- **C3, the log records the reply.** Command-log format version 2 stores the parsed reply;
  replay applies it. Gate: the record test reproduces every frame hash, and version 1 logs still
  replay.
- **C4, appraisal, first checks.** Dead angle, too much sail, sails wrong for the point of sail,
  may miss stays. Concerns with severities, templates, questions with typed options, answers,
  auto-pause through significance. Gate: the corpus's infeasible section, and a demo script in
  which the master objects to a course in the dead angle and the captain takes his alternative.
- **C5, the model interpreter (needs a key for live runs).** The interpreter interface, the
  Anthropic implementation, the recorded provider, the gated evaluation script that scores the
  corpus and saves its answers. Gate: offline tests with the recorded provider; a live score on
  the corpus, reported to the user for the model decision.
- **C6, plans with sailing tasks.** Sequences, triggers, resources, plan state in `status`, the
  god-view plan layer. Gate: "beat up to No. 1, round her to larboard, then bear away for the
  gate" runs from one order. This needs sea-trials step S6 (orders that take a mark).
- **C7, the master's reckoning.** Run-ahead moved down a layer; forecast-based concerns against
  marks ("you'll not fetch No. 1 on this tack, sir"). Later against contacts.
- **C8 onward, with milestone 2 and later:** the boarding doctrine and its departments as
  gunnery, a target ship and boarding arrive; officers' noticing and speaking up with
  milestone 3.

C0 to C5 depend on nothing in sea trials, and could run alongside it. C6 waits for sea-trials
S6.

## Decisions needed

1. **The free-text path is the player's own Anthropic key, with the offline grammar always
   available.** Recommended. A local model and Jev are not used for parsing in the first build.
2. **The interpreter's model.** Recommended: start on `claude-opus-5-5` at low effort, as the
   engine plan specifies for the game master, then measure Claude Haiku 5.5 on the corpus. The
   switch, if any, is the user's choice once the scores and costs are in.
3. **Game time stops while an order is being interpreted.** Recommended, for determinism.
4. **Courses in degrees are accepted, and read back in points and degrees.** Recommended.
5. **What each severity does** (note, caution, objection, impossible), as described in Part 3.
   Confirm, especially whether "impossible" refuses outright or offers to try anyway.
6. **Whether a stated purpose authorises the next step** (for example, does "as I intend to
   board her" mean the first lieutenant sends the boarders away when grappled, or waits for the
   captain?). Proposed: it waits, unless the captain says "board her when you're alongside".
7. **Where this sits in the roadmap.** The roadmap puts free-text orders in milestone 4. This
   plan brings the Directive, the grammar and appraisal (C0 to C4) forward to run alongside sea
   trials, and leaves the model interpreter (C5) free to land whenever a key is available.
8. **Coordination with the sea-trials work.** C1 to C4 change `src/orders/types.ts`,
   `src/orders/orders.ts` and `src/cli/session.ts`, which sea-trials step S6 also changes. Two
   sessions editing the same files and running git in the same repo at once risks conflicts.
   Proposed: build C0 (the corpus, a new file) and the grammar in `src/command/` now, since they
   touch no shared file, and do C1's switch-over of `session.ts` after S6 lands.

## Risks

- **The grammar's coverage.** Players will phrase things nobody thought of. *Mitigation:* the
  corpus grows from play; with a key, every grammar miss that the model handles is logged as a
  candidate lexicon entry (the promotion path from `engine-plan.md`, LLM → code).
- **Model latency at high time compression.** *Mitigation:* game time stops while interpreting.
- **The model referring to things the captain cannot see.** *Mitigation:* it is given only the
  perceived situation, and the engine rejects unknown references.
- **Appraisal checks that nag.** Too many cautions will annoy a player. *Mitigation:* tune the
  thresholds by play, keep notes out of the way, and later let officer temperament decide.
- **The boarding example depends on systems not yet built.** The framework is proven on sailing
  plans first. Each department's part lands with its system.
