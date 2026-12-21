# The first command's ships judged as they close

Ticket T144 (the user's interview, 2026-12-20), after T133 (`the-glass-far-off.md`). Until now the first command's
French were known by name from the start: the ship's book was first kept with them in sight, and everything in
sight then is known by name. So T133's stage, "what she looks to be", was never heard there. The user chose that they
be judged as they close.

## What the player sees

The briefing (the level's opening, `docs/player/first-command.md`) names the escorts and the convoy and says roughly
where each lies. But each sail is a stranger when first seen, and the officers make her out by the glass's stages:
"a sail", then "a brig", then what she looks to be, her colours, her force.

- **The escorts** are each the only one of their kind in the briefing: the Vigilante the gun-brig, the Furet the
  armed lugger. Once the officers suppose a sail a man-of-war of an escort's rig, they put the briefed name to her:
  "The brig looks like a gun-brig, sir, by the way she handles her canvas: the Vigilante, I should think." From then
  on she is "the Vigilante" in their words and in the captain's orders. The name is a supposition: if they think
  again and she is no man-of-war, it is dropped. If two sails could both be her, the later look has her.
- **The name is confirmed** by her force (her ports counted: "The Vigilante is a gun-brig of 10 guns, sir.") or by
  her colours under fire (she fires on us under them). From then on she is known by name, as before.
- **The merchants** are four chasse-marées alike in rig and size: no officer could tell one from another by her
  look. Each is "the chasse-marée" (or "the lug-rigged sail" while an armed lugger is about) until her name is read
  on her stern within two cables or her papers name her when she is taken.
- **An order naming a ship not yet made out** (the coordinator's ruling, 2026-12-20): when only one sail of her rig is
  in sight and not already put to another name, the officer takes that sail as likeliest and says so ("The brig to
  the north-east is likeliest her, sir."), then the order is carried out on her. When it is truly ambiguous (two
  sails of her rig, or none made out), he asks: "Which is the Vigilante, sir? We've not made her out yet."
- **Sails alike are told apart by where they lie** (my default, for the user's UAT): when two or more strangers share
  a name, each is also called by her bearing as the officers say it, "the chasse-marée on the starboard bow", "the
  chasse-marée on the larboard beam", and the nearest of them "the nearest chasse-marée". The master's "Which
  vessel, sir?" lists them so, and the captain may answer with those words.

## The model

- **The level says so** (`World.briefing`): the names it gives, each escort's id, rig and class word, and that the
  ships are strangers. The book's first keeping records such vessels as not known by name, with no hail (the opening
  has told of them).
- **The supposition** (`Known.supposed`, the briefed vessel's id) is set when a judgement (T133's first or a look
  again) is a man-of-war whose rig is a briefed escort's, and dropped when a later judgement is not. One sail holds a
  briefed name at a time.
- **`nameOf`** gives the supposed name when there is one; the order line's marks carry it as her name.
- **Confirmed:** her force read with a briefed escort's class word, or a shot of hers fired at us while she shows her
  colours, makes her known by name.
- **The order's name** is matched before the parser (a briefed name not yet put to any sail) and answered as above:
  the likeliest sail named, or the question.

## Steps, each test-first

1. The briefing and the book: strangers at the start; the supposition and its words; confirmation.
2. The order line: the supposed name; sails alike told apart by bearing and "the nearest"; the likeliest rule.
3. The level's opening and help; the first command's demo and strategy tests re-timed; measured before and after.
4. Handoff, the UAT guide.

## As built (2026-12-20, session ce)

- **The briefing** is `World.briefing` (`src/orders/world.ts`): the names (id, name, rig), the escorts (with their
  class word), and the strangers. `createFirstCommand` sets it. The book's first keeping records a briefed vessel as
  not known by name; `knownByName` and `spokenName` treat her so even before the book is kept.
- **The supposition** is `Known.supposed` (`src/orders/known.ts`): set by `suppose()` when a judgement (T133) makes
  her a man-of-war of an escort's rig, taken off any other sail, dropped when a later judgement is not; a name put to
  her by the captain's order stands unless she is judged an escort. `nameOf` gives it ("the Vigilante"). Confirmed
  by her force read with the escort's class word (the report ends "...: the Vigilante." unless it already named her),
  or by a shot of hers at us (`World.firedOnUs`) while she shows colours.
- **Sails alike**: `nameOf` adds where she lies when another stranger in sight is called the same (`quarterOf` in
  `src/core/angles.ts`: ahead, astern, bow, beam, quarter); two on one bearing are "the nearer" and "the farther";
  more, to the point (`describeRelative`). `alikeOf` finds them. The parser's context gives the nearest of each
  group, and the nearest stranger of all, the names "nearest <kind>" and "nearest sail", by what the eye sees now
  (`nearestStrangers` in `src/command/context.ts`), so they work before the book is kept.
- **The likeliest rule**: `likeliestFor` (`known.ts`); `contextFor` gives the likely sail the briefed name as an
  alias (`ParseContext.briefed`); the session says "<her> is likeliest her, sir." first and supposes the name of her
  (`takenAsLikeliest`), or answers a line naming an unmade briefed name with the question (`unmadeNamed`). Said
  with where she lies, even when she is the only one so called.
- **Names kept from strangers**: the parser's watch names no longer carry a briefed stranger's true name
  (`contextFor`), and `trackedVessel` names a briefed stranger as our people do, without her bearing, so an order's
  words never give her true name ("Keep station on the chasse-marée's larboard beam"). Only briefed strangers are
  affected: other levels' strangers are as before.
- **Tests**: `test/orders/strangers.test.ts` (the stages, the names, the orders, and a play of the first hour that
  fails on any French name said before it is known). Tests of other matters that name the French from the start
  know them by name through `test/support/briefed.ts` (`knowTheFrench`, `knowTheFrenchIn`, `knownLevel`); 44 files.
  The demo (`first-command-demo`, `-real`) closes "the nearest strange sail" (the Marie-Jeanne) and keeps station
  "on her larboard beam"; the strategies' warning shot fires at her by the name she is called; the straight fight
  steers north-east until the brig is made out, then names the Vigilante. `scripts/escorts.ts` plays the same way.
- **Measured** (`./scripts/test.sh escorts ruse straight --seeds 1-20 --damage umpires --escorts coordinated`, both on
  the code before T138): the ruse won 20 of 20 before and after, par met at 8 both times, the median fight 52 minutes
  before and 50 after. The straight fight won 14 before and 17 after (lost at 2, 16 and 20, against 5, 6, 7, 8, 10
  and 17), the median fight 34 minutes before and 39 after: its plan now stands towards the brig until she is made
  out, rather than closing her from 08:00.
- **Not done**: the question "what do you make of the Vigilante?" before any sail is put to her is answered of the
  sail last sighted, as before, not asked which.
