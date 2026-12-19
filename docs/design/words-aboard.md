# Words aboard: a landsman's word taken, and answered in the sea's (T108)

The user, 2026-12-18: "I do like the idea of training the captain on period terms, by accepting a modern one, but
responding with the correct one (rather than just refusing it)." Ticket T108 in `tickets.md`. The research, with the
period sources for each word, is `docs/references/words-aboard.md`.

## What the player sees

- He types a landsman's or a modern word where the sea has its own: "two points to the left", "speed up", "stop",
  "put up the sails", "launch the boat".
- When the meaning is plain, the order is carried out, and the officer's answer names the sea's word: "Two points to
  larboard, sir. Aye aye, sir."; "Heave to, aye aye, sir."
- The first time in a game he uses each word, the officer adds a word of it, short and plain, never a lecture or a
  refusal: "Larboard, sir: aboard ship the left hand is larboard." The next time, only the sea's word in the answer.
- Where the landsman's word has two sea meanings, the officer asks which: "Turn her round, sir? Tack or wear?" His
  answer, "tack" or "wear", is an order the game already reads. "Turn left", with no amount, is asked "How far to
  larboard, sir?", and an answer of points or degrees is taken as that much to larboard.
- Words already read keep their readings: "turn right ten degrees", "stop her", "stop firing", "port the helm",
  "two points to port" (port is the period's word too, `words-aboard.md` in the references).

## How it works

- **The table** (`src/command/landsman.ts`): each landsman's word or phrase, the sea's words put in its place, the
  officer's word of it, and for a word with two meanings the question and its options. One place for all of them; 75's
  T107 reads "yaw" in its frames, and this table hands "veer ... to fire" to them as "yaw to fire".
- **The lexicon's second look** (`src/command/interpret.ts`): a line the lexicon cannot read as typed is read again
  with the landsman's words put into the sea's. If that reads, it is the lexicon's reading, and the interpretation
  says which landsman's words were used and the sea's line it read. A line that reads as typed is never rewritten.
- **Jev and the model** read the captain's own words, as now; the session looks for the table's words in the line, so
  the officer's word of it is said whichever tier read the order.
- **The session** (`src/cli/session.ts`): the officer who answers the order puts the sea's line in front of his
  answer when his answer does not already name the sea's word, and adds the word of it once a game for each landsman's
  word (kept in the session, so a replayed command log says the same).
- **The journal**: each row records the landsman's words used; `npx tsx src/cli/journal.ts` lists them.

## Steps

- **W0.** The research note, `docs/references/words-aboard.md`.
- **W1.** The table and the lexicon's second look: sides, speed, stopping, sails, the boat; fixture groups of lexicon
  lines for each.
- **W2.** The officer answers in the sea's word, and the once-a-game word of it.
- **W3.** The questions: tack or wear; how far to larboard.
- **W4.** The journal and its report; the help topic "words" and the guide page `docs/player/words-aboard.md`.
- **W5.** Jev and model lines for the groups, queued in `docs/review/rerecord-queue.md` (no new intent: the orders
  are the ones the game has, so no Jev verb or model kind is added).
- **W6.** "Veer to fire" and "veer off and fire" as the yaw, once 4b's yaw (`{ kind: "yaw" }`, T97) is on `main`.

## Decided here

1. **"Port" is not corrected.** Falconer (1780) gives "port" for the larboard side "on some occasions", chiefly at the
   helm; the Admiralty made it the only word in 1844. The game has always read it; it stays, without remark.
2. **"Right ahead" and "right away" are the sea's own** (Smyth, RIGHT), so "right" is a landsman's word only for a
   side or a turn.
3. **"Rope" is not corrected** (Falconer: "a general name ... to all sorts of cordage"); only where the rope has a
   name by its work in an order (the hawser of a tow, the cable of an anchor) the answer names it.
4. **"Floor" is answered "the deck"**: to a sea officer the floor was the ship's bottom (Smyth), so the officer says
   so the first time.
5. **The once-a-game word is kept in the session,** not the career: each day at sea is a game.

## As built (2026-12-18)

W0 to W6 are built. W6 (2026-12-18), agreed with 75: "veer/turn/swing ... to fire" is the yaw; "as she's ready" and
"each in turn" pass on as "as each broadside is ready" for 75's standing yaw (`each: true`); "as they bear" is dropped.

- The officer's answer: where it begins "Aye aye, sir" the sea's line goes before it ("Two points to larboard, aye
  aye, sir."); where it already names the sea's word ("Heave to, aye aye, sir.") it is left as it is; any other answer
  has the sea's line said first. The word of it follows on the same line, once a game for each landsman's word.
- The officer's question carries no word of it: the word comes with the order he is then given.
- Going below and on deck ("go downstairs", "go to my bedroom", "go upstairs") are the game's own controls, not
  orders, so the session reads them itself (`LANDSMAN_PLACES`); the officer of the watch says the sea's word once.
  "Go to my cabin" is the sea's already.
- "Kitchen" and "floor" are in the research note, not the table: no order of the game names a place to cook or the
  deck, so there is nothing yet to carry out.
- The help topic is `help aboard` ("words" already finds `help speech`).
