# The Chart Book (T314)

Status: **go-ahead given by the user on the evening of 2026-12-31** (through the coordinator: build level 3 tonight, the book being part of it). The user's own words are in
`decisions.md`, 2026-12-31, "levels 2 and 3", and in ticket T314. What was built, and how it differs from this, is at the end.

The captain has one chart today, of the few miles round him. He is to have a book of them: an index, the close chart he has now, and wider sheets behind it, out to the whole
Channel. On any sheet he can lay off a passage and read its miles and its hours, and keep several side by side to compare.

**The close chart does not change.** It opens as it did, with the same tools. The book is put round it.

## 1. Where the coast and the soundings come from

**EMODnet's digital bathymetry, the 2024 edition.** It is the source the bay of Saint-Brieuc is already built from. It is a grid of depths over all European seas, a cell
every 115 metres, measured from the lowest tide. Cells of land are empty, so the edge of the empty cells is the coastline: one source gives both.

- **Licence.** EMODnet's terms of use say: "data products created by EMODnet are owned by the EU and therefore licensed under Creative Commons CC-BY 4.0". That allows copying, altering and publishing, and asks for a
  credit. The credit they ask for is already in `data/coast/ATTRIBUTION.md` and on the public site's credits page.
- **Size.** One sample of the Channel was fetched (48 to 51 N, 7 W to 0.5 W, every 16th cell, 3.1 MB). Its coast, smoothed as an old chart's would be, and about 500 soundings come to 24 KB, or 5 KB compressed. Four
  sheets are about 100 KB. The grid itself is not kept in the repository, only the lines and figures drawn from it.
- **How good it is.** Laid over Natural Earth's coast it agrees, and it is finer: it has the Minquiers, the Roches Douvres and the sands of Mont-Saint-Michel, which Natural Earth has not.

Looked at and not taken:

- **Natural Earth** ("All versions of Natural Earth raster + vector map data found on this website are in the public domain"). A safe second choice for the coast. It has no soundings, and its page says that the data under it have "suspect
  accuracy for certain parts of the world".
- **GSHHG**, a world shoreline, "released under the GNU Lesser General Public License". That licence is written for program libraries, and what it asks of a drawing made from data is not plain. Not used.
- **GEBCO**, a world grid of depths, "placed in the public domain". Cells of about 450 metres, four times as coarse. EMODnet fills its own gaps from it.
- **OpenStreetMap** was ruled out for the bay already: a file made from it must be shared under its own terms.

## 2. The sheets

Each is drawn as the close chart is, in the same inks. Degrees along the edges, a rose, soundings in fathoms, the names of ports and capes written on the land. Few soundings,
because the charts of the 1790s had few: one every few miles, and hardly any beyond sixty fathoms.

- **The close chart,** as now. Level 2's is of the cove, or of the bay.
- **Jersey to Bréhat:** 48° 27' to 49° 21' N, 3° 24' to 1° 54' W. Level 2's wide sheet, and the landfall in level 3.
- **The Lizard to the Start:** 49° 36' to 50° 30' N, 5° 27' to 3° 27' W. Plymouth and Falmouth.
- **Ushant to the Start:** 48° 06' to 50° 30' N, 6° 30' to 3° 0' W. The mouth of the Channel, and level 1's regional view.
- **The Channel from Ushant to Portsmouth:** 47° 54' to 51° 0' N, 7° 0' to 0° 42' W. Jersey, Plymouth and Portsmouth together. At the usual size of window it is about four pixels to a mile.

### The flat plane, and how far it holds

The game's sea is flat. A minute of latitude is a mile, and a minute of longitude is a fixed length, the right one at the level's own latitude. In truth the meridians draw together going north. The
error in miles is about the miles made east times the miles made north, over 6,000:

- **ten miles by ten:** thirty metres;
- **sixty by sixty,** a long day in level 3: six tenths of a mile, which is about the error of an old chart's printed lines;
- **from the fight to Portsmouth,** 233 miles: 4.4 miles out. From Plymouth to Portsmouth, measured from the bay's latitude, the same.

So the plane is good enough to sail a day on, and not to measure the Channel by. Two rules follow:

- **The wide sheets are on Mercator's projection,** as the French charts of the time were. On it a straight line is a steady compass course. Every course and distance on them is worked out on the globe, and never through the plane.
  A mile is 6% longer at the top of the widest sheet than at its foot, so the scale of miles is for the middle, and the tools allow for it.
