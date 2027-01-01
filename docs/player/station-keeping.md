[Player guide](README.md) › Keeping station

# Keeping station

In the game: `help station` (or `help match`, `help chase`), and `help watch` for what the watch
makes of each vessel.

A captain under way often wants one thing of another vessel: keep pace with her, keep a place on
her, close on her, or open the distance from her. He says so in words, and the master works the
sails to do it. The captain does not have to trim the canvas himself, rung by rung.

Try it on the hoy (`npm start hoy`; see [Boarding the hoy](boarding.md)).

## Naming the vessel

Name her ("the hoy"), or say "her". "Her" means the vessel being boarded if there is one; else
the vessel you named last, in an order or a question ("what do you make of the Vigilante?"), for
ten minutes while she is in sight; else the vessel the master is already keeping station on;
else the vessel the guns are laid on; else the only vessel in sight. With one vessel in sight,
"close on her" needs nothing more. The same "her" serves the guns' orders: "fire a warning shot
across her bows" just after you named the Marie-Jeanne is at her.

When the vessel is not plain, the master names the vessels he can see, so you can name one:

- "Her" with more than one in sight, and none being boarded, named lately, kept station on or
  under our guns: "Which vessel,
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
`how fast is she going`, `what is her course and speed`, `what is the hoy doing`, `what range is
the hoy at?`. "Her" and "she" mean the vessel when only one could be meant, and `what's the range?`
asks of that vessel.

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
  This is a sail order: the helm stays yours. The master gives the ship the vessel's speed
  through the water, as the watch has it, and nothing more. He holds no distance from her and
  takes no notice of the course you steer: steering three points off her course you still make
  her speed, and so drop astern of her. The watch has her speed to about a quarter of a knot, so
  beside her the ship may slide ahead or astern by a few metres a minute (in play, under four).
  Correct it with "half a knot over her" for a minute, or give him a place to keep ("keep station
  on her beam").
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
  The two orders together: her course on the helm, her speed in the sails. You stay about where
  you are from her, sliding slowly, since no distance is held. To come alongside by hand from
  there, give a small helm order toward her ("starboard 5"): the helm is yours again, he goes on
  matching her speed, and you close on her.
- **A knot over her speed, or under it.** `give us a knot on the hoy`, `give me half a knot on
  her`, `a knot faster than the hoy`, `gain on her at half a knot`, `draw ahead of her at half a
  knot`, `forereach on her by a knot`, `her speed and a knot over`. Under: `give the hoy a knot on
  us`, `half a knot slower than her`, `a knot less than the hoy`, `let her gain half a knot on us`,
  `drop astern of her at a knot`, `her speed less half a knot`.
  This is matching her speed with an amount added or taken away. It is a sail order, and the helm
  stays yours. The master holds no distance: he makes her speed through the water, plus or minus
  the amount, so on her course you gain on her or drop back at that rate for as long as the order
  stands. He says it back as he understood it: "A knot over the hoy's speed, aye aye, sir." When
  you are where you want to be, `match her speed` takes the amount off. Give it a little before
  you are there: the knot takes a minute or more to come off.
  It differs from `close on the hoy at a knot`. Closing is an order he cons: he takes the helm,
  steers for her and stops at a distance. A knot on her leaves the helm with
  you and stops nowhere.
- **A speed of our own.** `full and by at one knot`, `steer SSE at 3 knots` (a course and a speed at once), `make four knots`, `give me five knots`, `hold six knots`, `keep her at
  four knots`, `slow to three knots`, `reduce speed to four knots`. Ordered while she lies hove to, he fills her away first,
  as he does for a sail order.
  No vessel is named. The master holds that speed through the water with the sails, by the same
  means as he matches a vessel's: sail made or shortened by his table, and sails spilled for the
  rest. The helm stays yours.
  **It takes minutes.** She has to lose her way through the water, and nothing but the water takes it
  off her. From eight or nine knots the brig is down to four in one to two and a half minutes, a
  frigate in four or five; from four to three, or three to two, less. When the speed is most of a
  knot or more from what she has, he says so ("She'll be a few minutes losing her way: I'll tell you
  when she's down to it"), and reports when she is there: "She's down to four knots, sir." The
  report does not stop the game.
  If she cannot do it he says that instead: "She'll not make 13 knots, sir, under all the sail
  she'll bear." or "I cannot hold her under three knots on this course and keep her handy, sir. If
  you want the way off her, I'd heave to." That last is mostly with the wind well aft: the yards
  cannot be braced far enough round to spill it.
- **Keep station on her.** `keep station two cables astern of the hoy`, `keep station on her lee
  beam, half a cable off`, `take station on the hoy's weather quarter`, `keep station a cable on
  her starboard bow`.
  The master cons: he steers and works the sails. A station astern is on her track, so when she
  turns you turn where she turned. The others are fixed on her: ahead, on her bow, abeam, on her
  quarter. The side can be starboard, larboard, lee or weather; lee and weather are taken from the
  wind when you give the order. No side named, the side you are on. No distance named, a cable.
  From the wrong side of her he passes under her stern, never across her bows.
- **Close her and run parallel to her.** `close with the hoy to 2 cables running parallel to her`,
  `close the brig and run parallel to her at a cable and a half`, `run alongside her at 2 cables`,
  `lie parallel to the brig at a cable`, `range up abeam of her`. A station on her beam, on the side
  you are on, at the distance you name, or a cable. He closes her, then keeps her course and her
  speed beside her. Without a distance, `run parallel to her` is her course only, and
  `run alongside her` is laying her aboard.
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
  He closes at the rate you give, then holds the station he has reached and says so: "Closed to a
  cable of the hoy, sir." Over the last ten cables he works round her to where he will end:
  - **Any vessel but an armed enemy** (the hoy, our cutter, a merchant, a prize, a struck ship):
    with her on his beam, alongside her as she goes.
  - **An armed enemy** (another nation's ship with guns, or the ship our guns are fighting): on her
    quarter, abaft the arc her broadside bears in (from four points before her beam to four points
    abaft it). If he is already abaft that arc he closes from there. Inside her arc and her guns'
    reach he does not go about, and he keeps her at least four points off his bow and stern, so she
    cannot rake him. On her lee quarter he lies a little nearer her beam than he means to, because
    working up to windward would point his bow at her.

  No rate given, he goes as fast as the sail he
  judges safe allows, easing to half a knot over the last three cables. No distance given, he
  stops at a cable. "Make for the hoy" while she is under way means the same: steering for where
  she is now would never fetch her.
- **Make for a ship.** `make for the brig`, `steer for the strange sail`, `head for her`.
  A ship under way is chased, not kept station on. The master steers for her as she goes, beating
  up to her if she is to windward, and makes the sail his orders allow. He says "We're up with the
  brig, sir: a cable off" when he has closed to a cable, and gives you back the helm. Against a
  ship crossing ahead this curves round astern of her and takes longer than it need.
- **Intercept her.** `intercept the brig`, `cut her off`, `head off the strange sail`.
  He steers instead for the point where the two of you would meet, worked from her course and
  speed as the watch has them and the best speed he can make toward her. He works it again as she
  alters. Inside three cables he steers for her, as in making for her. In a trial at sea it took
  seventeen minutes against twenty-one for `make for` with a ship two miles off crossing at six
  knots. If she is faster on her course than he can follow, he says so: "She's the faster ship on
  that course, sir: we'll not head her off so. I can make for her, and hope she alters." A mark,
  or a boat lying still, is simply made for.
- **Where you would meet is dead to windward** (inside the angle she can sail close-hauled): the master
  says once, "She's dead to windward of where we'd meet, sir: we'll beat up to her, and she'll likely
  have gone about by then", and beats up to it.
- **When she draws ahead** in either chase, faster on her course than our best, so that no meeting
  point is left: he says "She's drawing ahead of us, sir" once, and again only when she has opened the
  range by another half mile ("She's still drawing ahead of us, sir: 2.5 miles off now"). When an enemy you are chasing or
  closing has got beyond your guns, and the range has opened two cables over a quarter of an hour or more, he says
  "we shan't come up with her", and why if she lies closer to the wind than you can. When you have
  been after her half an hour, out of your carronades' reach, and are no nearer, he says so once:
  "We've been half an hour after the brig, sir, and we're no nearer her". He keeps the
  chase going: it is yours to change.
- **When she is lost in fog** during either chase, the master says once that he has lost sight of
  her and stands on for where she would be by her last course and speed. Seen again, he says so
  and works on her as before. Neither order is given about a ship out of sight (see
  [Sight](sight.md)).
- **Separate from her.** `separate from the hoy at 1 knot until 3 cables off`, `open the distance
  from the hoy`, `draw off from her`, `haul off from the hoy to 3 cables`, `stand off from the hoy`.
  The reverse of closing: "Three cables off the hoy, sir." No distance given, he opens it as far as
  her signal flags can still be read by glass, broadside on, in the weather of the moment: some three
  and a third miles in clear air, nearer in haze or fog. There he keeps station: "3.34 miles off the
  hoy, sir: as far as her flags can be read by glass."
- **A helm order ends any of these.** Steering a course, tacking or wearing, or any order for the
  helm, belays making for her, intercepting her, closing, separating and keeping station alike: the
  helm is yours again.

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
  Still coming up with her, or with his station on her, he says "I must make sail to close the
  hoy, sir".
  These reports do not stop the game, and he does not ask leave. He takes a plan of whole sails
  before one that needs a reef: whole topsails are set from bare poles in about three minutes, a
  reefed plan takes about a quarter of an hour.
- **He takes the drive out of her sails in one of two ways,** and does not take sail in while it will
  serve.
  - **He eases every sail alike.** The yards are checked in and the sheets eased off, each by the same
    part of the way to where the sail would lift and shake. The sails forward, which pay her head off,
    and those aft, which bring her to the wind, lose the same part of their pull, so she steers as
    easily as before. It gives any speed down to about a third of her best. With the wind abaft the
    beam a sheet cannot spill, so if she must go much slower he lets the fore-and-aft sheets fly and
    works her with the braces. This is his way in a brig, a gun-brig or any vessel with no mizzen, and
    in a frigate wherever his other way does not reach, as it does not close-hauled.
  - **He shivers or backs whole sails, by his table** (a frigate). For each sail plan, wind and point
    of sail his table has a ladder: sets of sails shivered, let fly or laid aback, half a knot or so
    apart, each tried at sea and found to leave her in balance.

  Asked a speed he goes straight to what gives it, and the hands take about ten seconds at the braces.
  Far from the speed he eases more than holding it needs, and fills again as she comes to it. In a
  steady breeze he then holds her within a quarter of a knot or so; in the gusts of force 5, half.
- **He corrects himself by what she does.** He keeps one figure of his own: how she compares today
  with his table, or with his rule for easing her. He moves it only when she is steady: little helm
  on, his last change well past, her speed nearly settled. He allows for the wind he has felt over
  the last half minute.
- **When he takes in sail for it.** At the order, if what is set gives several knots more than you
  asked ("I must shorten sail to hold the speed, sir: topsails"). Later, if she has been eased so far
  that everything shakes for three minutes, or if she will go no slower and whole sails can come in.
  He leaves the driver (the boom mainsail, or the spanker) as it is: with it off her she falls off.
- **He does not reef to hold a speed while easing her will do.** A reef is a quarter of an hour's work
  in which the hands can do nothing else, and as long again to shake out. When she is eased all she
  will go, has settled, and is still half a knot or more too fast, he says how slow he can hold her:
  "I cannot hold her under three knots on this course and keep her handy, sir. If you want the way off
  her, I'd heave to." If you leave the order standing he weighs a reef two and a half minutes after:
  a reef in one topsail, a reef in all of them, or the next plan down, each by how far off the speed
  she would be while the hands are at it and for a quarter of an hour after.
- **A set that proves heavy on the helm is given up.** His table is made in steady trials. If she
  carries more than fifteen degrees of helm on a set for twenty seconds, on a steady course, or her
  head goes from her course with the wheel hard over, he does not use that set again until the wind or
  the course has changed by a point. In the second case he eases every sail alike from then on.
- **No distance is held.** See "Match her speed" above. He measures nothing from the vessel but
  her speed.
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
- **By a vessel nearly stopped, he heaves to.** Keeping station on a vessel that makes less than
  about a knot (rather more in a fresh wind), no spilling will hold your ship slow enough. He
  heaves to a little before he reaches his station and says "I'll heave her to, sir, and let the
  Marie-Jeanne draw ahead." When she has drawn half a cable ahead of him he fills and closes her
  again, and says nothing of it. Expect to lie within a cable or so of the station, not on it.
  With his station to windward of him he must beat back to it, and may be two cables off or more
  while he does. He does not do it on an armed enemy, nor with one in sight within a mile: there
  he keeps way on her.
- **He close-reefs for her if he must.** "She'll not go slow enough under the least of her canvas,
  sir: I'll close-reef the topsails."
- **A merchant who takes you for a friend and comes to you** keeps station a cable astern of you.
  Order station on her, and once you are within two cables she gives that up and holds her own
  course, so that the two of you are not steering by each other. She points higher than you do; for
  your company she sails a point freer than you can lie.
- **By a vessel lying still** (the hoy once taken, say), he cannot lie still with her under sail.
  When he reaches the station he says so and heaves to.
- **If the vessel he follows lowers her sails ahead of him,** he sees it at once and heaves to
  where he is: "The cutter lies to, sir: I'll heave to here, astern of her." Heaving to is the
  quickest way to stop a ship, and from five knots she still carries her way for more than a
  cable, so a station two cables astern leaves her about half a cable short of the vessel. The
  order stands while she lies there.
- **By a ship lying to,** a prize under bare poles, say, he heaves to near his station. Hove to we drop
  down the wind faster than she does, so every half hour or so he fills and stands back. He says so the
  first time: "We've dropped away from Marie-Jeanne, sir: I'll fill and stand back to our station."
- **A boat of ours in his way** that cannot keep clear of the ship (lying to, pulling, or in
  irons): he bears up or luffs to pass her, says so ("Bearing up to clear the cutter, sir."), and
  takes up his station again once she is past ([The ship's boats](boats.md)).
- **From hove to.** An order he cons (a station, close, separate, follow her motions) given while
  you lie hove to trims the yards again and gets her under way. Matching her speed does not: that
  leaves the helm, and the heaving to, with you.

## Closing her from far off

Ordered to close a vessel, he steers for where she will be, on one course, and alters it if she does. Only over the last ten
cables does he work round to the side of her he means to end on.

## Closing her from ahead, and she coming on

Ordered to close a vessel that lies abaft our beam and is coming on toward us, he lets her come up
rather than creep back along her course. He looks every five minutes whether the range is coming down.
If it is not, he gives up waiting and goes to her.
- **Holding the weather gauge of her,** he keeps her course with steerage way and no more, and she
  comes up with us. Lying slow he sags to leeward, so by the time she is up the gauge may be lost.
- **To leeward of her,** he wears or tacks and stands toward her, then turns again as she passes.

He closes her as usual once she is within a cable and a half of the distance he is closing to, or no
longer coming on. This is for your own close only: station keeping, and the other ships' masters,
go on as before.

**An enemy coming up fast astern, on our own course,** is let come whichever side the wind is. This
holds when you order her closed, kept on our beam, or laid aboard. If she will be up with us within
twenty minutes, he takes her course, eases sail to go a little slower than she does, and keeps to
the side of her track we are on: "She's coming up astern of us, sir. I'll take her course, at six
knots, and let her come up on our larboard side." He says it once for an
order. When she is nearly abreast, or puts her helm over to cross our stern, he goes on with what
you ordered, and within reach of her guns he does not begin it again. A ship ahead of us, or
crossing us on our beam, is not coming up astern, and he works to her as he always did. He does not turn back to meet her, which would show her our bows and send
the two ships past each other at the speed of both.

## Working against a ship

Four orders for the master in action (the-masters-close-orders.md):

- **Take the weather gauge.** `take the weather gauge of the brig`, `get to windward of her`, `gain the
  wind of her`, with a distance if you like (`at four cables`). He keeps station directly to windward
  of her, three cables off unless you name a distance, beating up to it if he must, and says "We have
  the weather gauge of the brig, sir: three cables to windward of her" when he is there. He keeps it,
  as a station, until your next order. The ship to windward chooses when to bear down, and her smoke
  blows clear of her guns.
- **Keep her on our beam.** `keep her on our beam`, `keep the brig abeam`, `hold her on our beam at
  two cables`. Station on her beam, on the side we are on now, a cable off unless you name a distance:
  every gun of the broadside bears there. `range up on her beam`, `come up on the brig's weather beam`
  and `range up on her lee beam at half a cable` say the same, on the side you name.
- **Cross her stern and rake her.** `cross her stern and rake her`, `rake her`, `cross the brig's
  stern`, `bear up and rake her`. He works round onto her quarter on the side we are on, never across her bows, comes up a
  cable and a half out just abaft her stern, then crosses her wake half a cable under it and runs on
  to her other side. With the guns run out and our own colours flying, they fire as they bear as he
  crosses, down her length from aft; otherwise he says why not, and you may order them. "We've crossed
  her stern, sir" when he is across, and he holds that course. If she turns and puts us on her other
  side before he has turned across her wake, he works round onto the quarter we are now on: we have
  not crossed her stern until he has. Only an enemy is raked: "She's no enemy of ours, sir." Under
  two and a half knots of way he will not try it, for she would lose her way in the turn: "We've only
  one and a half knots of way on her, sir: too little to turn across her stern. Let her gather way
  first." While he is about it, he does not ask whether to turn away from being raked by her.
- **Yaw.** `yaw`, `yaw to bring the guns to bear`, `yaw and fire on the brig`. Chasing a ship that
  lies forward of the beam, he turns her until the ship lies abeam, the guns firing as they bear, and
  the moment every gun of that side that was loaded has fired he puts the helm over and comes back:
  to the course or the wind she was steering, hove to again, the chase taken up again, or his
  station on her. "The starboard guns have fired, sir. I'll come back to N." It loses a little ground
  each time. If the guns have not all fired half a minute after she lies abeam, he brings her back
  anyway and says how many would fire. With no ship named, it is the one the guns are laid on. At
  quarters only, with guns on that side loaded and run out. If she already lies on the beam, he says
  so; if the turn would put her inside the wind, he says she will not lie that course. When the side
  she lies on cannot fire on her by a yaw (no gun of it loaded and run out, beyond its reach, or a turn
  she will not lie) and the other broadside can, he yaws the wider way to bring that one to bear and
  says why: "None of the starboard guns is loaded and run out, sir, so I'll yaw her to E by S to bring
  the larboard broadside to bear instead". He refuses only when neither side will do.

Keeping station on an armed enemy or closing her, at quarters, he never lets her lose the way she needs to
answer her helm: he carries fighting sail (topsails) at least, and keeps three knots or more. Where her
station would need less, he sheers off her course, up to eight points, rather than slow, and comes back
to it. On a merchant or a prize he keeps her pace as usual, and lies to with her if she lies to.

When the master warns of a rake and you say `turn away`, the turn is for the minute: then he takes up
his station again, and if she rakes you as he does it he says so and does not ask again. With no station, he comes back to what she was doing (lying to, her course, or full and by), but
not until doing it would no longer have her raked again: till then he keeps the enemy abeam.

## Lost in fog

If the ship you keep station on is lost to sight, the master says "I've lost the Vigilante in the fog,
sir", and keeps his station on where she would be if she held her last course and speed. He knows no
more than the ship's book: if she turns away unseen, he does not turn with her. When she is seen
again he says "The Vigilante in sight again, sir", and keeps station on her as she is. (The same as a
chase: "make for" or "intercept" a ship lost in fog.)

## What ends it

Each order stands until another ends it. A helm order (a course, a turn, tack, wear) ends the
ones he cons and leaves the helm to you; he fills every sail he spilled. It ends his steering of
her course as well, and leaves his matching of her speed. Any sail order ends every station
order but a close, and leaves his steering of her course. A yes to an officer's offer to work a
sail ("Shall we clew up the main topgallant?") does not: the station goes on as a close does, the
sail then yours. Matching her speed leaves your helm
orders alone.

A close goes on under a sail order (`close the Vigilante`, then `crack on`, `make all plain sail`,
or `reduce to topsails`). The sail is then yours: he steers for her under it, and
neither makes, shortens nor spills sail himself, so near the end he may overrun her unless you take
some in. A helm order still ends the close. Chasing her by `intercept the brig` is not touched by a
sail order either: he goes on steering for where you will meet.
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
