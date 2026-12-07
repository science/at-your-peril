[Player guide](README.md) › The great guns

# The great guns

In the game: `help gunnery` (or `help guns`).

Apollo carries 44 guns: 26 long 18-pounders on her upper deck, 13 a side; on the quarterdeck 2
long 9-pounders and 10 32-pounder carronades (short, light guns of great weight of shot, for close
range); on the forecastle 2 long 9-pounders and 4 carronades. The guns on each side are numbered
from forward on each deck, so the foremost on the upper deck is "number one".

So far the guns can be cast loose, loaded, run out and secured. Firing comes next, then firing at a
mark, then a sham fight with blank powder against a lesser frigate (`docs/design/gunnery.md`).

## The words of command

The orders are the period's own words of command for the great guns.

- `cast loose your guns` (or `cast loose`, `cast loose the starboard guns`). The lashings that
  hold each gun against the side come off, and its crew lay out the rammer, sponge and handspikes.
  About a minute for an average crew; a well-drilled crew is quicker. "Guns cast loose, sir."
- `run out your guns` (or `run out the larboard battery`, `run out`). Guns not yet cast loose are
  cast loose first, and empty guns are loaded. Then the ports are opened and the guns hauled out by
  their tackles until the muzzles stand outside the side. "Starboard guns run out, sir."
- `load with grape` (or `load`, `load your guns`, `load the starboard guns with double shot`,
  `double shot your guns`). The guns are cast loose if need be and loaded, but not run out.
  "Starboard guns loaded with grape, sir."
- `secure your guns` (or `house the guns`, `secure the starboard battery`). The guns are run in,
  the ports shut, and each gun lashed against the side. A minute and a half.

Name a side (`starboard`, `larboard`, or `port` for larboard) to work only that side's guns.
Without one, both sides are worked.

## Loading

A gun is loaded in the period's order: sponged, the cartridge rammed home, a wad, the shot, another
wad. Then it is run out, and pointed and fired (firing comes next).

- **The shot.** Round shot unless you order otherwise: `round`, `double` (two round shot, for close
  range), `bar` and `chain` (for the rigging), `grape` and `canister` (or `case`, for men on an open
  deck). A gun already loaded keeps its shot until it is fired: "Twenty-two guns hold grape already:
  they'll take double shot when next loaded." What the different shot do comes with firing.
- **How long.** Loading and running out a long 18-pounder takes an average crew about a minute and
  three quarters. With pointing and firing, a round takes two minutes. A well-drilled crew fires a
  round in about 100 seconds: Collingwood wanted three broadsides in five minutes. A crack crew does
  it in about 70 seconds: the *Dreadnought*'s three in three and a half minutes, in 1805. A new
  ship's company is slower. A lighter gun is quicker, and a carronade quickest.
- **One crew to a pair.** One crew serves each gun and the gun opposite it across the deck, as in
  the period, and it loads only one of them at a time. So loading both broadsides takes twice as
  long as one, and fighting both sides will fire each at half the rate. Casting loose, running out
  and securing need fewer hands, and both guns of a pair are worked together.
- **Men missing.** A gun with men missing from its crew is worked slower, and with fewer than half
  of them it cannot be worked at all. (Men are taken from the guns by the umpires' rulings, in the
  sham fight to come.)
- **Housed loaded.** Securing the guns does not draw their charges: a ship kept her guns loaded.

## The powder

In an exercise the Port Admiral issues a day's allowance of powder: so many rounds a gun, blank for
a sham fight or filled cartridges for firing at a mark. Every gun loaded takes one cartridge.

- The gunner reports when a quarter is left: "The gunner reports a quarter of the powder left, sir:
  eleven rounds of blank."
- And when it is gone: "The powder's all gone, sir: the gunner has no more filled cartridges." After
  that, guns ordered out are run out empty, and `load` is answered "We've no powder left, sir."
- `status` shows what is left: "blank powder for 11 rounds of 55".

Outside an exercise the powder is not counted.

## Cleared for action first

The guns cannot be cast loose until the ship is at quarters and cleared for action:

- `beat to quarters` first. Clearing for action takes ten minutes (see [Boarding the
  hoy](boarding.md)).
- Before that the first lieutenant says "We're not at quarters, sir", or "We're not cleared for
  action yet, sir", with the minutes left.
- `beat the retreat` secures every gun of its own accord.

## Ports awash

The ship heels with the wind and rolls with the sea. A port on the low side comes nearer the water,
and if its sill goes under at the bottom of her roll it cannot be opened:

- "The starboard ports are under at every roll, sir: we cannot open them. Thirteen guns of the
  starboard battery are in."
- A gun already run out through a port that goes under is run in and the port shut. You are told
  once, when it begins.
- When the port is clear again, the gun is run out again of its own accord.

Apollo's upper-deck port sills stand seven and a half feet (2.3 m) above the water, so they go
under at about 21 degrees of heel and roll together: under a press of sail with the wind on the
beam in a fresh breeze, with a sea running. Fight under topsails, or shorten sail to bring her upright. A ship of
the line's lower-deck ports, lower still, were shut far more often. The quarterdeck and forecastle
guns stand higher and are seldom troubled.

## What you see

- `status` names the guns once they are worked, what they hold, and the powder: "At quarters,
  cleared for action; starboard guns run out, loaded with grape; larboard cast loose, loaded with
  double shot; blank powder for 11 rounds of 55".
- In the god view (`--viz`), the "gun ports" layer marks each gun at its port: a dot when cast
  loose (filled if loaded, hollow if empty), a muzzle beyond the side when run out, a ring while its
  crew is at work or loading it, blue when its port is awash. The Guns panel counts each side's guns
  by stage, what they are loaded with, how many are loading and how many are held in by the sea,
  and the powder left. The chart of heel shows heel and roll together.
