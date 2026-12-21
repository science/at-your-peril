# Strange sails lettered, and the officers in period words (T150)

**Status:** being built (ce, the strangers worktree), from ticket T150 in `tickets.md`: the user's interview of
2026-12-20, all four answers the recommended options. This note records how it is built and the choices the ticket
left open.

## What the ticket asks

1. Every sail our book has that is not known by name gets a letter, in the order she is first sighted. The deck page's
   mark, the chart and the god view show it. The player may order by it ("make for B"). The officers never say it:
   they answer with what `nameOf` gives.
2. The period superlatives, for the officers and the parser: headmost and sternmost (along the group's course),
   weathermost and leewardmost (by the wind), largest and smallest, "the chase" (the sail we are chasing), "the
   stranger".
3. Letters, not numbers.
4. Once she is named her name replaces the letter on every display; the letter still works in orders; letters are
   never used again in one game; a supposed name dropped brings her letter back.

## How it is built

**The letter.** `Known.tag`, given in `keepKnown` (`src/orders/known.ts`) when a vessel first enters our own ship's
book as a stranger (not known by name: not in sight when the book was first kept, or a briefed stranger, T144). The
book counts the letters given (`KnownBook.tags`), so none is given twice. `tagShown(k)` is the letter while she is
neither named nor supposed to be a briefed escort; else none. Other ships' books give no letters: they are ours, for
the player.

**Letters skipped.** E, N, S and W are compass points ("steer n"), I is a word, O reads as nought, and X is the clock's
"x5". So the letters run A B C D F G H J K L M P Q R T U V Y Z, then AA, BB and on. (A choice the ticket left open.)

**On the pages.** The captain's frame (`SeenThing.tag`, the reported sails and the ghosts), the chart frame's pencil
marks (`ChartPencil.tag`) and the god view's ship frames (`ShipFrame.tag`, from our book) carry the letter while it is
shown. Each page writes the letter where it would write her name: "B". The god view, which shows the truth, writes
"B · Marie-Jeanne".

**In orders.** The letter is a name of hers in the parser's context: each tagged vessel's mark gains the alias
"sail b". Right after `normalise`, `tagsRead(text, ctx)` (`src/command/tags.ts`) rewrites a letter standing in a tag's
place into that alias, so the lexicon, Jev and the model all read "make for sail b". A letter is in a tag's place when
it is a word of its own (or "b's"), not after a figure ("100 m"), and a sail has that letter. "A" is the one letter
that is also a word: it is a tag only at the end of the line, before "'s", or before a joining word ("and", "then",
"as", "with", "until", "at", "to", "from"). "make for a" and "keep station on a's beam" are the tag; "a point to
larboard" and "make for a buoy" are not.

**The officers' words.** Unchanged in kind: `nameOf` names a stranger by what is made out of her, and where two alike
are in sight it now uses the period words before a bearing: the headmost or sternmost of two in company (along their
mean course, when both have a figure and lie within a mile of each other), else the weathermost or leewardmost, else
the bearing as before. Largest and smallest, when they differ in class.

**The superlatives in orders.** "the headmost", "the sternmost", "the weathermost", "the leewardmost", "the largest",
"the smallest" (each with an optional kind: "the headmost chasse-marée", "the largest of them"), "the chase" and "the
stranger" are read by `tagsRead` into the alias of the sail they pick, worked out from our book when the order is given
(`pickBy`, `src/orders/superlatives.ts`): the sails in sight, of that kind if one is named. "The chase" is the sail
the master is chasing or intercepting (`make for`, `intercept`), "the stranger" the one sail not known by name in
sight. If none can be picked, the words are left as they are, and the parser asks as before.

**Jev.** No new verb: the tag and the superlatives are names of a vessel, read before Jev as the alias. The fixture
gains lines with letters and superlatives in every tier; the next Jev-only re-record records them.

## Steps

1. The letter in the book, and in the three frames and pages. Tests: `test/orders/tags.test.ts`, the frames' tests,
   the pages' words tests.
2. The letter in orders (`src/command/tags.ts`), fixture lines. Tests: `test/command/tags.test.ts`, a REPL test.
3. The officers' period words in `nameOf`. Tests: `test/orders/strangers.test.ts`.
4. The superlatives, "the chase" and "the stranger" in orders.
5. Help (`help sails`, a new `help tags` or in `help first-command`) and `docs/player/first-command.md`.
