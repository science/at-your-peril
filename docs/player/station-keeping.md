[Player guide](README.md) › Keeping station

# Keeping station

In the game: `help station` (or `help match`, `help chase`), and `help watch` for what the watch
makes of each vessel.

A captain under way often wants one thing of another vessel: keep pace with her, keep a place on
her, close on her, or open the distance from her. He says so in words, and the master works the
sails to do it. The captain does not have to trim the canvas himself, rung by rung.

Try it on the hoy (`npm start hoy`; see [Boarding the hoy](boarding.md)).

## Naming the vessel

Name her ("the hoy"), or say "her". "Her" means the vessel being boarded if there is one, else
the vessel the master is already keeping station on, else the only vessel in sight. With one
vessel in sight, "close on her" needs nothing more.

When the vessel is not plain, the master names the vessels he can see, so you can name one:

- "Her" with more than one in sight, and none being boarded or kept station on: "Which vessel,
  sir, the hoy or the cutter?"
- A vessel he cannot see ("close on the ketch"): the same question. With only one in sight, "Which
  vessel, sir? I see only the hoy." With none, "I see no vessel hereabouts, sir."
- A buoy or a mark boat is no vessel to keep station on. Read by Jev or Claude, he says so and
  asks which vessel; offline, the order is not taken.

The same goes for laying a vessel aboard.

## The watch on vessels

The watch follows every vessel in sight from the moment she is seen. It does this whether or not
you have given any order about her. The lookouts see her. The deck takes her bearing by compass
and her range by the angle of her masthead every five seconds, and works her course and speed
from those sightings. The master says the figure.

So when you give an order about a vessel, the master usually has her figure already, and he says
it in his answer: "Match the hoy's speed, aye aye, sir. I make her four knots, steering W by N."
He begins his sail work in the same moment.

**How long a first figure takes.** The further off she is, the coarser each sighting, and the
longer the watch needs before the figure is good to a quarter of a knot:

- within seven cables: 45 seconds
- at a mile: a minute
- at two miles: a minute and three quarters
- at three miles: about two and a half minutes
- at four miles: about three and a half minutes

