[Player guide](README.md) › Follow the cutter

# Follow the cutter

In the game: `help follow`.

This is an exercise of the second part of working up. You hoist out the ship's cutter and send
her ahead. Her officer has been given a course of four legs that you are not told. You follow
her about two cables astern, turning where she turns, and your people read and answer her flag
signals. When she signals that her course is completed you recall her and hoist her in.

It uses three things described on their own pages: [the ship's boats](boats.md) (hoisting out
and in, sending the cutter away, recalling her), [signals](signals.md) (her flags and who reads
them), and [keeping station](station-keeping.md) (the master following another vessel).

    npm start boat                              # the exercise alone
    npm start working-up -- --station boat      # on the working-up board, at its station

Either way the game opens with Apollo hove to under topsails a cable or two to leeward of a
mark boat, the cutter on the booms, and the Port Admiral's orders on the screen.

## What you do

1. **`hoist out the cutter`.** The clock starts with this order: the master says "I have noted
   the time, sir: it runs until she is stowed again." Hoisting out takes about ten and a half
   minutes in this breeze. Do it with the ship stopped: with more than a knot of way on, the boat
   may be stove against the side (see [The ship's boats](boats.md)). With more than a knot and a
   half on, the master asks "Shall I heave to, wait, or lower her now?"; `lower her now` takes
   the risk.
2. **`away the cutter`.** She makes sail, casts off and stands away on her first leg.
3. **Follow her.** There are three ways.
   - `keep station two cables astern of the cutter`: the master fills the sails, judges her
     speed and follows in her wake, making and shortening sail to hold his distance.
   - `follow her motions`: the officer of the watch does the same, a little late with the helm.
   - Con the ship yourself with ordinary steering and sail orders.
4. **Her signals.** A cable short of each turn she signals which way she will turn and by how
   many points. The lookout hails it, and the signal midshipman reads it, answers it and reports
   it. When she hauls down her preparative flag she turns. If the midshipman cannot read her
   flags he tells you why and asks to take a station from which he could (see
   [Signals](signals.md)).
5. **`recall the cutter`** when the midshipman reports "number 70, my course is completed", and
   she lowers her sails. If the master has the station he heaves to of his own accord: astern of
   her when he sees her lie to, or where he is when you recall her. If you have the ship and
   more than three knots of way on (less in a sea), he tells you she will not come alongside and offers to heave
   to. If you leave her lying to for three minutes the first lieutenant offers to recall her;
   recalled with the ship not hove to, he names the side she will come to and offers to heave to.
   Within a cable she is hailed instead of signalled, and lying close under your lee she is hove
   a line and hauled in without making sail.
6. **`hoist in the cutter`** when she is reported alongside on her boat rope. With more than a
   knot and a half of way on, the first lieutenant asks whether to wait until it is off her. When "The cutter's
   stowed, sir" comes, the clock stops and the exercise is finished.

`course` shows how each of these stands, with the time taken to hoist out and in and the time
out of station so far.

## On the working-up board

The exercise has a mark boat at its station, like the others, but no start line. It begins in
either of two ways:

- Give the order `hoist out the cutter` within three cables of its mark boat. The exercise
  begins of itself and the clock starts.
- Say `begin boat` first, anywhere, and then hoist her out. The cutter must be on the booms
  when you say it, because the time runs from the order to hoist her out.

A cutter hoisted out somewhere else, with no exercise begun, is just a boat in the water.

## Your station

While the cutter leads, your station is defined on her wake, the path she has actually sailed:

- **1½ to 2½ cables behind her**, measured along the wake, not in a straight line. A cable is a
  tenth of a nautical mile, about 185 metres.
- **Within 1¼ cables of the wake** to either side. That is wide enough for the station three
  points on her quarter that the signal midshipman may ask for in order to read her flags.

Because it is measured along the wake, the station follows her round each turn. When she turns,
the ship is still on the old leg and still in station, and she stays in station if she runs on
to the point where the cutter turned and turns there. That is what "in succession" means in her
signals. A ship that turns at the same moment as the cutter cuts the corner and leaves the wake.

## How it is judged

- **The time** runs from the order to hoist her out until she is stowed again.
- **Time out of station is added to it, second for second.** The count begins when the cutter
  has first drawn a cable and a half ahead of you, so the minutes while she gets clear of a ship
  that is still filling her sails are not counted. It stops when she lowers her sails at the end
  of her course, or when you recall her.
- **Running foul of the cutter** while she is away adds fifteen minutes, and it is counted as a
  touch, so the exercise can no longer be highly creditable. The Port Admiral's letter calls it
  the gravest fault. The officer of the watch cries out before a collision as he does for any
  other. From the order to recall her, a touch at a knot and a half or less is part of
  recovering her and is nothing, even before she has read the recall. Touching her while she
  lies alongside on her boat rope, or as she is hauled in, is nothing too. Touching the mark boat adds fifteen minutes too.
- **A signal not answered** costs you the minute she stands on waiting for the answer, and her
  later turning points move with her.
- **Par is the master's own run** of the whole exercise, from the same start, in the same wind,
  with the same cutter and the same course. His own time out of station is counted against him
  in the same way, so par already contains it.
- **The grade** is as for every exercise: at or inside par with nothing touched is highly
  creditable; within 15 per cent of par is creditable; inside the time allowed is satisfactory.
  Par is never shown as a time.
- **If the cutter is stove** in hoisting her out, the exercise cannot be performed, and the day's
  letter says so.

At the finish the master gives the time and what was added to it, and then an account that does
not affect the grade: how long she was in her station out of the time the boat led; at how many
of the cutter's turns the ship turned where she turned (passing within 1¼ cables of the point);
and how many of her signals were answered and how quickly on the average.

## What to expect of the master

The master keeps this station loosely. He is slow to make more sail when the cutter draws ahead,
and after a turn he takes a while to settle. Measured over eight different days, his own run of
the exercise took 43 to 58 minutes, time out of station included. He was out of station for
anything from a few seconds to ten minutes of the fifteen to twenty that the cutter led, most
often four to six. He made every turn where the cutter made it and never touched her. Since par
is his run, a captain who simply gives him the station finishes close to par. Conning the ship
yourself, and holding the distance more tightly than he does, is how the exercise is done
inside par.

## In the god view

With the exercise in hand the map draws the cutter's wake as a thin line and your station as a
thick band on it, as wide as the station: green when the ship is in it, red when she is out.
Each point where the cutter turned has a ring of the station's width, ticked once the ship has
passed inside it. The Trial panel gives the time out of station, the turns made where she made
them, and her signals answered. See [The god view](god-view.md).

Next: [Working up](working-up.md).
