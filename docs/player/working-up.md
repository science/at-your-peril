[Player guide](README.md) › Working up

# Working up

In the game: `help working-up` (or `help board`).

"Working up" was the period's name for training a newly commissioned ship's company before she
joined the fleet. In the game it comes in parts, each laid out on one sea off Plymouth with its
exercises at their own stations. You sail from one to the next and take them in the order you
choose.

- **The first part: the exercises under sail.** The five buoy trials.
- **The second part: boarding, and working with her boats.** Two exercises: boarding the hoy
  (see [Boarding the hoy](boarding.md)) and following the cutter (see
  [Follow the cutter](boat-ahead.md)).
- **The third part: exercising the great guns.** Two exercises: the great guns at a mark (see
  [Firing at a mark](gunnery.md#firing-at-a-mark)) and the sham fight against HMS *Circe* (see
  [The sham fight](gunnery.md#the-sham-fight)).

Each day's board holds the first part with an exercise still wanting. Each part begins the day
after the last exercise of the one before it is performed.

    npm start working-up

The game opens with the Port Admiral's orders, which list every exercise, where its start lies
from the rendezvous, what is to be done, and the time allowed. Apollo lies under topsails two
cables to leeward of the rendezvous boat.

## The exercises

The first part holds the five buoy trials from [Sea trials](sea-trials.md): windward and
leeward, out and back, the triangle, the narrows, and bring to by the mark boat. The trial with a
tidal stream is not on the board, because a stream would run over the whole sea at once.

The second part holds two exercises. Boarding the hoy: her buoy lies a mile and a half down the
wind from the rendezvous, with open sea to leeward for the chase. Each day she stands away at
her own angle to the wind, from 80 to 150 degrees off it on either tack, and keeps that angle as
the wind shifts. Following the cutter: its mark boat lies two and a half miles across the wind
from the rendezvous and a little to windward, so that the cutter's reaches keep clear of the
hoy's buoys. It has no start line: it begins when you hoist out the cutter within three cables
of its mark boat, or after `begin boat`.

The third part holds two exercises. The great guns at a mark: Broke's cask lies moored two miles
across the wind from the rendezvous and a little to windward. It has no start line: `begin great
guns`, and the special issue of powder and shot is made; the clock starts with the first gun.
The sham fight: its start line lies a mile and a half across the wind the other way and a little
to leeward, and the *Circe* lies hove to two miles beyond it all day, to windward or to leeward of
it by the day. Crossing the line (or `begin sham fight`) issues the blank for both ships, and she
fills and comes on. If the fight is begun again, she is back at her berth, fresh. When it ends,
however it ends, her captain beats the retreat and heaves to; `beat the retreat` lifts every
ruling aboard both ships.

Every exercise of every part is required before the Port Admiral reports her ready for sea.

Each exercise is laid from the day's wind, so a weather mark is always to windward and every
exercise sails the same whatever the wind. The stations lie across and down the wind from the
rendezvous, so the passage out to each is a reach or a run, two to four miles apart, and never in
each other's way. Bring to, which begins with a beat of its own, lies a little to windward. The
first day's wind is north-east, force 4, as in the single trials.

## Commands

- `board`: every exercise, with its bearing and distance from the ship, the time allowed, and
  how it has gone today. A tick marks one accomplished today, with its best grade and time.
- `begin <exercise>`: lay out an exercise, for example `begin the narrows` or
  `begin windward and leeward`. Its clock starts when she crosses its start line, as for every
  exercise.
- `abandon`: give up the exercise in hand. It is recorded as not accomplished, and you may take
  another.
- `orders`: the Port Admiral's orders: those for the exercise in hand, or for the whole board
  when none is in hand. Then how they stand: each exercise on the board, and each part of the one
  in hand, as you have been told it (see [the chart table](chart.md)).
- `course`: the legs of the exercise in hand, the splits and the result.
- `letters`: the letters of the latest day; `letters all` for every one received.
- `that will do for today` (or `end the day`): end the day where she is. See below. `head to port`, or `let's go home`, does the same, and the
  first lieutenant asks once before it is done.

## How an exercise begins

Every exercise, bring to included, has a start line between two buoys, drawn green in the god
view, and the Port Admiral's orders say where each start lies from the rendezvous. You need not
say `begin`. Crossing an exercise's start line toward its course, with no exercise in hand,
begins it and starts the clock. Nothing starts at the rendezvous; it is only where the day begins
and ends. Saying `begin` first lets the master sail it
for you: `begin the narrows`, then `sail the course`, and he takes her to the start line, over
it and round.

Only one exercise can be in hand at a time. To leave one unfinished, `abandon` it first.

## Naming marks

Every station has its own No. 1 and its own mark boat. The marks of the exercise in hand keep
their plain names, so "round No. 1" means its No. 1. Another station's marks answer to its
name: "narrows No. 1", "triangle mark boat". Before any exercise is in hand, a plain name means
the nearest mark of that name in sight. The officers name another station's buoy the same way
("No. 1 at the narrows station").

Touching another station's buoy or boat while on passage costs no time, because no exercise is
being sailed there, but it is noted.

## Results

Each exercise is judged as in [Sea trials](sea-trials.md#the-result-and-the-grade):
accomplished if finished inside the time allowed with every mark rounded, and graded highly
creditable, creditable or satisfactory against par. Par is the master's own time from that
station's start, in the day's wind; it is never shown as a time. `board` shows the best result of the day for each exercise,
and the best ever for one accomplished on an earlier day.

## Ending the day and the letters

The day ends in one of two ways:

- **Make for the rendezvous.** "Make for the rendezvous", "stand in for the anchorage" or "return
  to the rendezvous": the master sails her back, and the day ends when she arrives within a
  cable of the rendezvous boat. Its place is in the Port Admiral's orders, so you can name it
  from anywhere, even out of sight. Passing close by it without that order ends nothing.
- **"That will do for today."** The first lieutenant acknowledges, and the day ends at once,
  where she is. An exercise in hand goes down as not accomplished, and he says so.

At the close of the day the Port Admiral writes. His letter covers each exercise attempted,
with its grade or why it was not accomplished, buoys touched on passage, any spar carried away,
and every exercise still wanting. On a day when nothing was attempted there is no letter, and
the day does not count: the next one is the same day again, in the same wind.

When every exercise of the first part has been performed to his satisfaction, he says so and
orders her to sea again the next day for the second part: "The exercises under sail having been
performed to my satisfaction, you will put to sea again tomorrow and exercise your people at
boarding the hoy and following the cutter". The next day's orders are for the second part, and
when it too is done, for the third.

When every exercise of every part has been performed, he reports her ready for sea, and a second
letter comes from the Secretary of the Admiralty, directing her to join the Channel Fleet off
Ushant. Working up is then complete. The fleet itself is not built yet. A save completed before
the second or third part existed still sails it; the Admiralty does not write twice.

The first lieutenant helps along the way:

- After each exercise, if others remain, he names the nearest still wanting: "The narrows
  station lies a mile and a half SW of us, sir, if we mean to try it next."
- When today's work completes the Port Admiral's list, he says so and proposes standing in for
  the rendezvous. "Yes" gives the order.

After the letters the game asks: "Shall we stand out again tomorrow, sir, or shall I see her
secured?"

- `tomorrow` (or `yes`, `another day`): the next day begins in the same game, with a new wind and
  the board laid again, and the ship back by the rendezvous.
- `save and quit` (or `no`, `secure`): the level ends and the level menu comes back. Progress is already
  saved.
- Until you choose, `board`, `letters`, `orders`, `status` and `help` still answer, but orders
  and time are refused ("The day is done, sir").

The god view's Orders panel shows the day's letters once the day has ended.

## Saved progress

Your progress is saved in `saves/captain.json` as soon as each exercise is accomplished, given
up or run out of time, and again with the letters at the close of the day, so quitting never
loses one. It keeps, for each exercise, whether it has
been accomplished, its best grade and time and the day and wind they were sailed in, and how
often it has been tried.

- An exercise accomplished on an earlier day has a tick on the `board`, with its best, and the
  Port Admiral's orders mark it "Performed to my satisfaction". It is not asked for again, but
  you may sail it again to better its grade. The better result is kept; a worse one never
  replaces it.
- Each game starts on the next day, with a new wind drawn for that day, and `tomorrow` at the
  close of a day sails on to the next in the same game. A day in which nothing was saved does
  not count as a day.
- `npm start working-up -- --save harry` keeps a separate save, `saves/harry.json`, for another
  captain or a trial run. `--no-save` keeps nothing and starts from day one.
- The level menu (`npm run game`) reads the same save: working up is marked `[x]` there once the
  Admiralty has written, and each trial accomplished on the board is marked too
  ([Levels](getting-started.md#levels)). Trials played on their own are kept apart, in
  `saves/captain.levels.json`, and never change the board.
- A recording keeps the progress its game began with, so `--replay` sails the same days again,
  the close of each day and `tomorrow` included. A replay never writes the save.
- The `saves/` folder is not committed to the repository.

## For testing

`npm start working-up -- --station narrows` starts her at that exercise's start, three cables
short of the line, instead of at the rendezvous. A recording made this way replays from the
same place. `--station hoy` and `--station boat` lay the second part's board, and `--station
great-guns` and `--station sham-fight` the third's, whatever the save says. `--station boat` starts her hove to by that exercise's mark boat.

Next: [Reading the status line](status.md).
