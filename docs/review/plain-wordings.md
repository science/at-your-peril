# Plain wordings, read with no key (2027-01-01)

A player on the public site has no key, so Jev cannot help him. What the lexicon does not read is answered "I don't understand, sir". This is what it left, what it was taught, and what it still leaves.

## The counts

Each line was given to the lexicon alone, before and after, with a slip of the pen mended as the game mends it.

- **Lines typed in play** (57 games, 2,021 orders and questions): 95 unread before, **73 after** (61 different ones). The count of 218 in `docs/design/sharing-the-game.md` is from before the habits of 30 December were taught, and was made at the start of each level, when few ships have a name.
- **Lines written for Jev and the model** in the fixture, which are other people's ways of saying the orders (945): 84 read before, **446 after**. This is the better guide to a stranger. None is read wrongly.
- **Every line in quotation marks** in the documents, the tests and the code (35,303, most of them no orders): the 205 whose reading changed were read by eye, with the changes among some 2,900 made-up ones. About fifteen were wrong or doubtful and were taken out again ("get the colours brought in", "this tack", "no colours").

## What was taught

In `src/command/phrases.ts`, tried last of all, when everything else has failed:

- **The verb at the end:** "get the royals furled", "I want the larboard guns loaded", "the anchor is to be let go".
- **The order to the man whose work it is:** "have the sailmaker mend the sails".
- **A question inside an order:** "tell me how fast we're going", "I want to know if the guns are loaded".
- **What is said before or after:** "see if you can", "be so good as to", "the men are spent, ...", "... so she'll float higher".
- **Another vessel told what to do:** "the prizes are to follow in our wake", "order the brig to hove to".
- **A course and the sail for it:** "make towards the brig under topsails".
- **Other verbs for the same order,** some two hundred rows: "put her on 330", "give me more sail", "are we hit?".

Two old misreadings were found and mended: "run two miles north and heave to" was two miles on the old course, and then north; and "slip the cable and put a buoy on it" was the slipping, and then a buoy kept for the next anchor (`src/command/slip-words.ts`, 2027-01-02).

## The answer when he is not understood

It was "(help lists the orders)", whatever he had said. Where the line is plainly about one thing, it now names the page of help with the words for it: "I don't understand, sir. (help boats has the words for it; help lists everything.)"

## What is left, and why

Of the 61 typed in play:

- **About twenty are no orders:** commands of the game mistyped, a word broken off, "yes" with nothing asked. Or the game itself reads them before the lexicon is asked ("belay" and a thing, "unpause").
- **About twelve name a ship that was not there** when the line was tried. In the game she was, and most are read.
- **The rest are single sentences,** and several could mean two things: "set sails", "make fast", "set course 1154", "forward guns", "cut loose the cutter". They are left on purpose.

Of the fixture's lines (499):

- **Orders that cannot be taken back** are read only when plainly said: lightening the ship, hauling down the colours. "Get the colours brought in" is left, for it would be a surrender.
- **A "not", an "or" or an "if"** in the line, unless the whole of it is known. "Don't tack" must never tack her.
- **Pictures and hints:** "not a glimmer to show from this ship tonight", "drag your feet with the flags". Each is one sentence, and a row for it would serve nobody else. These are what Jev is for.