- **A level that begins at a new landfall has its own origin there.** The error then never grows from one to the next.

Everything the captain or the master has written is kept by latitude and longitude, so it lies in its place against the land on every sheet.

## 3. Opening and turning

- **Three buttons** in a small bar under the tools, with the sheet's name between them: back, *Index*, forward. **Page Up** and **Page Down** turn, and **Alt+I** opens the index. Page Up and Page Down do nothing at the chart today, and Alt+I is free. A paper lying
  open on top keeps them for itself, as it does now.
- **The order:** the index, the close chart, then the sheets that she is on, from the nearest view to the widest, then the rest.
- **The index** has a small picture of each sheet with its name and what it covers, and a mark on those where she is. A click opens one.
- **On every sheet:** her reckoned place and track, the pencil, his lines and his waypoints, and every tool. Each sheet keeps the view he left it in.
- **The places of the level** are left out of a wide sheet till he comes close enough for them to be read. They would lie in a heap.
- **Nothing is marked for him.** The pilot's entry and pool are on no sheet till he has marked them.

## 4. Passages

**What he does.** He takes up the tool *Passage*. He clicks where it begins, which is her own place if he clicks near it, then each point it goes by, and presses Enter or clicks the last point again. Each leg that she cannot lie is laid off at once in boards of thirty miles at most, and Shift
goes the other way round. The passage is pencilled and goes into a list, with its miles and hours.

