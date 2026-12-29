[Player guide](README.md) › Reading the status line

# Reading the status line

In the game: `help status`.

`status` (or `st`; a bare `s` is a course south) gives her state in one line, then her orders, then the clock. For example:

    08:00 | NNW (343°) | 4.0 kn | leeway 0° | wind NE force 4, two points before the starboard beam | close-hauled on the starboard tack | topsails | heel 0° | sea slight | next: the start line, NNW 7 cables
    Orders: none
    Con: helm the captain (steer NNW); sails the captain
    Paused, auto-pause normal.

Ask "what's our speed?" (or "how fast are we going?", "what does the log give?") and the officer of
the watch gives it as the log was last hove, to the half knot, with her leeway.

Ask "what's our heading?" (or "which way is she pointing?", "what course are we steering?", "has her head come round yet?") and he gives
her head by the compass and the course she is to steer. At anchor he says whether the sweeps have brought her round to where you ordered.

## The parts, in order

- **08:00**: ship's time.
- **NNW (343°)**: her heading by the compass, as a compass point and in degrees from north.
- **4.0 kn**: her speed through the water, in knots. A knot is one nautical mile an hour; a
  nautical mile is about 2,000 yards. In a fresh breeze (force 5) under plain sail, Apollo
  makes about 7 knots close-hauled, 9½ with the wind abeam, and 11 on a broad reach under all
  plain sail. These are the period's figures the model is calibrated to (`npm run trials`).
- **leeway 0°**: how far she slides sideways off her heading, pushed by the wind. Close-hauled
  it can be several degrees, more when she is slow. Her track over the water is her heading
  plus the leeway.
- **wind NE force 4, two points before the starboard beam**: the direction the wind blows
  from; its strength on the Beaufort scale (force 4 is a moderate breeze, force 6 a strong
  breeze, force 8 a gale); and where it comes from relative to her ("before the beam" means
  ahead of square-on to her side). The direction is the compass point the master last
  reported. The wind wanders a little either side of where it blows from, and he does not
  report every swing. He reports a shift of a point once it has held for five minutes, and a
  shift of two points at once.
- **close-hauled on the starboard tack**: her point of sail (how the wind meets her: close-
  hauled, on a close reach, with the wind abeam, sailing large, running before the wind) and her
  tack (the side the wind comes over). Off the wind it goes by the wind's words beside it: "on the
  beam" is abeam, abaft the beam to "two points on the quarter" is sailing large, and "a point on
  the quarter" or "right astern" is running. See [Sea terms](glossary.md).
- **topsails**: the sail plan set. Between plans, while the crew are making or taking in sail,
  it counts the sails set instead ("14 sails set"). A sail of the plan split or shot away is named
  ("all plain sail but the fore topsail"), or counted when there are more than two ("all plain sail
  but three sails").
- **heel 0°**: how far she leans over with the wind. About 11° is normal close-hauled under
  plain sail in a fresh breeze.
- **sea slight**: the state of the sea.
- **next: the start line, NNW 7 cables**: in a sea trial, the next mark or line, its bearing
  and range.

The line beginning "Con:" says who has the helm and who has the sails, you or the master, with the
order of yours that stands or what the master means to do: "Con: helm the captain (steer SW by
W); sails the master (hold the hoy's speed)", or "Con: the master has the ship (keep station a
cable astern of the hoy)". See [Who has the ship](officers.md#who-has-the-ship).

The second line gives the orders in force, what the crew are doing (a tack or wear and its
stage, or "setting the fore topgallant"), and the mark she is making for. At quarters, a line
after it says how the clearing for action stands: "At quarters, clearing for action: six minutes
more", or "At quarters, cleared for action" (see [Boarding the hoy](boarding.md)). When a boat
is not on the booms, a line says where she is: "Hoisting out the cutter: swaying out, three
minutes more", "The cutter lies alongside under our lee, manned", "The cutter is away, standing
on her course" (with "; the recall is flying" while your recall is up and she has not turned
back), "The cutter is returning", "The cutter has our line, and is hauling alongside",
or "The cutter is stove" (see
[The ship's boats](boats.md)). Then the
clock: paused, or the rate (x5), and the auto-pause setting. If you have silenced any kinds of report, a fourth line lists them (see
[Officers and their questions](officers.md)).

## Reports

Reports appear as things happen, stamped with ship's time:

    [08:04] Master: She's under plain sail, sir.
    [08:12] Master: The wind's hauling forward, sir: NE by E now.

An officer's report starts with his office: `Master: ...`. While time is jumping ahead with
`next` or `wait`, a progress report comes every 15 game minutes, saying how far she has gone and
what has changed.

A line starting with ⚑ is a call for orders: the clock has stopped and waits for you (see
[Time and pausing](time.md)).

Next: [How your orders are understood](understanding.md).
