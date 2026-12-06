# Keeping Station, Closing and Separating: Research Notes

Researched 2026-12-06 for the orders that make one ship keep station on another vessel, close on
her at a stated rate, or separate from her. Examples: "match speed with the hoy", "keep station
two cables astern of her", "close on her at a knot until a cable off", "close her to half musket
shot", "separate from her until three cables off". The note answers four questions:

1. What the period's distance words meant, in yards and metres.
2. How ships kept station in a line or in company, and how they judged it.
3. How quickly a frigate answers a change of sail.
4. What the period called the orders themselves.

This builds on earlier notes and does not repeat them:

- `boarding-under-way.md`, section 3: Steel on matching speed by shortening sail, the chase, and
  Totten ¶ 671 on backing the mizzen topsail.
- `sail-handling.md`, sections 2 and 5: how fast the drive comes off a sail, and the logs of
  *Culloden* and *Phaeton* backing and filling to keep station.
- `signals.md`, section 1: turning in succession and together, and Boyd's rule for tacking in
  close and open order.

**Unverified** marks a claim seen only in a search excerpt or a secondary page. **Estimate**
marks a figure I worked out myself because no source gives it; each says how. Period
quotations come from OCR of scans, with the long s modernised.

## Main sources

- **Local period texts** in `docs/references/sources/`: Falconer 1780 (entries LINE, CABLE in
  the French section, SPEAKING-TRUMPET, RANDOM-SHOT); Steel 1794 vol. 2, "Practice of Working
  Ships" and "Naval Tactics"; Hutchinson 1777; Glascock 1836; Hall's *Fragments* 1831–33; Boyd
  1860; Luce 1868; Smyth 1867; *Logs of the Great Sea Fights* vol. 1 (Navy Records Society,
  1899).
