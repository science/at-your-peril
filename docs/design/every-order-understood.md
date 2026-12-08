# Every order understood: the deck and the guns through the parser

**Status:** built (2026-12-07; O0 to O6), as approved by the user that day. It follows the user's
session of the great guns at a mark that evening (`journal/2026-12-08T01-48-58-great-guns.jsonl`)
and the user's direction afterwards. The rule in "The rule" below is decided (decisions.md,
2026-12-07) and holds from now on. How each step came out is under "As built" at the end.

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

### 3. The guns at sea, at quarters, and running out (the user's answers, 2026-12-07)

Three words that are easy to run together, used in this plan as follows:

- **securing and casting loose:** at sea a gun is housed and lashed for sea (breechings, muzzle
  lashing, tompion in). Casting loose undoes all that. It is part of clearing for action.
- **running out:** hauling a gun that is already loaded out through its port. Seconds.
- **a round:** sponge, load, run out, point and fire, as when the guns are firing. The rate of
  fire is a round's time, not running out's.

**At sea.** Every scenario starts with the guns housed, lashed for sea and loaded, both sides, from
the ship's own magazine, as Douglas says they always were. The charge in a gun at sea is **stale**:
the sea air damps it. Today the guns start empty, despite a comment in `src/orders/guns.ts` that
says they are housed loaded.

**Fresh and stale charges.** Each gun's charge (`Charge` in `src/orders/guns.ts`, today the shot
and whether it is blank) also records whether its powder is fresh. A charge loaded in the game is
fresh, and a charge the ship had in her guns at sea is stale. Within a scenario nothing turns
stale over time. Powder turning stale over days at sea belongs with voyages, in milestone 5.

**Clearing for action** takes a time set by the company's drill at quarters (the user's figures):
**6 minutes for a skilled company, 8 for an average one, 12 for a raw one.** This ship's company is
skilled at quarters for now, so it is 6 minutes, down from today's 10. The scale goes into the
skills plan (`ships-company.md`). In those minutes:

- the guns are cast loose from their sea lashings, every gun at once;
- **the officers of the quarters draw the stale charges and load fresh.** A skilled officer does
  this while she clears for action. An unskilled one would leave the sea charges in and fire them,
  and stale powder misfires more often. For now the officers of the quarters are highly skilled,
  so they always reload fresh, and no stale charge is ever fired. The unskilled officer and the
  misfire chance go into the skills plan, not into this work;
- the ports stay shut (decision 2, agreed).

**"Run out your guns"** opens the ports and hauls the guns out: about 15 s on a level deck for an
average crew, 8 for a crack crew, longer to windward as she heels (about 25 to 30 s at 5 to 10
degrees, 45 at 15 or more), and 5 s more for tricing up the shut ports. Today it is 30 s whatever
the heel, and the order also casts loose and loads, which is where the three and four minutes came
from. Priming and pointing follow as now.

**"Cast loose your guns"** stays, for exercising the guns without beating to quarters. After
quarters it is answered "The guns are cast loose, sir."

**A new order: reload with fresh powder.** "Draw the charges and load fresh", "reload all guns
with fresh powder", "reshot the guns". The guns holding a stale charge have it drawn and are
loaded fresh, with the shot they hold. If none holds a stale charge: "All the guns are loaded with
fresh powder, sir." Like every new order it is built through the parser, so it comes in step O3,
not before.

