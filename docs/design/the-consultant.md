# The consultant

A session whose only work is to get the user's decisions and turn them into work for the other
sessions. It interviews the user a few questions at a time, writes each answer down as a ticket in
[`tickets.md`](tickets.md), and hands the tickets to the building sessions while the user plays.
It writes no game code.

The method was first used on 2026-12-11, when the questions files under `docs/review/` had piled up
faster than the user could read them. In one sitting the interview settled about fifty questions from
several files, some of which had waited for days as documents. The user asked for it to be kept as a practice:
"this method is working to get answers from me".

## When to suggest one

Any session that sees one of these signs says so to the user, in one line, and names this page:

- Three or more questions files under `docs/review/` hold unanswered questions, or about twenty
  questions are unanswered in all.
- Work is waiting on the user's word in more than one session ("Waiting on the user" in
  CLAUDE.md, or a plan with open questions at its end).
- `tickets.md` has a long queue and the user is about to play (UAT), so the queue should go out.
- The user says they are falling behind on the documents.

A suggestion only: the user decides whether to start one. A session does not start a consultant of
its own accord, and a building session does not turn itself into one in the middle of its work.

## Starting one

1. `coord start tickets --task "Consultant: interview the user, keep tickets.md, hand out tickets between UATs"`
   (or `coord join` in a worktree already named for it). The worktree is only for landing
   `tickets.md`, this page and the questions files; it changes no code.
2. Read `tickets.md`, `docs/design/roadmap.md`, the "State and next" part of CLAUDE.md, `coord
   status`, and every questions file under `docs/review/`.
3. Find the sessions that are running and what each owns: `coord status` for the worktrees, the
   ListAgents tool for their message names, and `tmux list-panes -a -F '#{pane_id} #{pane_current_path}'`
   to tie a pane to a worktree. Write the map down in the scratchpad (session, message name, pane,
   what code it owns, what it is doing).

## The interview

**Order the questions by what unblocks play.** First the questions that stop the level the user is
testing from being playable; then those a session is waiting on now; then those for work that is
queued; last the ones for views or features the user has said they are not ready to test (on
2026-12-11, the captain's view). Say at the start of each group what it is for.

**Ask with the AskUserQuestion tool, one to four questions a call.** Each question must stand on its
own: the user may see only the question box, not what was said before it. So each one says what the
game does now, what the choice changes, and in which level or order the user would meet it.

**Put the recommended answer first** and mark it "(Recommended)". Most questions files already hold a
default the building session chose; offer it as that option. Give two to four options in all, each
with a description of what would be built. The user can always type their own answer in "Other", and
often does: those free answers are the most valuable part of the interview (the master's close work
on the quarter, the jolly boat as a slower cutter, what makes a hulk, the rudder's dampener). Keep
them in the user's own words in the ticket.

**Write in the game's terms, not the code's.** "The master closes on her quarter" rather than
"`followQuarry` aims at the aspect". The user is the designer of the game and knows the period well;
the file and function names go in the ticket, not the question.

**A question about many defaults asks which to change.** When a file lists several small defaults,
one multi-select question can cover them, but say plainly whether a tick means "keep" or "change".
On 2026-12-11 the user ticked all eight when the question asked which to change, and a follow-up
question found that only one was meant. When an answer could be read two ways, ask again; do not
guess.

**A claim to check goes to research, not to the user.** When the user's answer rests on something
that can be looked up ("I think only third rates had ports for bow guns; you can research my
assertion"), record the answer as given, give the research to the session that will build it, and
bring the finding back to the user when it comes.

**Paid work is asked separately and at the time.** A ticket may say that a paid run (the Jev and
Claude re-record, the opposing captain's live corpus and matches) is wanted, but the spend itself is
approved by the user when it is about to run, not in the interview.

**Stop when the user says so,** and ask at a natural break whether to go on to the next group.

## Writing the answers down

After every few answers, before asking more:

1. **Each answer goes into `tickets.md`** in one of three places:
   - **Underway**, under the session it was handed to, when the user wants it built now.
   - **Queued**, as a numbered ticket (T4, T5, ...), when it should wait for the next UAT. A ticket
     says what the user decided, in their words where they matter; what to build; where in the code
     it lives (the files and functions, found by reading the code, not guessed); which session
     should take it; and which questions file and question it settles.
   - **Settled with no work**, when the user keeps what is built.
2. **Mark the question answered in its questions file**, or note in the ticket that the file can be
   deleted once every question in it is answered.
3. **A decision of design goes into `decisions.md`** as well, when it changes how the game works
   rather than how one order behaves.
4. **Land `tickets.md` with `coord land`** after each batch, so nothing waits in the consultant's
   context. A summary of a few words ("T12 to T14 queued, not handed out") tells the other sessions
   that nothing has changed for them.

## Handing the tickets out

The rhythm is the user's: **work goes out only between UATs.** The sessions finish what is underway
and stop; the user plays it; while the user plays, the consultant hands out the queued tickets; when
the user comes back, the answers they give go into the queue for the next round. So the user is
never testing a build that is still changing under them.

1. **Give each ticket to the session that owns its code,** so two sessions do not edit the same
   thing. When a ticket touches another session's code, say so in the message and name the session
   to agree it with.
2. **Send it with SendMessage** to the session's name. A session that is idle starts on it at once.
   The message holds the ticket in full, the files to read, the order to do the tickets in, and the
   same closing instruction each time: land each item green, send the consultant a note when the list
   is done, and stop there for the UAT.
3. **Do not disturb a pane the user is working in.** Check with the user, or look at the pane
   (`tmux capture-pane -p -t <pane>`), before sending to it.
4. **A new session**, when the work belongs to no running one: write its assignment to a file, then
   `tmux new-session -d -s <name> -c <repo>` and `tmux send-keys -t <name> "claude
   --dangerously-skip-permissions '<prompt>'" Enter`, launched the same way as the other sessions so
   that messages between them are not held. The prompt tells it to `coord start` its own worktree and
   read the assignment.
5. **Move the ticket to "Underway"** under the session's name, and land `tickets.md`.
6. **Sessions send their questions to the consultant,** not to a new questions file, while one is
   running. The consultant puts each to the user at the next break, or answers it from a decision
   already taken and says which.

## Between rounds

- Pass each session's note on to the user as it comes, in plain words: what was built, how to try it
  (the level and command), and what is still to come.
- When every session has stopped, tell the user what is ready to test, in the god view or wherever
  they are playing.
- When a ticket lands, its summary goes to the handoff log (the session that built it writes that)
  and the consultant deletes it from `tickets.md`.
- Keep the user informed of anything found along the way that needs them: a session's question, a
  research finding, a paid run that is now ready.
