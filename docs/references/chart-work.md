# Chart Work: the Glass, the Log, Dead Reckoning, Fixes and the Captain's Cabin, 1793–1815

Researched 2026-12-10 for the chart table (`docs/design/the-chart-table.md`), step CT1, and its
models 1 to 4. Model 1 is the captain's station: on deck or below at the chart, with a time on
each class for the trip between them, and orders shouted up from the cabin. Model 2 is the
master's reckoning of the ship's own position: dead reckoning from the compass and the log, with
an allowance for leeway by the period's rule, corrected by a fix whenever two charted marks are in
sight. Model 3 is the chart's record: what is pencilled on the chart, when, and by whom. Model 4
is the pencil and the eraser: marks stay until the captain rubs them out.

The questions: how the ship kept time, and who turned the glass; how often the log was hove and
what was written down; how a master worked his reckoning, and the period's rule for leeway; how a
fix was taken from marks in sight, how precise a compass bearing was, and when the station
pointer came in; where the captain's cabin lay in each kind of ship and how long the trip to it
takes; whether an order given in the cabin could be heard on deck; and how a master kept his
chart, in pencil, with india rubber. The note ends with a list of recommended figures for the
game.

**Unverified** marks a claim seen only in a search result or a catalogue summary. **Secondhand**
marks a claim taken from a later writer who reports an original I have not read. **Estimate**
marks a figure I reasoned out because no source gave it; each says how. Period quotations come
from OCR of scans, with the long s modernised and spelling lightly regularised. Page numbers are
the printed ones, read from the running heads in the OCR text; where the head was unreadable the
section or headword is given instead.

## Main sources

