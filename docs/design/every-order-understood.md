# Every order understood: the deck and the guns through the parser

**Status:** proposed (2026-12-07), no go-ahead yet; nothing built. It follows the user's session
of the great guns at a mark that evening (`journal/2026-12-08T01-48-58-great-guns.jsonl`) and the
user's direction afterwards. The rule in "The rule" below is decided (decisions.md, 2026-12-07)
and holds from now on; the rest waits for the go-ahead.

## The problem, from the journal

The captain beat to quarters, stood in toward the cask, and gave the standing order to fire as
the guns bore, before she was at her firing station. That timing is right: "fire as they bear" is
a standing order, and Broke gave it in advance ("fire on the enemy as soon as the guns bore on his
second bow-port"). The game refused it three times:

1. "fire greatguns on the cask as they bear": "Begging your pardon, sir, that is not an order I
   can carry out from the quarterdeck; it is for the gunnery officer."
2. "fire on the cask as they bear": "...not an order I can carry out from the quarterdeck."
3. "tell the gunnery officer to fire on the cask as the guns bear": the same.

Four things went wrong. Each is a fault of the game, not of the captain.

- **The orders at the guns are matched by fixed lists of phrases.** Every order on deck (the
  guns, quarters, the boarders, the grapnels, the boats, the signals, shivering and filling the
  topsails) is read by `src/cli/deck.ts`, before the order parser and outside it. It accepts five
  exact phrasings of "fire as they bear" and nothing else: a target, "great guns", "the guns bear"
  or a word of address all fail the match.
- **The parser was told these orders are not its business.** A line `deck.ts` does not match goes
  to the layered parser (`command-system.md`), and every tier of it was built to refuse them:
  Jev's "not about sailing" question names "the guns and firing, battle stations ... the boarders
  ... signals" as off topic (`src/command/jev.ts`, `OFF_TOPIC`); the model's prompt lists
  "gunnery" among the orders of a kind not listed, to be answered "no-order"
  (`src/command/model.ts`); and the commands fixture holds "beat to quarters" and "fire as she
  bears" as trap lines that must be refused. That was right when the guns did not exist. It has
  been wrong since quarters and gunnery were built, and nobody went back to it.
- **The model invented an officer.** "It is for the gunnery officer" names an officer and a route
  that do not exist. The prompt already forbids stating facts; the model's own words for a refusal
  still slipped one through.
- **The guns were never run out, and nothing said so.** The captain did not order them run out.
  Had the order been understood, it would have been accepted ("Fire as they bear, aye aye, sir. No
  gun bears on her yet.") and nothing would ever have fired. "No gun bears" blames the angle when
  no gun is ready at all.

Two more things the user pointed out, about the guns themselves:

- **What beating to quarters does to the guns.** The user's understanding: at quarters the guns
  are cast loose, loaded and made ready, with the ports shut; "run out your guns" then opens the
  ports and hauls the muzzles out. In the game today quarters leaves every gun housed and secured,
  and "run out" does three jobs at once: cast loose (60 s), load (75 s) and run out (30 s).
- **How long running out takes.** "Run out the starboard guns" answers "in three minutes", and
  "run out the guns" (both sides) "in four", because one crew serves a pair of guns and loads both
  (`src/crew/gun-drill.ts`, `src/orders/guns.ts`, `estimate`). The user's guess for running out
  alone is about 90 seconds. The running out itself is already 30 s in the model; the minutes are
  the casting loose and the loading.

## The rule (decided: the user, 2026-12-07)

**Every order to the ship or to her people goes through the layered parser: the offline lexicon,
then Jev, then Claude.** No order is matched by a fixed list of phrases anywhere else. A new order
is not finished until all of these exist:

1. its `Intent` kind in `src/orders/directive.ts`, compiled to an `OrderSpec` or carried out at
   once;
2. a lexicon frame with slot readers in `src/command/lexicon.ts`, which takes the order with its
   ordinary fillers and modifiers (a target, a side, "your", "the great guns");
3. a group in the commands fixture (`test/command/fixtures/commands.json`) with `lexicon`, `jev`
   and `model` lines, and trap lines that look alike and mean something else;
4. a Jev verb option in `VERB_OPTIONS`, with its values read in code in `decide.ts`;
5. its kind and fields in the model's schema and prompt (`src/command/model.ts`);
6. a live re-record of the recordings (`./scripts/test.sh live`);
7. its help topic and player guide page, as now.

A test (step O3) checks items 1 to 5 mechanically: every `IntentKind` has a lexicon frame, a Jev
verb, a model kind and an active fixture group with lines in each tier.

**What stays a typed command.** The game's own controls are not orders given aboard and are
outside the rule: help, status, sails, marks, orders, course, pause, resume, go, next, wait, the
time rates (x5), autopause, dev, record, quit, and the working-up board's commands (board, begin,
abandon, letters, end the day). Answers to an officer's question already go through their own
offline-then-Jev reader (`src/command/replies.ts`) and stay there. (Decision 1 asks the user to
confirm this line.)

## What the sources say about the guns at quarters

Researched for this plan: `docs/references/gunnery.md` section 4.9, with the quotations. In short:

- **The guns were kept loaded at sea.** Douglas (1829): "As the guns ought always to be loaded when
  the ships are out of harbour, the Exercise begins according to this supposition." Prudent
  officers drew the charges and loaded fresh before an action (Glascock 1836: "The first broadside
  is half the battle"), and one ship at least shotted her guns only after clearing for action
  (Leech, the *Macedonian*, 1812). **The user is right that at quarters the guns are loaded.** They
  are not loaded by clearing for action. They are loaded already, because they always are at sea.
- **The ports went up as the guns were cast loose, not when they were run out.** Where any source
  says when (the USN drill of 1866, "Cast Loose and Provide"; Masefield, "cast their guns loose ...
  struck their ports open"), the lids are triced up in the same step as the lashings come off. **On
  this the sources contradict the user's picture.** Keeping the ports shut to hide the guns is
  plausible as a captain's choice, but no source says so. Lower-deck ports were kept shut in a
  seaway, which a frigate does not have.
- **A gun cast loose still has to be run out.** Housed, it sits run in, the muzzle against the side
  above the port (Smyth). Running out is its own order, as the user says.
- **Running out is quick, much quicker than 90 seconds.** No source times it alone. A crack crew
  at HMS *Excellent* in 1838 fired a 32-pounder every 39 seconds, sponging, loading, running out,
  pointing and firing; a replica gun loads in about 30. So running out takes seconds: about 15 for
  an average crew on a level deck, 25 to 30 to windward heeled, 8 for a crack crew (inference). The
  user's 90 seconds is about a whole round for an average crew.
- **Clearing for action:** "A frigate should be perfectly prepared in five or six minutes at most"
  (Glascock, 1836). The game's ten minutes is a placeholder.

## Proposed behaviour

### 1. The orders on deck become Directives

Each order `deck.ts` reads today becomes an `Intent` kind. They are carried out at once,
alongside the order in force, as "beat to quarters", "shiver" and "fill" already are
(`OrderSpec` kinds `quarters`, `shiver`, `fill`): they never replace the helm or sail order, and
they never end a sequence.

- `quarters`: beat to quarters, beat the retreat.
- `guns`: cast loose, run out, house or secure; a side if named.
- `load`: a shot if named (round, double, bar, chain, grape, canister), a side if named.
- `fire`: as they bear, or a broadside; a side and a target if named.
- `aim`: at her hull, at her rigging.
- `cease-fire`.
- `grapple`, `cast-off` (the grapnels), `boarders` (away, or mustered: the question "are the
  boarders ready?" as it is answered today).
- `hoist` (out or in, a boat), `boat` (away or recalled, a boat).
- `signal`: answer her signal, ask her to repeat.
- `make-of`: "what do you make of the hoy?", the master's figure for a vessel's course and speed
  (added to `deck.ts` by the watch on vessels, 2026-12-07). A question, not an order: it becomes
  the parser's first `query` reply (`command-system.md`, "the five replies").
- `trim-sail`: shiver, fill, back or spill, the topsails named or all.

**The target.** "Fire on the cask", "fire at her", "give the hoy a broadside" name what to fire at.
The parse context gains the guns' target (the cask in the exercise, the ship engaged in the sham
fight): "her" with no vessel named means it, and a named mark must be it. A target the guns cannot
engage is answered by code: "We're laid on the cask, sir." (Choosing a new target is the sham
fight's to settle, D7 onward.)

**Who is addressed.** "Tell the gunner to ...", "Mr Hale, fire as they bear", "have the first
lieutenant run out the guns", "gunnery officer, ..." are stripped by the normaliser as "Master,"
is today. The order goes to whoever carries it out.

**In a sequence.** "Run out the starboard guns, then fire as they bear" issues both at once, as a
sail order is issued with the step after it today: firing as they bear is a standing order, so
nothing is lost by giving it early. "Run out the starboard guns and fire as they bear", joined by
"and", is the model's (the splitter splits only on "then").

**Replay.** Every phrase `deck.ts` accepts today becomes a `lexicon` line in the fixture, so old
command logs, which replay deck orders as typed, read the same. The journal records these lines as
kind `order` with their tier, not `command`.

`deck.ts` keeps the answers ("Fire as they bear, aye aye, sir."), which move behind the compiled
Directive; its phrase lists go.

### 2. The three tiers learn them

- **Lexicon.** One frame per kind, with slot readers for a side (starboard, larboard, port, lee,
  weather, "the engaged side"), a shot, an aim, a boat, a topsail group and a target, and fillers
  ("your", "all", "the", "great", "guns", "battery", "broadside" where they add nothing). "Fire as
  they bear", "fire as the guns bear", "fire as she bears", "fire on the cask as they bear", "fire
  the great guns as they bear", "open fire as the guns bear" are all lexicon lines.
- **Jev.** The deck orders join `VERB_OPTIONS`, described and with examples as the sailing orders
  are (about 35 options, well within Jev's limit of 255; its lean toward the first option is
  watched in the live score). `OFF_TOPIC` narrows to what is still not an order the game carries
  out: greetings and remarks, the crew's meals and drink, attacking or engaging an enemy as a whole
  (milestone 2's plans). Values are read in code, by the lexicon's slot readers, as for the
  sailing orders.
- **Claude.** The deck kinds join the model's schema. The flat schema is at 15 of the API's 16
  nullable fields (`test/command/taught-verbs.test.ts`), so the deck orders do not add one field
  each: they add **one non-nullable string, `detail_words`**, the captain's own words for the
  order's values ("starboard", "grape", "rigging", "the launch", "the cask"), read by the same slot
  readers as `until_words` is today. A string that may be empty is not a union type and does not
  count toward the limit.
- **The model's refusals are written by code.** For a no-order the model returns only why (a
  question, a greeting, a negated order, an order of a kind not listed, words not understood);
  the officer's words come from templates. A greeting may still be returned in kind. This closes
  the way an invented officer, fact or promise reaches the player, rather than asking the prompt
  once more not to.

### 3. The guns at quarters, and running out

- **The guns are kept loaded at sea,** both sides, from the ship's own magazine: a ship starts a
  scenario with her guns housed loaded with round shot, as Douglas says they always were. "Load"
  stays, to draw and reload with another shot.
- **Clearing for action casts the guns loose,** every gun at once, within the time of clearing:
  lashings off, tompions out, gear laid by, the ports triced up (the sources) or left shut
  (decision 2). Casting loose takes about 90 s for an average crew, inside the ten minutes. "Cast
  loose your guns" stays for exercising the guns without beating to quarters; after quarters it is
  answered "The guns are cast loose, sir."
- **"Run out your guns" hauls them out:** about 15 s on a level deck for an average crew, 8 for a
  crack crew, longer to windward as she heels (about 25 to 30 s at 5 to 10 degrees, 45 at 15 or
  more), and about 5 s more if the ports are shut. Today it is 30 s whatever the heel. Priming and
  pointing follow as now.
- **The rate of fire does not change.** A round (sponge, load, run out, point) keeps its present
  times by training: 120 s for an average crew, 100 well drilled, 70 crack, which the great guns'
  par and the fall of shot are tuned to. The seconds running out gives up go to loading, so only
  the first shot comes sooner. The research's faster round (39 s at the *Excellent* in 1838, a
  later and exceptional crew) is noted, not adopted.
- **Clearing for action takes ten minutes, as now** (decision 3: Glascock's five or six for a
  good frigate, by training, could replace it).
- **The powder in the exercise.** The great guns at a mark issue three round shot for every gun of
  one broadside, and the rules say that loading the other side means firing those too. With the
  guns already loaded at sea, both broadsides hold a charge before the exercise begins. Proposed
  (decision 4): the charge in each gun counts as the first of its three rounds, so the issue
  becomes two more for each gun of one broadside; the exercise finishes when the issue is fired and
  no gun fired in it holds a charge; the charges in the other side are drawn at the retreat and not
  counted.

Par for the great guns changes: the master and gunner's run no longer spends three minutes casting
loose and loading on the way in. Golden hashes change for the great guns and for any scenario
whose fixed orders beat to quarters; the rest must not change.

### 4. The first lieutenant offers to run out the guns

An order to fire when no gun on the side that bears is run out is not carried out. The first
lieutenant says why and offers the remedy, as he offers to beat to quarters when the boarders are
asked for:

- "Fire as they bear", with the guns loaded and housed: "The guns are not run out, sir. Shall I
  run out the starboard guns?" The side is the one the target bears on; ahead or astern, the lee
  side.
- "Yes" runs out that side **and** gives the standing order to fire as they bear: the captain's
  order is not lost by the question. "No" leaves both alone.
- A broadside ordered with no gun of that side run out: the same question; "yes" runs them out and
  fires the broadside when they are out.
- Not at quarters: "We're not at quarters, sir. Shall I beat to quarters?", as today for the
  boarders; "yes" beats to quarters, and the order to fire waits until the guns are run out.
- "No gun bears on her yet" is said only when guns are run out and none bears.

This is a new kind of finding in the one table (`src/orders/findings.ts`, `FINDINGS`), the first
lieutenant's, with an `OrderSpec` proposal, as `to-quarters` is today.

## The steps

Each lands green with its demo and its help and guide pages. O1 and O2 touch no parser file and
can land first.

### O0. The baseline

`./scripts/test.sh golden save`; the fixture gains every phrase `deck.ts` accepts today, as
`todo` groups. No behaviour change.

### O1. The first lieutenant's offer, and the honest "no gun bears"

The new finding kind and its words; the answers to "fire as they bear" and "fire a broadside" when
no gun is run out, or not at quarters. Tests in `test/orders/` and a REPL test of the journal's
session: quarters, stand in, "fire as they bear", the question, "yes", the first gun.

### O2. Loaded at sea, cast loose at quarters, running out alone

The guns housed loaded at the start of a scenario; clearing for action casts them loose; "run
out" runs out only, by the crew's training and her heel; the ports as decided; the exercise's
powder as decided. Golden: unchanged except the great guns and scenarios that beat to
quarters. Par for the great guns recomputed. `quarters.md`, `gunnery.md` (demo script step 2) and
the help's "guns" topic say what quarters now does.

### O3. The deck orders as Directives, offline

The `Intent` kinds, compiled to orders carried out alongside; the lexicon frames and slot
readers; the fixture groups made active, with the user's three lines among them; the target in the
parse context; the normaliser's addresses; `deck.ts` stripped of its phrase lists; the session
reading these lines as orders. The coverage test of "The rule". Gate: every old phrase a lexicon
line and right; old command logs replay with the same frame hashes (`test/cli/record.test.ts`);
golden unchanged.

### O4. Jev

The verb options, the narrower off-topic question, values read in `decide.ts`; held-out `jev`
lines for every deck order. A live re-record of the whole fixture, since every request changes.

### O5. Claude

The kinds, `detail_words`, the prompt's sections, refusals written by code; `model` lines for
compound deck orders ("run out the starboard guns and fire as they bear") and traps ("engage her",
"attack her" stay no-order). A live re-record.

### O6. The rule written down everywhere it is needed

`command-system.md` (the rule, which this plan's landing adds now), CLAUDE.md, the handoff log,
and in the plans that describe deck orders by their phrases (`the-hoy.md`, `quarters.md`,
`the-boat-ahead.md`, `gunnery.md`): a line that their orders are understood by the parser.

## Tests

- Every phrase accepted today stays right, offline (O0, O3).
- No line in the fixture is answered wrongly by any tier, as now; the traps for "attack her",
  "engage her" and negations ("don't fire", "hold your fire" is cease-fire, not a negated fire).
- The user's three journal lines are understood: offline for the first two, Jev or the model for
  the third.
- `npx tsx src/cli/journal.ts replay journal/2026-12-08T01-48-58-great-guns.jsonl` shows the
  order taken and the first lieutenant's question.
- The great guns played through the REPL (`test/cli`) with the new quarters.

## Decisions for the user

1. **Where the rule stops.** Recommended: the game's own controls (help, status, time, saves,
   levels, the board) stay typed commands; every order given aboard goes through the parser.
2. **The ports at quarters.** The sources have them triced up as the guns are cast loose; the user
   has them shut until the guns are run out. Recommended: shut until run out, as the user has it,
   with the 5 s of tricing up counted in running out. It costs nothing in the drill, it keeps the
   rule that a port under water at the roll cannot be opened in one place (running out), and a
   captain may well have kept them shut. The sources' way is noted here and in the reference.
3. **Clearing for action:** keep ten minutes (recommended for now, since nothing else moves), or
   take Glascock's "five or six minutes at most" as the time for a well-drilled frigate and scale
   by training (about eight for an average crew).
4. **The exercise's powder** with the guns loaded at sea: recommended, as in section 3, the charge
   in each gun is its first round and the issue is the rest.
5. **The model's refusals written by code.** Recommended.

## Risks

- **A bigger Jev choice.** Thirty-five options instead of twenty-two may cost accuracy on the
  sailing orders. Measured in the live score of O4; if it drops, a first question (which
  department: the helm and sails, the guns, the boats, the boarders, the signals) narrows the
  choice in the same request.
- **Deck orders that share words with sailing orders.** "Back the mizzen topsail" (deck) and
  "back the topsails to heave to"; "bear" in "fire as they bear" and "bear away" (Jev chose
  `bear_away` for line 2 of the journal). Trap lines for each.
- **Rebasing.** The hoy-fixes worktree has `src/cli/deck.ts` and `session.ts` changed, and the
  gunnery session is planning the sham fight, which gives the *Circe* orders at the guns. O3 is
  landed in one piece, after announcing it.

## Out of scope

- Choosing a target among several ships, and engaging an enemy as a plan ("engage her", "rake
  her"): the sham fight and milestone 2.
- Queries ("what's she making?") as a reply kind: `command-system.md` Part 1 lists them; not built
  here.
