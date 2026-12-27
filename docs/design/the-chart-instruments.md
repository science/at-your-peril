# The instruments on the chart, and one for working to windward (T243)

The user, 2026-12-26, playing the pilot's channel: "It would be useful with that protractor tool (or a similar one) to be able to calculate the best
course made full and by to the wind, so help calculate tacking points. Consider a design system UX for this."

A captain wants a place that lies nearer the wind than his ship can go. He must sail to it in two boards, first on one tack and then on the other. The
question the chart can answer is where to go about. Too soon, and he has to tack again. Too late, and he has sailed further than he need.

## One language for every instrument

The chart has seven tools now, each added by itself. These are the rules that they share from here on. A new tool keeps them, or says why not.

1. **What he picks up.** One tool in hand at a time. The pointer shows which: the brass thing itself is drawn beside it (the protractor is). The bar names it.
2. **Where it goes.** Near a mark, a crossing of two lines or her own place, it goes there exactly, and a blue ring says so. Twelve pixels, for every tool.
3. **What he sees before he commits.** Everything is drawn live as the pointer moves, with no button down where one end is fixed (her own place), and between
   press and release where neither is. Nothing is kept until the click.
4. **What it says.** One small paper label by the pointer: the answer first, in a sailor's words and in degrees, then one line of what it means. Never more than
   three lines. The same figures are written along the lines when they are kept.
5. **Colours mean who.** Grey pencil is the captain's. Red ink is the master's track of her. Printed black is the engraver's. Blue is only ever "this is what you have hold of".
   Brass is an instrument, and is gone when it is put down.
6. **What it leaves.** A click leaves pencil lines, his own scratch work, which the right button rubs out and Ctrl+Z rules again.
7. **What it orders.** Never anything. Where a line means an order, the order is put in the order line, and he presses Enter or changes it.
8. **What it may know.** Only what the captain knows at the chart: the wind as he last had it on deck, the speed his master looks for, the set as his pilot gives it. The label
   says how old that is. An instrument that knew the truth would be a cheat, and one that hid its guess would be a trap.

## The instrument: "Tacks"

Taken up, one end is held to her latest place pencilled on the chart, and the other follows the pointer, as with "Rule from the ship". Pressed and dragged from any
other point, it starts there, so that a long beat can be laid off board after board.

**Drawn as the pointer moves:**

- **The wind's wedge.** From the starting point, a pale brass sector toward the wind: the courses she cannot make good. Its two edges are the best she can do full and
  by, one on each tack. An arrow on it shows the wind.
- **The place wanted lies inside the wedge:** the two boards to it, meeting at the point to go about, which is ringed. There are always two ways round. The one that begins
  on the tack she is on now is drawn full, and the other faint. **Shift** changes them over.
- **It lies outside the wedge:** one line. She can lie it.

**The label:**

> Full and by, starboard tack: NNW, 1.4 miles, 21 minutes
> Go about. Larboard tack: SW by W, 0.9 miles, 13 minutes
> By the wind at W, 14:30, about 4 knots, and a set of 1½ knots to the E

**The click** pencils both boards, with "go about" written at the ring, and puts the first in the order line: "full and by on the starboard tack".

## How it is worked out

- **The course she makes good** close-hauled is the ship's own figure, `madeGoodTwa`: the angle she steers with her leeway added. It is what the master goes by when he beats.
- **Her speed** is what the master looks for from her full and by, under the sail she has set, in the wind as the captain has it. The log would say what she makes now, on whatever course she is on. The label says "about 4 knots".
- **The tide's set** is the pilot's, or the master's where he has one to give (`pilotSet`). Each board's course over the ground is her course through the water with the set added.
  In the pilot's channel this is most of the matter: a knot and a half across a ship making three.
- **The point to go about:** the two courses over the ground are two directions, and the place wanted is so many minutes of the one and so many of the other. Two equations, solved. If either comes
  out less than nothing, that pair does not serve. With a strong set there may be no way at all, and the label says: "She'll not get there against this set."

It allows nothing for the way lost in stays. The master's own beat does, and is better than the captain's by that much. The label is an answer by the chart, and not a promise.

## Decided here (for the user to overrule)

- **It is a tool of its own and not part of the protractor.** The protractor measures lines that are there. This one draws lines that are not.
- **It does not warn of shoals under a board.** The soundings are on the sheet for him to see. The master warns as she sails it.
- **It begins on the tack she is on.** Going about at once costs her way.

## Questions for the user (both answered yes, 2026-12-26)

1. **Should the master call the point to go about** when she comes to it, by his reckoning? *Recommended: yes, as a second step.* "We're at your mark to go about, sir. Shall we?"
2. **Should the terminal have it too:** "how do we beat up to the entry?" *Recommended: yes, the same answer in words, for the captain who asks and does not draw.*

## Steps

- **I1.** What the chart's frame gives: the wind known, the angle made good, the tack she is on, the master's speed and the set (`beat`).
- **I2.** The geometry, pure and tested (`tools/deck/src/tacks.ts`).
- **I3.** The tool on the page, its label, its pencil and its order; a browser test; the guide.
- **I4.** After the user's play: questions 1 and 2. *Built 2026-12-26 with the waypoints, below.*

## Waypoints (T244)

The user, 2026-12-26: "being able to drop and label waypoints arbitrarily, when you mouse over/near an intersection of two lines, a circle appears and a prompt like 'click to add waypoint' and then the waypoint is
added without having to switch to the tool (and if the lines are deleted, the waypoint remains, having itself needing to be hovered over and right clicked or removed with the eraser tool and left click)". And the master
calls the waypoints and the points to go about, but not the bare crossings of lines.

**As built** (`src/orders/waypoints.ts`; the page in `chart-view.ts`; `test/orders/waypoints.test.ts`):

- **It is in the game and not only on the page**, for the master must know of it. It is kept in the master's own frame, so where the reckoning is out the call is out with it. He says "by my reckoning", and how far he would trust it when that is more than two cables.
- **He calls one within three cables of her as it comes abeam** (ESTIMATE), once for each time she comes up with it. One that she is making for by order he reports as he always did. One to go about at he asks about, within five cables and 25 seconds before (ESTIMATES), and only if she is on the other tack.
- **Letters run from P.** Strange sails take theirs from A (T150), and two D's on one sheet would be a trap.
- **The Tacks tool leaves one where she must go about**, in place of the words it wrote there. Laying new boards leaves the old one, for a waypoint goes only by the captain's hand.
- **A click at a crossing marks it under Move, Rule and Waypoint.** Under "Rule from the ship", Tacks and Protractor a click has work of its own there, and keeps it.
- **"Mark the entry" is gone from the bar.** The name box offers "the entry" in its place, and the master looks it over as before.

**Question 2:** `beatAnswer` (`src/present/beat-words.ts`) gives the same boards in words, by the same geometry, now `src/core/beating.ts`.
