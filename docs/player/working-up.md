[Player guide](README.md) › Working up

# Working up

In the game: `help working-up` (or `help board`).

"Working up" was the period's name for training a newly commissioned ship's company before she
joined the fleet. In the game it is every sea trial laid out on one sea off Plymouth, each at
its own station. You sail from one to the next and take them in the order you choose.

    npm start working-up

The game opens with the Port Admiral's orders, which list every exercise, where its start lies
from the rendezvous, what is to be done, and the time allowed. Apollo lies under topsails two
cables to leeward of the rendezvous boat.

## The exercises

The five buoy trials from [Sea trials](sea-trials.md): windward and leeward, out and back, the
triangle, the narrows, and bring to by the mark boat. The trial with a tidal stream is not on
the board, because a stream would run over the whole sea at once. Laying a ship alongside a
hulk and following the ship's own cutter will join the board later.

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
  when none is in hand.
- `course`: the legs of the exercise in hand, the splits, par and the result.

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
station's start, in the day's wind. `board` shows the best result of the day for each exercise,
and the best ever for one accomplished on an earlier day.

## Saved progress

Your progress is saved in `saves/captain.json` as soon as each exercise is accomplished, given
up or run out of time, so quitting never loses one. It keeps, for each exercise, whether it has
been accomplished, its best grade and time and the day and wind they were sailed in, and how
often it has been tried.

- An exercise accomplished on an earlier day has a tick on the `board`, with its best, and the
  Port Admiral's orders mark it "Performed to my satisfaction". It is not asked for again, but
  you may sail it again to better its grade. The better result is kept; a worse one never
  replaces it.
- Each game is the next day, with a new wind drawn for that day. A game in which nothing was
  saved does not count as a day.
- `npm start working-up -- --save harry` keeps a separate save, `saves/harry.json`, for another
  captain or a trial run. `--no-save` keeps nothing and starts from day one.
- A recording keeps the progress its day began with, so `--replay` sails the same day again. A
  replay never writes the save.
- The `saves/` folder is not committed to the repository.

## For testing

`npm start working-up -- --station narrows` starts her at that exercise's start, three cables
short of the line, instead of at the rendezvous. A recording made this way replays from the
same place.

Next: [Reading the status line](status.md).
