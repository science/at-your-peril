# The private signal, and gaining time

**Status:** directed by the user (2026-12-10); built the same day (see "As built" at the end). Part of the first command
(`the-first-command.md`, "False colours"; proposed in `the-merchant-masters.md`, "The escort's
recognition signal").

## The user's direction (2026-12-10)

> Private signal: I think for this session, which is very Aubrey-informed, it should be possible on
> receipt of a private signal, to run up slowly and confused wrong signals, foul the lines and
> otherwise buy a couple of minutes, with the right commands. These will be highly varied in how a
> player asks, so probably need jev to figure it out, but put it in the queue as a command and ready
> for the re-record, and build out the technology for the false private signal along with shenanigans
> with fouling the signal line, and putting up and down confusing flags.

## The period

- **The private signal** was the secret recognition signal of the day: a hoist of flags (by night,
  lights or guns) that a ship of one's own navy answered with the counter-signal from the same secret
  book. A stranger who did not answer, or answered wrongly, was taken for an enemy. Research
  (SOURCED, `the-merchant-masters.md`): a French escort tested a stranger with a pendant and a gun and
  fired when it was not answered; a British disguise failed to a private signal.
- **Gaining time.** A disguised ship had no answer. What she could do was look like a friend making a
  poor job of answering: flags run up slowly and wrong, a halyard fouled so the hoist hung half-way,
  flags up and down again as though a midshipman had muddled them. Each bought a little time while the
  other ship's officers tried to read it, and each made them more suspicious.

## The model

### PS1. The challenge

- **Who challenges.** The gun-brig, as the convoy's commodore, while she takes the sloop for a friend.
- **When.** The sloop shows French colours or none; the brig can read her flags (within two miles,
  through fog, by the captain's view's rule of sight); and the sloop is closing the convoy: within a
  mile (`CHALLENGE_RANGE`, ESTIMATE) of the brig or of a merchant in her care. Once in a level.
- **The hoist.** The brig hoists the private signal. Our lookout reports a signal made to us, and the
  signal midshipman says what it is: "That's the private signal, sir, I'd lay money on it: a
  challenge. We've no answer to give her." The game stops for it (significance 2).
- **The answer due.** If no answer is seen within three minutes of the hoist flying (`ANSWER_DUE`,
  ESTIMATE), she has her answer.

### PS2. Unanswered

- The brig knows the sloop for an enemy: she clears for action and her captain fights, as on any other
  discovery ("Vigilante has hoisted her colours and is clearing for action, sir. She has had no answer
  to her private signal."). As commodore she then signals her convoy to close on her.
- Every merchant master who can see the brig's flags loses half his belief that we are French.
- "Answer it" while the challenge flies: "We've no answer to the private signal, sir: we haven't their
  book. I could run up something wrong, and slowly, or foul the halyards, to gain a little time."

### PS3. The ruses

The order: "gain time", "stall her", and the three ruses, said in any way the player likes:
- **Wrong flags, slowly** ("run up the wrong signal, and take your time about it"): buys 90 s.
- **Fouling the halyard** ("foul the signal halyards", "let the hoist jam half-way"): buys 120 s.
- **Up and down** ("hoist and lower some flags, make a muddle of it"): buys 60 s.
- With no ruse named, the signal midshipman uses the next one not yet tried.

Rules (ESTIMATES, to tune in play):
- A ruse already used buys half its time again, and a quarter the third time.
- Each ruse after the first may be seen through: by the brig captain's own dice, a chance of one in five
  for the second ruse, two in five for the third, and so on. Seen through, the brig has her answer half
  a minute later.
- No more than five minutes can be bought in all.
- A ruse is only worth anything while the challenge stands: otherwise "There's no signal to answer,
  sir," or "She has us already, sir."
- Our flags are seen: each ruse puts a hoist at our main (`HoistKind` "muddle"), jammed half-way for a
  fouled halyard, shown in the god view and on the deck; they come down when the challenge ends.
- The signal midshipman answers each in his own voice ("The halyard's fouled at the block, sir: the
  hoist hangs half up and half down. That should puzzle her for a minute or two.").

### PS4. The order through the parser

- The intent is the signal intent with a third thing to do: `{ kind: "signal", what: "stall", ruse? }`,
  `ruse` one of "wrong", "foul", "muddle".
- The lexicon reads the plain phrasings now. The varied ones are Jev's and the model's: a verb and a
  kind in the re-record queue (`docs/review/rerecord-queue.md`), with fixture lines held for them.

### PS5. What shows

- The god view labels the brig with the challenge and the time left before she has her answer, and
  draws our muddled hoists.
- `help signals` and the player guide's first-command page tell the player what a private signal is
  and that time can be gained, without listing every phrasing.

## Work breakdown

1. PS1 and PS2: the challenge, the answer due, unanswered, the merchants' belief; the reports.
2. PS3: the ruses, their time, seen through, the cap; our hoists; the midshipman's lines.
3. PS4: the intent, the lexicon, the fixture groups, the re-record entry.
4. PS5: the god view, help and the guide; the demo script checked at par.

## As built (2026-12-10)

Built as planned, with these differences:
- The answer to "answer it" during a challenge is the signal midshipman's, not the first lieutenant's.
- Our muddled hoists are seen by the brig's own dice (`makeHoist` with `dice`), but what the brig reads
  in them is not modelled: only the time bought and the chance of being seen through.
- The demo script does not meet the challenge at seed 1 (the handoff log's entry); the REPL test
  `test/cli/first-command.test.ts` places the brig within a mile to play it.
