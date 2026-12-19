# Anchors and anchoring: a brig-sloop's ground tackle in 1796, the evolutions, and the risks

For `docs/design/anchoring.md` (ticket T75, the user's interview of 2026-12-16). Mission 2, a
particular service, needs a sloop to lie off a cove at night, kedge off a shoal and slip her cable
in a hurry (`a-particular-service.md`, decided 9). The roadmap's note "Anchors, anchoring and sea
anchors" asked for this research before any plan.

Written 2026-12-16 from the period books kept under `sources/`, read in full for anchoring. Some of
Steel's tables are unreadable in the OCR text and were read from the archive.org scans of the same
volumes; those places say "read from the scan".

## How to read this note

- **The sources for 1796.** Hutchinson 1777, Falconer 1780, Steel 1794 (two volumes) and Lever
  1808 (the 1827 printing in `sources/`). These four describe the hemp cable and the capstan with
  messenger and nippers of our period. The *Logs of the Great Sea Fights* (Navy Records Society)
  give real cases from 1794 to 1805: the Nile, Copenhagen and the Trafalgar gale. The
  *Regulations and Instructions relating to His Majesty's Service at Sea* (1731, in force until
  1806) give the rules for the stores and who answers for them.
- **The later sources.** Dana 1840 and 1841, Glascock 1836, Brady 1848, Boyd 1860, Smyth 1867 and
  Luce 1868. By the 1830s chain cable had come in, so these are used only where they plainly
  describe the older practice, or where the earlier books say nothing. Each such use is marked
  "(later)".
- **Steel copies Hutchinson** word for word in places. Where the two agree they count as one
  witness, not two.
- **Labels.** A quotation is the book's words, trimmed with "...", the long s written as "s".
  "Arithmetic" is worked out here from the books' figures. "INFERENCE" is a reading of the
  sources that they do not state. "ESTIMATE" is a figure the game needs that no source gives.
  "Outside the sources" is modern knowledge, not checked against the books here.
- **Pages.** Printed page numbers from the running heads. Falconer, Smyth and the Gutenberg texts
  (Dana, Marryat) are cited by headword or chapter. "Logs 2, p. 113" means volume 2, page 113.

## A few terms first

- **Bower anchors**: the two working anchors, carried at the bows. The *best bower* is to
  starboard, the *small bower* to larboard; despite the names they are the same weight.
- **Sheet anchor**: a third anchor of the same weight, kept for the worst. **Spare**: a fourth, the
  same again, carried by larger ships.
- **Stream anchor** and **kedge**: smaller anchors, carried out by boat. The stream is about a third
  of a bower, the kedge about a seventh.
- **Cable**: the hemp rope an anchor rides by. **Hawser**: a smaller rope, used on a kedge.
  **Messenger**: an endless rope round the capstan that the cable was bound to for heaving in.
  **Nippers**: the short lashings that bound cable to messenger.
- **Scope**: how much cable is out. **Veer**: let more cable out. **Heave in**: haul it back, at the
  capstan.
- **Short stay**, **up and down**, **a-weigh**: the stages of weighing. At a short stay little cable
  is out and she is nearly over her anchor. Up and down, the cable hangs straight down. A-weigh, the
  anchor has broken out of the ground.
- **Catting and fishing**: hoisting the anchor to the cathead (the beam at the bow) and then
  lifting its flukes to the ship's side to stow it.
- **To come home**: of an anchor, to break out of the ground and drag. A ship whose anchor comes
  home **drives**.
- **Slip**: let the cable run out end for end with a buoy on it, to come back for it later. **Cut**:
  take an axe to it, losing it unless the anchor's own buoy is found again.
- **Spring**: a rope from the ship's quarter to the cable or the anchor, hove on to turn her
  broadside while she lies at anchor.
- **Kedging** or **warping**: moving the ship by carrying a small anchor out in a boat, dropping it
  and heaving her up to it, again and again.

## 1. The ground tackle of an Albatross-class brig-sloop

The *Pelican* is about 367 tons burthen with 121 men (`src/ship/classes/albatross.ts`). Steel's
tables have a column for a 14-gun ship of 300 tons and one for a 20-gun ship of 400 tons; she is
taken between the two.

### The anchors

- **Steel 1794 vol. 2, p. 287** (read from the scan): "ANCHORS though they bear different names on
  board of ships in the royal navy, as sheet, best bower, small bower, and spare, are of the same
  weight. The stream and kedge anchors are smaller, and grapnels are for boats. ... from 80 to 20
  guns inclusive, 6 anchors; ships of 300 tons, and sloops, have 5; and brigs and cutters 3
  anchors."
- **Steel 1794 vol. 1, p. 81**, "The Number of Anchors allowed each Ship in the Royal Navy, with
  their Weight and Value" (read from the scan; a hundredweight, cwt, is 112 lb):
  - 14 guns, 300 tons: 3 anchors of 20 cwt; a stream of 7 cwt; a kedge of 3½ cwt.
  - 20 guns, 400 tons: 4 anchors of 25 cwt; a stream of 7½ cwt; a kedge of 3½ cwt.
  - Sloops, 200 tons: 3 of 15 cwt, a stream of 6, a kedge of 3.
  - "Brigs, 200 tons": 3 of 12 cwt, no stream or kedge. These are gun-brigs, half her size, not
    brig-sloops.
- **Steel's own rigging table** for the "16 and 14 Gun Sloop, 300 and 280 Tons" (vol. 2, p. 128,
  read from the scan) has stoppers and shank painters for four heavy anchors, sheet, best bower,
  small bower and spare. So Steel's two tables disagree on whether a sloop carried a spare.
- **Lever 1808, p. 67**, for men of war generally: "one Sheet Anchor, one Spare Anchor, two Bower
  Anchors, one Stream Anchor, and one Kedge"; "the two Bower, and Sheet Anchors are of the same
  size, as are their Cables."
- **Rules of thumb** (later). Brady 1848, p. 254, and Luce 1868 give "five cwt. for every hundred
  tons burden" for ships smaller than frigates, which is lighter than Steel's Navy allowance by
  about a quarter.
- **Arithmetic for 367 tons**, between Steel's columns: bowers and sheet of about **24 cwt** (1,220
  kg) each, a stream of about **7½ cwt** (380 kg), a kedge of **3½ cwt** (180 kg). A 24 cwt anchor
  has a shank of about 13 ft 8 in and an oak stock of about 14½ ft (Steel vol. 1, pp. 80–81).
- **Kedge stocks**: Falconer (KEDGE) gives "an iron stock, which is easily displaced, for the
  convenience of stowing them"; Steel (vol. 1, p. 80) says kedge stocks "were formerly of iron but
  are now mostly of wood".

### The cables

