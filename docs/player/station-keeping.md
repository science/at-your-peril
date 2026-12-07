[Player guide](README.md) › Keeping station

# Keeping station

In the game: `help station` (or `help match`, `help chase`).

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
- **Keep station on her.** `keep station two cables astern of the hoy`, `keep station on her lee
  beam, half a cable off`, `take station on the hoy's weather quarter`, `keep station a cable on
  her starboard bow`.
  The master cons: he steers and works the sails. A station astern is on her track, so when she
  turns you turn where she turned. The others are fixed on her: ahead, on her bow, abeam, on her
  quarter. The side can be starboard, larboard, lee or weather; lee and weather are taken from the
  wind when you give the order. No side named, the side you are on. No distance named, a cable.
  From the wrong side of her he passes under her stern, never across her bows.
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

Rates are in knots: "at a knot", "at half a knot", "at 1.5 knots".

## How the master does it

- **He judges her first.** He takes her bearing and range by eye every few seconds and, after
  about 45 seconds, tells you what he makes of her: "I make the hoy four knots, sir, steering W."
  Until then he holds the sail as it is. His figure lags when she turns or changes speed. If she
  is barely moving he says "The hoy is making next to no way, sir."
- **Small changes are quick, large ones take time.** To lose a little way he shivers the mizzen
  topsail, then backs it, then shivers the main topsail, the spanker and the fore topsail, in that
  order. Each yard takes about ten seconds to brace round, and the ship a minute or two to answer.
  When spilling is not enough, or he has spilled everything and is still too fast, he takes in or
  shakes out a reef, or changes the sail plan, at the hands' own pace.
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
"Lay her aboard" and "heave to" end a station too, and his steering of her course. If she is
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
master's reckoning of the vessel as a ring and arrow beside her true place
([The god view](god-view.md)).
