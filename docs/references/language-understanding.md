# Understanding the Captain's Orders: Research Notes

Researched 2026-12-03 for `docs/design/command-system.md`. Claims are labelled **[SRC]** (from
a source listed at the end), **[GEN]** (general engineering knowledge, not checked against a
source for this note) or **[INF]** (our inference for this game). Figures marked "to measure"
have not been measured.

## The problem in one paragraph

Today the REPL accepts one exact phrasing per order (`steer 330`, `full and by starboard`).
A real captain could say "course three-three-oh", "Master, lay her nor'west by north a quarter
north", "bring her round to three-thirty", or "keep her away two points". The game needs to
turn any of these into the same structured order, and later to understand compound orders that
involve several departments ("Lay us alongside that frigate, as I intend to board her").

## Options for turning words into an order

### 1. A hand-written grammar with a lexicon (offline, free)

- **What it is [GEN]:** the text is normalised first (lower case, addresses such as "Master,"
  and "Mr Hale," removed, politeness such as "if you please" removed, number words turned into
  digits). A small parser then looks for an order verb from a synonym list ("steer", "course",
  "lay her", "bring her to", "make it") and fills its slots (a compass course, a side, a target).
- **Strengths [GEN]:** instant; deterministic; testable with an ordinary unit test; works
  without a network or a key; no added dependency. A parser library (Peggy for PEG grammars,
  Chevrotain) is optional. The vocabulary is small enough to write by hand.
- **Weaknesses [INF]:** it handles only the phrasings someone thought of. Compositional orders
  ("tack, and when she's round make for the weather mark") need a real grammar, and open-ended
  phrasing ("get us out of here") cannot be covered.
- **Typos [GEN]:** an edit-distance match (Levenshtein) against the lexicon catches
  "starbord" and "larbord".

### 2. A local embedding model as a phrase classifier (offline, free, a download)

- **What it is [SRC]:** Transformers.js (`@huggingface/transformers`) runs small sentence
  embedding models in Node or the browser with ONNX Runtime and no network calls after the
  first download. Typical small models are `all-MiniLM-L6-v2` (about 22 MB) and
  `bge-small-en-v1.5` (about 32 MB), each giving 384-number vectors. The sizes are from one
  third-party write-up; check the model cards.
- **How it would be used [GEN]:** embed a few dozen example phrasings for each order kind,
  then classify a new phrase by its nearest examples. Slots (the course, the side) still come
  from the grammar.
- **Assessment [INF]:** it widens the range of phrasings recognised for *which* order was
  meant, at the cost of a 20–30 MB download and an added dependency. It does not help with
  compound orders or with references ("that frigate"). Worth it only if the grammar's miss rate
  on the test corpus turns out to be high.

### 3. A small local language model with constrained output (offline, free, a large download)

- **What it is [SRC]:** `node-llama-cpp` runs models such as 1–4 billion parameter open models
  on the CPU or GPU. Its `LlamaJsonSchemaGrammar` turns a JSON schema into a GBNF grammar that
  constrains decoding, so the output always parses.
- **Limits [SRC]:** llama.cpp converts only a subset of JSON Schema. `anyOf`/`oneOf` within one
  type and `prefixItems` are reported as broken, and unsupported keywords are silently ignored.
  Our order type is a union, which is exactly the weak spot. The output must be validated
  again in code. The grammar guarantees valid *structure*, not the right *meaning*.
- **Assessment [INF]:** a 1–3 GB download, seconds per order on a CPU (to measure), and
  variable quality on small models. It is a possible "offline free-text mode" much later, not
  the first build. In a browser the equivalent is WebLLM on WebGPU.

### 4. Jev, the typed decision model (needs a TypeSafe key)

- See `jev.md`. Jev answers Choice, Score and Noul questions about a state, with probabilities,
  in about 100 ms.
- **Fit for parsing [INF]:** good at "which of these order kinds is this" and "which side",
  with a "none of these fit" escape. Poor at extracting free values: it "is not a calculator"
  and does not generate text, so it cannot pull "337.5" or a mark's name out of a sentence.
