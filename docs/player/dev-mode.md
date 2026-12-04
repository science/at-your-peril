[Player guide](README.md) › Dev mode

# Dev mode

In the game: `help dev`.

Dev mode gives direct control of the ship and the weather, bypassing the crew. It is for
testing the simulation, not part of play.

- `dev on` turns it on; `dev off` turns it off. Or start with `npm start -- --dev`.

While it is on:

- `rudder 10`: put the rudder over 10° and hold it there. A positive angle turns her to
  starboard, a negative one (`rudder -10`) to larboard. It ends the course being steered.
- `set jib`, `furl fore-royal`: set or furl one sail, by its name or its id. A wrong name lists
  the sails' ids: fore-course, fore-topsail, fore-topgallant, fore-royal, main-course,
  main-topsail, main-topgallant, main-royal, mizzen-topsail, mizzen-topgallant, spanker, jib,
  fore-topmast-staysail, main-staysail, main-topmast-staysail, mizzen-staysail, and the
  studding sails.
- `wind SW 15 2`: the wind goes to south-west at 15 knots, changing over 2 game minutes (5 if
  the minutes are left out).
- `trace motion.csv`: write her motion to a CSV file every half second of game time: time,
  position, heading, velocities, rudder, heel, the apparent and true wind, and the drive and
  side forces. `trace off` stops it.

The ordinary orders still work in dev mode, and the crew take over again with any helm or sail
order.

Next: [Sea terms](glossary.md).
