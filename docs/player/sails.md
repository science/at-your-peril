[Player guide](README.md) › Sails

# Sails

In the game: `help sails`.

## Sail plans

You do not order sails one by one. You order a sail plan: a named set of sails that a captain
of the period would recognise. Type `sails` in the game to list them. In the order the game
lists them, roughly from storm canvas up to the most she can spread:

1. **bare poles**: no sail at all. For a storm, or to drift.
2. **storm staysails**: small, strong fore-and-aft sails, for a gale.
3. **close-reefed topsails**: the topsails reefed as small as they go.
4. **courses and close-reefed topsails**: the big lowest sails (the courses) as well, reefed.
5. **double-reefed topsails**: two reefs taken in the topsails, with the courses, the jib and
   the spanker (the fore-and-aft sail at the stern).
6. **double-reefed topsails and topgallants**: with the topgallants above them.
7. **reefed topsails**: one reef in the topsails, with the courses, jib and spanker.
8. **reefed topsails and topgallants**
9. **topsails**: the topsails full, with the jib and spanker but no courses: the working sail
   of a warship, easy to handle and quick to change.
10. **plain sail**: topsails, topgallants, courses, jib and spanker.
11. **all plain sail**: plain sail with the royals (the highest square sails) and the
    staysails.
12. **all sail**: everything, studding sails included.

A reef ties part of a sail up to its yard, making it smaller. "Reefed topsails" has one reef
in, "double-reefed" two, "close-reefed" all of them.

## Orders

- `make sail topsails`, or simply `topsails`, `set topsails`, `shorten sail to topsails`.
- `make sail plain sail`, `set plain sail`, `make all plain sail`.
- `reef topsails` or `take a reef in the topsails`: reefed topsails.
- `make sail all sail`, or `set studding sails`.
- `bare poles`, `take in all sail`, `hand all sail`.

## A step at a time

You can also order a step from the sail she carries, without naming a plan:

- `shorten sail` (or `take in sail`, `reduce sail`, `shorten sail to slow us down`): one step
  less sail.
- `make more sail` (or `set more sail`): one step more.
- `take another reef` (or `take in a reef`): one more reef in the topsails, keeping the rest of
  the sail as it is where a plan allows.
- `shake out a reef`: one reef fewer, taking nothing else in.

The officer names the plan the step comes to: `Aye aye, sir: reefed topsails and topgallants.
All hands to shorten sail.` A step is taken from the plan the hands are making if a change is
already in hand, so `shorten sail` twice in quick succession takes two steps.

Shortening sail follows the order a ship of war took in canvas as the wind rose, after
Beaufort's scale of 1806:

1. all sail
2. all plain sail (the studding sails in)
3. plain sail (the royals and staysails in)
4. reefed topsails and topgallants (a reef in the topsails)
5. reefed topsails (the topgallants handed)
6. double-reefed topsails
7. courses and close-reefed topsails
8. close-reefed topsails (the courses handed)
9. storm staysails
10. bare poles

`make more sail` climbs the same steps. From a plan that is not on this list (topsails alone, or
double-reefed topsails and topgallants), or with sails that match no plan (the courses clewed up
when she is hove to), the step goes to the nearest plan by canvas. Shortening never sets a sail
she does not have, and making more never takes one in. When there is no step to take, the
officer says so: `She has no sail left to shorten, sir.`

Under the standing order to carry all she can, a step is taken from what the master has set,
and it ends the standing order.

Making or taking in sail takes the crew a few minutes. The officer reports when it is done:
`[08:04] She's under plain sail, sir.`

## The standing order: carry all she can

`make all sail she can carry` (or "crack on", "carry all she will bear") is a standing order to
the master. He sets the most sail she will bear for the wind and her point of sail, and keeps
shifting it himself as the wind changes or she alters course. He reports each change. It lasts
until you order a sail plan yourself.

## Too much sail, and too little

More sail means more speed until it is more than she can bear. Then she heels further, the
masts and yards are strained, and in a strong gust something can carry away (break and be
lost). The master watches the strain and will ask to shorten sail ("She's over-pressed, sir,
and I'm afraid of the spars.").

He also notices when she could carry more and is losing speed for it, and asks whether to make
more sail. See [Officers and their questions](officers.md).

## Studding sails

Studding sails (said "stuns'ls") are extra sails set on booms run out beyond the ends of the
yards, for light and moderate winds from astern. They draw only with the wind abaft the beam,
that is, coming from behind her side. With the wind forward of the beam they do no good and
strain the booms, and the master will propose taking them in.

## Furled, in its gear, or split

A sail taken in is first clewed up: hands on deck haul it up under its yard, where it hangs in
folds "in its gear" and draws nothing. Then the topmen go aloft and furl it, stowing it on the
yard. When she heaves to, the courses are hauled up into their gear and left there while she
lies to.

A sail can also split: torn by the wind, it draws no more and cannot be set again that day.

`sails` lists the plans, then any canvas in its gear, let fly or split:

```
In their gear: fore course, main course.
Split: main topgallant.
```

## Shivering a sail

To slow her without taking sail in, shiver a sail: the yards are braced round until the sail
lies edge-on to the wind, so it flaps ("shivers") and draws nothing. Fill it, and it draws again
at once. Taking in sail takes the hands minutes; shivering takes moments, which is why it is the
way to match another vessel's speed when ranging up alongside her.

- `shiver the main topsail`: also the fore and mizzen topsails, and the spanker. A topsail is
  shivered with its mast's other square sails, because they are braced together.
- `fill the main topsail` draws again; `fill the sails` fills every sail shivered.

As a guide, in force 4 on a reach under topsails she makes about 6 knots. With the main topsail
shivered, about 5; with all three topsails shivered, about 4; with the spanker shivered as well,
about 3½. Shivering is refused while she is going about or hove to, because the yards are
braced for that.

Next: [Time and pausing](time.md).