**An order given sooner than that is taken all the same.** He says how long he needs: "Match the
hoy's speed, aye aye, sir. I shall have her course and speed in half a minute." He holds the sail
as it is until then, and when he has her he says so ("I make the hoy four knots, sir, steering
W by N.") and acts.

**You can ask at any time.** `what do you make of the hoy?` is a question, not an order. The
answer says how she bears, how far off she is, and the figure: "The hoy bears W by N, right
ahead, 2 cables off, sir. I make her four knots, steering W by N." Before there is a figure the
last sentence gives the wait. Other ways to ask: `where is the hoy`, `how does the hoy bear`,
`how fast is she going`, `what is her course and speed`, `what is the hoy doing`. "Her" and "she"
mean the vessel when only one could be meant.

**He does not repeat himself.** If he gave you a figure for her within the last two minutes and
it has not changed, a new order about her is answered without it. A change of more than a quarter
of a knot, or of a point of course, has him say it again.

**The figure lags.** It is a straight track through the last minute and a half of sightings
(longer when she is far off). When she turns or changes speed, the figure follows over that time.
A vessel that has just slipped and is gathering way reads slow for the first minute or two.

**When the watch on her ends.** A vessel lost from sight, or made fast alongside, is dropped. If
she comes in sight again the watch on her begins again from nothing.

## The orders

- **Match her speed.** `match speed with the hoy`, `match her speed`, `keep pace with the hoy`,
  `keep company with her`, `set sails to match speed with the hoy`.
  This is a sail order: the helm stays yours. The master keeps her where she is fore and aft,
  measured along your own heading. A vessel abeam stays abeam; one astern stays as far astern.
  Steer toward her and you close on a steady bearing, which brings you alongside.
- **Match her course.** `match course with the hoy`, `match her course`, `steer her course`,
  `steer the hoy's course`, `steer the same course as the hoy`, `sail parallel to her`.
  This is a helm order: the sail stays as you have it. The master makes out the course she is
  steering and puts the helm on it. He steers after her at once, and names her course when she
  is steady on it: "Steering the hoy's course, sir: W by N." When she alters he follows her round
  and says so once she has settled: "The hoy bears away, sir. I follow her: W." (or "hauls her
  wind", when she turns toward the wind). These reports do not stop the game.
  It keeps no station. Sailing her course faster than she does, you draw ahead of her on a
  parallel track; slower, you drop astern. If her course lies closer to the wind than your ship
  will, he keeps her full and by on that side and tells you: "The hoy lies closer to the wind than
  we can, sir. Full and by: NW."
- **Match her course and speed.** `match course and speed with the hoy`, `match her course and
  speed`, `match speed and course with the hoy`.
  The two orders together: her course on the helm, her speed in the sails. You stay where you
  are from her. To come alongside by hand from there, give a small helm order toward her
  ("starboard 5"): the helm is yours again, he goes on matching her speed, and you close on a
  steady bearing.
- **A knot over her speed, or under it.** `give us a knot on the hoy`, `give me half a knot on
  her`, `a knot faster than the hoy`, `gain on her at half a knot`, `draw ahead of her at half a
  knot`, `forereach on her by a knot`, `her speed and a knot over`. Under: `give the hoy a knot on
  us`, `half a knot slower than her`, `a knot less than the hoy`, `let her gain half a knot on us`,
  `drop astern of her at a knot`, `her speed less half a knot`.
  This is matching her speed with an amount added or taken away. It is a sail order, and the helm
  stays yours. The master holds no distance: he makes her speed along your heading, plus or minus
  the amount, so you gain on her or drop back at that rate for as long as the order stands. He
  says it back as he understood it: "A knot over the hoy's speed, aye aye, sir." When you are
  where you want to be, `match her speed` holds the distance you have reached.
  It differs from `close on the hoy at a knot`. Closing is an order he cons: he takes the helm,
  steers along the line of bearing and stops at a distance. A knot on her leaves the helm with
  you and stops nowhere.
- **A speed of our own.** `make four knots`, `give me five knots`, `hold six knots`, `keep her at
  four knots`, `slow to three knots`, `reduce speed to four knots`.
  No vessel is named. The master holds that speed through the water with the sails, by the same
  means as he matches a vessel's: sail made or shortened by his table, and sails spilled for the
  rest. The helm stays yours. If she cannot do it he says so: "She'll not make 13 knots, sir,
  under all the sail she'll bear." or "She'll not go as slow as one knot, sir, even with every
  sail spilled."
- **Keep station on her.** `keep station two cables astern of the hoy`, `keep station on her lee
  beam, half a cable off`, `take station on the hoy's weather quarter`, `keep station a cable on
  her starboard bow`.
  The master cons: he steers and works the sails. A station astern is on her track, so when she
  turns you turn where she turned. The others are fixed on her: ahead, on her bow, abeam, on her
  quarter. The side can be starboard, larboard, lee or weather; lee and weather are taken from the
  wind when you give the order. No side named, the side you are on. No distance named, a cable.
  From the wrong side of her he passes under her stern, never across her bows.
  Changing the speed asked of the same vessel ("give us half a knot on her", then "match her
  speed") does not begin his work again: he goes on from the sails as he has them spilled. See
  "One speed order after another" below.
  `follow the hoy` (or `follow her`, `follow in her wake`) is this order with the station two
  cables astern: the master cons. Add a distance to change it: `follow the hoy a cable astern`.
- **Follow her motions.** `follow her motions`, `follow the cutter's motions`, `follow the motions
  of the cutter`, `follow her motions, two cables astern`.
  A station astern in her wake again, but the helm goes to the officer of the watch and only the
  speed stays with the master. The officer of the watch is about thirty seconds late with the
  helm. On a steady course that makes no difference. When she turns, he stands on past her
  turning point (at four knots, some sixty metres) before he puts the helm over, and then works
  back into her wake. The master, given `keep station astern`, turns where she turned.
  The distance astern is the one you name. If you name none it is the master's distance, when he
  is already keeping station astern of her, and otherwise the distance she is at when you give
  the order, to the nearest quarter cable and no less than a cable.
  The words must include "motions": "follow the hoy two cables astern" is the master's station.
- **Close on her.** `close on the hoy at a knot until a cable off`, `close her to half musket
  shot`, `chase the hoy`, `give chase`, `close up on her to 200 yards`.
  He closes along the line of bearing at the rate you give, then holds the station he has reached
  and says so: "Closed to a cable of the hoy, sir." No rate given, he goes as fast as the sail he
  judges safe allows, easing to half a knot over the last three cables. No distance given, he
  stops at a cable. "Make for the hoy" while she is under way means the same: steering for where
  she is now would never fetch her.
- **Separate from her.** `separate from the hoy at 1 knot until 3 cables off`, `open the distance
  from the hoy`, `draw off from her`, `haul off from the hoy to 3 cables`, `stand off from the hoy`.
  The reverse of closing: "Three cables off the hoy, sir." No distance given, he goes on opening
  it until you give another order.

## Distances

Cables (a tenth of a sea mile, about 185 m), yards and miles, or the period's words:

- half pistol shot: 20 m
- pistol shot: 40 m
- half musket shot: 90 m
- hail (within hail): 150 m
- musket shot: 180 m
- point blank: 275 m
- gunshot: 750 m

Rates and amounts of speed are in knots: "a knot", "half a knot", "a quarter of a knot", "1.5
knots".

## How the master does it

- **He has her figure from the watch.** See "The watch on vessels" above. With a figure in hand
  he acts on the order at once. Without one he holds the sail as it is until the watch has her,
  then tells you what he makes of her: "I make the hoy four knots, sir, steering W." If she is
  barely moving he says "The hoy is making next to no way, sir."
- **One speed order after another.** Matching her speed, a knot over or under her speed, and a
  speed of your own are all speed orders: the master holds a speed with the sails and the helm
  stays yours. When one of them follows another, in any order, he does not begin again. The
  sails stay spilled as he has them. He judges the new speed at once, without first waiting out
  the half minute he allows after a change of sail. Before this, "match her speed" given after
  "make five knots" filled every sail he had spilled and the ship ran on while he started over.
  Your own sail order still takes the sails back: "set topsails" or "fill the sails" ends his
  speed work and he fills what he spilled.
- **He chooses the sail by his table.** The master has a table of the speed each sail plan gives
  her, for each strength of wind and each angle to it. Once he has the vessel's figure he compares
  the speed wanted with what the sail in hand gives. If the sail in hand gives too little, he
  orders at once the smallest plan that gives the speed with a knot to spare, and says so: "I must
  make sail to keep pace with the hoy, sir: topsails." If it gives far more than he could lose by
  spilling, he shortens to that plan: "I must shorten sail not to overrun the hoy, sir: topsails."
  These reports do not stop the game, and he does not ask leave. He takes a plan of whole sails
  before one that needs a reef: whole topsails are set from bare poles in about three minutes, a
  reefed plan takes about a quarter of an hour.
- **He trims the rest by spilling.** The spare knot he loses by spilling sails, in this order: the
  mizzen topsail shivered, then backed; the main topsail shivered; the spanker's sheet let fly;
  the fore topsail shivered; the staysails' sheets let fly; the headsails' sheets let fly. Each
  yard takes about ten seconds to brace round, and the ship a minute or two to answer, so he
  changes one thing and waits to see what it gave. If he finds he has held three or more of these
  spilled for about three minutes, and a smaller plan gives the speed, he shortens sail to it
  instead of going on with half his canvas shaking. With everything spilled and still too fast,
  he shortens sail again, or tells you she will overrun.
- **The distance he holds is the one at the order.** Matching her speed, he measures how far ahead
  or astern of her you were at the moment you gave the order, and works back to it if the ship
  ran on or dropped back while the sail was changing. He corrects at no more than a knot, so half
  a cable lost takes about a minute and a half to regain.
- **Closing on her, the sail is for getting there until he is nearly there.** `close on the hoy`
  with no rate lets him gain up to four knots on her, and far off he may make sail for that. About
  four minutes before he would reach the station he chooses the sail again, this time for her
  speed, and shortens if he must. This is the same rule as laying her aboard
  ([Boarding the hoy](boarding.md)). A station kept (astern, on her beam) is never far enough off
  to want more than her speed and a knot or two, so there he chooses for her speed from the start.
- **He keeps within what is safe.** He never sets more sail than he judges she can carry, and
  never shivers canvas in a wind that would split it. If he cannot keep up: "The hoy has the heels
  of us, sir, under all the sail she'll bear." If he cannot slow enough: "We'll overrun the hoy,
  sir, even with every sail spilled."
- **By a vessel lying still** (the hoy once taken, say), he cannot lie still with her under sail.
  When he reaches the station he says so and heaves to.
- **If the vessel he follows lowers her sails ahead of him,** he sees it at once and heaves to
  where he is: "The cutter lies to, sir: I'll heave to here, astern of her." Heaving to is the
  quickest way to stop a ship, and from five knots she still carries her way for more than a
  cable, so a station two cables astern leaves her about half a cable short of the vessel. The
  order stands while she lies there.
- **From hove to.** An order he cons (a station, close, separate, follow her motions) given while
  you lie hove to trims the yards again and gets her under way. Matching her speed does not: that
  leaves the helm, and the heaving to, with you.

## What ends it

Each order stands until another ends it. A helm order (a course, a turn, tack, wear) ends the
ones he cons and leaves the helm to you; he fills every sail he spilled. It ends his steering of
her course as well, and leaves his matching of her speed. Any sail order ends every station
order, and leaves his steering of her course. Matching her speed leaves your helm orders alone.
A speed of our own is a sail order as well: any other sail order ends it, and it ends his matching
of a vessel's speed.
"Lay her aboard" and "heave to" end a station too, his steering of her course, and a speed of
our own. If she is
lashed alongside or lost from sight, his work is done; so it is when your own boat, kept station
on, is hoisted in.

A sail worked by hand counts as a sail order here: `shiver the main topsail`, `back the mizzen
topsail`, `spill the sails` or `fill the sails` ends a station, and the sail you named stays as
you ordered it while the ones he had spilled are filled.

An order that ends his work says so in its answer, so that nothing stops without your knowing:
"Aye aye, sir. I leave off keeping station on the hoy.", "Aye aye, sir: plain sail. All hands to
make sail. I leave off matching the hoy's speed.", "Heave to, aye aye, sir. I leave off steering
the hoy's course and matching her speed." New work on a vessel given in place of the old (a
station in place of laying her aboard, say) does not say it: its own answer says what he will do.

While he keeps station the master does not speak of the sail she carries, and the vessel is
expected to be close: the officers do not warn of her, but the officer of the watch still cries
out if the hulls are about to touch.

`status` shows the order, for example "Orders: keep station on the hoy's larboard beam, half a
cable off". In the god view the station is drawn as a ring with a line from the ship, and the
master's reckoning of the vessel as a ring and arrow beside her true place. The "watch on
vessels" layer draws the same ring and arrow for every vessel the watch has a figure for, and
beside a vessel it has no figure for yet, the seconds still wanted
([The god view](god-view.md)).