- **Julian S. Corbett, *Fighting Instructions, 1530–1816*** (Navy Records Society, 1905),
  [Project Gutenberg 16695](https://www.gutenberg.org/ebooks/16695). It prints the Permanent
  Instructions, Boscawen 1759, Rodney 1782, Howe 1782, Howe's Explanatory Instructions of 1799,
  Nelson's memoranda of 1803 and 1805, Gambier 1807, Cochrane 1805–14 and the Instructions of
  1816. Page numbers below are the start pages of each section in Corbett's contents, because the
  Gutenberg text has no running page numbers.
- **B. J. Totten, *Naval Text-Book*** (1862), ¶¶ 636, 669a–671, pp. 203, 212
  ([archive.org](https://archive.org/details/cu31924030898583)). A late, American source.
- **Secondary, for shot distances:** M. Barbieri, "How Far Is Musket Shot?", *Journal of the
  American Revolution*, 26 August 2013
  ([allthingsliberty.com](https://allthingsliberty.com/2013/08/how-far-is-musket-shot-farther-than-you-think/)),
  which quotes army treatises of 1773–1783; the "Broadside" pages of
  [nelsonsnavy.co.uk](https://www.nelsonsnavy.co.uk/broadside6.html) (no named author); the Royal
  Museums Greenwich entry for a 24-pounder gun
  ([RMG 36823](https://www.rmg.co.uk/collections/objects/rmgc-object-36823)).
- **The game's own model:** `src/ship/classes/apollo.ts` (displacement 1,350 t, surge added mass
  6 %, `resistanceCoeff` 2673, `braceRate` 3 degrees per second) and `src/sailing/step.ts`. I used
  these for the deceleration estimates in section 3, so the figures agree with the simulation.

**Not consulted:** Lavery, *Nelson's Navy*; Gardiner (ed.), *The Line of Battle*; Harland,
*Seamanship in the Age of Sail*; Tunstall, *Naval Warfare in the Age of Sail*; Darcy Lever on
station-keeping (the local Lever text has no passage on it); the 1799 Signal Book itself beyond
what Corbett prints. Their figures should be checked against the recommendations below.

## 1. Distance words

### The cable's length

- **The period had two cables.** Falconer (1780), French section, CABLE: "also a measure of 120
  fathoms, called by the English seamen a cable's length." That is 240 yards (219 m).
- **The working figure in the fleet was 100 fathoms.** Steel (1794), Naval Tactics, p. 388: "the
  distance of one hundred fathoms between the ships" of a line of battle. Smyth (1867), CABLE'S
  LENGTH: "A measure of about 100 fathoms, by which the distances of ships in a fleet are
  frequently estimated." 100 fathoms is 200 yards (183 m).
- **The chart cable is a tenth of a sea mile.** Smyth goes on: "In all marine charts a cable is
  deemed 607.56 feet, or one-tenth of a sea mile." That is 185.2 m, within 1 % of 100 fathoms.
- **Measured mast to mast.** Steel, p. 366: columns of ships "distant from each other's main masts
  one cable's length." The gap of open water between one ship's stern and the next ship's bow is
  therefore a cable less one ship's length. For a 45 m frigate at one cable, that gap is about
  140 m.

### Pistol shot and half pistol shot

- **Steel uses "half a pistol shot" as the distance for laying an enemy aboard.** To windward the
  boarder approaches "within half a pistol shot" on the weather quarter before edging down
  (p. 340; quoted in `boarding-under-way.md`).
- **Modern figures for a pistol shot are 25 to 50 yards.** nelsonsnavy.co.uk: "a pistol shot was
  25 to 30 yards"; and "a pistol shot or thirty yards was more common" in battle. A US Naval
  Institute article on *Constitution* and *Guerriere* glosses "half-pistol shot" as "about 25
  yards", which implies a pistol shot of about 50 yards (**unverified**, seen in a search excerpt).
- **No period source I read gives a figure.** The word was a measure of nearness, not a range
  table entry. A sea-service pistol hit nothing useful beyond a few yards, so the phrase means
  "close enough to fire a pistol across", not the pistol's range.
- **Range:** half pistol shot 12 to 25 yards (11 to 23 m); pistol shot 25 to 50 yards (23 to
  46 m).

### Musket shot and half musket shot

- **Naval usage was short.** Hutchinson (1777), p. 177, on exercising the guns at a cask: stand
  towards it "till within a half cables length, or musket shot of it." He equates musket shot
  with half a 240-yard cable, 120 yards.
- **Steel's "convenient distance" for a fleet action** is "properly within the point-blank range
  of a musket, so that all the artillery may do effectual execution" (Naval Tactics, p. 395).
- **Army treatises were longer.** Barbieri quotes Lochee (1783, p. 37), "the range of musket shot
  to be 300 yards"; Simes (1776), "the ordinary range of a firelock" at 240 yards; and Clairac
  (1773, p. 147), "the smallest range of a musket" at 160 to 200 yards.
- **Smyth (1867), MUSKET-SHOT:** "Was the computed distance of 400 yards, now undergoing
  change." This is a late, rifled-musket figure.
- **nelsonsnavy.co.uk:** "a musket shot about 200 yards".
- **Range:** musket shot 120 to 300 yards at sea (110 to 275 m), with 200 yards (180 m) the
  middle. Half musket shot is half that, 60 to 150 yards, middle 100 yards (90 m).

### Within hail

- **The words.** Smyth: "_Pass within hail_, a special signal to approach and receive orders or
  intelligence, when boats cannot be lowered or time is precious. One vessel, the senior, lies to;
  the other passes the stern under the lee." Also "SPEAK A VESSEL, TO. To pass within hail of her
  for that purpose." Falconer's SPEAKING-TRUMPET was used "to propagate the voice to a great
  distance".
- **No source gives a distance.** The nearest is Hall (*Fragments*, Second Series, ch. X,
  p. 48): the brig *Lyra* "had been hanging for the last half hour on the frigate's
  weather-quarter, at the distance of a cable's length ... The wind was so light, and the brig so
  close, that no signal was made to heave to." At a cable in light air, no flag was needed.
- **Passing under the lee** puts the junior ship downwind, where the senior's voice carries.
- **Estimate:** a trumpet hail is understood out to about 100 to 200 m in light to moderate wind
  from to windward, and much less from to leeward or in a gale. One cable is a fair "within hail".

### Point-blank, gunshot and random shot (great guns)

- **Definitions.** Falconer, RANGE: the flight of a shot is "distinguished ... into two different
  ranges, of which the first is called the point-blank, and the second, the random-shot." A gun
  cannot be "pointed at an object ... if that object is not within the distance of the point-blank
  range; for beyond that, the stroke is very uncertain." Random shot is fired with the breech
  resting on the bed, at the greatest elevation.
- **Point-blank in yards.** Smyth, POINT-BLANK RANGE: "It varied from 300 to 400 yards, according
  to the nature of gun; and was measured by the first graze of the shot fired horizontally."
  Hall (*Fragments*, Third Series, ch. XXII, pp. 138–139), after Douglas's tables: a long
  24-pounder nine feet above the water, against "another first class frigate distant two hundred
  and ninety-seven yards, the gun may be laid point-blank." RMG 36823 gives a 24-pounder "300
  yards" at point blank and "about a mile" at 10 degrees.
- **Gunshot.** Smyth, GUN-SHOT: "the distance up to which a gun would throw a shot direct to its
  mark, without added elevation; as the 'line of metal' ... was generally used in laying, this
  range was about 800 yards." His entry BLANK gives "point-blank, equal to 800 yards" for the same
  line-of-metal sense. nelsonsnavy.co.uk: "a gunshot about 1000 yards". Laying by the line of
  metal (the top of the barrel) gives a degree or so of elevation, which is why gunshot is longer
  than true point-blank.
- **Random shot.** Smyth, RANDOM SHOT: the utmost range, at up to 45 degrees, "supposed to carry
  about ten times as far as the point blank." Ship's guns could not elevate that far in their
  ports, so the working maximum was perhaps 2,500 to 3,000 yards (**estimate**).
- **Long gunshot** is not defined in any source I read. It is used in logs for the edge of
  effective fire. **Estimate:** 1,000 to 1,500 yards.

### Close order and open order

- **Half a cable, 1691 to 1759.** The Permanent Instructions (Rooke 1703, Corbett p. 197): in
  fight, "to keep within half a cable's length one of another, or if the weather be bad, according
  to the direction of the commanders." Boscawen 1759, art. XIV (Corbett p. 219): in line of battle
  "keep at the distance of half a cable's length from each other", with separate signals for one
  cable and two cables. Corbett notes the French under d'Estrées and Tourville used "a full cable".
- **One cable, 1782.** Rodney's signal book (Corbett p. 225): "1. Line ahead at one cable."
- **Howe defines the two orders, 1782** (art. X, Corbett p. 239): for "more open order, it will be
  generally meant that they should keep from one to two cables' length asunder, according as the
  milder or rougher state of the weather may require; also that they should close to the distance
  of half a cable, or at least a cable's length, in similar circumstances."
- **Wider after Trafalgar.** Gambier 1807 (Corbett p. 327): "two cables' length from and in the
  wake of each other, increasing that distance according to the state of the weather." Corbett's
  note: "The normal distance was then a cable and a half." Cochrane's signal 44 (Corbett p. 330):
  "Form line of battle in close order at about a cable and a half distant."
- **Weather widens it.** Steel, p. 390, at anchor: "When it blows so fresh as to require the
  topsails being reefed, two cables length distance may be kept between the ships, and even three
  if it be likely to blow hard."
- **Falconer (1780), LINE:** ships in the line are "about 50 fathoms distant from each other"
  (100 yards, half a cable). **Smyth (1867), LINE OF BATTLE:** "about 1 cable, or 100 fathoms";
  OPEN ORDER: "Any distance ordered to be preserved among ships, exceeding a cable's length."
- **Nelson's memoranda** of 1803 and 1805 give no interval between ships. They concern the
  divisions and the attack.

## 2. How station was kept and judged

### The ordered distance and its tolerance

- **The interval** was set by the signal for the order, as above: half a cable to a cable in close
  order, one to two in open order, measured mainmast to mainmast.
- **Better a little too open.** Instructions of 1816, art. IV (Corbett p. 342): "it may also be
  better to form at a distance a little greater, rather than smaller, than the prescribed
  distance, as it is easier to close the line than to extend it." Ships were also to haul up "a
  little to windward rather than to leeward" of the next ahead.
- **A signal for a ship too far off.** Rodney 1782, signal 8: "for the next ship ahead ... which is
  at too great a distance, to close". Boscawen 1759: when a ship is out, "that ship is immediately
  to close, and get into his proper station."
- **No source I read gives a tolerated error in yards.** Steel (p. 388) shows the scale that
  mattered: 100 fathoms is "not sufficient" for a disabled ship that has "dropt above fifty
  fathoms to leeward in veering" to get clear ahead of the next astern. So half an interval was a
  dangerous error. **Estimate:** a well-kept line held each ship within about a quarter of the
  interval, 25 to 50 m at one cable.

### How it was judged

- **By the angle the next ship subtends.** Glascock (1836), p. 184, note: "A quadrant on the
  forecastle will always indicate the drawing-up or dropping of one vessel on another." The
  officer measures the angle from the other ship's waterline to her masthead. If it grows, she is
  closing; if it shrinks, she is dropping. Hall (Third Series, ch. XXII, p. 138) gives the method
  for range: "if the class to which an enemy's ship belongs be known, the height of her masts is
  known also pretty nearly; and thence, by a very simple process, her distance may be discovered.
  An angle taken with a quadrant by one of the midshipmen would settle this point at any moment."
  A quadrant here is the reflecting octant, the forerunner of the sextant.
- **Worked angles (estimate, from the game's heights):** the frigate's main truck is about 45 m
  above the water. It subtends about 13.7 degrees at one cable, 6.9 degrees at two cables and 4.6
  degrees at three. The hoy's 18 m mast subtends about 11 degrees at half a cable, 5.6 degrees at
  one cable and 2.8 degrees at two. A 10 % change in range changes the angle by 10 %, roughly
  0.3 to 1.4 degrees. An octant reads to a minute of arc, so changes of a few metres show.
- **By compass bearing.** Steel's chase rule (pp. 338–339): "set her exactly with a compass"; if
  she draws aft you are gaining, if forward she is. Howe 1799, art. VIII (Corbett p. 268): in a
  line of bearing "the ships are to preserve that relative bearing from each other". Gambier 1807:
  the leader of the lee division keeps "the leader of the weather column two points before her
  beam". Boyd (1860, p. 427): tack in close order "when your next ahead is four points on the
  weather bow; in open order, five points."
- **By eye, and the watch's attention.** Glascock (p. 183): the officer of the watch's duties are
  "the steerage, and sails of the ship, together with the preservation of the vessel's station in
  the line". On being relieved he points out "the exact position of the admiral, and those of the
  immediate leader a-head, and the ship next in succession astern". His note on p. 184 condemns
  "permitting the ship to drop astern, or to remain, out of her station, until the watch is nearly
  expired, and then setting all sail to recover lost ground."

### How it was kept

- **Make and shorten sail.** The commonest log entry. *Queen*, 1794: "Made and shortened sail
  occasionally to preserve our station in the line" (*Logs* vol. 1, p. 68). *Monmouth*,
  Camperdown: "Shortened sail to keep our station" (p. 291). *Russell* was told to "carry all the
  sail we could with safety to keep our station" (p. 123).
- **Sail in proportion to the admiral's.** Howe 1799, art. IX (Corbett p. 268): ships "put
  themselves under a proportion of sail correspondent to their comparative rate of sailing with the
  admiral's ship." Captains must know "the proportion of sail required for suiting their rate of
  sailing to that of the admiral ... not only to keep their stations in the line of battle, but
  also to keep company with the fleet on all other occasions." **This is the period's "match
  speed".**
- **Change sail when the course changes.** Glascock (p. 185): distance "can only be effected by
  shortening, or increasing sail; for, when a ship tacks, or hauls closer to the wind ... she will
  require an increase of sail ... when a ship is to keep away from the wind, it will be requisite to
  shorten sail."
- **Back the mizzen topsail.** *Culloden*, 1794: "Backed the mizen topsail occasionally" to keep
  station (*Logs* vol. 1, p. 137). Totten ¶ 671 (p. 212): fast ships "are obliged frequently,
  besides reducing sail, to back the mizzen topsail ... with the head and main sails full, will only
  deaden her headway in some degree. A fast-sailing vessel will sometimes keep her station for
  hours, with her mizzen topsail aback." Steel (p. 293) uses the mizzen topsail full or aback
  "according as you may have occasion to shoot a-head or drop a-stern". Boyd (1860, p. 435) later
  calls backing it "very objectionable, and in the line ... expressly forbidden" (see
  `sail-handling.md`, section 5).
- **Shiver the mizzen topsail, or haul up a clew of a course.** Gardner shivered it; Molloy hauled
  up "one clew at a time of the mainsail, then the foresail to check speed" (**unverified**, in
  Willis 2004, cited in `sail-handling.md`).
- **Back and fill the topsails.** The Dutch line at Camperdown was seen "with topsails backing and
  filling to keep the stations in a line of battle" (*Logs* vol. 1, p. 314).
- **Steer.** Edging away lengthens the path; luffing shortens it. Glascock (p. 185, note): when the
  leader hauls closer to the wind, "it sometimes becomes necessary for the follower astern to bear
  away a little more from the wind".
- **A drogue or a sail towed astern** is not mentioned in any naval source I read for keeping
  station. It was a merchant and small-craft device for heaving to or slowing in a seaway. Treat it
  as out of period practice for a frigate in company.

## 3. How quickly a frigate answers a change of sail

### Bracing by hand

- **No period source times a single brace.** `sail-handling.md` (section 2) estimates 30 to 60 s
  to shiver the yards by the braces, with no one aloft, and 5 to 15 s to take the drive off by
  letting fly.
- **The game's figure.** `braceRate` is 3 degrees per second for a trained crew. A close-hauled
  topsail shivers when its yard is braced in about 15 to 20 degrees, which takes 5 to 7 s at that
  rate. Bracing it square to lay it aback takes about 20 s.
- **Estimate for orders given from the quarterdeck:** add 10 to 20 s for the order to pass and the
  hands to man the brace, unless they are already standing by. The mizzen topsail is the smallest
  yard and is worked by the afterguard on the quarterdeck, so it is the quickest. Totals: shiver
  the mizzen topsail 15 to 25 s; shiver or back the main topsail 25 to 45 s; fill again in the
  same times.

### Losing or gaining a knot (estimate, from the game's hull model)

The game's resistance is R = 2673·u² newtons at speeds below a Froude number of 0.25 (about 10
knots), and the frigate's effective mass in surge is 1,431 t. From those two figures:

- **Coasting with all drive off,** speed falls as v(t) = v₀ / (1 + v₀·t / 535 m). Losing one knot
  takes about 35 s from 6 to 5 knots, and about 87 s from 4 to 3 knots. A slow ship coasts a long
  way.
- **The time constant near a steady speed** is τ = 268 / u seconds, with u in metres per second.
  That is about 130 s at 4 knots, 87 s at 6 knots and 65 s at 8 knots. After a small change of
  sail, the ship covers about 63 % of the change in speed in one τ and about 95 % in three.
- **How much speed one sail is worth.** Steady speed goes as the square root of the drive. Under
  topsails, courses, jib and spanker (about 1,400 m² in the Apollo), the mizzen topsail is about
  9 % of the area and the main topsail about 21 %. Assuming drive in proportion to area, and that
  a sail aback pushes back about as hard as it drew:
  - mizzen topsail shivered: about 5 % slower, 0.2 knot at 4 knots;
  - mizzen topsail aback: about 9 % slower, 0.35 knot at 4 knots, 0.55 at 6;
  - main topsail shivered: about 11 % slower, 0.45 knot at 4 knots, 0.65 at 6;
  - main topsail aback: about 24 % slower, 1 knot at 4 knots.
- **So:** shivering or backing one topsail changes the speed by a quarter of a knot to a knot,
  and the ship settles to it over 3 to 6 minutes. This agrees with Totten's "deaden her headway in
  some degree" and with the earlier note's "trims a knot or so off her".
- **Gaining a knot** after filling takes about the same time, since the time constant is set by
  the hull, not by which way the speed is changing.

## 4. The words for the orders

- **Keep station.** Period. Howe's signal 4, "To keep station in [order of] battle or sailing"
  (*Logs* vol. 1, p. 10). The logs say "keep our station", "keep in our station", "preserve our
  station in the line", "regained our station".
- **Keep company.** Period. Howe 1799 (Corbett p. 268): "keep company with the fleet on all other
  occasions." Smyth, CONSORT: "Any vessel keeping company with another."
- **Close.** Period. To shorten the distance to a ship or a station: "that ship is immediately to
  close, and get into his proper station" (Boscawen 1759); Rodney's signal "to close"; "made sail as
  per signal to close with the fleet" (*Goliath* at St Vincent, 1797, *Logs* vol. 1, p. 225);
  "close with their opponents" (Howe 1799). "Close her" in the sense of closing an enemy is period.
- **Close up.** Period, in the sense of filling a gap in a line: "the ships astern of him are to
  close up to fill the vacancy he has made" (Instructions of 1816, art. V). Distinct from a flag
  hoisted "close up" (`signals.md`).
- **Haul off.** Period. Smyth: "To sail closer to the wind, in order to get further from any
  object." It opens the distance by turning towards the wind, not by losing speed.
- **Draw off.** Period, for withdrawing from an enemy: "put the mainsail on her ... and draw off if
  we can" (Marryat, quoted in `period-language.md`).
- **Sheer off, keep off.** Period. Smyth, SHEER OFF: "To move to a greater distance, or to steer so
  as to keep clear of a vessel." KEEP OFF: "To fall to a distance from the shore, or a ship."
- **Open the distance.** **Modern.** The period said "keep in more open order" (Howe 1782),
  "extend the line" (1816, art. IV), or "spread" (Smyth, SPREAD A FLEET: "To keep more open
  order").
- **Separate.** Period, but meaning to leave the fleet: "No ship is to separate from the body of
  the fleet, in time of action" (Howe 1799, art. XV). "Separate from her until three cables off"
  is understandable but not idiomatic. "Haul off", "sheer off" or "drop astern" fit better.
- **Drop astern.** Period. Steel's glossary: "The retrograde motion of a ship" relative to
  another. Smyth: "To slacken a ship's way, so as to suffer another one to pass beyond her."
- **Make more sail to keep station.** Period. "Made all sail to get into our station" (*Monmouth*,
  *Logs* p. 291); "carry all the sail we could with safety to keep our station" (*Russell*,
  p. 123). The signals "make more sail" and "shorten sail" were standard (Howe 1799, art. IX).
- **Keep her bearing.** Period in substance: "set her exactly with a compass" (Steel, p. 338);
  "preserve that relative bearing" (Howe 1799, art. VIII). The exact phrase "keep her bearing" I
  did not find; "keep her on the same point" or "keep her two points on the bow" is nearer the
  period.
- **Edge down.** Period. Smyth: "To approach any object in an oblique direction." Steel (p. 340)
  lays a ship aboard "by edging down suddenly upon her". Edge away is the opposite: bear off
  gradually.
- **Range up.** Period. Smyth, RANGE: "To sail in a parallel direction, and near to; as ... 'the
  enemy came ranging up alongside of us.'" Steel (p. 343): "run up close along-side".
- **Come up with.** Period, for overtaking a chase. It is the natural word for "close on her".
- **Match speed.** **Modern.** The period said "render her velocity equal to that of her
  adversary" (Steel, p. 340) or "suit her rate of sailing to" another's (Howe 1799, art. IX).
- **Close at a knot.** **Modern** in form. No period order names a rate of closing. An officer
  would say "we are coming up with her fast" or "we gain on her but slowly"; the captain would order
  sail made or shortened until the gain looked right.

## Recommendations for the game

Distance words, each with one figure:

- **Half pistol shot:** 20 m (about 22 yards). Range in the sources: 11 to 23 m.
- **Pistol shot:** 40 m (about 45 yards). Range: 23 to 46 m.
- **Half musket shot:** 90 m (about 100 yards). Range: 55 to 140 m.
- **Musket shot:** 180 m (about 200 yards). Range: 110 to 275 m at sea.
- **Within hail:** 150 m. Estimate. Shorten it to leeward and in strong wind.
- **Point-blank (great gun):** 275 m (300 yards). Range: 270 to 365 m.
- **Gunshot:** 750 m (about 800 yards). Range: 730 to 915 m.
- **Long gunshot:** 1,200 m. Estimate.
- **Random shot:** 2,700 m. Estimate of a ship gun's working maximum.
- **Cable, cable's length:** 185.2 m, a tenth of a nautical mile. The old 120-fathom cable is
  219 m (240 yards); the fleet's 100 fathoms is 183 m.
- **Close order:** 1 cable (185 m) between mainmasts. Howe allows half a cable in fine weather.
- **Open order:** 2 cables (370 m). Howe allows one to two.

Station-keeping:

- **Default station distance astern:** 1 cable (185 m), measured mast to mast. That leaves about
  140 m of open water between a frigate's bow and the stern of a frigate ahead.
- **Tolerance before the officer of the watch remarks on it:** a quarter of the ordered distance,
  and not less than 25 m. Estimate.
- **How the officers judge it:** the octant angle to the other vessel's masthead, and her compass
  bearing. Report range in cables and half-cables, bearing in points.

Answer times:

- **Shiver the mizzen topsail:** 15 to 25 s from the order. Main topsail: 25 to 45 s. Laying a
  topsail aback takes the same. All estimates; the game's 3 degrees per second is the fast end.
- **Speed change from one topsail:** 0.2 to 1 knot (section 3). The ship settles to its new speed
  in 3 to 6 minutes.
- **Coasting with all drive off:** about 35 s to lose a knot from 6 knots, and about 90 s from 4
  knots.
- **For a stated rate of closing,** the master should make or shorten sail in steps. He waits
  about one time constant (1.5 to 2 minutes at 4 to 6 knots) before judging the result. Hunting
  faster than that will overshoot.
