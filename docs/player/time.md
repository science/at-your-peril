[Player guide](README.md) › Time and pausing

# Time and pausing

In the game: `help time`.

Sailing is slow. A beat to a mark a mile and a half upwind can take most of an hour. The game
lets you move through that time quickly, and stops when something needs you.

## The clock

- `pause` stops the clock. `resume` (or `go`) restarts it. Any order also restarts it: an order
  on deck (the colours, quarters, the boats, the guns) as much as a course or the sail.
- The prompt says whether the clock is running: `captain>` while it runs, `captain (stopped)>`
  while it is stopped.
- `x1` to `x100` set the rate: how many game seconds pass per real second. Any whole number
  will do (`x3`, `x7`, `x20`, `x45`). The game starts paused, at x1.

## Jumping ahead

- `next` runs time on as fast as the computer allows until the order in hand is done: a course
  of set length run, a tack or wear finished, a mark rounded, a trial's objective met. It also
  stops for anything that needs you.
  - If the order in hand has no definite end (a course with no distance, `full and by`, no
    orders at all), `next` asks first, once in a day, because she could run on for hours (in a raid, [not always](#a-long-passage)). Answer
    `yes` to run on (four hours at most), or anything else to drop it. He does not ask it again that day: after that `next` runs on until
    something happens, and never more than four hours.
  - On a night with one task to do ashore, and your word for it wanted, `next` has the first lieutenant ask for it,
    each time, until you say yes or no. After a no, he does not ask again unless things have changed.
  - In the pilot's channel, `next` typed at the moment that an officer has asked you something has him ask it once more, for the tide does not wait. `next` again runs on. Under way
    there, or shut in for the night, it runs on without asking.
- `next 30` runs on for 30 game minutes at most, stopping early in the same way.
- `wait 10` runs on 10 game minutes (10 if no number is given). It does not stop when the order
  is done, so it is the way to watch her hold a course. Anything that needs you still stops it.
- `give me ten minutes of peace, and wake me if anything happens` is `wait 10`, and `wake me if anything happens` alone is `next`. The officer of the watch says that you will be
  called if there is need. Say `I'll be below` before it and you go down to your cabin first.
- `call me at eight` (or `wait until 20:00`) runs on to that hour, as a captain leaves word with
  the officer of the watch and goes below. The first lieutenant's reminders and the wind's
  reports do not stop it. Trouble, an officer's question and anything in your night orders still
  do. At the hour the officer of the watch says so. The hour may be said in words ("half past
  seven", "eight in the morning", "midnight") or figures ("20:00", "2000"); an hour with no part
  of the day is the next one to come round.
- `wait until the tide turns` runs on to the thing named: the tide, the light, the dark, the boats and others. See
  [Waiting for a thing](landing.md#waiting-for-a-thing).

While time is jumping, the officers give a short progress report every 15 game minutes. It
begins with the time ("08:15"); the bell is named only at the half hour, when it is struck
("08:30, one bell in the forenoon watch").

## Auto-pause: what stops the clock

`autopause` with one of three settings:

- `autopause normal` (the default). In real time (x1 to x5) the clock stops only where you must
  decide now:
  - trouble: a collision coming or a hard blow, aground, a spar carried away, taken aback, a fire;
  - the enemy opening fire on us ("The Vigilante has opened fire on us, sir!"), or a battery;
  - a mast lost;
  - a ship striking, or a new sail sighted;
  - you struck down, or the master giving you back the ship;
  - an officer's question that cannot wait: a danger, firing under false colours, a mark about
    to be passed the wrong side;
  - an order with an aim reached (a mark rounded by order, a distance run, a ship made for, a
    vessel made fast alongside, the grapnels given up), a boat's signal read by the signal
    midshipman, or executed while you con her;
  - the end of a trial, a day or a level.

  Everything else is printed and the clock runs on: the merchants closing, signals, the
  officers' reports and offers, remarks, the wind. An officer's question that does not stop the
  clock stays open, with ⚑ in the prompt (`captain ⚑>`), until you answer it or it passes.

  Run on fast (`next`, `wait`, or a rate above x5), a report would be gone before you could read
  it, so the clock stops for anything that is not a routine success, an officer's question
  among them. Routine reports, such as a sail plan set or a tack done, are printed and it runs on.
- `autopause aggressive`: it stops for every report worth a line, in real time too: sail set, a
  tack done, a mark rounded, a signal, an offer, the merchants closing.
- `autopause off`: nothing stops the clock but you. Officers' questions are still printed, and
  you can answer them while she sails on.
- `autopause` alone says which is set.

Under aggressive, the faster the clock, the more a report must matter to stop it: above x5,
and during `next` and `wait`, the least of them are printed and the clock runs on. Dangers
always stop it (unless auto-pause is off).

Start the game with a setting: `npm start -- --autopause aggressive`, or `--no-autopause`.

## A long passage

When the master is taking her to a place ("make for the cove") and it is twenty-five minutes or more away, nothing is asked and no danger is
seen, the first lieutenant says so once for that place:

    First lieutenant: The master has her, sir, and makes it forty minutes yet to the cove, if the tide lets us. We might run on: I'll call you for
    anything that turns up. (next)

He does not promise a quiet passage. Say `next`, and time runs on to the end of it or to the first thing that wants you: a question, a
danger, a strange sail, the wind rising. A shift of wind, the wind falling, the land made out, a course steadied on and sail set are told,
and do not stop it. He does not say it in a trial, in the pilot's channel, or on a night when another vessel is what you are watching.

In a raid `next` runs on in the same way without asking first, while you steer in by a course of your own, while the cutter is
hoisted out, and while the party is away. Steering in, it stops when you are near enough to the cove to send the boats.

## Waiting for a boat

With the friends' light seen and a step of the night's work yours to order, `next` first has the first lieutenant say what it is; `next` again runs on.

With a boat away landing people or fetching them, there may be an hour or two with nothing to order. Say `next`. Time
runs on until something happens, four hours at most, and then stops for you: the boat is sighted again or comes
alongside, a light shows, the weather changes, an officer has a question. Say `next` again to go on waiting. The officers
keep the lookout, so there is no need to run the clock fast and watch it. The first time in a career that a boat goes
away on such an errand, the first lieutenant tells you so.

## The call for orders

When the clock stops for you, the game asks for orders, marked with a flag:

    ⚑ Officer of the watch: Your orders, sir? (resume or next to stay the course; belay; or a new order)

- `answer the light` is put first when a light ashore has been counted and waits for its answer.
- `resume` carries on at the rate set ("to lie as we are", at anchor or aground); `next` jumps ahead. ("next" is offered only when the
  order in hand has a definite end, or a boat of yours is away landing people or fetching them, or in a raid.)
- `belay` stops what is in hand; with several things in hand he asks which
  ([Orders](orders.md)).
- Any new order replaces it.

When the clock has stopped for an officer's question instead, `resume` (or `go`) does not answer
it: he asks it again. Answer yes or no, or give an order of your own ([Officers](officers.md)). A
question that can wait never stops the clock under normal auto-pause: it stays open with ⚑ in the
prompt, and `resume` after any other stop runs the clock on.

When it has stopped for a question asked back about your own order ("Belay which, sir?"), the
next line answers it or drops it. Dropped, the clock goes on, unless that line is `pause` or
asks a question of its own (a "Beg pardon" over words not understood): then it waits for the
line after.

If an officer has asked a question, the flag shows his question instead. See
[Officers and their questions](officers.md).

## While an order is being read

If an order goes to Jev or Claude to be understood (see
[How your orders are understood](understanding.md)), game time stands still until it is read,
usually a second or two. Lines typed meanwhile are taken in the order typed.

Next: [Officers and their questions](officers.md).
