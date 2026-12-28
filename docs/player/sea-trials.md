[Player guide](README.md) › Sea trials

# Sea trials

In the game: `help trials`.

A newly commissioned ship was tried under sail before she joined the fleet, so that her
qualities were known and her people exercised. The sea trials are timed courses round buoys
laid off Plymouth, with written orders from the Port Admiral.

If you don't know what to do next, ask `what do I do now?`: the master tells you the trial's next step and the order
for it in brackets, unless what she is about already serves. Do as he says each time and the trial is sailed.

## The trials

Each starts with Apollo under topsails, three cables short of the start line. Choose one from the
level menu (`npm run game`), or name it to start it at once, as below. Once a trial is
accomplished, on its own or on the working-up board, the menu marks it `[x]` with its best grade
and time ([Levels](getting-started.md#levels)).

- `npm start windward-leeward`: between the start buoys, through a gate, round No. 1 to
  larboard (a beat upwind), back through the gate and between the finish buoys.
- `npm start out-and-back`: reach out to No. 1, a mile across the wind; round it to
  starboard, wearing round; reach back across the line.
- `npm start out-and-back-tide`: the same with a 1½-knot tidal stream setting against the
  wind, so she must be steered up-tide of the course she makes good over the ground.
- `npm start triangle`: round the weather mark and the wing mark to larboard and the leeward
  mark, No. 3, to starboard, then run down to the finish: a beat, two reaches and a wear at the
  wing mark. No. 3 lies to larboard of the straight run from No. 2 to the finish, so she must
  pass to windward of it before bearing away for the line. The mark boat lies to leeward of the pin
  buoy, so the start line faces a ship on the starboard tack. Cross it on the starboard tack
  (the wind on her right side), anywhere from close-hauled to a beam reach. On the larboard
  tack you cannot cross it toward No. 1.
- `npm start narrows`: four buoys three cables apart across the wind, passed alternately
  (No. 1 to larboard, No. 2 to starboard, and so on), then the finish line.
- `npm start bring-to`: cross the start line between the larboard and starboard start buoys,
  work up to the mark boat seven cables to windward of it, heave to within two cables of her, and
  hold that station for three minutes.
- `npm start hoy`: board the hoy. She lies moored to her buoy four cables to leeward of the
  start line, and you run down toward it. As you cross the line she slips her buoy and stands
  away on a reach at four knots. Chase her, lay her aboard, grapple and board her. See
  [Boarding the hoy](boarding.md).
- `npm start boat`: follow the cutter. Apollo lies hove to by a mark boat. Hoist out the cutter
  and send her away; follow her two cables astern round a course her officer has been given,
  answering her signals; when she signals it completed, recall her and hoist her in. The time
  runs from the order to hoist her out until she is stowed. See
  [Follow the cutter](boat-ahead.md).
- `npm start great-guns`: the great guns at a mark. A beef cask with a four-foot square of canvas
  lies moored a mile and a half off. Bring to with it on your lee beam, some 550 yards off, and
  fire four rounds for every gun of one broadside: the charge already in the guns and three round
  shot issued. The time runs from the first gun to the
  fall of the last shot; the shot through the canvas and into the cask are counted, none fired
  from nearer than 300 yards. See [Firing at a mark](gunnery.md#firing-at-a-mark).
- `npm start sham-fight`: the sham fight. HMS *Circe* lies hove to two miles beyond a start line,
  and fills and comes on as you cross it. Each ship has ten rounds of blank a gun and an umpire
  aboard who rules on every shot; fight her until the umpires rule one ship beaten. See
  [The sham fight](gunnery.md#the-sham-fight).

## Pilotage: into Erquy roads

`npm start pilotage` is a trial on the Breton coast, not off Plymouth, and not on the working-up
board. You have HMS *Albatross*, a brig-sloop, seven kilometres north of the Cap d'Erquy at eight
in the morning of 7 May 1796, two hours after high water at springs, with a north-westerly breeze.
The tide falls about eleven metres, to low water at about a quarter past twelve.

Your orders are to bring her to an anchor in Erquy roads, south-west of the cape, within two
cables of it, where she will lie afloat at low water. A rocky plateau lies between her and the
cape. It is covered at the start, and it dries as the tide falls.

- **"make for Erquy roads"**: the master lays his way among the shoals by the chart. He wants a
  fathom under her keel at the lowest the tide will fall over the next two hours. If he finds no
  such way, he says so, and she goes on as she was.
- **"come to an anchor"** (or "anchor here"): he brings her up where she is. See
  [Anchoring](anchoring.md).
- **"keep the lead going"**: the leadsman's casts. See [The lead](lead.md).
- **`directions`**, below: the sailing directions for this coast. `directions 2` reads the Jersey
  pilots' remarks on Erquy road, which take you in between the heads of the plateau by a bearing of
  the cape. They hold only between half flood and half ebb, so do not dawdle. See
  [The sailing directions](chart.md#the-sailing-directions).

The clock runs from the start until she is brought up within two cables of the roads. Each time
she takes the ground costs fifteen minutes. As she brings up, the umpire works out the least water
over the circle she may swing in at the next low water. If she would take the ground there, that
costs fifteen minutes more. If she bilges on the rocks, the trial is lost.

The chart is the old French one, as on the rest of this coast: it makes some of the rocks worse
than they are and leaves others off. The master goes by it, so his way is a safe one, but it is
not the shortest. Your lead tells you the truth.

To sail them all on one sea, in the order you choose, with the day's results kept, see
[Working up](working-up.md): `npm start working-up`.

## Finding your way

- `orders`: the written orders again: the course, the time allowed and the penalty. Then how
  they stand: each part (the start, each mark, the finish, the time allowed), not begun, in
  hand, done or failed, with the time and the words that told you. A part changes only when
  someone tells you: a mark you passed that nobody reported is not ticked.
- `course`: the legs, which are done, the splits so far, and the result once she has finished.
- `marks`: each buoy and boat in sight, nearest first, with its compass bearing, its bearing
  relative to her head ("two points on the starboard bow") and its range by eye in cables.
- `status`: the last part of the status line names the next mark, its bearing and range.

You see the marks as an officer on deck would: by bearing and estimated range. There is no map
in the game itself. (The [god view](god-view.md) shows one, as a testing aid.)

## Conning her round

You can sail the course yourself with the ordinary orders (see
[Steering and manoeuvring](orders.md)), or hand any part of it to the master:

- `round No. 1 to larboard`: he sails to the mark and round it, leaving it on that side, with a
  safe clearance, then turns onto the next leg, tacking or wearing as the wind serves.
- `make for No. 2`: he steers straight for it, or beats up to it if it lies to windward.
- `bring to by the mark boat`: he works up to it and heaves to close by.
- `sail the course`: he sails the rest of the course himself.

Marks can be named ("No. 1", "the mark boat", "the pin", "number one") or described by their
role ("the weather mark", "the wing mark", "the leeward mark"). If the words could mean more than
one mark, he asks which.

## The rules

- **The clock** starts when she crosses the start line and stops when she crosses the finish.
  For bring to, it stops when she has held her station three minutes, and her time is the time
  it took her to take it up.
  The time at each mark (the split) is recorded.
- **Rounding.** Each mark must be left on the side the orders say. The test is the one used in
  yacht racing: imagine a string tied to her stern, following her track; drawn tight, it must
  pass each mark on the required side. So if she passes a mark on the wrong side, she must go
  back round it the other way, which sailors call unwinding. The master warns you before it
  happens ("As she lies, sir, we shall leave No. 1 to starboard, and our orders are to leave it
  to larboard."). Beating up to the mark and short of its lay line, when she could still hold
  her board and tack to fetch it, his words are a warning about the board she is on: "If she
  holds this board past the lay line, sir, we shall leave No. 1 to starboard...". Once she has
  stood past the lay line, or is close aboard the mark, he asks again as she lies.
- **Gates and lines** count when she passes between their two buoys in the right direction.
- **Touching** a buoy or boat adds 15 minutes to her time. The officer of the watch cries out
  just before.
- **The sail you carry** is yours to judge, unless the orders name one ("You are to sail it
  under topsails."). Otherwise they say only: "You are to use all possible dispatch in this
  service, having at the same time a due regard for the safety of His Majesty's ship, her masts,
  her sails and her people, for all which you will answer." Carrying all she will bear is
  within such orders, and so is the blame if a spar goes.
- **The time allowed** is in the orders, penalties included. The first lieutenant warns you if
  you are likely to go over it.
- **Finishing with a mark not rounded** does not count. She is told which mark she missed.
- **Par** is the master's own time for the same trial, with the same wind and the same seed. It
  is worked out when the trial loads, by letting him sail a copy of the world. It is careful
  seamanship at a moderate pace, not perfection: he sails under the trial's set sail plan, keeps
  clear of the marks, and never risks a tack he judges she will not stay through, wearing
  instead. Beat it, and you have conned her better than he would. Par is never shown as a
  time: it grades the trial, and the master says how her time stood against it in words.

When she finishes, the master gives the result: the time, the penalties, whether she was inside
the time allowed, and her time against his own in words: "Smartly done, sir" inside it, "A fair
time, sir, though it can be done quicker" within 15 per cent, "Slow, sir" beyond.

## The result and the grade

A trial is **accomplished** when she finishes inside the time allowed with every mark rounded.
An accomplished trial is graded by her time, penalties included, against par:

- **highly creditable:** at or inside par, with no touches;
- **creditable:** within 15% of par;
- **satisfactory:** anything else inside the time allowed.

A trial finished outside the time allowed is not accomplished. `course` shows the result once she
has finished.

Next: [Boarding the hoy](boarding.md).