- **Used as one layer, it fits well [INF, the user's proposal, 2026-12-03]:** let Jev answer
  only the closed choices (the verb, the side, the purpose, which of the visible marks), and let
  code read the open values once the verb is known. Knowing the verb makes the value easy to
  find: for "steer", look for a compass course. All of a clause's questions go in one request.
  Telemetry of Jev's confirmed answers can then be promoted into a deterministic lexicon. This
  is the design adopted in `docs/design/command-system.md`.
- **The key problem [INF]:** a second vendor key on top of an Anthropic key is a hard ask of a
  player who brings their own key. At about $0.00006 per call, a game-run proxy is an
  alternative to asking players for one.

### 5. Claude through the Anthropic API (needs the player's own key)

- **What it is [SRC]:** the Messages API with structured outputs (`output_config.format`) or a
  tool marked `strict: true` returns JSON that matches a schema. The TypeScript SDK accepts Zod
  schemas.
- **Strengths [INF]:** handles open phrasing, compound orders, sequences, conditions,
  references to things the captain can see ("the weather mark", "her", "that frigate"), and
  can propose a clarifying question. The whole order vocabulary fits in a cached system prompt.
- **Cost per order [INF, from the cached price table in the Claude API skill, 2026-11]:**
  roughly 4,000 tokens of cached prefix plus 500 tokens of situation and 300 tokens of output.
  On Claude Opus 5.5 ($4 in / $20 out per million, cache reads $0.20) that is about one cent. On
  Claude Haiku 5.5 ($0.10 / $0.50) it is a few hundredths of a cent. Thinking tokens add to
  the output.
- **Latency:** one to a few seconds (to measure). That is fine while the game is paused, and
  needs a rule while time is running (see the plan).
- **Model-API notes [SRC]:** on Claude Opus 5.5 and Sonnet 5.5, a forced `tool_choice` of type
  `any` or `tool` returns an error. Use `auto` plus `strict: true`, or structured outputs.
  Thinking cannot be disabled on Opus 5.5; lower the effort instead.
- **In a browser [SRC]:** the API accepts direct browser calls when the request carries the
  header `anthropic-dangerous-direct-browser-access: true`. The TypeScript SDK sends it when
  constructed with `dangerouslyAllowBrowser: true`. That is acceptable only when the key is the
  player's own, typed into their own browser. A key embedded in a page can be taken by anyone.

### Is RAG needed?

- **What RAG is [GEN]:** retrieval-augmented generation. Before calling a model, the program
  looks up the most relevant documents or examples and puts only those in the prompt.
- **Assessment [INF]:** not needed here. The order vocabulary is a few dozen intents, the
  glossary is a few pages, and the captain's situation is a few hundred tokens. All of it fits
  in one cached prompt. Retrieval would matter only for a small local model with a short
  context, where choosing the five most similar examples (by embedding) could raise accuracy.

## Precedents

- **Star Trek: Bridge Crew (Ubisoft, 2017) [SRC]:** voice orders to AI crew through IBM Watson
  (speech to text, then Watson Conversation to find the intent). The crew carried out the same
  orders as through the menus, and the menus stayed as the fallback and as the reference for
  what orders exist. Reviewers found it useful but noted direct orders that were not
  recognised. *Lessons [INF]:* keep a structured path that always works; read the order back so
  a misunderstanding is visible; make "say again, sir?" cheap.
- **Battle Management Language and C-BML [SRC]:** a NATO/SISO effort to make military orders
  unambiguous for simulations. Orders are built around the "5 Ws": who, what, when, where and
  why, using the Command and Control Lexical Grammar of Schade and Hieb. *Lesson [INF]:* our
  structured order should have the same parts, and especially the *why*, because the purpose
  changes the plan ("lay us alongside" versus "lay us alongside, as I intend to board her").
- **SayCan, "Do As I Can, Not As I Say" (Google, 2022) [SRC]:** a language model proposes the
  next skill for a robot, and a learned value function scores whether that skill can succeed
  from the current state. The product of the two picks the action. *Lesson [INF]:* let the
  language model translate words into intent, and let coded game logic decide what is
  feasible. The game's version of the value function is the master's appraisal.
- **Hierarchical task network (HTN) planning in games [SRC]:** a compound task is broken into
  subtasks by one of several *methods*, each with preconditions, until primitive tasks remain.
  It has been used to coordinate squads of game characters (SquadSmart, AIIDE). *Lesson [INF]:*
  "board her" is a compound task. Its methods are the ways to lay a ship alongside, and its
  subtasks go to the master, the gunner, the boatswain and the marines.
- **Mission command (general military doctrine) [GEN]:** orders that state the commander's
  intent let subordinates choose methods and adapt when the plan meets reality. This is the
  captain–officer relationship the game concept asks for.

## Sources

- Transformers.js models: https://huggingface.co/Xenova/all-MiniLM-L6-v2,
  https://huggingface.co/Xenova/bge-small-en-v1.5
- node-llama-cpp grammars: https://withcatai.github.io/node-llama-cpp/guide/grammar
- llama.cpp GBNF and schema limits: https://raw.githubusercontent.com/ggml-org/llama.cpp/HEAD/grammars/README.md
- Claude API browser access: https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access,
  https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript
- Star Trek: Bridge Crew and Watson: https://www.roadtovr.com/hands-ibm-watson-brings-voice-commands-star-trek-vr/,
  https://news.ubisoft.com/en-us/article/3lAuAloBnbkPcbMxKj6xgB/star-trek-bridge-crew-ibms-watson-takes-the-conn
- C-BML and the 5 Ws: https://www.sto.nato.int/publications/STO%20Technical%20Reports/RTO-TR-MSG-048/$$TR-MSG-048-ALL.pdf,
  https://c4i.gmu.edu/pdfs/06S-SIW-068%20Spring%202006%20BML%20Grammar.pdf
- SayCan: https://arxiv.org/abs/2204.01691, https://say-can.github.io
- HTN planning for squads: https://ojs.aaai.org/index.php/AIIDE/article/view/18775,
  https://arxiv.org/pdf/1403.7426
- Claude model prices and API behaviour: the Claude API skill's cached model table (2026-11-03)
  and its model-migration notes. Check the live pricing page before quoting costs.
