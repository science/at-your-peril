[Player guide](README.md) › The captain's view

# The captain's view: the game from the quarterdeck

The captain's view shows the game as you would see it standing on your own quarterdeck. It is a
page in the browser, beside the terminal and the god view. Every order still goes through the
same order line, and the officers answer as they do at the terminal.

## Opening it

1. Build the page once: `npm run deck:build`.
2. Start any level with `--viz`, for example `npm start -- thick-weather --viz`.
3. The game prints the address of the god view (`http://localhost:5174/`). Open the same address
   with `/deck/` on the end: `http://localhost:5174/deck/`.

The god view, at the plain address, shows the truth: every ship where she really is, the fog
banks, and what your ship has seen. Keep it open beside the deck to compare.

## What you see

You see only what you could see from the deck, and nothing more.

- **The curve of the sea.** The horizon is about five miles off from the quarterdeck. A ship
  beyond it shows her upper sails and hides her hull, exactly as the lookout reckons it.
- **The air.** Far things fade. In fog a thing fades out and is gone, and a fog bank you are not
  in stands as a grey wall on the sea.
- **A strange sail.** A sail nobody aboard has made out is a plain grey shape: no rig, no name,
  no flags. Once her rig is made out she is drawn as she is, masts, yards and sails, still with
  no name; once her colours are read, her ensign flies at her stern.
- **Names and ranges.** What the ship knows is labelled with its name and its range as the deck
  judges it, rounded the coarser the further off (sight.md, "Ranges by eye"). A ship whose hull
  is below the horizon is labelled "hull down": her range cannot be judged.
- **Things lost.** A buoy or a ship lost in fog is a faint outline where she was last seen,
  labelled with how long ago, and the water she may be on by now is shaded green. The longer she
  is lost, the wider the shading.
- **The masthead's reports.** A sail the lookout has and the deck has not is marked on the ribbon
  of bearings at the top, at her bearing.

## The keys

- **Drag the picture**, or use the **arrow keys** while the order line is empty: look round, up
  and down.
- **Home**: look ahead again.
- **Alt+W, Alt+A, Alt+S, Alt+D**: cross the deck. W takes you forward to the forecastle, A to the
  larboard side of the quarterdeck, D to the starboard side, and S aft to the taffrail. They work
  even with an order half typed, since the plain letters begin orders ("wear", "steer").
- **The number pad's 8, 4, 6 and 5** do the same (8 forward, 4 larboard, 6 starboard, 5 the
  taffrail), while the order line is empty; once something is typed they are digits.
- **Page Up** and **Page Down**: go round the same four places in turn.
- You come on deck on the weather side of the quarterdeck, the side the wind is on, as a captain
  does. The keys do nothing while you are below.
- **Tab**: raise or lower the glass. It comes up level on the horizon, on the bearing you were
  looking, magnifies eight times and sways with the ship. Lowered, your eye looks where it did.
- **Hold the left button** with the glass up to steady it. It settles over a couple of seconds and
  stays steady until about ten seconds after you pressed; then your arms tire and it sways again,
  though you still hold it. Let go and rest about half as long as you held it before it will
  steady fully again. You can still drag to look round while you hold it.
- **F4**: the next filter on the officers' words (or click the bar above them).
- **F2**: the ribbon of bearings on or off. **F3**: names on what the ship knows on or off. Both
  start on, because orders are typed with bearings.
- **F1**: the keys.

## The instruments

- **The order line**, at the foot: every order and every command of the game, typed as at the
  terminal ("make for number one", "time 20", "next", "marks").
- **The officers' words**, on the right: everything the terminal says, from the level's opening
  on: what you typed, and every answer and report. A page opened late, or reloaded, is told it all.
  The bar above them filters what is shown: **All**; **Orders**, your orders and the answers to
  them; **Captain**, your orders alone; **Officers and crew**, everything said by anyone aboard;
  **Ship**, the rest (the ship's state, the clock, the briefing).
- **The slate**, on the left: what you are told. Her head by the compass, the speed by the log,
  the wind, her point of sailing and heel, the sail she carries, and the orders in force.
- **The binnacle**, above the order line: the compass card round her head.
- **The clock**, at the top right: the time of the day's run, and the rate, or "stopped".

## Thick weather

`npm start -- thick-weather --viz` is the level made for the deck. A fog bank drifts across a
short buoy course, and a strange brig comes out of the fog to the westward. Steer for No. 1 and
watch it fade into the bank; the lookout hails a sail from the masthead long before the deck can
see her.

See also: [What can be seen](sight.md), [Getting started](getting-started.md).
