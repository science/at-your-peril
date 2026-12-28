[Player guide](README.md) › Getting started

# Getting started

In the game: `help start`.

## Installing

You need Node 22 or later. In the project folder:

    npm install
    npm run game

That shows the level menu (see [Levels](#levels) below). Type `1` for the demo. The game is a
text prompt, `captain>`, where you type orders. Type `quit` (or `exit`) to end the level and go
back to the menu, and `quit` again at the menu to end the program. Ctrl-D ends it at once.

The game also serves two pages in the browser. Open the deck, the address printed after `Play:`
(`http://localhost:5174/deck/`), to play from your own quarterdeck: see
[The captain's view](deck.md). The page and the terminal take the same orders. The god view,
printed after `God view (the truth):`, shows everything true, for testing: see
[The god view](god-view.md). The game builds a page first when its code has changed since it was
built, and says so; `npm run build` builds them all by hand.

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

If you are ever at a loss, ask your officers: `what do I do now?`, or `I'd welcome your advice on our situation`.
They tell you a next step, often with the order for it in brackets ([Officers and their questions](officers.md)).

1. **The game waits for you.** At the start the clock is stopped. It starts with your first
   order, or with `resume`.
2. **Time runs.** At rate x1 a game second is a real second. You can speed it up (any whole rate up to
   `x100`: `x5`, `x7`, `x20`) or jump ahead with `next` (until the order in hand is done) or `wait 10` (ten game
   minutes). See [Time and pausing](time.md).
3. **The game stops when it needs you.** An officer's question, a danger, an objective met or
   at risk: the clock pauses and you see a call for orders, marked with a flag:

       ⚑ Officer of the watch: Your orders, sir? (resume or next to stay the course; belay; or a new order)

   or, when an officer has just asked something, whom to answer:

       [08:31] Master: The wind's on the beam now, sir. ... Shall I take them in?
       ⚑ Answer the master: yes; no; or a new order

   A question asked earlier, or the call shown again, is put in full:
   `⚑ Master: Shall I take in the studding sails? (yes; no; or a new order)`.

4. **You answer**, and time runs on.

Reports appear as they happen, stamped with ship's time: `[08:04] Master: She's under plain sail, sir.`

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

## Levels

`npm run game` (or `npm start` with no level named) shows the level menu:

    Free sailing
       1. The demo: hove to under topsails
       2. The sail drill: a breeze rising to a near gale
    Sea trials
       3. [ ] Windward and leeward
       ...
       7. [x] The narrows: highly creditable (45 minutes 12 seconds)
       8. [ ] Bring to by the mark boat
       9. [ ] Board the hoy
      10. [ ] Follow the cutter
      11. [ ] The great guns at a mark
    Working up
      12. [ ] Working up: every exercise on one board (1 of 7 exercises performed, 2 days sailed)

    Choose a level: a number or a name (narrows), or quit.
    level>

Type a level's number, its name (`narrows`, `sail-drill`, `boat`) or its title (`the narrows`,
`follow the cutter`). When the
level ends, the menu comes back with the marks brought up to date. No level is locked behind
another.

`npm run game narrows` (or `npm start narrows`) starts a level at once, without the menu. When
you quit it, the menu comes up.

What the marks mean:

- **A sea trial** is marked `[x]` once it has been accomplished: finished inside the time
  allowed with every mark rounded (or the hoy taken, the cutter stowed again, or the last shot
  fired at the mark with enough of them on it), at any grade. The menu shows the best grade and time. A trial
  accomplished on the working-up board counts too. Playing a trial on its own never changes the
  working-up board.
- **Working up** is marked `[x]` when the Admiralty has written, that is, when every exercise of
  every part has been performed. Until then the menu shows how far it has gone.
- **Free sailing** has no objective, so it is never marked.

The record of trials played on their own is kept in `saves/captain.levels.json`, beside the
working-up save `saves/captain.json`. `--save name` chooses another pair of files, and
`--no-save` keeps none.

The levels:

- `demo`: the open sea, no course, no time limit.
- `sail-drill` (`npm run game sail-drill`): under all plain sail in a moderate breeze that
  rises to a near gale within the hour, to try every way of working the sails. See [Sails](sails.md#the-sail-drill).
- `thick-weather` (`npm run game thick-weather`): a clear day with fog banks drifting across a
  short buoy course, and a strange sail far off. See [What can be seen](sight.md). Play it from
  the quarterdeck, in the captain's view: see [The captain's view](deck.md).
- `anchorage` (`npm run game anchorage`): the brig-sloop standing into a sandy cove with her cables
  not bent; bring her to an anchor and keep her there through a gale. See [Anchoring](anchoring.md#the-anchorage).
- `raid` and `raid-night` (`npm run game raid`): the brig-sloop off the Cap d'Erquy in 1796, with
  three batteries on the cape and troops in the village; take the battery on the cape from the
  land side. See [Coastal batteries and raids](batteries.md#the-raid-level).
- The sea trials: timed courses round buoys, with written orders, such as `windward-leeward`.
  See [Sea trials](sea-trials.md) for them all.
- `working-up`: every trial as a station on one sea, sailed over several days, with the Port
  Admiral's letters. See [Working up](working-up.md).

## Options

- `--seed N`: play the game that seed gives. Without it every new game draws its own seed, so the
  wind, the gusts and the other captain's choices differ from game to game; the seed drawn is
  shown as the game opens ("Seed 81274: npm start out-and-back -- --seed 81274 plays this game
  again"), and is kept in the journal and in any recording.
- `--autopause normal|aggressive|off` (or `--no-autopause`): what stops the clock. See
  [Time and pausing](time.md).
- `--no-viz`: the terminal alone, with no pages served. Without it the deck and the god view are
  served at `http://localhost:5174` (above). `--viz port` serves them on another port, for a
  second game at once.
- `--offline`: understand orders with the game's own word list only, never calling Jev or
  Claude. See [How your orders are understood](understanding.md).
- `--model`: Claude reads the orders Jev cannot place (an Anthropic key; off by default). See
  [How your orders are understood](understanding.md).
- `--live-captain`: in the sham fight, Jev (and Claude, when Jev is unsure) command the *Circe*
  instead of the game's coded rules. It needs keys and costs a little money each fight, and it is
  not yet calibrated: see [The great guns](gunnery.md). Without it, or with `--offline`, the coded
  rules command her.
- `--officers-by-jev`: where two of your officers' own rules pull apart (to fire a gun with a recall
  nobody has answered, or to ask you first; to trouble you with a matter now, or to leave it; which of
  two officers speaks), Jev judges which a good officer would do, and not the game's coded rules. It
  needs his key and costs a small part of a cent in an evening. The clock stands still for each answer,
  two seconds at the most, and with none the coded rule serves. Under a quiet order he never lets off a
  gun, and danger to the ship is always told first. Off unless you ask for it.
- `--replay file`: play back a recorded game, then carry on. See
  [Recording, replay and the journal](recording.md).
- `--no-journal`: do not write the journal of what you typed.
- `--save name` and `--no-save`: which save keeps your progress, for working up and the level
  menu (default `captain`), or none. See [Working up](working-up.md#saved-progress).
- `--dev`: start in dev mode. See [Dev mode](dev-mode.md).

Options go after `--`, so that npm passes them to the game instead of reading them itself:
`npm run game -- --no-viz`, or with a level, `npm run game -- triangle --seed 3`. The pages
follow each level you choose from the menu, so they can stay open.

Next: [Steering and manoeuvring](orders.md).