- **Navigation manuals, primary:** John Hamilton Moore, *The New Practical Navigator*, fourteenth
  edition (London, 1800), from the scan at
  [archive.org](https://archive.org/details/bim_eighteenth-century_the-practical-navigator_moore-john-hamilton_1800).
  Used: the log-board and the day's work (pp. 66–67); pricking the ship's place on the chart in
  black-lead pencil and rubbing it out (pp. 121–122, 201); the log hove every hour in King's
  ships (p. 147); the leeway rules and the leeway found from the wake (pp. 170–171); currents
  and tides entered as a course and distance (pp. 173–174); correcting the dead reckoning by an
  observed latitude (p. 176); fixing a danger by bearings in a survey (pp. 268–269).
  Nathaniel Bowditch, *The New American Practical Navigator* (Newburyport, 1802), from
  [archive.org](https://archive.org/details/newamericanpract00bowd): the chapter "Of the
  Log-Line and Half-Minute Glass"; leeway and the Jones–Buckler rules (pp. 238–239); pricking
  off the ship's place with a ruler and compasses; the stationers' advertisements bound at the end.
- **Seamanship and dictionaries, primary (local copies in `docs/references/sources/`):** William
  Falconer, *An Universal Dictionary of the Marine* (1780): LOG, LOG-BOARD, LOG-BOOK, LEE-WAY,
  TRAVERSE-BOARD, WATCH-GLASSES, ALL'S WELL, CABIN, COMPANION. William Hutchinson, *A Treatise on
  Practical Seamanship* (1777): the sections "On Heaving and Marking down the Log every Hour", "On
  Heaving and Marking down the Log, only once in two Hours", "On making Allowance for Leeway" and
  "On Measuring a Ship's Way by the Log" (the page heads of these sections are not legible in the
  OCR). David Steel, *The Elements and Practice of Rigging and Seamanship*, vol. 2 (1794), "The
  Theory of Working Ships", p. 265, on leeway. W. H. Smyth, *The Sailor's Word-Book* (1867):
  BELL, GLASS, FLOGGING THE GLASS, WATCH-GLASSES, LOG-BOARD, TRAVERSE-BOARD, DAY'S WORK,
  DEAD-RECKONING, LEE-WAY, PRICKING HER OFF, AZIMUTH COMPASS, STATION-POINTER, PROTRACTOR,
  TELL-TALE, SKYLIGHT, COMPANION, COMPANION-LADDER, CABIN, SALT-BOX.
- **Memoirs (local copies):** Basil Hall, *Fragments of Voyages and Travels*, first series
  (1831), chapter IX, "Keeping Watch", and chapter XXXII, "Jack's Allowance" (running head
  "Noon on board a Ship of War"): the sentry at the cabin door keeps the half-hour glass.
  W. N. Glascock, *The Naval Service, or Officer's Manual* (1836), vol. 2: the sentry at the
  cabin door of a ten-gun brig. Frederick Marryat, *Frank Mildmay* (1829): a captain on deck
  speaking down through a skylight.
- **The station pointer:** Susanna Fisher, "The Origins of the Station Pointer", *International
  Hydrographic Review* (Monaco), vol. 68, no. 2 (1991), pp. 119–126, read in full from the
  journal's archive
  ([journals.lib.unb.ca](https://journals.lib.unb.ca/index.php/ihr/article/download/23275/27051/0)).
  The volume and pages are from a bibliography entry seen in a search result. Royal Museums
  Greenwich catalogue entries for a station pointer (NAV0633) and an azimuth compass (NAV0288)
  ([rmg.co.uk](https://www.rmg.co.uk/collections/objects/rmgc-object-42500)).
- **The cabin and the ship's layout, secondary:** John Masefield, *Sea Life in Nelson's Time*
  (1905; [Project Gutenberg #70699](https://www.gutenberg.org/ebooks/70699)), chapters on the
  ship and her officers. USS Constitution Museum, "Crew Questions and Answers" (a staff handout,
  undated, [PDF](https://ussconstitutionmuseum.org/wp-content/uploads/2015/12/Crew-Questions-Answers-Feb.21.pdf)),
  p. 10, on the skylight over the captain's cabin. The h2g2 and museum pages on HMS *Victory*
  were seen only through search summaries.
- **India rubber:** Joseph Priestley's note of 1770 and Edward Nairne, reported through
  Britannica, Wikipedia (*Eraser*) and historyofinformation.com in a search summary
  (**secondhand**).
- **Not read:** Brian Lavery, *Nelson's Navy*, and the Admiralty's *Regulations and Instructions
  relating to His Majesty's Service at Sea* (1806 and 1808 editions). No scan of the
  *Regulations* was found online, and a transcription of the 1808 edition refused automated
  access. The duties they give the master are therefore not quoted here.
- **Other notes in this repository:** `sighting.md` (ranges by eye and by glass);
  `sailing-models.md` (Beaufort's 1806 canvas for each force, and the leeway targets the hulls
  were calibrated to); `naval-glossary.md`.

## A few terms first

- **Glass:** a sand-glass. The **half-hour glass** (or **watch-glass**) measured the watch. The
  **half-minute glass** and **quarter-minute glass** timed the log. "Glass" also meant a
  telescope (`sighting.md`); here it is the sand-glass unless said otherwise.
- **Bell:** struck once for each half-hour of the watch gone, so eight bells end a four-hour
  watch (Smyth, BELL).
- **Log (log-ship and line):** a weighted wooden quadrant on a line knotted at fixed intervals.
  It was thrown over the stern and the knots counted while the half-minute glass ran. The number
  of knots that ran out was the ship's speed in sea miles an hour. **Heaving the log** is the
  whole operation.
- **Log-board, log-slate:** the board, later a slate, on which the mate of the watch chalked each
  hour's speed, course, wind, leeway and events. It was copied into the **log-book** at noon.
- **Traverse board:** a round board with the 32 compass points, each with a row of holes, on
  which a peg was put in every half hour against the course steered.
- **Point:** one thirty-second of the compass, 11¼ degrees. Courses and leeway were given in
  points and quarter points.
- **Leeway:** the angle between the ship's heading and the line she actually moves along through
  the water, because the wind pushes her sideways.
- **Dead reckoning:** the ship's place worked out from the courses steered and the distances run,
  with allowances for leeway, variation and current, without an observation.
- **Day's work:** the reduction of the last 24 hours of courses and distances, noon to noon, into
  one difference of latitude and longitude, and so the ship's place at noon (Smyth, DAY'S WORK).
- **Pricking off:** marking the ship's position on the chart with scale and compasses (Smyth,
  PRICKING HER OFF).
- **Fix:** a position found from observation of things whose positions are known, here two or
  more charted marks.
- **Azimuth compass:** a compass with a card graduated in degrees and sight vanes, for taking the
  bearing of the sun or of a mark (Smyth, AZIMUTH COMPASS).
- **Station pointer:** a graduated circle with three arms, one fixed and two movable. Two angles
  measured with a sextant between three marks are set on it. Laid on the chart with each arm
  through its mark, its centre is the ship's place (Smyth, STATION-POINTER).
- **Quarterdeck:** the raised after deck, from which the ship was commanded. **Poop:** a short
  deck above the after end of the quarterdeck, in ships of the line. **Flush-decked:** with one
  continuous upper deck and no raised quarterdeck, as in brig-sloops.
- **Companion, companion-ladder:** the hood or framing over a hatch, and the ladder by which
  officers went between the quarterdeck and the deck below (Smyth).
- **Tell-tale:** "a compass hanging face downwards from the beams in the cabin, showing the
  position of the vessel's head" (Smyth, TELL-TALE).

## 1. The ship's time: the glass and the bell

### The half-hour glass, and who turned it

A ship of war kept time by a half-hour sand-glass. Falconer: WATCH-GLASSES, "a name given to the
glasses employed to measure the period of the watch, or to divide it into any number of equal
parts, as hours, half-hours, &c. so that the several stations therein may be regularly kept and
relieved; as at the helm, pump, look-out, &c." Each time it ran out, it was turned and the bell
was struck: "as many times as there are half hours of the watch elapsed" (Smyth, BELL). At night
the sentinels called "All's well" round the ship "at the time of striking the bell each half-hour
during the period of the night watch" (Falconer, ALL'S WELL).

In a King's ship the glass was in the charge of **the marine sentry at the captain's cabin
door.** Basil Hall, describing the middle watch, has the midshipmen on the quarterdeck "gazing
wistfully at the sand-glass, which the sentry at the cabin-door shakes ever and anon, as if the
lazy march of time ... could be accelerated by jogging" (first series, ch. IX). At noon the order
"Make it 12!" passes from captain to officer of the watch to mate to quartermaster, and "the
hard-a-weather old quarter-master, stepping down the ladder, grunts out to the sentry at the
cabin-door, 'Turn the glass, and strike the bell!'" (ch. XXXII). The same chapter says that "the
sentry at the cabin-door ... has charge of the glass". So the quartermaster of the watch
ordered it, and the sentry turned it and struck the bell.

The glass was not accurate. Smyth gives the cheat of "flogging" or "sweating" the glass: turning
it "before the sand has quite run out, and thus gaining a few minutes in each half-hour, make the
watch too short" (GLASS, FLOGGING THE GLASS). Hall adds that most ships did not turn the glass at
seven bells in the forenoon, because noon was set by the sun, and the last interval before it was
"sometimes fifteen, and sometimes forty-five minutes in duration" (ch. XXXII). Hall, writing in
1831, calls the sand-glass "completely out of character with every other part of the equipment
on board". So ships of war still kept time by it.

### When positions were worked and pricked

The navigator's account ran from noon to noon. Moore: the day's courses are "from the noon of the
day before to the noon of the day you work on, the sea account being always kept from noon to
noon" (p. 169). At noon the log-board was copied into
the log-book, the courses corrected for leeway and variation and reduced in a traverse table, and
"from thence is found the latitude and longitude the ship is in ... This operation is called
doing a day's work" (Moore, p. 67). Moore's worked journal pricks the ship's place on the chart at
noon (p. 201). Hall describes the master inferring at noon, from "a rude inspection of the
log-board", how much easting or westing the ship had made since the noon before (ch. XXXII).

So the regular reckoning at sea was **once a day, at noon.** Positions were worked more often
when there was reason. Moore says that by working each leg separately, "the ship's place may be
found at the end of each course and distance run, and pricked off on a Mercator's chart" (the
chapter on Mercator's sailing). Near a coast, a bearing and distance of the land was set down "on
the log-board, or in the log-book, against the time it was taken" (p. 169). No source gives a
fixed interval for pricking the chart in pilotage waters.

**Estimate:** in sight of land or marks, a careful master pricked the chart at each change of
course and whenever he took bearings. In a trial level of an hour or two among buoys, that comes
to a mark every quarter to half hour. A plot at each glass is a reasonable stand-in for this. It
is not a period routine, which was noon at sea.

## 2. The log, the log-board and the traverse board

### How often the log was hove

The sources agree that a ship of war hove the log every hour:

- Falconer, LOG: "It is usual to heave the log once every hour in ships of war and
  East-Indiamen; and in all other vessels, once in two hours".
- Moore: "in King's ships, India ships, and some others, the log is hove every hour, but in
  coasters, and those using short voyages, every two hours" (p. 147). The same on p. 66.
- Hutchinson calls the two-hour practice "this old bad practice, still continued in many capital
  merchant ships", because it doubles the errors ("On Heaving and Marking down the Log, only
  once in two Hours"). He recommends the log "be hove and remarked every hour, and this is not
  too often, because in that time there may be great alterations in the ship's way".
- Masefield says the master's mates were to "heave the log each hour, or half-hour"
  (**secondhand**; he gives no source).

Between heaves the ship was assumed to run at the speed last measured. If the wind rose or fell,
or sail was made or taken in, an allowance was made "according to the discretion of the artist"
(Moore, p. 147; Bowditch, "Of the Log-Line"). Falconer adds that the officer "generally makes a
suitable allowance for it, at the close of the watch".

**Not found:** a rule to heave the log at every change of course. The log-board had one line an
hour, and a change of course within the hour was written in the remarks column with its time.
**Estimate:** an officer would heave the log when the ship's speed changed markedly, after a tack
or a change of sail, since the allowance otherwise rests on his guess.

### The log and its glass

Falconer describes the drill: one man holds the reel, another the half-minute glass, and "the mate
of the watch" throws the log over the stern. The **stray line**, ten to fifteen fathoms ahead of
the first knot, carries the log clear of the wake before the glass is turned. Bowditch has "an
officer of the watch" throw it, crying "turn!" as the first mark goes, and the glass-holder
crying "stop!" when the sand runs out.

The spacing of the knots varied. Falconer and Bowditch give 50 or 51 feet to a 30-second glass,
the true proportion. Hutchinson says common practice was "42 feet of line, to a glass of 28
seconds", about a ninth short, so the log read high. He thought it "the best and safest side,
that the reckoning should be rather a-head than a-stern of the ship, to put people upon their
guard in proper time". The quarter-minute glass was used when the ship sailed fast, and Hutchinson
warns it "will double all errors". Speed was read in knots and fathoms (tenths of a knot, or
sevenths with Hutchinson's line). The older practice recorded nothing finer than half knots
(Hutchinson).

### What was written down

Moore's log-board has seven columns: the hour, the knots, the fathoms, the course steered by the
compass, the wind, the leeway, and "the transactions of the day" (pp. 66–67). Falconer's
LOG-BOARD is the same, with "the latitude by observation". Smyth adds that it was "written by the
mate of the watch with chalk" and "rubbed out every day at noon. Now a slate is more generally
used" (LOG-BOARD). Moore complains that everything was noted "excepting the leeway", which was
left to be guessed at noon (p. 171).

### The traverse board

Falconer, TRAVERSE-BOARD: "a thin circular piece of board, marked with all the points of the
compass, and having eight holes bored in each, and eight small pegs hanging from the center of the
board ... This implement is particularly useful in light and variable winds, at which time the
helmsman marks the course every half hour, by fixing a peg in that point of the compass whereon
the ship had advanced." The leeway and variation were allowed afterwards, "on summing up the
whole". Eight holes on each point and eight pegs make one peg for each half hour of a four-hour
watch.

Falconer and Smyth both say it was for light and variable winds. **Estimate:** a ship of war,
heaving the log every hour and keeping a log-board, used the traverse board as a helmsman's tally
in a shifting wind, not as the main record. For the game the traverse board need not exist: it is
a way of recording the course steered each half hour, which the game knows exactly.

## 3. Dead reckoning: the day's work, leeway and current

### The reckoning

Smyth's DEAD-RECKONING: the ship's place "discovered from the distance she has run by the log,
and the courses steered by the compass, then rectifying these data by the usual allowance for
current, lee-way, &c., according to the ship's known trim". In practice each course and distance
from the log-board was corrected for leeway and variation, then resolved in a traverse table into
northing or southing and easting or westing, and summed (Moore, p. 67).

Hutchinson is frank about how far this could be trusted. A learner at school can make a long
reckoning "agree to a mile", but in practice it "cannot be done to be solely relied upon, even by
seamen of the greatest capacities, whose chief dependence ... must be therefore on lead,
latitude, and a good look out". He lists the causes: bad steering, leeway, the ship's drift in
squalls, variation of the compass, and "tides, or currents, all which cannot be brought exactly
to a regular account". They made the reckonings differ "from one ship's reckoning to another on
the same passage, and also one man's reckoning to another in the same ship".

### Leeway: the period rule

Leeway was thought to matter only close-hauled. Falconer: it "is very inconsiderable, except when
the ship is close-hauled, and is accordingly disregarded whenever the wind is large" (LEE-WAY;
"large" means free, abaft the beam). Moore's rules apply "when she is close hauled or plying to
windward" (p. 170).

The standard rule, as Bowditch prints it in 1802, says the rules "were first published by W.
Jones, Esq. who had them from Mr. John Buckler" (pp. 238–239). This is probably William Jones's
navigation compendium of 1702 (**unverified**, from memory). In full:

1. "When a ship is close-hauled, with all her sails set, the water smooth, and a moderate gale of
   wind, she is then supposed to make little or no lee-way."
2. "Allow 1 point, when the top-gallant-sails are taken in."
3. "Allow 2 points, when the top-sails must be close-reefed."
4. "Allow 2½ points, when one top-sail must be handed." (Handed: taken in and furled.)
5. "Allow 3½ points, when both topsails must be taken in."
6. "Allow 4 points, when the fore course is handed."
7. "Allow 5 points, when trying under the main-sail only." (Trying: lying to in a gale.)
8. "Allow 6 points, when both main and fore courses are taken in."
9. "Allow 7 points, when the ship tries a-hull, or all sails handed."
10. When lying to, observe how far she comes up and falls off, "and take the middle between the
    two points".

The fractions in rules 4 and 5 are OCR-damaged in the scan ("i\" and "-i,\"). The readings 2½
and 3½ fit the sequence and the later printings of the rule, but they are **unverified** against
a clean copy.

Moore's version of 1800 is coarser and differs in the middle (pp. 170–171):

- all sail set, smooth water, a moderate gale: little or no leeway;
- "the small sails in": 1 point;
- "one top-sail to be taken in": 2 points;
- "both top-sails are taken in, and the sea runs high": 3 points;
- the foresail furled, trying under the mainsail and mizzen: 4 points, "for she then makes her
  way about four points before the beam";
- trying under the mainsail only: "near five points";
- under the mizzen only: 6 points;
- lying a-hull, "with all her sails furled": 7 points.

Both books say the rule is only a starting point. Bowditch: "the lee-way made by different ships,
under the same circumstances of wind and sails, will be different", and "respect must be had to
the roughness of the sea, and the trim of the ship". Moore: "the more water a ship draws, the
less leeway she makes".

Hutchinson scorned the rule. He calls it a school-boy rule "of allowing more or less lee-way,
according to the sail a ship can carry; for it is well known that two ships may be in company with
equal sail set, when one, by her construction and trim, may not make half so much lee-way as the
other" ("On making Allowance for Leeway").

**What a good officer did instead was to measure it.** Hutchinson wanted a quarter circle of sheet
lead, marked with the compass points, nailed on each quarter, so that "the ship's wake, or drift
... may be set to a sufficient nicety upon both tacks by the officer of the watch, who should make
the allowance, and set down the real course or drift, made by the compass every hour". He says
"most capital ships" had them. Moore gives two ways: set the wake over the sights of the azimuth
compass and compare with the binnacle compass; or tow a small piece of wood on a line from the
centre of a lead compass on the taffrail and read the angle the line makes (p. 171). He wants
the leeway observed "as often as may be judged necessary", or at least set down by the officer of
the watch "according to his judgment once or twice in the watch". Bowditch says the same: "it
would be very conducive to the accuracy of a ship's reckoning, if the leeway was marked on the
log-board every watch, according to an estimation made at the time, instead of leaving it till
the day's work is calculating, and then guessing at it, as is the general practice".

Two physical points from the period sources:

- **Speed reduces leeway.** Steel: when the ship gathers speed close-hauled "the lee-way is
  suddenly diminished, and is reduced to five or six degrees, and sometimes less" (p. 265). So
  "little or no leeway" under all sail means about half a point, not none.
- **Very light airs increase it.** Falconer: "when a swift-sailing ship is close-hauled, with all
  her sails out, in a very light wind, and scarcely having steerage-way, the lee-way is
  considerable even in smooth water". Steel repeats it.

**How the rule compares with the game's ships.** The Apollo class is calibrated to about 6° of
leeway close-hauled in force 5 under plain sail, and 18° in force 7 under double-reefed topsails
and topgallants (`src/trials/targets.ts`, `sailing-models.md`). The Jones rule gives 0 to ½
point (0° to 6°) for the first, which agrees. For the second it gives ½ point while the
topgallants are set, or 1 point (11°) once they are in, against the true 18°. A master using the
rule would therefore under-allow by 7° to 12° in force 7. At 4½ knots that sets him off by about
0.6 to 0.9 miles an hour across his track. That is far more than the plan's guess of "a cable in
an hour", and it is the reason for the recommendation below that a competent master measures the
leeway rather than using the rule.

### Current and tide

The current at sea was not known unless the ship could "try" it. The pages read do not say how;
the usual method was a boat held by a weight sunk in deep water, against which the current was
logged (**estimate** from later practice). Moore: "Suppose I try the current, and find it to
set W. by N. per compass one mile per hour ... then if I sail in that current 24 hours, I set
down in the table, as a course, W. N. W. distance 24 miles" (p. 174). Near a coast the set and
drift of the tide were to be entered as a course and distance, and where unknown, judged "from
the chart of the coast ... by the times of high water at different places on the coast"
(pp. 173–174). Hutchinson says the same of tides, and suggests
logging the tide every hour while at anchor to learn it.

Mostly the current was found only after the event, as the difference between the reckoning and
an observation. Moore: when every allowance "for leeway, variation, currents, &c." has been made
"and still find that your latitude by account will not agree with your latitude by observation",
correct the account, "for you must always keep to the latitude by observation; it being the only
thing to be depended on" (p. 176). Hutchinson's anecdote of a West India passage, a reckoning an
eighth out in longitude in the same ship going out and coming home, is the same lesson.

This agrees with the plan: the master does not know the current, and a fix shows it.

## 4. Fixes from charted marks in sight

### Cross bearings by compass

A master in sight of known marks fixed the ship by their compass bearings. Each bearing is laid
off on the chart from its mark, and the ship is where the lines cross. Moore's chapter on
surveying uses it to place a danger: "by their intersection of two objects in one bearing, and two
objects in another bearing ... or from the intersection bearings of two single points on shore"
(p. 269). Moore and Bowditch both warn against lines that cross at a fine angle: "when lines lie
very obliquely to one another their intersections are not easily ascertained" (Moore, p. 268).
The minimum angle they give is OCR-damaged in both scans and is not quoted here.

Bearings were taken with the **azimuth compass**, a card graduated in degrees with sight vanes,
or roughly over the steering compass. Hutchinson also wanted quarter circles of lead on the
barricade at the fore part of the quarterdeck, so that "ships, points of land, or beacons" could
be "readily set ... to know how far they are before, or abaft the beam" ("On making Allowance for
Leeway").

### How precise a bearing was

No period source states the precision of a compass bearing taken at sea. The evidence:

- The azimuth compass card was graduated in degrees. A Royal Museums Greenwich azimuth compass
  of about 1760 has diagonals that read "to 5 minutes of arc", but the catalogue says "this
  accuracy was not possible in practice" (NAV0288).
- The steering compass and the log-board worked in points and quarter points: 2.8° to a quarter
  point.
- Alexander Dalrymple in 1771 "pointed out the advantage in accuracy over fixes by magnetic
  bearings" of sextant angles (Fisher; **secondhand** for Dalrymple). Murdoch Mackenzie
  senior had fixed his own Scottish and Irish soundings by magnetic bearings, and his charts show
  few offshore soundings, "which would have been difficult to insert accurately by his method"
  (Fisher).

**Estimate:** a bearing by the azimuth compass, from a deck moving in a moderate sea, was good to
about one degree; over the steering compass, to a quarter point. A modern hand-bearing compass is
usually reckoned good to one or two degrees, and the period card swung more in its bowl. For a
mark two miles off, one degree is about 60 metres across the line of sight.

### Angles by sextant, and the station pointer

A more accurate fix measures the angles between three marks with a sextant held horizontally.
The angles need no compass, and the sextant reads to a minute of arc. The plotting was the
difficulty: done by calculation or construction it was too slow for routine use (Fisher).

The **station pointer** solved the plotting. Fisher's account:

- The idea and the name were first published in Murdoch Mackenzie senior's *Treatise of Maritim
  Surveying* (1774), "but there is nothing to suggest that one had ever been made". Fisher thinks
  the description may have come from Captain John Campbell.
- Lieutenant Murdoch Mackenzie junior and his assistant Graeme Spence surveyed the Thames estuary
  in 1774 by "sextant angles, between the several fixed objects on the land; and no compass
  bearings" (Spence's description, quoted by Fisher). They "must have moved on to the use of a
  station pointer" between 1774 and 1784.
- About 1784 Spence made "a model of a New Station-pointer"; Lord Howe, First Lord of the
  Admiralty, ordered others "from Troughton the skilled instrument maker" (*Nautical Magazine*,
  1842, quoted by Fisher).
- Two Navy Board station pointers were returned to the Deptford storekeeper in 1788 and reissued
  to Spence in 1789. Two were delivered to Vancouver's *Discovery* in 1790. The Board of Longitude
  lent one to Flinders's astronomer in 1801.
- Thomas Hurd, a leading naval surveyor, saw his first station pointer in 1806, when Spence
  called it "the only instrument of the kind ever made and entirely his own invention".
- Joseph Huddart published one in *Nicholson's Journal* in January 1804, the first published
  illustration of an actual instrument.
- Horsburgh's edition of Mackenzie in 1819: "station pointers are now made by most of the
  mathematical instrument makers, and frequently used by surveyors".

So Mackenzie described the station pointer in 1774, but it was **a rare surveyor's instrument
until after 1815.** An ordinary master in a frigate or a sloop in 1800 would not have one. He
fixed by compass cross bearings, and the occasional officer who knew the method could plot
sextant angles on tracing paper (Mackenzie's own alternative, described by Fisher).

## 5. The captain's cabin and the way to it

### A frigate

In a frigate the captain's quarters were under the quarterdeck, right aft on the deck that
carried the main battery (the upper or main deck), lit by the stern windows. James Henderson's
*The Frigates* says that even the smallest 28-gun frigates had a dining room, a day cabin and two
sleeping cabins there (**unverified**: seen only in a search summary).
HMS *Trincomalee*, a 38-gun frigate of 1817, still has her captain's cabin across the full width
of the stern (museum pages, **unverified**). The wheel stood on the quarterdeck above, so the
captain's table lay a few feet below and a few yards aft of the officer of the watch.

The way down was a ladder from the quarterdeck to the deck below, the **companion-ladder**, which
"denotes the ladder by which the officers ascend to, and descend from, the quarter-deck" (Smyth).
Hall's quartermaster, giving the noon order, is "stepping down the ladder" to the sentry at the
cabin door (ch. XXXII). So the foot of the ladder was close to the cabin door, where the marine
sentry stood with the glass. Smyth's SALT-BOX puts the cabin-door sentry in charge of the box of
cartridges for the guns there.

### A ship of the line

In a two-decker or a three-decker with a poop, the captain's cabin was under the poop, on the
level of the quarterdeck. Masefield: "Under the poop was the captain's cabin, extending from its
forward limit to the gilded stern gallery ... The forward bulkhead of the cabin was pierced with
a door in midships, which opened on to the half-deck", where "the steering wheels and binnacle
were placed" (**secondhand**: Masefield, 1905, gives no source). In HMS *Victory* the captain's
cabin likewise opens off the quarterdeck behind the wheel, and the admiral's quarters are on the
deck below, under the quarterdeck (h2g2 and museum pages, **unverified**). So **the captain of a
ship of the line went to his cabin without a ladder.** He walked aft along the quarterdeck and
through a door. An admiral went down a deck.

### A brig-sloop and smaller craft

A brig-sloop such as the 18-gun Cruizer class was flush-decked: one continuous deck carried the
guns, and there was no quarterdeck. The captain's cabin was aft on the deck below, the lower deck,
reached by a companion and ladder from the open deck near the wheel. Smyth: "flush-decked vessels
are generally fitted with movable companions, to keep the rain or water from descending"
(COMPANION). Royal Museums Greenwich holds lower-deck plans of the class (catalogue entries only,
**unverified** for the cabin's details).

The lower deck of a brig was low. Glascock mocks "a sentinel, some six feet in stature, planted at
the cabin-door of a ten-gun brig ... when the height between decks is so low, that the soldier is
compelled ... to double his body like a boot-jack, in order to attain a serviceable position at
his post" (vol. 2). So the captain of a brig went down a short ladder and then stooped aft.

A gun-brig, lugger or chasse-marée had at most a small cabin under the after deck, reached by a
hatch and a few steps. No period description was found. **Estimate** from their size.

### The skylight, and whether orders could be heard

The sources disagree about skylights over the cabin in this period:

- Smyth's COMPANION is "the framing and sash-lights upon the quarter-deck or round-house, through
  which light passes to the cabins and decks below", and his SKYLIGHT is "a framework in the deck
  to admit light vertically into the cabin and gun-room". Smyth wrote in 1867.
- The USS Constitution Museum states that "there was NO skylight over the Capt.'s cabin in 1812",
  citing a plan of the *United States* of about 1820 with "NO skylight on quarter deck – a
  skylight would have been in the way of the carronades". The first evidence of one in the
  *Constitution* is a plan of 1847. This is an American frigate.
- In ships of the line the skylight is usually shown in the poop, over the captain's cabin
  (a forum post seen in a search summary, **unverified**).

Voices did pass between deck and cabin. In *Frank Mildmay* the gun-room's lunch "rose in grateful
steams up the skylight", and the captain on deck "leaned over the frame, and, looking down, said
-- 'I say, something devilish good going on there below!'", and was invited down. Hall's
quartermaster calls the noon order down the ladder to the sentry. In the other direction, the
formal practice was to carry a report to the captain in person: "The lieutenant proceeds to the
captain, wherever he may be, and repeats that it is 12" (Hall, ch. XXXII). A captain in his cabin
sent for an officer by the sentry ("Pass the word for ...").

**Estimate:** the cabin lay directly under the quarterdeck, or under the flush deck aft, with the
wheel and the officer of the watch overhead or a few yards away. Through a skylight or an open
companion, or by the sentry at the foot of the ladder repeating it, an order given in the cabin
would be heard on deck at once. The period's custom was to send routine orders by the sentry or a
midshipman, so an order "heard at once" is a fair simplification for urgent orders and generous
for routine ones. In a brig the companion opens a few feet from the wheel, and hearing is
certain. In a frigate without a skylight it depends on the companion and the sentry. In a ship of
the line the cabin door opens onto the half-deck by the wheel.

### The tell-tale compass

Smyth defines the tell-tale as a compass hung face down from the cabin beams (TELL-TALE). Museum
examples in the Royal Museums Greenwich and New Bedford collections are nineteenth century; dealers
describe them as hung over the captain's cot, so that he could read the heading from below
(**unverified**, search summaries). Falconer (1780) has no entry for it, and no period source
before Smyth was found. **Estimate:** a captain in 1800 could well have one, as a private
purchase. The game's use of it (the heading readable below) is reasonable.

### The time from the quarterdeck to the chart table

No source times it. The estimate below is built from the layouts above, with these assumptions
(**Estimate** throughout):

- walking on a moving deck, about 1.2 metres a second; stooping under low beams, about 0.8;
- a ladder of 2 metres (a frigate's height between decks with the beams), about 3 to 4 seconds
  down, and the same up; a brig's shorter ladder about 3 seconds;
- a door and the sentry's salute, about 1 second;
- the captain starts from his usual place, the weather side of the quarterdeck abreast the wheel,
  and ends at a chart table in his day cabin.

Then:

- **38-gun frigate** (about 150 feet on the gun deck): to the head of the companion-ladder, 5 to
  8 m; the ladder, 3 to 4 s; ladder foot to cabin door, 2 to 3 m; through the fore cabin to the
  table, 6 to 9 m. In all 13 to 20 m of walking, 11 to 17 s, plus the ladder and the door: about
  **16 to 21 s**.
- **32-gun frigate** (about 125 to 135 feet): the same arrangement, a little shorter: about
  **14 to 18 s**.
- **Ship of the line, the captain's cabin under the poop:** 5 to 8 m along the quarterdeck to the
  cabin door, then 8 to 10 m to the table, no ladder: about **11 to 15 s**. An admiral's cabin on
  the deck below adds a ladder and more length: about **18 to 24 s**.
- **Brig-sloop** (about 100 feet, flush-decked): 3 to 4 m to the companion; a short ladder, about
  3 s; 3 to 4 m aft, stooping: about **7 to 11 s**.
- **Gun-brig** (about 80 feet, lower still below): about **6 to 9 s**.
- **Lugger and chasse-marée:** a hatch and a few steps into a cabin aft: about **4 to 6 s**.

**Against the plan's figures:** 8 s in a brig-sloop is supported (7 to 11). 15 s in a frigate is
at the low end for a 38 and about right for a 32. **The 25 s for a ship of the line is not
supported for her captain.** His cabin is on the quarterdeck's own level, entered by a door off
the half-deck by the wheel, so his trip is shorter than a frigate captain's, who must go down a
ladder. The 25 s figure suits an admiral's cabin, a deck below. 8 s for the gun-brig, the lugger
and the chasse-marée is a little long for the smallest two.

These are times for an unhurried captain going below to work. A captain called on deck in an
emergency would run and take perhaps two-thirds of the time. One figure for both directions is
enough for the game.

## 6. How the master kept his chart

### Pencil

The ship's place was pricked off on the chart in pencil, and rubbed out when done with. Moore,
on laying off a departure on a Mercator's chart: "make a mark with a black lead pencil; this mark
will serve to prick off by, till you come to take a new departure; and then rub it out, and make
a new one as before" (pp. 121–122). And of his worked journal: "The ship's place in the preceding
Journal is pricked off, and the bearing and distance at noon are also found by the Chart, ... and
may be done with a black lead pencil, which he may either let stand or rub out when he pleases"
(p. 201). The navigator chose what stayed on the chart, which is the user's direction for the game.

The permanent record was the log-book and the journal, not the chart. The log-board itself was
chalk, "rubbed out every day at noon" (Smyth). Charts were costly printed sheets, and a master
would not ink his track on one. **Estimate:** a master kept a pencilled track as long as it was
useful, rubbed out old tracks before a new passage over the same sheet, and kept the record of
where the ship had been in the log-book.

### India rubber

In a footnote of April 1770 Joseph Priestley described a substance that wiped black-lead pencil
marks from paper, sold by Mr Nairne, the mathematical instrument maker opposite the Royal
Exchange (**secondhand**, through search summaries; I have not read Priestley's text, so it is
not quoted). Edward Nairne is credited with selling cubes of it, and by the late 1770s these were
known as "rubbers". Before rubber, pencil was rubbed out with bread (**secondhand**, the same
summaries). The scanned copy of Bowditch's 1802 volume has stationers' advertisements bound at
the end, whose own dates I did not find. One offers "Slate, black and red lead and Camel's hair
Pencils. India Ink. Elastic Gum" next to "Gunter's Scales and Dividers. Parallel Rules" (the
OCR reads "Elaftix: Gum"). So by 1800 a master could buy pencil and india rubber ("elastic
gum") from the same shop as his instruments.

## 7. Parallel rules and dividers

- **Dividers** ("compasses" in the period books) were the master's main tool. Moore and Bowditch
  lay off a distance by taking it "in your compasses" from the graduated meridian or a scale, and
  find a bearing by laying "a ruler" across the chart and sliding one foot of the compasses along
  it from the centre of a printed compass rose (Bowditch, on Mercator's chart; Moore,
  pp. 121–122). Bowditch's advertisements offer "Steel-jointed and other Dividers".
- **Parallel rules**, two straight edges joined by links so the second can be walked across the
  chart while keeping the angle, were on sale by 1802 in the same advertisements ("ditto Parallel
  Rules"). The worked examples in Moore and Bowditch still use a single ruler and compasses.
  **Estimate:** parallel rules were in common use in 1800, but not universal.
- **Gunter's scale**, a two-foot rule engraved with lines of chords, sines, tangents, meridional
  parts and logarithms, worked with the compasses, was how most masters solved their
  trigonometry (Moore's tables of contents and worked examples, "By Gunter").
- **A protractor** for laying off angles on paper existed (Smyth, PROTRACTOR), but no period
  manual read for this note uses one for ordinary chart work.

## 8. Recommended figures for the game

- **The glass:** 30 minutes, one bell for each glass of the watch. The master plots his reckoned
  position at each glass. The interval is sourced; plotting at each glass is an **estimate**,
  standing for a careful master's practice in pilotage waters (the period's routine at sea was
  noon).
- **The log:** hove every hour on the hour, as in ships of war (sourced: Falconer, Moore,
  Hutchinson). **Estimate:** also hove after a tack, a wear or a change of sail, since that is when
  the officer's allowance would otherwise be a guess. Speed read to a tenth of a knot. At the
  baseline the log is true; Hutchinson's short line, reading about a ninth high, is a later
  realism option.
- **Between heaves:** the master takes her speed as the last log reading. **Estimate.** If this is
  too punishing for the first build, the continuous true speed through the water stands for a
  diligent officer's "suitable allowance".
- **Leeway, the competent master (recommended baseline):** he measures it from the wake, as
  Hutchinson, Moore and Bowditch say a good officer did. Each time the log is hove he reads the
  true leeway, rounded to the nearest quarter point (2.8°), and uses it until the next heave.
  His error then comes only from rounding and from changes between heaves, and nothing is drawn
  at random. Sourced in method; the rounding is an **estimate**.
- **Leeway, the rule of thumb** (for a less able master in milestone 3, or if measuring is not
  wanted). Sourced (Jones and Buckler, in Bowditch 1802), with two corrections from Steel and
  Falconer and the off-the-wind factor marked **estimate**. Close-hauled, in points, by the sail
  carried:
  - all plain sail with topgallants set: ½ point (the rule says "little or no"; Steel's "five or
    six degrees" when sailing fast);
  - topgallants in, topsails set: 1;
  - topsails close-reefed: 2;
  - one topsail handed: 2½;
  - both topsails handed, courses set: 3½;
  - fore course handed, under main course and mizzen: 4;
  - main course only: 5;
  - both courses in (mizzen or storm staysails only): 6;
  - a-hull, no sail: 7.
- **The same by wind force,** for a ship whose canvas follows Beaufort's frigate
  (`sailing-models.md`): force 1 and under, with scarcely steerage way: 1 point (Falconer); force
  2 to 6 (topgallants still set, topsails single-reefed at 6): ½; force 7 (double-reefed
  topsails, topgallants in): 1; force 8 (treble-reefed topsails): 1½; force 9 (close-reefed
  topsails and courses): 2; force 10 (close-reefed main topsail, reefed foresail, one topsail
  handed): 2½; force 11 (storm staysails): 6; force 12 (no canvas): 7. The pairing of force with
  canvas is Beaufort's; the steps between rule entries are **estimates**.
- **Off the wind:** multiply the close-hauled figure by 1 with the wind 6 points or less from the
  bow (close-hauled), ¾ at 7 points, ½ at 8 (abeam), ¼ at 9, and 0 at 10 points and over ("is
  accordingly disregarded whenever the wind is large", Falconer). The factors are an **estimate**.
- **Light airs:** add 1 point close-hauled under 2 knots. **Estimate** from Falconer and Steel.
- **The rule against the game's own hulls:** in force 7 the Apollo makes 18° of leeway under her
  force 7 preset, which keeps topgallants set; the rule gives ½ point. A master by the rule would
  be some 12° out, about 0.9 miles an hour across his track at 4½ knots. This is why the measured
  leeway is the recommended baseline.
- **Current:** unknown to the master, as the plan has it. Sourced (Moore, Hutchinson).
- **Bearings for a fix:** each bearing rounded to the nearest whole degree (the azimuth compass,
  steadied by a good hand). **Estimate.** The plan's half degree is finer than a compass card at
  sea. No fix when the two bearing lines cross at less than 30° or more than 150°; the period
  warns against oblique intersections, and the 30° is an **estimate**. A fix by sextant angles and
  a station pointer is a surveyor's method, rare in the fleet before 1815 (Fisher), and is left
  out of the competent master's baseline.
- **Cabin seconds, one way** (**estimates**, section 5):
  - brig-sloop (the *Albatross*): 9 s (range 7 to 11; the plan's 8 s is within it);
  - gun-brig: 7 s;
  - lugger: 5 s;
  - chasse-marée: 5 s;
  - 32-gun frigate: 15 s (the plan's figure);
  - 38-gun frigate: 18 s (the plan's 15 s is at the low end);
  - ship of the line: 13 s for the captain, whose cabin is under the poop on the quarterdeck's
    level, entered without a ladder; 20 s if the cabin were an admiral's, a deck below. The plan's
    25 s is not supported.
- **Orders from the cabin:** heard on deck at once, in every class the game has (`withinHail`
  true). The cabin is directly under the quarterdeck or the deck aft, and voices are recorded
  passing through a skylight and down a ladder. In a frigate the skylight may not have existed
  (the *Constitution* had none in 1812), so the hail goes by the companion and the sentry at the
  foot of the ladder. The period's custom for routine orders was a messenger, which is the
  `withinHail` false case (an order arriving after the cabin time), kept for later.
- **Status below:** the heading by the tell-tale (plausible in 1800, though the definition found
  is Smyth's of 1867), the last log reading, and the hour by the bells.
- **The chart:** pencil, rubbed out at the navigator's choice (sourced: Moore, "which he may
  either let stand or rub out when he pleases"). India rubber was sold for the purpose from 1770.

## Open questions and contradictions for the designer

- **The leeway rule against the calibrated hulls.** The period rule and the game's sail presets
  disagree in strong winds: the game's force 7 preset keeps the topgallants set, which in the
  rule's world means a moderate breeze. Either the master measures leeway (recommended), or the
  rule is keyed by force rather than by sail, or the force 7 preset is looked at again. The force
  table above is the second choice.
- **The plan's "a cable in an hour".** With leeway measured each hour the drift is of that order
  in steady conditions; with the rule of thumb it is five to nine cables in force 7. The plan's
  test expectations for CT3 should be written after the leeway choice is made.
- **The ship of the line's cabin.** Masefield and the *Victory* descriptions put the captain under
  the poop, which makes his trip shorter than a frigate captain's. Arrangements varied between
  ships and with whether an admiral was aboard; if the game ever puts the player in a flagship,
  the admiral's cabin under the quarterdeck is the longer figure.
- **Skylights over a frigate's cabin** in 1800 are not settled. Smyth (1867) describes sash-lights
  on the quarterdeck; the *Constitution* had none in 1812. It does not change the
  recommendation, because the companion and the sentry carry the order either way.
- **The plotting interval.** The period routine at sea was noon. The half-hourly glass plot is a
  stand-in for a careful master in pilotage waters. On a long passage (milestone 5) a noon plot
  plus a plot at each fix and each change of course would be more faithful.
- **Rules 4 and 5 of the Jones rule** (2½ and 3½ points) are read through OCR damage and should be
  checked against a clean copy of Bowditch or Robertson's *Elements of Navigation*.
- **Not read:** the Admiralty's *Regulations and Instructions* (1806, 1808) and Lavery's *Nelson's
  Navy*, either of which may state the master's duties for the log and the chart, and possibly
  the cabin arrangements, more exactly.
