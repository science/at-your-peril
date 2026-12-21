# When a level is complete: a survey of every level's ending (T149, part 4)

Status: **proposals for the user's interview.** Nothing here is built except the first command's,
which T149 built. Written 2026-12-20.

## Why

The user, on the first command (T149): "we tell the player at a certain point ... that the level is
completed with a positive result unless they want to play for additional accolades. We don't tell
them what the result is (above/below par)." T149 asked for the same question to be put to every
level: when is it over, does the player know, and where should a "complete" moment go.

## What every level shares now

- The game has four ways to close a level of itself. The first command, the anchorage and the raid
  close with "(The level is over: ... Quit to leave it.)" (`onEvent` in `src/cli/session.ts`). After
  that only reports are answered, and every order is refused with "The day is done, sir".
- A sea trial that finishes, or fails, only stops the clock. The ship sails on with nothing to do, and
  only `quit` ends the level. The player is never told the level is over.
- The landing level the same: the passengers ashore is said, and the level runs on until `quit`.
- `quit` ends any level. In the first command it ends the day as "make for port" does, when that is
  allowed.

## Each level, what ends it now, and the proposal

### The six buoy trials (out-and-back, out-and-back-tide, windward-leeward, triangle, narrows, bring-to)

- Ends now: the finish line crossed with every mark rounded (`src/exercise/course.ts`), or for
  bring-to three minutes hove to by the mark boat. The master says "Finished, sir! ..." and "Smartly
  done", "A fair time" or "Slow". The grade is kept and the menu marks the trial done.
- Not told: that the level is over. The ship sails on with nothing to do.
- Never ends: a mark missed and never gone back to; only `quit`, and nothing is recorded.
- **Proposal:** at "Finished, sir!" add the plain note "(The trial is complete. Quit to leave it, or
  sail on.)". There is no more to play for once the line is crossed, so this is an end, not an offer.

### The hoy

- Ends now: when the boarders take her. There is no failing it: a hoy that gets away leaves the
  trial running for ever.
- **Proposal:** the same note at "Finished, sir!". Separately, a question for the user: should the
  hoy far ahead after a long time count as failed, as the boat stove does for the cutter?

### Following the cutter (boat)

- Ends now: when the cutter is hoisted in again after her last signal; or failed, the boat stove.
- Ambiguous: after her "course complete" signal the trial is done in all but name, yet runs on until
  she is recalled and hoisted in.
- **Proposal:** the note at "Finished, sir!" (as now, the hoisting in is part of the trial). The first
  lieutenant already offers the recall; nothing more needed.

### The mark (great guns at Broke's cask)

- Ends now: at the fall of the last shot of the allowance, or the powder spent. The first
  lieutenant gives the tally; the grade is not said.
- Never ends: a captain who stops firing early.
- **Proposal:** the note at the tally. A question for the user: whether a captain who has fired
  enough effective shot to pass (22) should be told "the exercise may be counted done" and offered to
  cease fire, as the first command now offers. That would be the one trial with an "play on for
  more", since more hits are the "more".

### The sham fight

- Ends now: the *Circe* ruled beaten (finished), or we are (failed, with the rematch offer). After the
  time allowed the fight goes on.
- **Proposal:** the note at "The *Circe* has struck, sir". The rematch offer stays as it is.

### Pilotage (into Erquy roads)

- Ends now: moored within two cables of the berth where she lies afloat at low water; or bilged.
- **Proposal:** the note at "Finished, sir!".

### Working up (the board)

- Ends now: a day ends at the rendezvous, or by "that will do for today"; the next by "tomorrow".
  The whole is complete with the Admiralty's letter. The first lieutenant already says "That is
  every exercise the Port Admiral set us, sir" and proposes the rendezvous.
- Ambiguous: after the Admiralty's letter the game still asks "another day's exercise?".
- **Proposal:** after the Admiralty's letter, the note "(Working up is complete. You may quit, or
  stand out again to better your grades.)", and the question kept. Nothing changes before that: the
  board's day already ends cleanly.

### Sail drill, the demo and thick weather

- Ends now: never; there is nothing to judge. Only `quit`.
- **Proposal:** none. They are free sailing; the level menu could say "(free sailing: quit when you
  will)" in their description.

### The first command (built, T149)

- Ends now: everything struck or gone, the fog at six hours, the sloop taken, or made for port by the
  captain's word.
- Complete: once the day is a success (par, or one escort beaten and a prize) and no French
  man-of-war that has not struck is within half a mile. The first lieutenant offers to make for the
  rendezvous, with "(The level is complete. You may end it now, or play on for more.)"; `status` says
  so; asked again at half an hour, then hourly.
- Left as it is: fired under false colours, the verdict is decided (superseded) but the day plays on.
  A question for the user: should it end there, or play on to the letter as now?

### The landing (and the pickup)

- Ends now: the passengers ashore and the boat back ("landed unseen"); not landed or the boat out at
  daybreak. The career reads it. The level never closes of itself: no "(The level is over ...)".
- Ambiguous: the orders also say "stand off, out of sight of the land by daylight", and nothing
  judges that.
- **Proposal:** at "landed unseen" the complete offer: the first lieutenant "The passengers are
  ashore, sir. Shall we stand off for the day?", with "(The level is complete. You may end it now.)".
  Yes ends it as landed. A question for the user: whether standing off out of sight by daylight
  should be judged; if so the complete moment moves to her being out of sight of the land.

### The anchorage

- Ends now: the coaster taken or got away (at once, even mid-gale); midnight; or "leave the day to
  the officers" once the gale has passed and held down for an hour.
- Ambiguous: taking the coaster ends the level even while the gale is still blowing, though the aim
  is "ride out the day at your anchors". With a coaster present the "leave the day" offer can never
  come, as she has always ended the day first.
- **Proposal:** the coaster taken or gone no longer ends the day. The complete moment is the gale
  past and held down for an hour, with the ship at anchor and not dragging: the existing "leave the
  day" offer with the T149 note. The coaster becomes the "more" to play for.

### The raid (day and night)

- Ends now: the party back aboard or lost; the sloop afire; or sailed six miles off with no party
  out. The orders say so beforehand.
- Ambiguous: the battery carried is the objective met, but the level waits for the party to come
  off, which is part of the work.
- **Proposal:** no change to the end. At "they've carried it!" nothing is complete yet: the party
  must come off. The existing "(The level is over ...)" at their return is the right moment.

### The week

- Ends now: after six days, with the week's report; not a level with a ship to sail but a choice
  each morning.
- **Proposal:** none.

## Questions for the user's interview

1. The trials: a plain note at "Finished, sir!" that the trial is complete (an end, nothing more to
   play for). Agreed?
2. The mark: once 22 effective shot are fired (enough to pass), told the exercise may be counted done
   and offered to cease fire, more hits being the "more"?
3. The hoy: should she far ahead for long count as failed?
4. The landing: the complete offer at "landed unseen", or only once she is out of sight of the land
   by daylight (which would then be judged)?
5. The anchorage: the coaster no longer ends the day; complete when the gale has passed and she rode
   it out?
6. The first command under false colours: end the day at once, or play on to the letter as now?
7. Working up: the note after the Admiralty's letter, and the "another day" question kept?