**The rate of fire** stays as it is for now: a round takes 120 s for an average crew, 100 well
drilled, 70 crack, for the 18-pounder, and lighter guns are quicker by their drill factor (a crack
9-pounder about 60 s). The user agrees that a crack crew can serve a lighter gun in about 40 s
(the *Excellent*'s 39 s round, 1838, was a 32-pounder with a picked crew at the gunnery school). So
the crack end of the scale may be too slow (decision 6).

**The powder in the exercise (the user's answer).** Four broadsides are authorised, counting the
charge already in the guns: the three rounds issued for every gun of one broadside (66 filled
cartridges, as now), and the charge each gun holds. Because the officers of the quarters are
skilled, they draw the damp sea charges and quietly load fresh powder from the ship's own magazine.
So the ship fires four good rounds a gun, and the damp powder is kept for some less important
exercise. The first lieutenant tells the captain so once, as a touch of colour in this exercise
only, when she is cleared for action. The words are to be tuned in play, something like: "Cleared
for action, sir. The gunner has drawn the sea charges and loaded fresh from our own stores; the
damp powder will serve for a salute. Four good broadsides, sir, and I'd not trouble the Port
Admiral with the particulars." The exercise finishes when the issue is fired and no gun that fired
in it still holds a charge. The other side's charges are not part of it. The written orders say
four broadsides, counting the charge in the guns.

Par for the great guns changes: four rounds a gun instead of three, six minutes of clearing
instead of ten, and no casting loose or loading on the way in. Golden hashes change for the great
guns and for any scenario whose fixed orders beat to quarters. The rest must not change.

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

### O2. Loaded at sea, cast loose and reloaded fresh at quarters, running out alone

The guns housed loaded with stale charges at the start of a scenario; fresh and stale on each
charge; clearing for action in 6 minutes, casting the guns loose and reloading them fresh; "run
out" only runs out, by the crew's training and her heel, with the ports shut until then; the
exercise's four broadsides and the first lieutenant's word about them. The order to reload fresh
comes in O3, through the parser. Golden: unchanged except the great guns and scenarios that beat to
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

## Decisions

Answered by the user, 2026-12-07:

1. **Where the rule stops:** every order given in the game goes through the parser. The game's
   controls stay typed commands: pause, resume and the time rates (x1 to x100), and with them
   help, status and the other reports, next, wait, autopause, dev, record, quit and the board's
   commands.
2. **The ports** stay shut until the guns are run out; tricing them up adds about 5 s to running
   out.
3. **Clearing for action:** 6 minutes for a skilled company, 8 for an average one, 12 for a raw
   one. This ship's company is skilled at quarters for now (6 minutes); the scale goes into the
   skills plan.
4. **The exercise's powder:** four broadsides, counting the charge in the guns; the skilled
   officers reload fresh at quarters, and the first lieutenant says so once (section 3).
5. **The model's refusals are written by code.**

Still open:

6. **The crack end of the rate of fire.** A crack crew serves the 18-pounder in 70 s today, a
   9-pounder in about 60. The user agrees about 40 s is possible for a lighter gun. Moving the
   crack figure changes par and the fall of shot's tuning for crack crews only; the Apollo's
   company is average at the guns (training 0.5), so nothing in the game today moves. Recommended:
   settle it with D7 and the sham fight, where a crack crew first matters.
7. **The company's skill.** The user describes this ship's company as skilled. In the code it is
   average in every scenario (`AVERAGE_CREW`, training 0.5), which sets the sail handling and the
   120 s round. Recommended: leave it average, and treat the 6-minute clearing and the officers'
   reloading as a fixed standard for now, as the lookouts are (`ships-company.md`). Raising the
   company's training would change the sailing and every par.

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
- Queries ("what's she making?") as a reply kind: `command-system.md` Part 1 lists them; built
  here only for "what do you make of her?".
- Misfires, and stale powder making them likelier: the skills plan (`ships-company.md`, the gun
  crews' safety and the officers of the quarters). While the officers are skilled, no stale charge
  is fired.
- Powder turning stale over days at sea, and the gunner's care of it: voyages (milestone 5) and
  the skills plan.

## As built

### O1 (landed 2026-12-07)

As planned. `fireAsTheyBear` and `fireBroadside` answer `{ ok: false, why: "none out", side }`
when no gun (of that side, for a broadside) is wanted out, and `src/cli/deck.ts` opens the first
lieutenant's inquiry (finding kind `run-out`), whose proposal is the `OrderSpec` kind `guns`.

### O2 (2026-12-07)

- **Fresh and stale.** `Charge.fresh` on each gun's charge. Every scenario starts with the guns
  housed and loaded with round shot, stale (`freshGuns`). Every charge loaded afterwards is fresh.
- **Clearing for action** takes `CLEAR_FOR_ACTION = 360` s. While she clears, `clearGuns(v)`
  (`src/orders/guns.ts`) casts every gun loose and turns each stale charge fresh, counting them.
  When she is cleared at the great guns at a mark (ours, the exercise not finished, charges
  drawn), the `ClearedForAction` event carries `{ drawn, mark: true }`, and the first lieutenant
  adds the flavour line: "The gunner has drawn the sea charges and loaded fresh from our own
  stores; the damp powder will serve for a salute. That gives us four good broadsides from the
  allowance, sir, and I'd not trouble the Port Admiral with the particulars." Casting loose at
  quarters gives no `GunsCastLoose` report of its own.
- **Running out** is `RUN_OUT_S = 15` s plus `RUN_OUT_UPHILL_S = 2` s for every degree the side is
  raised by her heel, scaled by the crew's drill pace, plus `PORTS_S = 5` s if the port is shut
  (`GunState.portOpen`). `CAST_LOOSE_S` and `LOAD_S` are both 90 s; the round (`reloadCycle`)
  stays two minutes for an average crew. A reply to "run out" under a minute is said in seconds
  (`secondsWords`).
- **Blank issued draws the live charges** (`issuePowder` with `blank`): found while building. Without
  it the sham fight's first broadside would have been the sea charges, shotted. The guns are
  loaded with blank as they are next loaded, by "run out" or "load".
- **The mark's allowance** is four broadsides: the charge in each gun and the 66 cartridges issued,
  88 rounds for one broadside. `gunnerySeen` counts a gun as loaded for the exercise only once it
  has fired (`GunState.fired`), so the unfired other side does not hold the exercise open.
- **The firing station moved from 450 to 550 yards** (`MARK_RANGE` 410 to 503 m). Four rounds take
  some two minutes longer than three, and hove to she drifts at nearly a knot: from 450 yards the
  last broadside fell inside the 300 yards that is not counted (26 of 88 in the demo script). Par
  at seed 1 is now 6 minutes 11 seconds and 1 hit (seeds 2 and 3: 2 and 5 hits). The cask was always
  hard to hit for the master and gunner's own run at this range; at 450 yards it was 2 to 4 hits.
- **Status** leaves the guns out while both sides are secured, loaded or not.
- **Golden:** the hoy changes (the six minutes) and the great guns (the station and four
  broadsides); the other ten scenarios are unchanged.
- **Tests:** `test/orders/guns-at-sea.test.ts` (new); the tests that assumed empty, secured guns
  at quarters now empty them in their fixture where they need it. Two statistical tests now
  average three seeds (`fall-of-shot.test.ts`, the crack crew's closing estimates; `engaged` takes
  a `seed`).

### O3 (2026-12-07)

- **The kinds.** `DeckIntent` in `src/orders/directive.ts`: `quarters`, `guns`, `load` (with
  `fresh` for the new order), `fire` (with `target`), `aim`, `cease-fire`, `grapple`, `cast-off`,
  `boarders` (away or muster), `hoist`, `boat`, `signal`, `make-of`, `trim-sail`. `DECK_KINDS` and
  `isDeckIntent` list them. `compileIntent` refuses them, because they never enter a sequence.
- **The lexicon.** `src/command/deck-lexicon.ts`, `readDeck(text, ctx)`: one reader for each kind,
  with slot readers for a side, a shot, an aim, a boat, a topsail group and a target. It holds every
  phrase `deck.ts` accepted, read from the normalised clause (so "top-sail" is "top sail", and
  "three topsails" is "3 topsails"). `parseClause` tries it **first**: a deck order that reads the
  clause whole is the order, as when `deck.ts` read the line before the parser. Without that,
  "the cutter, come alongside" would read both as recalling the cutter and as laying her aboard,
  and be refused as unclear.
- **New forms:** a target ("fire on the cask as they bear", "fire greatguns on the cask...", "fire
  at her", "give the hoy a broadside"); "open fire", "commence firing", "fire the great guns as
  they bear"; a side named with "as they bear" is accepted and adds nothing; "draw the charges and
  reload", "reload with fresh powder" (`reloadFresh` in `guns.ts`). The normaliser strips "tell the
  gunner to", "have the first lieutenant", "gunnery officer," and the like (`TOLD` and `ADDRESS` in
  `normalise.ts`); "first lieutenant" maps to that role.
- **The context** gains `gunTarget` (what the guns are laid on) and `watch` (the vessels the watch
  knows by name, in sight or not, and the vessel "her" means in a question). Neither enters
  Jev's questions or the model's situation, so no recording changed.
- **The session** carries out the deck intents of a directive at once (`deckActs`,
  `carryOutDeck`) and compiles the rest of the sequence as before. They do not close an open
  question and do not resume the clock, as before. The journal records them as kind `order`, tier
  `lexicon`. A line the deck reader takes is never read as a belay ("stop firing" is the guns').
- **A named target that is not the one laid on** is answered "We're laid on the cask, sir.", and
  with nothing laid on, "The guns have no orders to engage the brig, sir."
- **The fixture** gains 47 deck groups (section `deck`) holding every phrase `deck.ts` accepted,
  the user's three journal lines, and held-out lines for Jev. "Beat to quarters", "fire as she
  bears", "prepare boarders" and "stand by to board" left the trap group, and "back the main
  topsail" left heave-to (it is the deck's). Two lines stay in the trap group until the model
  learns the deck orders (O5): "have the boarders stand by" and "get the boarders ready to go over",
  whose recorded model answer is a refusal.
- **Not done:** sides named by the wind ("the lee guns", "the engaged side"). The make-of question
  is a deck intent answered at once, not yet a `query` reply kind.
- `test/command/coverage.test.ts`: every `IntentKind` has active fixture groups with lexicon lines;
  the type checker keeps its list complete. `test/cli/deck-orders-parsed.test.ts`: the user's
  three lines, the wrong target, fresh powder, a sequence, "stop firing". Golden: all 12 unchanged.

### O4 (2026-12-07)

- **Jev's verbs.** 25 new options in `VERB_OPTIONS` (`src/command/jev.ts`), one for each order on
  deck and for each closed value code cannot read reliably from the words (cast loose, run out and
  secure are three verbs; so are hoisting out, hoisting in, sending away and recalling a boat):
  `beat_to_quarters`, `beat_retreat`, `cast_loose_guns`, `run_out_guns`, `secure_guns`,
  `load_guns`, `fire_as_they_bear`, `fire_broadside`, `aim_guns`, `cease_fire`, `grapple`,
  `cast_off_grapnels`, `boarders_away`, `muster_boarders`, `hoist_out_boat`, `hoist_in_boat`,
  `send_boat_away`, `recall_boat`, `answer_signal`, `ask_repeat`, `make_of`, `shiver_sails`,
  `fill_sails`, `back_sails`, `spill_sails`. 47 options in all.
- **Not about sailing** now leaves out the guns, quarters, the grapnels and boarders, the boats and
  the signals: what is left is greetings and remarks, the crew's meals, drink and rest, and
  attacking or engaging an enemy as a whole.
- **Values are read in code** (`deckValues` in `decide.ts`) with slot finders in
  `deck-lexicon.ts` (`findGunSide`, `findShot`, `findFresh`, `findAim`, `findBoat`,
  `findTrimGroups`, `findVessel`). A boat not named is the cutter, the only boat in use. Backing
  needs one topsail named, shivering at least one; otherwise the officer asks.
- **The words settle a family** (`FAMILIES`, `settleFamily`): quarters or the retreat, the
  boarders made ready or sent away, firing as they bear or a broadside. The first live run showed
  Jev's choice between the two noisy: "send the hands to their quarters" was read as the retreat,
  "get the boarders ready to go over" as boarders away. A quarters order with no word of quarters,
  action, the retreat or the drum is sent up ("pipe the hands to dinner"). "Fire" alone is asked
  about: a broadside, or as they bear (a new `clarify` group, `fire-which`).
- **A question about a vessel** is the order `make_of` when Jev names it with confidence; other
  questions are sent up as before.
- **Live re-record** (Jev only; the model replayed): lexicon 662 right; Jev 158 right, 6 asked, 0
  wrong; 11 lines go to the model and have no recording yet (O5). The first run had 5 wrong,
  mended as above; "take the way off her" (heave to) was read as spilling the sails until the
  spill option stopped saying it takes her way off.
- `test/command/deck-jev.test.ts` with stubbed answers; `coverage.test.ts` now checks a Jev verb
  for every kind (excepting `ask`, the con's questions, built for the lexicon alone, and
  `shift-sail`, which Jev names as `make_sail`).

### O5 (2026-12-07)

- **The model's kinds.** 25 deck kinds in the model's schema (`DECK_KEYS` in `src/command/model.ts`), one
  for each of Jev's deck verbs, hyphenated (`beat-to-quarters`, `run-out-guns`, `fire-broadside`, ...);
  `kindOf` maps each to its order (`quarters`, `guns`, `fire`, ...), and a `clarify_about` naming one
  asks about that order.
- **One new field, not nullable:** `detail_words`, the captain's own words for a side, a shot, fresh
  powder, hull or rigging, a boat or the sails, read by the same slot finders as Jev's tier
  (`deckIntent`). A target or vessel comes back in `mark`. The API's limit of 16 union-typed fields
  is untouched.
- **Refusals written in code.** The model returns a `reason` (`question`, `greeting`, `negated`,
  `not-an-order`, `not-understood`, or `none`), and `refusal()` writes the officer's answer from
  `REFUSALS`. A greeting may be returned in the model's words if they are short and hold no figure;
  otherwise "Sir.". So no fact, officer or promise the model invents reaches the player in a
  refusal. Its questions back (`clarify`) are still in its words.
- **Prompt.** Gunnery, signals and the boarders are no longer named as not orders; a section lists
  the orders on deck; spilling some sails and keeping others drawing is a sail plan; the guns never
  fire on our own boats.
- **Fixture.** Model lines for eight deck groups, two compounds (quarters, cast loose and run out
  to starboard; heave to and hoist out the cutter) and two traps ("tell the gunner to look to his
  breechings", "don't let a man fire until I give the word"). The model read "beat to quarters, and
  once the guns are cast loose run them out to starboard" as three orders, the cast-loose step
  included: the expectation was changed to match, as that reading is right.
- **Live re-record** (Jev and the model together, as the new model lines go through Jev first):
  lexicon 664 right; Jev 166 right, 5 asked, 0 wrong; model 27 right, 1 asked, 0 wrong.
- **Dropped:** the trap "fire the cutter". Jev now knows the boat orders and asks "send the boat
  away, or hoist out the boat?" instead of refusing it. The question is harmless, and a rule made
  only to refuse it was not worth adding.
- `test/command/model.test.ts` covers the deck kinds and the refusals; `coverage.test.ts` checks a
  model kind for every order (`MODEL_INTENT_KINDS`), with the same two exceptions as Jev.

### O6 (2026-12-07)

- The rule and its checklist in `command-system.md` now say that no exception is left, how an
  order on deck fits the model's schema, and that refusals are written in code.
- A note in `the-hoy.md`, `quarters.md`, `the-boat-ahead.md` and `gunnery.md`: their deck phrases
  are examples the lexicon reads, and a new one goes in `deck-lexicon.ts` with fixture lines.
- CLAUDE.md: this plan is under Built, and the `deck.ts` exception is gone from the rule.
- The player guide and help needed no change in O4 to O6: they already gave the orders on deck as
  examples of plain speech, and O3 brought them up to date.
- **The journal replay reads a line again when the lexicon reads it now** (`src/cli/journal-replay.ts`).
  It used to apply the journal's stored paid reply to every such line, so the user's great-guns
  journal still showed the model's old refusals. Replayed now, each of the four firing lines gets
  "The guns are not run out, sir. Shall I run out the starboard guns?", and "run out the guns"
  takes twenty seconds. Command logs (`--replay`) still apply every stored reply, so they stay exact.
