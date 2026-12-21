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

**The officers' words.** Unchanged in kind: `nameOf` names a stranger by what is made out of her. Where two or more
alike are in sight, it now uses the period words before a bearing (`holdPeriods`, in `keepKnown`, kept as
`Known.period`): the headmost and sternmost of them along their mean course, when the watch has a figure for each,
else the weathermost and leewardmost, else the bearing as before. Only the two at the ends of a group get a word; the
rest keep their bearings. The first must lie half a cable (`CLEAR`) beyond the second to be picked.

As built, held against flicker (T157): a word is kept while the judgment does not name another sail by a quarter
cable; too close to tell, or no figure for one of them, keeps it; one lost from sight for a moment keeps hers. A change
of word either way must stand `PERIOD_SETTLE` (30 s) before the officers take it up. Without this the user's opening
(seed 69910) gave "the headmost" at 390 s and took it back at 410 s, when a third sail joined the group. Largest and
smallest are not used in the officers' speech: the classes of strangers alike are the same by definition.

**The superlatives in orders.** "the headmost", "the sternmost", "the weathermost", "the leewardmost", "the largest",
"the smallest" (each alone, with her kind, or with "of them": "the headmost chasse-marée", "the leewardmost of them")
and "the chase" are put as the name the parser reads the sail by (her letter's alias, else her name) by `pickRead`
(`src/command/kinds.ts`), from `ParseContext.picks`, worked out from our book when the order is given (`pickBy`,
`src/orders/superlatives.ts`). "The chase" is the sail of our active chase order (`make for`, `intercept`). If none
can be picked, the words are left as they are, and the parser asks as before. "The stranger" was already a name of
the nearest unnamed sail and is left so.

**A kind word (item 5).** "The chasse-marée" means any sail of that kind in sight, named or not (`ParseContext.kinds`,
`kindRead`). One fits: the line is read with her name. Several: the officer asks which, by her name if known, her
range and the eighth of the compass she lies in ("Would that be the Marie-Jeanne, fourteen cables to the north-east,
or the chasse-marée, two miles to the east, sir?"). The question keeps the line with "her" for the kind, and the
answer, by name, letter or the way given ("the one to the east"), completes it (`completeClarified`, the reply's
`complete` and `ways`).

**Jev.** No new verb: the tag and the superlatives are names of a vessel, read before Jev as the alias. The fixture
gains lines with letters and superlatives in every tier; the next Jev-only re-record records them.

## Steps

1. The letter in the book, and in the three frames and pages. Tests: `test/orders/tags.test.ts`, the frames' tests,
   the pages' words tests.
2. The letter in orders (`src/command/tags.ts`), fixture lines. Tests: `test/command/tags.test.ts`, a REPL test.
3. The officers' period words in `nameOf` (built). Tests: `test/orders/superlatives.test.ts`,
   `test/orders/strangers-steady.test.ts`.
4. The superlatives and "the chase" in orders (built), and item 5, the kind word (built). Tests:
   `test/orders/superlatives.test.ts`, `test/cli/which-of-kind.test.ts`.
5. Help (`help sails`, a new `help tags` or in `help first-command`) and `docs/player/first-command.md`.
