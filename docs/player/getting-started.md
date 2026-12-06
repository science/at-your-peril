[Player guide](README.md) › Getting started

# Getting started

In the game: `help start`.

## Installing

You need Node 22 or later. In the project folder:

    npm install
    npm start

That starts the default scenario, `demo`. The game is a text prompt, `captain>`, where you type
orders. Type `quit` (or `exit`, or Ctrl-D) to end.

## What the game is

You command HMS Apollo, a 36-gun frigate of the Royal Navy, around 1800. You do not steer her
or haul ropes yourself. You give orders, and the crew carry them out the way a real crew would.
The helmsman turns her at the rate a ship turns. The topmen take minutes to make sail. A tack
can fail in light air. The officers watch what is happening, report it, and ask you about
things they think you should decide.

The simulation is a physical model of the ship: wind on the sails, water on the hull, the
rudder, heel and leeway. It runs in steps of half a second of game time. The same seed and the
same orders always give the same result.

## How a game goes

1. **The game waits for you.** At the start the clock is stopped. It starts with your first
   order, or with `resume`.
2. **Time runs.** At rate x1 a game second is a real second. You can speed it up (any whole rate up to
   `x100`: `x5`, `x7`, `x20`) or jump ahead with `next` (until the order in hand is done) or `wait 10` (ten game
   minutes). See [Time and pausing](time.md).
3. **The game stops when it needs you.** An officer's question, a danger, an objective met or
   at risk: the clock pauses and you see a call for orders, marked with a flag:

       ⚑ Your orders, sir? (resume or next to stay the course; belay; or a new order)

   or, when an officer has asked something:

       ⚑ Shall I take in the studding sails? (yes; no; or a new order)

4. **You answer**, and time runs on.

Reports appear as they happen, stamped with ship's time: `[08:04] She's under plain sail, sir.`

## A first voyage

The demo scenario starts with Apollo hove to (stopped, with her sails set against each other)
under topsails, the wind north-east, a moderate breeze. Try this:

    status                     her heading, speed, the wind, the sail she has set
    make sail plain sail       more sail; the crew take a few minutes
    steer west                 a course with the wind on her quarter
    next                       run on until something happens
    full and by                as close to the wind as she will sail
    tack                       go about, through the wind
    status
    quit

You do not have to use these exact words. "Set plain sail", "make your course west" and "put
her about" work too. See [How your orders are understood](understanding.md).

## Scenarios

- `npm start` or `npm start demo`: the open sea, no course, no time limit.
- The sea trials: timed courses round buoys, with written orders. For example
  `npm start windward-leeward`. See [Sea trials](sea-trials.md) for all six.
- `npm start sail-drill`: under all plain sail in a moderate breeze that rises to a near gale
  within the hour, to try every way of working the sails. See [Sails](sails.md#the-sail-drill).

## Options

- `--seed N`: a different seed, so the gusts and wind shifts differ. The default is 1.
- `--autopause normal|aggressive|off` (or `--no-autopause`): what stops the clock. See
  [Time and pausing](time.md).
- `--viz [port]`: serve the god view, a browser view of everything true, at
  `http://localhost:5174`. Run `npm run viz:build` once first. See [The god view](god-view.md).
- `--offline`: understand orders with the game's own word list only, never calling Jev or
  Claude. See [How your orders are understood](understanding.md).
- `--replay file`: play back a recorded game, then carry on. See
  [Recording, replay and the journal](recording.md).
- `--no-journal`: do not write the journal of what you typed.
- `--save name` and `--no-save`: which save working up keeps its progress in (default
  `captain`), or none. See [Working up](working-up.md#saved-progress).
- `--dev`: start in dev mode. See [Dev mode](dev-mode.md).

Options go after `--`, so that npm passes them to the game instead of reading them itself:
`npm start -- --viz`, or with a scenario, `npm start -- triangle --viz`.

Next: [Steering and manoeuvring](orders.md).