- **Sizes** (Steel vol. 1, the cordage table after p. 72, read from the scan, "The Number of Cables,
  and their Sizes, allowed in the Navy"): sloops, **5 cables of 13½ inches** round and a stream
  cable of 8 inches; a 20-gun ship, 6 of 14½ inches and a stream of 8. So the *Pelican* has 5 or 6
  heavy cables of 13½ to 14 inches.
- **Length.** The Navy's cable was **100 fathoms**, not the merchant 120. Steel vol. 1, p. 67, the
  Navy's contract: "each cable to be 100 fathoms long; cablets 120 fathoms; hawsers, down to 7
  inches inclusive, 108 fathoms". Ropes "made in the King's yards, if cable laid, stand 102
  fathoms" (the cordage table's preface). The "cable's length" of 120 fathoms (Falconer, French
  section) is a measure of distance and the merchant's cable. One cable is about 183 m.
- **Splicing.** Falconer, CABLE: "it is necessary to splice at least two cables together, in order
  to double the length when a ship is obliged to anchor in deep water. For although it is not common
  to anchor in a greater depth than forty fathoms, yet if there is only one cable ... the anchor will
  of necessity sustain the whole weight and violent jerking of the ship". Lever p. 67: "on the
  Channel and Home Service, there are generally three Cables on the best Bower, two on the small
  Bower, and the Sheet Cable". For five cables, INFERENCE: two on each bower, one on the sheet.
- **Weight.** Steel vol. 1, p. 68 (read from the scan): a 100-fathom cable of 13½ inches weighs 38
  cwt 3 qr, about 43 lb a fathom; of 14 inches, about 47 lb a fathom. A cable is about 2 tons of
  rope. Steel's rule: "multiply the Size of the Rope by itself, and one fourth of that Product is the
  Weight in Hundreds" for 120 fathoms.
- **In water** (Outside the sources): tarred hemp is a little heavier than sea water, so a soaked
  cable weighs perhaps a third of its weight in air, about 3 kg a metre. Arithmetic: a whole cable
  hanging in the water weighs about half a ton. It sags little under a strain, so most of the scope's
  value is in the angle of the pull at the anchor and the cable's stretch, not its weight.
