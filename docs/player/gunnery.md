[Player guide](README.md) › The great guns

# The great guns

In the game: `help gunnery` (or `help guns`).

Apollo carries 44 guns: 26 long 18-pounders on her upper deck, 13 a side; on the quarterdeck 2
long 9-pounders and 10 32-pounder carronades (short, light guns of great weight of shot, for close
range); on the forecastle 2 long 9-pounders and 4 carronades. The guns on each side are numbered
from forward on each deck, so the foremost on the upper deck is "number one".

So far the guns can be cast loose, run out and secured. Loading and firing come next, then firing
at a mark, then a sham fight with blank powder against a lesser frigate (`docs/design/gunnery.md`).

## The words of command

The orders are the period's own words of command for the great guns.

- `cast loose your guns` (or `cast loose`, `cast loose the starboard guns`). The lashings that
  hold each gun against the side come off, and its crew lay out the rammer, sponge and handspikes.
  About a minute for an average crew; a well-drilled crew is quicker. "Guns cast loose, sir."
- `run out your guns` (or `run out the larboard battery`, `run out`). The ports are opened and the
  guns hauled out by their tackles until the muzzles stand outside the side. Guns not yet cast
  loose are cast loose first. Half a minute more. "Starboard guns run out, sir."
- `secure your guns` (or `house the guns`, `secure the starboard battery`). The guns are run in,
  the ports shut, and each gun lashed against the side. A minute and a half.

Name a side (`starboard`, `larboard`, or `port` for larboard) to work only that side's guns.
Without one, both sides are worked.

## Cleared for action first

The guns cannot be cast loose until the ship is at quarters and cleared for action:

- `beat to quarters` first. Clearing for action takes ten minutes (see [Boarding the
  hoy](boarding.md)).
- Before that the first lieutenant says "We're not at quarters, sir", or "We're not cleared for
  action yet, sir", with the minutes left.
- `beat the retreat` secures every gun of its own accord.

One crew works each pair of guns, one on either side of the deck, as in the period. So fighting
both sides at once will mean firing each side at about half the rate, once firing comes.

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

- `status` names the guns once they are worked: "At quarters, cleared for action; starboard guns
  run out, larboard cast loose".
- In the god view (`--viz`), the "gun ports" layer marks each gun at its port: a dot when cast
  loose, a muzzle beyond the side when run out, a ring while its crew is at work, blue when its
  port is awash. The chart of heel shows heel and roll together.
