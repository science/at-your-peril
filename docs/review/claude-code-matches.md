# Claude Code plays the sham fight (the-opposing-captain.md, P9)

Claude Code played the sham fight against the coded opposing captain, offline, a move at a time
with the play harness (`npx tsx src/cli/play.ts`), on 2026-12-07. One game was played by the
session building D9 and ten by three agents. Each agent was given only the player's guide, the
game's orders and the harness; none could see the *Circe*'s mind. The game files and the agents'
full reports are under `games/` (gitignored): `p9-good-s2` to `s8`, `p9-rash-s1` to `s3`, and
`p9-report-*.md`.

The games were played before the fixes listed at the end, so replaying their logs now gives a
different game.

## What was played

- **Seed 1, by the session.** First the master's "keep station on her beam" order, which left
  the *Circe* astern for twenty minutes. A sail order also cancelled the station. Then my own
  helm: the Apollo won the exchange, 8 men out to 47, but the time ran out before she was beaten.
  A time-out leaves the exercise's result empty (`ex.result` stays null) and does not fail it.
- **Seeds 2 to 4, careful play** (take the helm, put her on the beam, match her speed, open at 5
  to 7 cables, close to 2 or 3). Won all three:
  - seed 2 in 35 min 11 s (33 men to 73);
  - seed 3 in 37 min 11 s;
  - seed 4 in 15 min 51 s. That was a fluke of the beaten rule: one broadside cut a sheet and a
    set of braces and shot away the wheel, which counted as "unmanageable" (fixed below).
- **Seeds 5 to 8, careful play** (no station-keeping, her beam held by turning a point or two).
  Won all four, with no fouls:
  - seed 5 in 54 min 02 s (25 men to 72);
  - seed 6 in 41 min 01 s (43 men and a gun to 74);
  - seed 7 in 29 min 24 s (1 man to 72, the only game inside par);
  - seed 8 in 39 min 06 s (14 men and two guns to 74).
- **Seeds 1 to 3, rash play** (close to a cable and pound her). Won all three, with no fouls:
  - seed 1 in 56 min 33 s (5 men to 83). She ran before the wind for 45 minutes, and a time-out
    was close.
  - seed 2 in 36 min 32 s (37 men and 4 guns to 73). The only real contest: while the master kept
    station she sat on our bow, where her guns bore and ours did not.
  - seed 3 in 45 min 35 s (15 men and a gun to 79).

## What it shows

- **The coded *Circe* loses to any sensible play, careful or rash.** Ten of ten were won, eleven
  of eleven counting the session's exchange. The rash player was never punished for closing: she
  never pressed in to the range where her carronades count, held two or three cables, and at that
  range the Apollo's gunnery did about five times the harm hers did.
- **Part of that was a fault in her handling, now mended.** At close range she fought from her
  weather side while heeled 3 to 6 degrees. Her guns could not be depressed enough and her shot
  went over: in one swapped-crews fight she fired about sixty rounds without a man of ours ruled
  out. She now takes in sail for the rest of a plan once her heel holds her guns off.
- **The matches between coded captains say the same** (`docs/review/matches-coded.txt`,
  `matches-swapped.txt`, after the fixes): the *Circe* is ruled beaten in eight of eight both
  ways. With the crews swapped, the Apollo loses 49 men on average to her 75. Two reasons it does
  not turn over: "ruled beaten" is a third of each ship's own complement (264 against 215), and
  the Apollo's broadside is half as heavy again. One swapped seed also shows the *Circe* firing
  at the Apollo's rigging, a legitimate choice of hers: it wounds masts and sails but puts few
  men out.
- **For the user to decide:** whether the sham fight should be harder. The ways to make it so
  are: weight the crews' skill more; give the *Circe* the beaten rule as a share of the Apollo's
  complement; or make the eager captain press in (her best range is 1¾ cables now). The plan's
  expectation, that swapping the crews turns the result over, is not met.

## Faults found, and what became of them

Mended (2026-12-07, each with its test):

- **The beaten rule counted any cut rope as braces.** "Unmanageable" needed the wheel and two cut
  trim groups; a head sheet or the spanker's sheet counted. Now only the fore, main and mizzen
  braces count (`rulings.ts`, `beatenWhy`).
- **Our guns fired on for two to four minutes after she struck,** and the umpire went on ruling.
  Our fire now ceases when she strikes, and the report says so: "She has hauled down her colours:
  cease firing!"
- **"Fire as they bear" fired at twelve cables** and wasted a broadside. Firing at will, a gun now
  holds its fire beyond one and a half times its aimed reach: the long guns open at eight or nine
  cables, the carronades at about four. An ordered broadside still fires at any range.
- **"Falling short, with this heel" was said with 1 to 2 degrees of heel.** It counted every shot
  laid at the carriage's limit, including a target beyond reach on an even keel. Now only shots
  the heel spoiled count.
- **The *Circe* fired over the Apollo at close range** (above).
- **A question came straight back after "yes".** The master's "Shall we alter course a point to
  starboard?" was asked again on the next step, three times in three, because a yes made him
  forget he had raised it while the ship had not yet turned. A yes now gives the order a minute
  to take effect (`officers.ts`, `Raised.accepted`).
- **"Sail the course" in the sham fight turned back across the start line.** The master was told
  to cross to the side away from the mark boat, which lies on the line, so the side was
  arbitrary. He now crosses away from where she is, toward the *Circe*.
- **The play harness ran on past a question** the orders raised ("Shall I wear her instead?").
  It now stops at it and prints the call for orders, as the REPL does. A picture that fails is
  now a note, not a failed move (a retried move had logged its order twice).
- **The umpire's rulings on us did not say whose:** "The mainmast ruled wounded." Now "Our
  mainmast…", "Our fore braces…", "Our number five gun…", and "Her number five gun…" for hers.
- **"1 guns"** in the tally.

Logged for the con (`the-con.md`; the master's speed-keeping is that work's):

- "The *Circe* has the heels of us, sir, under all the sail she'll bear" was said when she was
  the slower ship: our master wanted more than her speed to close her.
- Keeping station on her beam, the master shortened sail "not to overrun" her while she was still
  four cables ahead, then lagged and left her on our bow.

Not faults, or left as they are:

- **The time allowed differs by seed** (an hour, or an hour and a half). It is the master's own
  time (par) times one and a half, rounded up to the half hour, and the orders say it. The status
  line does not show the time left; `course` shows the clock.
- **"Steady, sir" stops the game** under normal auto-pause: the order is done, so the game calls
  for orders. Harmless; a candidate for the UX rework.
- **440 rounds of powder for a 36-gun ship:** she carries 44 pieces. Carronades were not counted
  in a ship's rating.
- **"Steer SE" from close-hauled took her through the wind into irons, unwarned.** The master
  questions a tack he judges she will not stay through, not a steer order through the wind. To
  look at with the master's work (people-aboard M4).
- **"Wear and steer SE" was not understood offline.** A lexicon line for D12.

Not yet looked into:

- **Gun orders given before clearing for action are dropped.**
- **The rulings shown against us added to 34 men where the tally said 37** (rash, seed 2). Not
  yet looked into.