- **Strength.** No source of 1794 or earlier gives one. Boyd 1860, p. 150 (later): "multiply it by
  its circumference and divide by five", in tons, "only to the very best cordage". Luce 1868
  (later): "In practice, however, it should not be subjected to more than half this strain", and
  cable-laid rope "is the weakest of all". Arithmetic: a new 13½-inch cable breaks at about **28 to 36
  tons** (by the C²/5 rule, and by counting its yarns at Luce's 76 lb a yarn), and should not be held
  at more than about 10 to 18 tons. Chafe and wet weaken it, by an amount no source gives.
- **The kedge's hawser.** Not given for a sloop. INFERENCE: 5 to 6 inches and 120 to 130 fathoms
  (Steel's contract lengths for hawsers, and Lever's glossary, "a Hawser or Cablet is generally
  bent").
- **Chain** did not exist at sea in 1796. Brown's chain cable dates from 1808 (Luce, "Chain
  Cables", pp. 280–281); Lever's 1819 edition says chain cables are "now in general use" (p. 416).
  All the *Pelican*'s ground tackle is hemp.

### Where they were stowed, and how quickly each could be let go

- **The bowers** hang at the catheads by a stopper and a shank painter, "a little abaft their
  respective catheads" (Steel vol. 2, p. 287).
- **At sea the cables are unbent.** Lever p. 94: "When Land is expected to be made, the BOWER
  CABLES are bent": run out of the hawse holes, clinched to the anchor rings, and "a long Range of
  the Cables is hauled up, the Tiers are all clear for running, and the Stoppers and Ring Ropes got
  ready." Steel vol. 2, p. 288: "Anchors (except when at sea) should always have a cable clinched to
  the ring ready for letting go; also a buoy rope with a buoy."
- **Ready to let go.** Steel vol. 2, p. 289: "The stock lashing being cast off, and nothing but the
  anchor stopper and shank painter retaining the anchor, men are stationed to stand by them, and let
  go at the moment ordered." Falconer, ANCHOR: "a-cock-bill ... ready to be sunk from the bow at a
  moment's warning". Once ready, a bower goes in seconds.
- **The sheet and spare** are lashed in the waist abaft the fore shrouds (Steel vol. 2, p. 288).
  "The sheet anchor ... is the first resource in a gale of wind, after parting with either of the
  bowers; for which reason, when in port, the sheet cable is kept bent, and the anchor is over the
  side ... ready for cutting away in case of necessity."
- **The stream and kedge** are stowed on the spare (Steel vol. 2, p. 288). "The stream anchor ...
  when used, it is sent in the long-boat or launch, with its cable bent, and let go at any particular
  spot ... The kedge ... is frequently used to stop a ship for a tide in little winds; but, if the
  wind is too powerful for the kedge, the stream anchor is substituted. The kedge is sometimes used in
  moderate weather, to warp the ship so as to shift her birth."
- **Buoys.** Each anchor in use has a buoy on a rope from its crown, to show where it lies and to
  weigh it by if the cable parts (Falconer, BUOY-ROPE). Steel's sloop table (vol. 2, p. 128): buoy
  ropes of 4 inches and 20 fathoms for the bowers and sheet, 3 inches and 24 fathoms for the stream,
  2½ inches and 24 fathoms for the kedge. Falconer, BUOY: "To stream the Buoy, is to let it fall
  from the ship's side into the water, which is always done before they let go the anchor".
- **Bending the cables at sea takes time,** and no source says how long. INFERENCE: some minutes
  for a party for each cable, longer for the sheet, which has first to be got over the side by
  tackles. Marryat (*Frank Mildmay*, fiction) has the anchor let go with no cable bent to it: "away
  it went sure enough; but the devil a cable was there bent to it".

### The capstan

- **A sloop of war had a capstan, not a windlass.** Steel's sloop table (vol. 2, p. 129) gives
  "Swifters for Capston-Bars" and no viol. Steel vol. 2, p. 307: "SHIPS without a jeer capstern have
  no viol, but heave in their cables by the messenger ... passed with three or four turns round the
  capstern on the upper deck, and the other end is passed forward round the rollers". Merchant ships
  and small vessels used a windlass (Steel p. 308; Falconer, WINDLASS).
- **The work.** A 13½-inch cable was too big to go round the capstan. The messenger went round it and
  forward round rollers; nippers bound cable to messenger at the manger; boys walked them aft and
  took them off at the main hatchway, where the cable went down to its tier (Steel vol. 2, pp.
  306–307; Lever p. 109; Falconer, NIPPERS: "five or six of them are commonly fastened about the
  cable ... at once").
- **Men at the bars.** No source gives a sloop's. Boyd 1860, pp. 103–104 (later), a large ship's
  capstan of 14 bars with five men to a bar: "70 men may move a weight of about 4½ tons". ESTIMATE
  for the *Pelican*: 8 to 10 bars of about 10 ft, three or four men to a bar, so **30 to 40 men at the
  bars**, besides about ten nipper-men, boys, stopper-men and tierers. By Boyd's figures that holds 2½
  to 3 tons on the messenger: enough to weigh a 24 cwt anchor out of the ground, not enough to pull
  the ship up to it against a strong wind without help from the sails.

## 2. The evolutions

For each: the steps as the books give them, the hands, the time where any source gives one, and
what goes wrong. **No book gives a time for coming to an anchor, mooring, rigging a spring or
heaving up a man-of-war's anchor.** The times below are the only ones in the sources, then the
ESTIMATES the game needs.

### 2.1 Coming to an anchor

- **Preparing.** The cables bent and ranged (above); Hutchinson pp. 60–61: "the buoy and buoy rope,
  range of cable, handspikes, stoppers, ring-ropes, and buckets of water to throw on the windlass or
  bitts, be all ready". Steel p. 289: water by the bitts "to prevent its firing by the friction".
- **Under easy sail.** Steel p. 291: "under an easy sail, such as the three topsails, jib, or fore
  topmast staysail ... Nor should an anchor ever be dropt to leeward of the place you mean to bring up
  in". The topsails clewed up at the mastheads, not lowered, "you run less danger of spliting".
- **The sequence, close-hauled** (Lever p. 97, and Steel p. 292 in the same order): stand on under
  topsails and fore topmast staysail "until you are within about two ships lengths of the place where
  you mean to drop your anchor; then put the helm a-lee"; clew up the topsails as they shiver, one
  topsail laid aback; "when she gets Stern-way, the Helm is righted, and the Anchor let go"; veer
  cable "to give it time to settle in the ground"; stopper and bitt it; then "the Hands are then sent
  on the Yards to furl the Sails". The anchor is let go only when she has lost her way: "else, you
  would get foul of the anchor stock by running over it" (Steel p. 293).
- **With a tide**: "the Ship's Head must be always put to the Stream" (Lever p. 98), the tide
  stopping her way.
- **Running in before the wind** (Steel p. 294): let go and "veer away the cable plentifully, that
  the anchor may have time to take the ground; then begin to check her gently", letting the stoppers
  break one by one, so as not "to [part] your anchor, by bringing the vessel up at once."
- **Scope.** The books of our period give lengths of cable, not a ratio to the depth: a short service
  of "about 45 or 50 fathoms from the manger-board outwards" when riding in a tideway in a fresh wind
  (Steel p. 298); a second service at 75 fathoms and a long service beyond (Lever p. 67); "as great a
  scope of cable as the place will permit" before bringing up in a sea (Hutchinson pp. 60–61). The
  principle, Steel p. 291: "the more [cable] is out, the flukes become deeper buried, and the ship
  rides in greater safety ... one good anchor, with a long range of cable, is a safer anchorage than
  two anchors with short cables." The first ratio is later: "three times the depth of water" (Boyd
  p. 395), "but a far safer rule would be five or even six times the depth" (Luce, about p. 568). The
  logs: Zealous at the Nile "anchored with the best bower in 7 fathoms sandy bottom and veered to ½
  a cable" (Logs 2, p. 14); Agamemnon at Copenhagen "in six fathom water, veered to one-third of a
  cable" (Logs 2, p. 113); Neptune after Trafalgar "in 20 fathoms red coarse sand with shells. Veered
  to two cables" (Logs 2, p. 234). Arithmetic: those are scopes of five to ten times the depth.
- **Depth.** Falconer, "Anchor-ground": "neither too deep, too shallow, nor rocky; as in the first the
  cable bears too nearly perpendicular ... in the second, the ship's bottom is apt to strike at low
  water". "It is not common to anchor in a greater depth than forty fathoms" (Falconer, CABLE).
- **Hands and time.** Men at the stopper and shank painter, at the stoppers and ring ropes, the
  topmen to clew up and furl. No time is given; the evolution is the approach, a few minutes of
  rounding to, and the veering. ESTIMATE: from "stand by to anchor" with the cable bent, five to ten
  minutes to bring up; furling after.
- **What goes wrong.** Running over the anchor with way on; the anchor fouled by its own cable as it
  goes (Steel p. 291); bringing up too short and dragging or parting (Steel p. 294); on rock the
  cable is "chafed and cut to pieces" (Steel p. 291).

### 2.2 Riding at anchor

- **She swings.** A ship at single anchor lies downwind and down-tide of it, and at each turn of the
  tide swings round it on a circle whose radius is the cable (Lever p. 100). "The Cable is kept on
  the Stretch to avoid fouling the Anchor, which is done by its getting, when slack, round the upper
  Fluke ... or the Stock" (Lever p. 100). The officer of the watch sheers her with the helm and the
  head sails at slack water so she goes round the same way each time (Lever pp. 101–105; Steel p.
  301: "always shoot a ship on the same side of her anchor each tide").
- **The anchor watch.** Smyth, ANCHOR-WATCH (later): "kept constantly on deck during the time the
  ship lies at single anchor, to be in readiness ... to veer more cable or let go another anchor in
  case the ship should drive or part her anchor." Steel p. 291: "the deep sea lead should be [put
  over] ... and the line frequently [tried], to be certain that the ship does not [drive]." Glascock
  1836, p. 92, the sheet-anchor watch: "the deep-sea lead over the side; that axes, bars, and other
  implements for disengaging the anchor are ready at hand".
- **The wind rising.** Steel p. 299: "give her more cable, otherwise the anchor may start by not doing
  so in time, and the ship will not easily be brought up again ... If the gale increases, the
  topmasts should be timely struck, but the fore yard seldom, if ever, should be lowered down, that,
  in case of parting, the foresail may be always ready." Lever p. 102: "the Top Gallant Yards are got
  down, and the Masts struck". Veering is quick; heaving in is not. Luce (later, about p. 599):
  "cable can be veered by two or three hands; but to heave it in, requires a deck tackle and all
  hands."
- **A second anchor.** Steel p. 291: "when the ship has not room to drive, and, if the night be
  dark, let fall a second anchor under foot". Or **back** the anchor: carry the stream or kedge out
  ahead of it on the same line, "a small Check a-head of the Anchor, will prevent its coming home"
  (Lever p. 108; Steel p. 303).
- **Chafe.** The cable wears where it lies in the hawse; "freshening the hawse" is veering or heaving
  a little "to let [another] part of it endure the stress" (Steel's glossary). Leather, canvas and
  grease are served on at the hawse (Steel p. 290).

### 2.3 Mooring with two anchors

- **Why.** In a tideway, one anchor to the flood and one to the ebb, so she swings in little room
  (Falconer, MOORING; Steel p. 302). Where the ground is good and there is room, "it is better to lie
  at single anchor, than to moor" (Steel p. 301). Hutchinson pp. 60–61, in a seaway: "a ship will
  ride much easier and longer by two cables, or more, upon one end, to one good anchor".
- **How** (Steel p. 302): let go the best bower, veer about two cables, let go the small bower, then
  heave in one cable on the best and veer one on the small, so she lies between them.
- **The foul hawse.** Moored, a ship swinging always the same way crosses her two cables: a cross,
  an elbow, a round turn (Lever p. 106). Clearing it is an evolution for all hands in quiet weather
  (Steel p. 305; Lever p. 107: "a disgusting sight to an active Seaman"). No time is given.
- For mission 2 a night off a cove is a single anchor. Mooring is listed for completeness.

### 2.4 Weighing

- **The stages.** Heave short, to "a stay peak"; loose and set the topsails; heave until "up and
  down"; heave until the anchor is "a-weigh"; cat and fish it (Lever p. 110; Steel pp. 310–311; Luce
  pp. 393–395, later, gives the orders: "All hands up anchor! ... man the bars, Heave around! ...
  Pawl the capstan! stopper the cable ... Stations for loosing sail ... Man the bars! ... Heave
  around!").
- **The capstan is manned twice.** Once to heave short, then the men go aloft to loose sail, then the
  capstan again (Luce pp. 393–394). Steel pp. 310–311: "YOU heave short before the top-sails are
  loosened, in order to facilitate the working of the capstern ... [the topsails] would be a-back, and
  consequently in a situation to send the ship a-stern". This is what makes weighing slow in a
  short-handed ship.
- **Casting her head.** As the anchor breaks out she falls off; the yards are braced to cast her the
  way wanted, "always ... to leeward of the anchor, that there may be no risk of its getting foul of
  the cutwater" (Steel p. 310).
- **Sails to help.** With a windward tide and a light wind, "the FORE TOPSAIL may be hoisted to ease
  the Capstern" (Lever p. 111). Against a lee tide and a fresh wind, "it will require great Exertion
  at the Capstern" (Lever p. 111). Steel p. 312, fleeing an enemy: "every sail possible must be set at
  once ... the anchor must be got up and catted as well as it can".
- **Times** (the only ones):
  - Dana, *Two Years Before the Mast*, ch. X (a merchant brig, 1835, at night, a short scope): "after
    about twenty minutes of heaving at the windlass, making sail, and bracing yards, we were well under
    weigh".
  - A foul anchor at a windlass: "two or three hours of constant labor" (Dana, ch. XV).
  - Catting a second anchor: "Five minutes' difference would be a liberal allowance" (Boyd p. 417,
    later).
  - The logs put weighing and making sail inside the same logged hour (Agamemnon, Logs 2, p. 113:
    "At 10, answered the signal to prepare to weigh, weighed and made sail").
  - A practised crew: Hutchinson p. 96, seven colliers "hove up this anchor ... in a quarter of the
    time that it used to be done by 18 men".
- **ESTIMATE for the *Pelican***: heaving in at about **2 fathoms a minute** (arithmetic: a barrel of
  about 1½ ft radius turned by men walking the bars at about half a metre a second gives about 4½
  metres of messenger a minute, less the nippers' stops). From 50 fathoms out in 8 fathoms of water:
  about 20 minutes to a short stay, the bars unshipped while the topsails are loosed and set (5
  minutes), then about 5 minutes to break it out and 5 to cat and fish. **About half an hour in fair
  weather**, within the 20 to 45 minutes the cases suggest; hours with a foul anchor.
- **What goes wrong.** The messenger parts ("In attempting to weigh, the messenger parted twice, by
  which I got a severe wound in my left leg", Phoebe's captain, 29 Oct 1805, Logs 2, p. 311); the bars
  fly back when the ship sends in a sea (Steel p. 307; Smyth, CAPSTAN-BARS: "Many men have been killed
  by this action"); the stock catches the cutwater heaving up to leeward (Steel p. 310); the anchor
  will not break out, or comes up foul (Luce p. 395: "If you cannot break ground and are apprehensive
  that the anchor has hooked under a rock ... let go the other anchor").

### 2.5 Slipping or cutting the cable

- **Steel 1794, pp. 308–309**, "Of cutting or slipping the cable to make sail": "THIS is a quick but
  very expensive method, and practised but in cases of the greatest necessity; such as when the anchor
  is hooked to rocks, and cannot be purchased; in bad weather; when at anchor on a lee shore and in
  danger of being embayed; or when compelled to fly from or pursue an enemy. The cable is cut by an axe
  at the hawse-holes or at the bits. Slipping the cable, if time will permit, (which prevents losing the
  anchor and cable, and is more prudent than cutting,) is by letting the cable run out end for end.
  Observing however before it is either cut or slipped to pass a spare buoy rope in the hawse-hole, and
  fasten it near the [end] ... that it [may] be easily regained."
- **Casting the right way.** A spring from the quarter to the cable, hove taut before the cable goes,
  holds her head round until she has fallen off the right way (Brady §364, later; Dana 1841, "To slip a
  cable": "Hold on to the slip-rope aft, until her head is fairly off; then let go").
- **Ready in advance.** On an open coast merchant ships lay "with slip-ropes on their cables, ready to
  slip and go to sea at a moment's warning" (Dana 1840, ch. IX).
- **Times.** Cutting is instant. Dana 1840, ch. XXV: "in a half an hour from the time when four
  vessels were lying quietly at anchor, without a rag out ... the bay was deserted" (boats in, sail
  loosed and set, slipped). The *Magnificent*, 74, in 1812, everything prepared, cast by a spring and
  cut: "from the cutting of the spring until the sails were set, did not exceed two minutes" (Luce pp.
  406–407). Juno at Toulon, 1794, set every sail "within three minutes" and cut (Hall 1831, third
  series, p. 110).
- **In battle**, the logs are full of it: "At 8, slipped the sheet cable to prevent our falling
  athwart hawse of a French ship" (Majestic, Nile, Logs 2, p. 64); "Cut the spring and stern cable and
  made sail" (Defiance, Copenhagen, Logs 2, p. 100); "Weighed, but was obliged to cut the cable to get
  from under the batteries" (Harpy brig, Copenhagen, Logs 2, p. 128).
- **Getting it back.** A boat finds the buoy, and the ship hauls herself up to it on a warp (Dana
  1841, "Coming-to at a slipped cable"). Theseus after the Nile "warped ... about a mile and
  three-quarters till we got hold of the end of the sheet cable we had slipped", which took days in a
  fresh wind and swell (Logs 2, pp. 49–50). If the buoy is lost, the anchor can only be swept for
  between two boats with a weighted hawser (Steel p. 309; Lever p. 68).
- **The cost.** An anchor and a cable cut away are lost unless swept for: Defiance at Trafalgar,
  "cut the cable and made sail, by which was lost one bower anchor and cable, buoy and buoy rope"
  (Logs 2, p. 254).

### 2.6 A spring on the cable

- **What it does.** Falconer, SPRING: "a rope passed out of one extremity of a ship and attached to a
  cable proceeding from the other, when she lies at anchor. It is usually performed to bring the ship's
  broad-side, or battery of cannon, to bear upon some distant object; as another ship, or a fortress on
  the coast". Steel p. 297: heaving on the spring she turns until "her side makes an angle with the
  tide of 45 degrees" and more as it comes in.
- **Rigged before letting go** (Steel p. 295, "To anchor with a spring, in order to present the
  vessel's side to a place or ship you wish to cannonade"): a hawser from a block in "the aftermost
  port" clinched to the anchor's ring, "the other part ... brought to the capstern"; once anchored, "you
  veer away enough cable and hawser, now a little more of the one, and then a little more of the other,
  according as you wish to present more head or stern".
- **Rigged afterwards** (Falconer, SPRING): "a hawser is run out of the stern, and being carried
  forward, without her side, is attached to the cable, at a competent distance ahead of the ship".
- **In the logs.** Every British ship at the Nile anchored with springs, and so could bring her
  broadside to bear even when not anchored exactly where she meant (the editor, Logs 2, p. 4). At
  Copenhagen the signal was "prepare for battle and for anchoring with springs on the anchor" (Logs 2,
  p. 93). Off Catalonia in 1813 two ships "anchored almost within pistol-shot of the shore ... and,
  with springs on their cables, were prepared to thunder on the enemy" (Crawford 1851, vol. 2, pp.
  276–277).
- **Its limits.** Luce (later, about p. 678): "A spring is at all times little to be relied on,
  compared with a stern anchor. After it becomes dark, a spring will much decrease the certainty of
  your practice." Springs part (Theseus at the Nile, "hauled upon our spring, which was parted", Logs
  2, p. 49) and are shot away.
- **Time.** Not given. The Nile's ships rigged springs and a stern cable in the two or three hours of
  standing in. ESTIMATE: rigged before letting go, no delay; rigged afterwards with a boat, a quarter
  to half an hour.
- **Anchoring by the stern** (the Nile; Copenhagen) is a cable led out of a stern port to an anchor
  let go from aft. Listed here; not needed for mission 2's first build.

### 2.7 Kedging and warping

- **What it is.** Falconer, To WARP: the "lesser anchors ... are carried out in the boats alternately
  towards the place where the ship is endeavouring to arrive: so that when she is drawn up close to one
  anchor, the other is carried out to a competent distance before her ... Warping is generally used when
  the sails are [useless] ... the unfavourable state of the wind, the opposition of the tide, or the
  narrow limits of the channel." Lever p. 106: "a Kedge Anchor and Hawser must be carried out, and she
  may be hove to it by the Capstern, the Hawser being led in through one of the Quarter Ports".
- **The boat.** The stream "in the long-boat or launch, with its cable bent" (Steel p. 288). Brady
  §260 (later): hang the anchor at the boat's stern by stoppers with its buoy; coil the hawser in the
  boat; "When in the right place, heave over the buoy ... and slip the stoppers." Luce p. 340 (later):
  "there is great judgment required in reserving a sufficiency of hawser in the boat", the "guess warp".
- **How far.** Boyd p. 412 (later), a ship ashore: "when they have run out a hundred fathom of it in
  the right direction, let go the kedge". A hawser is 108 to 130 fathoms (Steel's contract).
- **Two kedges, continuously.** Luce p. 341 (later): "the boats should be equally divided into two
  parties ... As soon as the first kedge is let go and the ship started ahead, the other set may 'pay
  and go,' so that when the first is at a 'short stay,' the second may be let go".
- **How fast.** No source gives a rate. The cases: the *Constitution* in the calm of July 1812, warping
  with two anchors carried ahead, "rather gained on the enemy, or, at least, held our own" against
  British frigates towed by a whole squadron's boats (Hull's report, quoted in Luce pp. 341–343).
  Agamemnon at Copenhagen warped from 11 a.m. to 6.30 p.m. and "Made only little progress in warping
  ahead owing to the strength of the current and hardness of the ground" (Logs 2, p. 113). ESTIMATE:
  a few hundred yards an hour in still water with two kedges and two boats, little or nothing against
  a strong stream.
- **What goes wrong.** The kedge comes home on hard ground or in a stream (Agamemnon; Luce p. 400: "If,
  while warping ahead, the kedge comes home, or the hawser parts, proceed at once to make sail or let go
  the anchor"); the boat is dragged under by the hawser (Luce p. 618); and under an enemy's guns, "it
  will always be in her power to annoy the boats which are laying out the tow lines" (Steel p. 343).

### 2.8 Getting off a shoal

- **The method** (Luce pp. 610–612, later, but sail-era practice; Brady §402; Hutchinson p. 96 for the
  colliers): sound round her in a boat to find where the deep water is; carry out the stream anchor in
  the launch toward it and heave; "Have careful hands in the chains by the lead to watch if she moves";
  shift the guns and men to change her trim, or sally the crew from side to side; if she does not move,
  carry out a bower; start the water and pump it out, put provisions and shot into another vessel, spare
  spars over the side; lastly the guns, buoyed. "Ships sometimes get hard and fast after grounding, from
  neglecting to lay anchors out before lightening." Never let go an anchor where she lies: "there is
  great danger of the ship striking on it and bilging" (Luce p. 612). On a falling tide, shore her up
  with the spare topmasts and try again at the next high water.
- **The real cases, striking to afloat** (Logs vol. 2 unless named):
  - Elephant at Copenhagen: an anchor astern "came home"; guns run forward, 25 butts of water started,
    bread into a brig; a gun-brig brought an anchor and cable laid out on the bow; off after **about 5
    hours** (pp. 93–94).
  - Culloden at the Nile, on a rock: the stream anchor carried out a cable's length in the launch, the
    *Mutine* brig's cables brought in at the wardroom window, water, provisions and shot thrown over or
    into the brig; the swell knocked her rudder off; off after **about 8 hours**, leaking 7 feet an hour
    (pp. 72–74).
  - Bellona at Copenhagen: off **about 8½ hours** after grounding by her own log, with the Isis's
    cable (p. 107).
  - Ganymede off Valencia, 1813: **about 14 hours**, with another ship taking her guns and stores
    (Crawford vol. 2, p. 263).
  - Defiance: overnight. Russell: about a day, heaving on both capstans with three other ships' cables
    (pp. 100–101, 111–113).
- **What the cases show.** The stream or kedge carried out first often came home in sand (Elephant,
  Defiance "which we hove home", Russell "brought home the kedge"). What got them off was a heavier
  anchor, usually brought by another vessel, together with lightening and the tide. No log here throws
  guns overboard to get off.
- **Words.** Steel's glossary: NEAPED, "left aground on the height of a spring tide, so that [she
  cannot] be floated till the return of the next spring tide"; WATER-BORNE, "barely a sufficient depth
  of water to float her off from the ground".

### 2.9 Club-hauling

- Steel p. 325: "CLUBHAULING is practised when it is expected that a ship will refuse stays upon a lee
  shore ... put the helm down, and if the ship make a stand before she brings the wind a-head, let go the
  anchor ... When the wind is a-head, cut the cable, and the ship will cast the way required." It costs
  an anchor and a cable (Luce p. 455). A kedge may serve in moderate weather (Steel p. 325, "Another
  method"). Listed for later; not needed for mission 2's first build.

## 3. Holding ground and the risks

### Holding ground

- **What the sources rank.** Only rock and soft ooze, both bad. Falconer, ANCHOR: the anchor comes home
  "especially if the ground be soft and oozy or rocky". "Anchor-ground" is "a bottom which is neither
  too deep, too shallow, nor rocky ... in the third, the anchor is liable to hook the broken and pointed
  ends of rocks, and tear away it's flukes; whilst the cable, from the same cause, is constantly in
  danger of being cut through as it rubs on their edges." Steel p. 291: "In hard and rocky [ground
  anchors] cannot [have] much hold, [cables] are chafed and cut to pieces"; "When ground is soft and
  oozy, and anchors will not hold securely, but come home with little wind, it is common to cover the
  flukes, with a broad triangular piece of plank".
- **Clay.** Hutchinson (1777, "On keeping a clear anchor") is the only one to name it: "a tough clay"
  holds the anchor so firmly that a ship swinging round it can foul her slack cable on the stock.
  Steel p. 301: an anchor tripped out of stiff ground may not take hold again, "for the quantity of
  clay sticking to the fluke prevents its setting into the ground again".
- **Weed.** Marryat (*Frank Mildmay*, ch. XX, fiction drawn from service): the cable was cut by foul
  ground in the night and "The *fucus maximus* ... held us from driving".
- **Silent:** no source ranks sand, shells, gravel and mud one against another. Outside the sources:
  modern practice holds firm sand and stiff mud or clay best, shell and gravel less, soft mud poorly at
  first, and rock worst. The game's figures for holding by the bottom's kind are therefore ESTIMATES.
- **The period's words.** "Good holding ground", "foul ground", "the anchor came home", "she drives",
  "brought up", "riding easy" and "riding hard", "a bad roader" (Falconer, RIDING).
- **How the bottom was known.** The lead armed with tallow: "it brings up some of that substance which
  lies on the surface, such as Sand, Coral, Shells, Oaze, &c. and by these (from repeated trials being
  made and marked in the Charts), the bearings of certain Head-lands, Rocks, Buoys, Sands, &c. are
  generally known" (Lever p. 94). The logs write it so: "Anchored in 20 fathoms red coarse sand with
  shells" (Neptune, Logs 2, p. 234); "came to with the small bower in 10 fathom water, fine sands"
  (Culloden, Logs 2, p. 73). No source here gives the chart's abbreviations.

### Dragging

- **Noticed by** the deep-sea lead over the side (Steel p. 291; Glascock p. 92; Luce, later: "you will
  have instant notice if the vessel parts her cable or drags her anchor"), the anchor watch, the feel
  and sound of the cable (Dana 1840, ch. X), and in the morning: "At 7, struck topgallant masts. Found
  that the ship had driven during the night" (Sirius, Logs 2, p. 315). Silent: no source here names
  taking bearings of the shore to see whether she drives, though the logs write down the bearings of
  the land on anchoring (Zealous, Logs 2, p. 13).
- **What was done**, in the order the Sirius's log gives it off Cadiz after Trafalgar, 25–26 October
  1805 (Logs 2, p. 315): "struck topgallant masts. Found that the ship had driven during the night.
  Veered to 1½ cable. ... let go the small bower and veered to a whole cable. Strong gales with heavy
  rain. Ranged the sheet cable. [26th] At 9.53, parted the small bower cable. Let go the sheet anchor.
  Found the ship driving. At 10.20, brought up. Veered the whole sheet and two cables on the small
  bower."
- **Too late.** The Mexican brig lost at Monterey "from the carelessness or ignorance of the captain,
  who paid out all his small cable before he let go his other anchor" (Dana 1840, ch. XIII).

### A cable parted or cut

- Cut by shot: "Found both the sheet and small bower cables cut by the enemy's shot" (Bellerophon,
  Nile, Logs 2, p. 62); "cut our sheet cable in the splice, being shot two strands through" (Edgar,
  Copenhagen, Logs 2, p. 104).
- Parted at anchor in a gale (Sirius, above); parted with the ship aground and swinging (Culloden,
  "Parted the stream cable close to the end and lost both anchor and cable", Logs 2, p. 73); parted in
  towing (Phoebe, Naiad, Ajax after Trafalgar, Logs 2, pp. 288–311).
- Cut by rock under the cable (Falconer, Steel p. 291, Marryat above).

### A foul anchor and a foul hawse

- **Foul anchor** (Falconer, ANCHOR): "when it either hooks some other anchor, wreck, or cable, under
  the surface of the water; or when, by the wind suddenly abating, the ship slackens her strain, and
  straying round the bed of her anchor entangles her slack cable about the upper fluke of it, and easily
  draws it out of it's place, as soon as she begins to ride with a strain." It no longer holds her
  (Lever p. 100). Smyth (later) calls the slack-cable kind "the seaman's disgrace", being avoidable.
  Fouled on another's anchor, the logs cut: "Found the anchor foul of the Desiree's anchor. Cut the
  cable" (Volcano, Logs 2, p. 132).
- **Foul hawse**: two cables crossed by swinging, moored (above).

### The lee shore

- **At anchor in a gale off a lee shore**, the books' answer is every anchor down in a line, the square
  sails furled, and a long scope (Steel p. 303; Lever p. 108); then strike the masts, and at the last
  "take a stout spring to one of the quarters, slip the cables, let her veer round and go on shore end
  on" (Brady §353, later).
- **The Trafalgar gale** is the real record: "the ships which anchored rode out the gales in safety"
  (the editor, Logs 2, p. 201); the prize hulks that parted were lost on the shore.
- **Our coast.** The bay of Saint-Brieuc faces north and north-east. A northerly or north-easterly
  wind blows into it; a westerly blows off the land (`particular-service.md`, section 5). A sloop lying
  off a cove on the east or south shore of the bay is on a lee shore in a northerly.

### Letting go in time (T100, 2026-12-18)

Added for the user's decision of 2026-12-18 (`tickets.md`, T100): "drop anchor before you need it (away from shore) and
pay out cable to secure to the seafloor"; too close, "beating back upwind away from shore might be the only option".

- **The case: the *Anson*, 29 December 1807.** *The Loss of His Majesty's Frigate Anson* (1808; Project Gutenberg
  57112) gives three accounts of the frigate lost on the bar of the Loe Pool, near Helston, in a gale on a lee shore.
  The second correspondent: "finding she lost ground every tack, she was brought to an anchor", "in 25 fathoms, at five
  P.M."; "It was now quite certain that the ship was embayed." The steward: "had we kept under weigh the ship must have
  struck upon the rocks in a few hours." Both bowers were "veered away to two cable's length". The best bower "parted in
  the hawse-hole" at about four in the morning, and the sheet "from the same cause, about eight". Then "the foretop sail
  was cut, and the ship run on shore": Captain Lydiard "desired the master to run the ship into the best situation for
  saving the lives of the people", and was drowned.
  - **What it shows.** The anchor was let go when the ship could no longer gain ground by tacking, not at the last
    moment; it held her about eleven hours, and fifteen in all. Two cables' length in 25 fathoms is about ten times the
    depth (arithmetic: 240 fathoms of cable), so she wanted nearly a quarter of a mile of sea room under her lee for the
    cable alone. The accounts do not give her distance off when she let go.
- **The test the period used: losing ground.** "She lost ground every tack" is the sign that she cannot claw off: over
  her boards, she goes to leeward over the ground. One tack or wear alone costs ground; the measure is over several.
- **Coming to.** Dana (*The Seaman's Friend*, 1841, ch. XV, "Coming to anchor"; later): "When near the ground, clew up
  the fore and main topsails, put the helm down", and "When she has lost her headway, let go the anchor"; with "a tide
  setting her in, throw all aback". The game's come-to (`comeTo`, A5) does the same: heave to, let go with the way off,
  veer to the service.
- **On a lee shore.** Dana, ch. XI ("Drifting in a Tide-way"; later): "be careful of the lee shore, and stay in
  season". Club-hauling (2.9) is "resorted to when on a lee shore, and the vessel can neither be tacked nor box-hauled"
  (ch. XI).
- **The room an anchor wants** (INFERENCE from M3 and M4, `anchoring.md`). With five or more times the depth veered, the
  cable lies nearly flat, so its reach along the ground is about the cable veered. The anchor drags some way before it
  bites ("veering away the cable, to give it time to settle in the ground", 2.1). And she drifts on while she is rounded
  to and the way comes off her, and while the cable is bent if it is not. So the room needed under her lee is the
  cable, the drag before it bites, and her drift meanwhile. On a gently shelving shore the depth falls as she closes it,
  and the cable needed with it; on a steep-to shore, deep water runs close in, and the room runs out first.
- **Silent:** no source here gives a distance off at which to let go on a lee shore, a scope for an anchor let go in
  extremity, or how the master judged it. The game's figures are ESTIMATES, below.
- **What the game takes** (`anchoring.md`, Decided here 30). The master judges her losing ground over ten minutes by the
  land, as the *Anson*'s people did over her tacks; out of sight of it, by his reckoning and the lead (INFERENCE: the
  lead was the means of knowing the ground in the dark, Lever p. 94, above). While the room under her lee is more than the cable at the scope he
  would veer, a cable's drag and her drift while she is rounded to, he offers to bring her to. Once it is less, he says
  letting go won't hold her, and clawing off is the only course. He never lets go unbidden: the *Anson*'s anchoring was
  the captain's.

### At anchor off an enemy coast

- Ships anchored off batteries and coves with springs, and lay at quarters through the night (Crawford
  vol. 2, pp. 276–277; Marryat, ch. VII, the Imperieuse off Silva). Coasters in a cove were moored with
  a hawser ashore to hold them against being cut out (Crawford vol. 2, pp. 31–33). A ship at anchor
  attacked should cut and fall athwart her attacker (Steel pp. 343–344).
- Silent: no source here gives the precautions of a King's ship at anchor at night off a hostile coast
  against boats.

### A lost anchor: the accounts, and who paid

Added 2026-12-16 for the user's answer 4 to the plan's questions: a lost anchor is charged only if it
was lost by negligence, and only if that was the custom. The rule in force in 1796 is the
*Regulations and Instructions relating to His Majesty's Service at Sea*, established by Order in
Council in January 1730/31 and printed in 1731 (`sources/regulations-1731-service-at-sea.txt`, cited
as "Regulations 1731"). It was reprinted with additions until the new edition of 1806 (Outside the
sources: the later printings were not compared here).

- **The boatswain holds the anchors and cables.** "The Boatswain is to receive into his Charge the
  Rigging, Cables, Anchors, Sails, Boats, and other Stores committed to him by Indenture from the
  Surveyor of the Navy" (Regulations 1731, the Boatswain, art. I, p. 96). Smyth (later), BOATSWAIN:
  "anchors, cables and cordage, committed to his charge".
- **His accounts hold back his pay.** "At the End of the Voyage, he is to present to the Surveyor of the
  Navy an Account of the Expence that has been made of Stores under his Charge, audited and vouched by
  the Captain and Master ... with proper Receipts for the same, without which his Accounts will not be
  allowed; and he is not to receive his Wages, until the said Accounts are passed" (the Boatswain, art.
  IV, p. 97). The master is "to sign to the Boatswain's and Carpenter's Expence Book, taking great Care
  not to sign to any undue Allowances thereupon" (the Master, art. V, p. 94). Smyth (later), EXPENSE
  BOOKS: "Accounts of the expenditure of the warrant officer's stores, attested by the signing
  officers."
- **So an anchor slipped or cut of necessity is an expense, not a charge.** It goes into the expense book
  as expended, the captain and master vouch it, and the account passes (INFERENCE from the articles
  above; Steel's "practised but in cases of the greatest necessity", 2.5, is the necessity). The logs
  write such losses plainly: Defiance's "lost one bower anchor and cable, buoy and buoy rope" (2.5).
- **A man's carelessness is charged to him, and the captain decides.** "If any Stores shall be lost by
  the Carelessness or Wilfulness of any of the Ship's Company, he [the captain] is to charge the Value
  thereof against the Wages of the Offender on the Muster and Pay-Books, that the same may be abated
  from him at the Pay-Table" (Regulations 1731, the Captain, art. XIX, p. 25). Smyth (later), NEGLECT:
  "A charge not exceeding £3, from the wages of a seaman, in the Complete Book, for any part of the
  ship's stores lost overboard, or damaged, from his gross carelessness."
- **The captain's own neglect is charged to him, and the Admiralty decides.** "As he is not to receive
  his Wages, without producing Certificates from the Secretary of the Admiralty, and from the Navy,
  Victualling, Ordnance, Sick and Wounded Offices, that they have nothing to object against him, so is
  he to expect to make good out of his Wages any Damage His Majesty may have sustained from his Neglect
  or Irregularity; and in case of the Ship's being paid off before such Discovery is made, to answer
  the same out of his Half-Pay, or be otherwise accountable, as the Lord High Admiral, or Lords
  Commissioners of the Admiralty shall judge proper" (Regulations 1731, the Captain, p. 43). So the
  captain's pay waits on the boards' certificates, and a loss by his neglect is met from it.
- **The boatswain can complain of the officers.** If he has "Cause of Complaint against any of the
  Officers of the Ship, with Relation to the Disposition of the Stores under his Charge, he is to
  represent the same to the Navy Board before the Pay of the Ship, in order to their doing Right
  between them and His Majesty, before the said Officers receive their Pay" (the Boatswain, art. V, p.
  97).
- **The officers' word was doubted.** A midshipman in Marryat, about 1806: "after every action there is
  more canvas, rope, and paint, expended in the warrant-officer's accounts than were destroyed by the
  enemy" (Marryat 1829, ch. III). The expense book was only as good as the signatures on it, and the
  boards knew it.
- **Stores worn out are condemned by survey**, by officers named for it, the report signed by them and
  approved by the captain (Regulations 1731, the Captain, art. XXIV, p. 26; Glascock 1836, pp.
  147–148, later). An anchor lost at the bottom cannot be surveyed: the log, the captain's certificate
  and the master's signature are its record (INFERENCE).
- **Getting it back was expected.** A buoy rope is passed before a cable is cut or slipped "that it may
  be easily regained" (Steel, 2.5), and Glascock (later, p. 149, note) has a slip rope over the head "so
  that when the cable be cut, a buoy may be left in the roadstead to denote the position of the anchor".
  The *Queen's Regulations* of 1861 (later; Outside the sources: ch. XLIV, art. 38, read in the
  pdavis.nl transcription) forbid cutting or slipping "while there is a possibility of weighing the
  anchor" except in an emergency, and require the captain to try to recover it and, if it is left, to
  report it to the Secretary of the Admiralty through his commander-in-chief, with a plan of the spot.
  The same code (ch. XXXVI, art. 7) will not allow "the expenditure of articles lost by neglect" unless
  the loss is also noted against the person through whose neglect it happened.
- **A real case.** A letter received by the Navy Board reports that the captain of the *St Albans* lost
  "his strongest Bower Cable" in a gale at the Nore, and instructs the Board to confer with him and try
  to recover it (Royal Museums Greenwich, the Navy Board's in-letters, catalogue entry only, its date not
  read; Outside the sources).

What the game takes from it (for the plan's answer 4):

- **Necessity is no charge.** An anchor slipped or cut in a blow, under the guns, off a lee shore or to
  chase is expended and vouched. The career notes it; no money moves.
- **Neglect is charged, and judged above the ship.** An anchor lost with no necessity in the log (the
  buoy not passed when there was time, the anchor let go on rock when the master said rock, left behind
  when it could have been weighed) may be charged to the captain's pay when the ship is paid or the
  mission is closed. The period's judges are the Navy Board, which passes the accounts and certifies the
  captain's pay, and the Admiralty, "as they shall judge proper". Neither article says how a captain's
  friends weighed, but the decision lay with boards of men whom patrons could reach and enemies could
  move (INFERENCE). So the game's judgement reads the career's standing and its people ashore
  (`the-career-frame.md`): a friend at the Board or the Admiralty lets it pass; an enemy there presses
  it.
- **A man's carelessness** (a cable let run out end for end because the clinch was not seized, the kedge
  dropped from the launch) is the captain's to charge to the man, at most £3 (Smyth, later). The game
  may leave this out.
- **Recovery** clears it: an anchor swept for and weighed is not lost.

## 4. Sea anchors

- **Steel 1794, vol. 2, pp. 296–297**, "Description of a floating anchor to ride a vessel by in a gale
  of wind": two iron bars half the ship's breadth, crossed and riveted, a fourfold canvas cloth on them,
  a crowfoot bridle to "a cable or hawser, by which it is made to sink and incline in the water", and a
  buoy on a 12-fathom rope "to prevent the anchor from sinking to the bottom". So the device existed and
  was described in our period.
- **Drags over the quarter** to make a ship wear or steady her running were common (Hutchinson p. 194;
  Lever pp. 90, 95; Luce p. 524, later).
- **Silent:** no log or memoir here records a King's ship riding to a sea anchor from the bows in a gale.
  In the Trafalgar gale ships rode to their own anchors, hove to, wore or scudded. The roadmap's guess
  stands: lying to under storm canvas was the usual practice, and a sea anchor is not needed for
  mission 2.

## 5. What the game takes (for `docs/design/anchoring.md`)

Each figure with its ground. The plan uses these and does not repeat the sources.

- **Anchors of the *Pelican***: best bower, small bower and sheet of 24 cwt (1,220 kg) each, a stream of
  7½ cwt (380 kg), a kedge of 3½ cwt (180 kg). No spare (Steel's anchor table; his rigging table would
  add one). Other classes by Steel's table at their tonnage.
- **Cables**: five of 13½ inches, each 100 fathoms (183 m): two spliced on each bower, so 200 fathoms on
  each, and one on the sheet. A stream cablet of 8 inches, 120 fathoms. A kedge hawser of 5 to 6 inches,
  120 fathoms (INFERENCE).
- **A cable's strength**: about 30 tons new (300 kN), drawn a little either way; worn by chafe at the
  hawse and on rock (ESTIMATE). The stream cablet about 12 tons, the kedge's hawser about 6 (the C²/5
  rule, arithmetic).
- **A cable's weight in water**: about 3 kg a metre (Outside the sources): small against the strains,
  so the cable is a spring with little sag.
- **Holding** (ESTIMATE; Outside the sources): an anchor of the period held something like three to six
  times its own weight on good ground with the pull along the bottom, much less with the pull lifting
  its shank. By the bottom's kind, best to worst: sand and mud (firm); shell and gravel; soft mud;
  rock, which also chafes the cable. A 24 cwt bower on sand: about 5 to 7 tonnes; the kedge, under one.
- **Scope**: the master veers five to seven times the depth from the hawse, the long service in a blow
  (the logs and Steel's services).
- **A lee shore** (T100): let go while the room under her lee holds the cable, the anchor's drag before it bites and
  her drift while she is rounded to; the *Anson* (1807) let go when she "lost ground every tack" ("Letting go in time",
  section 3).
- **Ready to let go**: seconds, once the cables are bent and the anchor cock-billed. Bending a cable at
  sea: some minutes for a party (ESTIMATE). The master or first lieutenant has them bent "when land is
  expected" (Lever p. 94).
- **Coming to an anchor**: five to ten minutes from "stand by to anchor" (ESTIMATE).
- **Weighing**: the capstan with 30 to 40 men at the bars and ten more about it (ESTIMATE); heaving in at
  about 2 fathoms a minute (ESTIMATE); about half an hour in all in fair weather.
- **Slipping**: about a minute, the buoy left on the cable's end; cutting, at once; recovery by a boat to
  the buoy and the ship warped up to it.
- **A spring**: no delay if rigged before letting go; a quarter to half an hour by boat afterwards
  (ESTIMATE).
- **Kedging**: a boat lays the kedge or stream out up to 100 fathoms; the ship hove up to it; a few
  hundred yards an hour in still water (ESTIMATE).
- **Getting off**: the stream first, then a heavier anchor, lightening, the tide; hours, not minutes
  (the logs).
- **A lost anchor**: expended without charge when lost of necessity; charged to the captain's pay only
  for his neglect, judged by the Navy Board and the Admiralty (Regulations 1731; "A lost anchor: the
  accounts, and who paid", in section 3).

## Where the sources are silent

- Times for coming to an anchor, mooring, clearing hawse and rigging a spring; the rate of heaving in a
  hemp cable; the rate of kedging.
- The men at a sloop's capstan, in an anchor watch, or in a boat carrying out an anchor.
- A ratio of scope to depth before the mid-century "three times the depth".
- A distance off a lee shore at which to let go, or a scope for an anchor let go in extremity.
- A ranking of bottoms by holding power, and the chart's abbreviations for them.
- Bearings of the shore as the check for dragging.
- A cable's breaking strength in our period.
- Any real use of a sea anchor from the bows by a warship before 1850.
- A case of a captain charged for a lost anchor in our period, and the sum; how patrons weighed in the
  boards' judgement.