**Where the hours come from.** The tools he has now give the time at the speed she has this minute (the user's ruling of 2026-12-28), and they still do. That won't serve for a passage: it has many points of sailing and may be for a ship lying at anchor. So a passage goes by what the
master knows of her, which is the game's sail table for her class: her speed at each angle to the wind, in each strength of it, under the most sail she may safely carry. The wind is the one on his chart, as he last had it.
Close to the wind she goes at her speed full and by, on the line that she makes good with her leeway. **Set and drift are shown and not counted.** Nor is the way lost in going about.

**Checked against `mission-3-plan.md`** with a north wind of sixteen knots, by this rule from the tables (that plan's own figure in brackets): the *Pelican* to Plymouth 55 hours (54), to Falmouth 49 (49), to St Helier 24 (25); from St Helier to Plymouth 34 (34), to Portsmouth 45 (44). The
lugger from St Helier to Plymouth 25 (26), to Portsmouth 33 (33).

**A hurt ship.** The tables are of a whole one. What she has lost aloft is known to the master, so her speeds are brought down by it, and she is laid half a point further off the wind. The list says "as she is now, hurt aloft". It is the least certain part: the same
passages come out at 88 hours where the mission's plan had 93, and 33 where it had 42.

**Another vessel.** A box beside the tool says whose passage it is: ours, or any vessel that the officers can speak for. They can speak for:

- **one they have made out** well enough to say what she is. They answer for her *kind*, as they have judged it. If they have judged wrongly the figures are wrong too, and the chart does not say so;
- **one he has been told of,** such as the lugger at Gorey. A level names such vessels and who spoke of them.

Their figures are rounder than our own: speeds to the half knot, and how near the wind she lies to the half point. The passage says "by the master's judgement of such a lugger".

**The list** lies at the left, in the place of his aims and orders while he has the tool in hand or is comparing, so that no sheet is under it. Each line has a name he may change, the vessel, the miles and the hours. He ticks two or three, and they stand side by side, leg by leg. When the wind on the chart changes, all the hours change with it. **No order of merit, no best
one picked out, and no officer says a word about it.**

## 5. Steps

Each is landed by itself, and is played from the page.

- **B1. The book:** index, turning, keys, with the wide sheets' frames empty but for their lines. The close chart first.
- **B2. The coasts:** the script that makes the sheets from EMODnet, and the sheets.
- **B3. The tools on a wide sheet** measure on the globe.
- **B4. What she can do:** the hours of a passage for our ship, hurt or whole, by the tables.
- **B5. The Passage tool and its list,** two or three side by side, kept with the day as his lines are.
- **B6. Another vessel.**
- **B7. Level 1's place on the earth** (see below), and the guide.

Tests: the sums of Mercator's sailing and of a passage by themselves, with the figures above held to an hour or two; the sheets' coasts checked at known capes; and in the browser the book turned, a passage laid and two compared, with the older chart's tests unaltered.

**What could touch a level being played.** The engine, the orders and the chart's own frame are not changed by B1 to B3. B4 adds to what is sent to the page, and nothing to the world. The book is left out of the lessons and the trials, which are in no real place. Mission 2 gets
it with the rest: one small bar more on the page, and the page opens on the same chart as before.

## Chosen, open to the user

1. **The level 1 fight is off Brittany in its words, and south of Plymouth on the globe.** The game gave it the sea trials' position, 50° N 4° 20' W, and no chart was wide enough to show it. I propose to put it at 48° 57' N 4° 6' W, north of Roscoff, if that alters nothing but the figures of latitude and longitude. If it alters
   more it stays, and you decide.
2. **All five sheets are in the book in every level that has one,** as in a real one.
3. **The passage's hours are by the master's knowledge of her,** and not by her speed this minute. The older tools keep to your ruling.
4. **No board is longer than thirty miles,** some five or six hours. Laid in two boards alone, a long beat from Jersey to Plymouth ran ashore in Devon. Near the land they are shorter still (see "As built"). Since the way lost in going about isn't counted, more boards take no longer.
5. **Another vessel's figures may be wrong** when the officers have misjudged her.

6. **The passages laid off at the chart of the bay stay there,** and those of a day at sea stay with the day. I would leave it so until you miss one.
7. **A passage's hours and the plan's are not quite the same** at the chart of the bay. The plan keeps the master's round figures, by which the week is run and its difficulty was set. To make them one would alter the week.

## As built (2026-12-31)

B1 to B7 are built. How it differs from the plan:

- **Level 1 is moved** to 48° 57' N 4° 6' W. Two fights were played at both places, one with real damage: every word said and every figure of the game was the same, but for the latitude and the longitude. One thing to know: a day of level 1 left half-way before this, in which he had marked a waypoint by its latitude and longitude, has that mark in the wrong place when it is taken up again.
- **Level 1's close chart is still open sea.** The coast is on the sheets behind it.
- **The levels with a book** are those laid at a place of their own: the first command, mission 2's levels on the deck page, and the prototypes on the French coast. The trials, the lessons and the levels put nowhere in particular have none.
- **The chart of the bay on the week's mornings has the book too** (2027-01-01). It is the same index and the same sheets, drawn by the cabin's own chart page. The chart of the bay, with the plan by hours, is the book's first page and is drawn as it was: another page lies over it, and the plan is not touched. The tools there are Move, Passage and Fit. The passages go by the day's wind and the master's table of her, and only for our own ship. They are kept with the week, in the career's save when that is next written. They are not carried to the cabin's chart on a day that is played, nor back.
- **No level yet tells him of a vessel that he has not seen.** The place for it is made (`World.toldOf`), and tested. Level 3 is to fill it.
- **A kind the game has no class for** goes by the nearest it has: a ship-sloop by our brig-sloop, a merchant brig by the gun-brig. A corvette goes by the French brig-corvette. For a two-decker the officers give no figures, and she is not in the box.
- **The hurt ship's figures** go by the canvas lost: her speed by the square root of what is left. It is an estimate, and no ship has been sailed to check it.
- **A passage that crosses the land says so** (2027-01-01), in the list, in the comparison and by the pointer: "Crosses the land by Guernsey". It is a fact about the line he ruled, and no advice. It goes by the land as the wide sheets have it, the closest sheet that holds each stretch of the line. Rocks and drying sands are not counted, nor is a port's own shore: up to 3.2 miles of land within four miles of a port that the line begins from or ends at. Every port on the sheets is tested on each bearing from the open sea. With more land than that within the four miles, the line comes from the wrong side, over Jersey to St. Helier, and it is told. The figures are fitted to the sheets: 3 miles of Devon lie under the straight line from the south-east to Plymouth, which goes in by the Sound, and 3.3 of Jersey under one to St. Helier from the east. Land too small for a sheet to show truly is let go.
- **Boards are cut shorter by themselves where a longer one would strike the land.** Two boards become four over the same stretch, and so on, until they clear it or the longer is down to about three miles. Where there is room they stay long. Where the straight line itself lies over the land, no cutting clears it, and the passage says so.
- **Each passage has a line of its own** (2027-01-01): dashed, dotted or both by turns, in a grey pencil or a brown one, with its name once by its end. Six can be told apart; past that the lines are used again.
- **She is called by her own name.** That is the *Pelican* in the first command, the career and the week. The raid and the pilotage trial played by name are the *Albatross*'s, as their opening words say, and so is the box there.
