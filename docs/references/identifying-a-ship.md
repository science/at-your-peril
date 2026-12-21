# Identifying a Strange Ship Through the Glass, 1793–1815

Researched 2026-12-19 for the captain's view and the first command. The designer asked what a
competent sea officer of the period, looking through a telescope, could tell about a strange ship
at 2 to 4 miles and further out. He believes the officer would know whether she had two masts or
three, and, once her hull was up, whether she was likely a warship. This note tests that belief
against the period's own accounts and says at what ranges each judgement became fair.

It extends `docs/references/sighting.md` and does not repeat it. That note covers the horizon and
heights of eye (its section 1), how far off a sail, a rig, colours and ports were made out (section
2), telescopes (section 3), visibility and fog (section 4), and the lookout's timings (section 5).
Where this note uses its figures it says so, and section 8 below lists plainly where the new
evidence confirms or contradicts them.

**How claims are marked.**

- **Sourced** means a period source I read myself, with the citation. A novel by a serving officer
  (Marryat) is marked **Sourced (fiction)**: good evidence of how officers talked and what they
  thought plausible, weaker evidence of any one event.
- **Secondhand** means a later writer's report of an original I have not read, or a review's
  summary of a book I could not open.
- **ESTIMATE** means my own inference or arithmetic. Each says how it was reached.

Period quotations come from OCR of scans, with spelling lightly regularised. A mile here is a
nautical mile (1,852 m) unless stated. A league is three miles.

## Her name on her stern (T156, 2026-12-20)

- **British and Irish merchant ships.** The Registry Act of 1786 (26 Geo. III c. 60) made registration compulsory for
  every decked ship over fifteen tons (crewlist.org.uk's summary of the legislation:
  https://crewlist.org.uk/about/legislation). Its own clause on the stern was not reached in this pass. The Irish
  Registry of Ships Act of 1787 has it: the owners are to "paint, or cause to be painted in white or yellow Roman
  letters, of length not less than four inches, upon a black ground, on some conspicuous part of the stern" her name
  and the port she belongs to (https://www.irishstatutebook.ie/1787/en/act/pub/0023/sec0022.html). That the British
  Act of 1786 says the same is an inference, since the Irish act followed it, not yet confirmed from its text.
- **French ships.** Whether a French law of the 1790s required the same is not confirmed. The search reached the
  Convention's navigation act of 21 September 1793, but not its text. The game assumes a name on the stern (since T27).
- **Men-of-war** carried their names in larger carved or painted letters on the stern.
- **The game's ranges** (`src/orders/stern.ts`, ESTIMATES): four-inch letters through a glass of 8 on a rolling deck
  are read within 3 cables, a man-of-war's within 5, while she shows her stern (within 60 degrees of stern-on) and
  the air lets enough of her through; within a cable from any side.

## Main sources

New in this note (the sources of `sighting.md` are not listed again):

- **William James, *The Naval History of Great Britain*,** 1902 Macmillan printing, six volumes,
  read from the archive.org scans (`navalhistoryofgr01jameuoft` to `...06jameuoft`). James wrote
  in the 1820s from logs, letters, French accounts and court-martial minutes. He is partisan
  against American officers and quick to accuse; his facts about British logs are usually sound.
  Used for about twenty cases of identification and misidentification, cited by volume and page.
- **Thomas Cochrane, *The Autobiography of a Seaman*,** vol. 1 (1860), Project Gutenberg #77060:
  the *Speedy* disguised as a Danish brig and a Spanish frigate disguised as a merchantman (1800);
  his count of the French squadron in Aix roads by its ports (1806).
- **Samuel Leech, *Thirty Years from Home* (1843),** Gutenberg #63273: a boy in the frigate
  *Macedonian* hears the masthead's reports on the *United States*, 25 October 1812.
- **James Anthony Gardner, *Recollections* (Navy Records Society, 1906),** Gutenberg #72974: the
  private signal made to strangers off Newfoundland, 1796.
- **Local copies in `docs/references/sources/`:** Basil Hall, *Fragments of Voyages and Travels*
  (1831), first series; Marryat, *Frank Mildmay* (1829); W. N. Glascock, *The Naval Service, or
  Officer's Manual* (1836), "Reconnoitring a port" (vol. 1, pp. 72–73) and "Chasing" (vol. 2,
  pp. 290–291); Darcy Lever, *The Young Sea Officer's Sheet Anchor* (1808; 1827 printing), on the
  cut of the foresail and the topmast studding sail; David Steel, *Elements and Practice of
  Rigging and Seamanship* (1794), vol. 1, on masting (p. 37 ff.) and sail-making (p. 91); Falconer
  (1780) and Smyth (1867), the dictionaries; R. H. Dana, *Two Years Before the Mast* (1840).
- **Marryat's later novels,** Gutenberg: *Percival Keene* (1842, #21572) and *Poor Jack* (1840,
  #14222). *Rattlin the Reefer* (1836, #21578) is by Edward Howard, edited by Marryat.
- **Kitchiner, *The Economy of the Eyes, Part II* (1825),** chapter on the field of view, pp.
  182–183 ([archive.org](https://archive.org/details/b22014068)).
- **Modern, read through summaries only (secondhand):**
  - N. A. M. Rodger, *The Command of the Ocean* (2004), p. 546, on Pulo Aura, through
    [Wikipedia, Battle of Pulo Aura](https://en.wikipedia.org/wiki/Battle_of_Pulo_Aura).
  - The Bali Strait incident of 1797, through
    [Wikipedia](https://en.wikipedia.org/wiki/Bali_Strait_incident), which cites James (vol. 2,
    p. 79 of the 1827 edition) and Parkinson, *War in the Eastern Seas* (1954).
  - Cornwallis's Retreat (1795), through
    [Wikipedia](https://en.wikipedia.org/wiki/Cornwallis%27s_Retreat), citing Clowes and Woodman.
  - Paint schemes, through [Wikipedia, Nelson Chequer](https://en.wikipedia.org/wiki/Nelson_Chequer),
    which cites Peter Goodwin, "The Application and Scheme of Paintworks in British Men-of-War",
    *Mariner's Mirror* 99:3 (2013).
  - Sam Willis, *Fighting at Sea in the Eighteenth Century* (2008), chapter 1 "Contact", through a
    review on [JJ's Wargames](https://jjwargames.blogspot.com/2020/01/fighting-at-sea-in-eighteenth-century.html).
- **Not consulted** (in copyright, not online): Lavery's *Nelson's Navy* and *Arming and Fitting*;
  Gardiner's *Frigates of the Napoleonic Wars* and *Warships of the Napoleonic Era*; Willis's text
  itself; Lees on masting. Griffiths's *Observations on Some Points of Seamanship* (1824) is read
  only where Glascock quotes it. These would most likely settle the open question of how French
  and British rigs differed to the eye (section 5).

## A few terms first

- **Strange sail, stranger:** "A vessel heaving in sight, of which the particulars are unknown"
  (Smyth, STRANGE SAIL). Sourced.
- **Rig:** the arrangement of masts and sails. A **ship** has three masts, each with square sails
  on yards (Smyth, SHIP). A **brig** has two masts, both square-rigged, with a fore-and-aft
  mainsail set on a gaff and boom abaft the main mast (Falconer, Smyth, BRIG). A **snow** is a brig
  whose fore-and-aft mainsail hangs from a thin extra mast just abaft the main mast instead of
  from hoops round it (Falconer, SNOW; Smyth: "both classes are latterly blended"). A **barque**
  (bark) has three masts with no square sails on the mizzen. A **schooner** has two masts, "no
  tops", and fore-and-aft sails on gaffs, though many carried one or two square topsails (Smyth,
  SCHOONER; Falconer). A **lugger** has two or three masts carrying four-cornered lugsails, set
  fore-and-aft from yards slung obliquely (Smyth, LUGGER). A **cutter** has one mast, a great gaff
  mainsail and a long bowsprit. Sourced.
- **Square sail, fore-and-aft sail:** a square sail hangs from a yard across the ship; a
  fore-and-aft sail lies roughly along her length. Seen broadside on, square sails look like a
  stack of broad rectangles; fore-and-aft sails look like tall wedges.
- **Yards square, squareness:** "square" also means long, as in a yard long for the mast it
  hangs on. A ship "square-rigged" in the second sense has "unusually long yards" (Smyth,
  SQUARE-RIGGED). Sourced.
- **Taunt:** tall-masted. "All a-taunto: a ship having all her light and long spars aloft"
  (Smyth, TAUNT). **Royals** are the small sails above the topgallants; a ship "with royal yards
  rigged aloft" has the full height of rig crossed. Sourced.
- **Cut of her sails:** the shape a sailmaker gives a sail: how much its edges are angled (the
  **gore**), how much its foot curves (the **roach** or "hollow in the foot"), where its bands and
  reef bands lie. Steel shows that these differed by service: "In the royal navy, mizen topsails
  are cut with three quarters of a yard hollow in the foot; but, in the merchant-service, top and
  topgallant sails are cut with more or less hollow in the foot" (vol. 1, p. 91); navy topsails
  have their reef bands evenly spaced, "but more [apart] in the merchant-service" (same page).
  Sourced. "**Cut of his jib**" is "a phrase for the aspect of a vessel, or person" (Smyth, CUT OF
  THE JIB). Sourced.
- **Rakish:** "Said of a ship when she has the appearance of force and fast sailing" (Smyth,
  RAKISH). **Rake** itself is the lean of the masts fore and aft (Smyth, RAKE). Sourced.
- **Man-of-war fashion:** "A state of order, tidiness, and good discipline" (Smyth). Sourced.
- **Pendant (pennant):** the long narrow streamer "hoisted at the main. It is the badge of a
  ship-of-war" (Smyth, PENNANT). Sourced.
- **Chequered sides:** "Those painted so as to show all the ports; more particularly applicable
  to two or more rows" (Smyth, CHEQUERED SIDES). Sourced. The **Nelson chequer** was a particular
  scheme: yellow bands along each tier of ports on a black hull, the port lids black, so that the
  ports showed as a chequer. Secondhand (Wikipedia, citing Goodwin 2013).
- **Private signal:** a recognition signal, "understood by captains having the key, but totally
  incomprehensible to other persons" (Smyth). A stranger who could not answer it was not a
  friend. Sourced.
- **Loom:** "An indistinct enlarged appearance of any distant object in light fogs ... 'that ship
  looms large'" (Smyth, LOOM). Sourced.
- **Hull down, hull up:** see `sighting.md`, "A few terms first".

## 1. The short answer

- **Two masts or three:** the designer is right, and conservative. With a glass the rig was
  usually known long before 4 miles: as soon as her topsails were clear of the horizon and the
  air was clear enough, at 8 to 12 miles on a fair day, provided she was not end-on. Halkett at
  Camperdown told three-masted ships from fishing craft by their mizzen topsails while they were
  hull down; Hall's frigate knew "a ship" from "a brig" while both were hull down (section 2).
  Sourced.
- **Whether she was a warship:** right, but officers judged it earlier and less surely than
  "once her hull was up" implies. Logs and James record "warlike-looking ships" and "ships of war"
  on first discovery, and two ships each "supposed the other to be a vessel-of-war" at about 10
  miles (section 3). That first judgement rested on her rig and her sails: their height, how many
  were set and how well, and how she was handled. The hull, once up, added the painted side, the
  tiers of ports and the height of her topsides, which made the judgement firmer at 4 to 7 miles
  with a glass. Sourced.
- **At 2 to 4 miles** a good officer with a glass on a clear day could say a great deal more:
  her class (frigate, ship-sloop, two-decker, Indiaman), often the number of her main-deck ports,
  her colours if she showed any, a guess at her nation from her build and the cut of her sails,
  whether she was well manned and smartly handled, and whether she was cleared for action.
  Sourced in the cases of section 4; the ranges are estimates.
- **And he was often wrong.** Experienced officers mistook a sloop for a frigate within hail at
  dusk, an enemy frigate for a consort end-on to within gunshot, a frigate and a sloop for a ship
  of the line and a frigate at 6 miles, a disguised frigate for a merchantman, and Indiamen for
  men-of-war (section 4). The private signal and colours, not the eye, settled who she was.
  Sourced.

## 2. Masts and rig

### What told each rig

- **Ship against everything smaller.** The test was a third mast carrying square sails, and the
  quickest sign of it was the **mizzen topsail**: at Camperdown "several vessels were seen ahead,
  but reported to me to be fishermen, but on the pilot and officers going aloft, [they] called down
  from aloft that they saw mizen topsails" (Halkett, quoted in `sighting.md`, section 2). Sourced.
- **Ship against barque.** A barque has three masts but no mizzen topsail, so by Halkett's test
  she reads as "not a ship" until her three masts are counted. The sloop *Wolverine*, "bark-rigged",
  closed two French privateer luggers in fog in 1799 under Danish colours, judged likely to pass
  for a merchantman (`first-command-setting.md`, A.5, from James). Sourced.
- **Brig against snow.** The difference is a thin spar abaft the main mast that carries the
  fore-and-aft mainsail (Falconer, SNOW). **ESTIMATE:** a 30 cm spar a metre abaft a mast of
  60 cm, among the mainsail's gear, cannot be seen apart from the mast at more than a mile or so
  even with a glass. Smyth already treats the two as one class. For the game, a snow is a brig.
- **Brig against ship.** Two groups of square sails rather than three, and a large fore-and-aft
  sail at the stern where a ship would show a mizzen mast with square sails above it. Hall, off
  Cape Clear in 1810: "two strange sails in sight; one of them a ship ... the other a very
  suspicious, roguish-looking brig; but as both of them were hull down, much of this was
  guess-work" (first series, p. 159). The rig was not the guesswork; their characters were.
  Sourced.
- **Schooner.** No square sails, or only one or two small ones on the fore topmast; tall
  fore-and-aft sails on gaffs, which seen broadside on show as two near-equal quadrilaterals.
  **ESTIMATE:** told from a brig as soon as her rig can be read at all, for the absence of stacked
  rectangles is plainer than their number. Smyth notes West Indian "Ballahou schooners, whose
  fore-mast rakes forward"; heavy rake was the mark of American and Caribbean schooners
  (**secondhand**, general knowledge, not checked in a period source).
- **Lugger and chasse-marée.** Two or three masts, low, with lugsails set obliquely and no tops
  or topmasts in the smaller ones (Smyth, LUGGER; `first-command-ships.md`). "French coasters
  usually rig thus" (Smyth). Sourced. **ESTIMATE:** her rig is read at shorter range than a brig's
  for three reasons: her masts are only about 7 m apart (`sighting.md`, section 2), her sails are
  small, and her truck is low (about 18 m), so she is hull-down and then sail-down sooner. From a
  frigate's deck in clear air, a lugger's rig with a glass at about 5 to 7 miles.
- **Cutter.** One mast, a very large gaff mainsail and a bowsprit nearly as long as the mast
  (`ship-shapes.md`, 3.6). **ESTIMATE:** read as soon as her sail is seen at all, unless end-on.

### At what range, and what stops it

- **Hull down.** Rig was routinely read hull down: Halkett's mizzen topsails, Hall's ship and
  brig, and the *Constitution*'s "perceived the chace to be a Ship" an hour after first sighting
  (`sighting.md`, section 2). Sourced. So the rig stage does not wait for the hull.
- **End-on.** When she points at you, her masts stand in a line. `sighting.md` already blocks the
  rig within 20 degrees of end-on (estimate). Glascock confirms that the spacing of the masts was
  what an officer read, and that a captain could hide it: when a stranger bears down on a cruiser
  lying broadside to her, "it will be advisable to put the ship's head the other way, in order
  that the distance between the masts be not made discernable to the ship to windward"
  (vol. 2, p. 290). Sourced. That is, the gap between the masts gave away her size and rig, and
  a captain who wanted to stay unknown turned end-on to the stranger.
- **The gap between the masts by eye.** On Steel's placing of the masts (`ship-shapes.md`, 3.3),
  a 38-gun frigate's fore and main masts stand about 19.7 m apart and a brig-sloop's about 15 m.
  At `sighting.md`'s threshold of 4 minutes of arc, that is about 9 miles by eye for the frigate
  and 7 for the brig-sloop (**ESTIMATE**; `sighting.md` used 17 m and 13 m and got 8 and 6). With
  a glass the gap is never the limit: the air and the horizon are.
- **How long.** A minute's look once the glass is on her, as `sighting.md` estimates, fits the
  cases for the bare rig. Sourced in outline (Halkett's officers called down soon after going
  aloft); the minute is an estimate.

## 3. A man-of-war against a merchantman

The period judged this from many small signs at once. Each clue below is listed with its evidence
and the range at which it could be read. None was decisive alone, and several could be faked.

### Her height of rig, and her royals

- **Sourced.** The *Aeolus*'s log of 1805, describing the French frigate *Didon* when "near enough
  to discover": "the ship a frigate with yellow sides and royal yards rigged aloft" (James, vol. 4,
  pp. 56–61, the log quoted in the dispute over Lord William Fitzroy's conduct). The *Phoenix*
  made out the same ship in the same words three days later (vol. 4, p. 65). Royal yards crossed
  aloft were worth recording as a mark of a cruiser.
- **Sourced.** Merchantmen often went without the upper spars. In 1799 the frigate *Aimable* saw
  three sail, "two of which appeared to be ships of war, and the third a large merchant-ship
  without topgallantmasts" (James, vol. 2, p. 417). Dana, in 1835, knew a ship was not "a dandy
  Boston Indiaman" by "her stump top-gallant masts and rusty sides" (*Two Years*, ch. XX).
- **Sourced.** Glascock's advice to a cruiser that sights a stranger is to "exhibit nothing of lofty
  canvas, until it becomes apparent that the stranger has discovered the cruizer" (vol. 2,
  p. 290). Lofty canvas was what showed a man-of-war, and what showed her first.
- **ESTIMATE, range:** the height and number of sails above the topsails can be read as soon as
  the rig can, so 8 to 12 miles with a glass in clear air, hull down. It is a good early sign of a
  cruiser, weak alone, because a merchant ship in fair weather sets topgallants too and a man-of-war
  may strike her upper masts.

### The squareness and spread of her yards

- **Sourced.** Lever (1808): the shape of a foresail "must be regulated by the height of the
  mast, and the squareness of the yard. Ships in the Merchant Service vary in these proportions,
  some having taunt lower masts and narrow yards, others short masts and square yards". And a
  topmast studding sail "is more gored in the Merchant Service than in the Royal Navy, because
  there is a greater disproportion in the squareness of the lower and topsail yards in the former".
  Steel (1794): "In the merchant-service the proportion of masts and yards are variable" (vol. 1,
  about p. 37), where the navy's followed fixed rules (`ship-shapes.md`, 3.2 to 3.4).
- **What follows (ESTIMATE).** A man-of-war's sail plan had a regular, broad-shouldered
  silhouette: long topsail yards nearly as wide as the courses below, in proportions every officer
  knew from his own ship. A merchantman's was irregular and usually narrower aloft, because she
  carried fewer men to handle long yards. An officer would see "a man-of-war's spread of canvas"
  at about the range he could read the rig. This is the most likely physical meaning of "the cut
  of her sails" at long range.

### The cut, colour and set of her sails

- **Sourced.** Hall, 1810: a ship hull down "which we 'calculated' was an American, from the
  whiteness of his sails" (first series, p. 159). The colour of canvas was read at hull-down range,
  and used to guess the nation, as a guess.
- **Sourced (fiction).** Marryat's *Frank Mildmay*: an American privateer's mate "had just
  returned from the main top, where he had spent the last quarter of an hour in the most intense
  and absorbed attention to the cut of the stranger's sails. 'If e'er I saw wood and canvas put
  together before in the shape of a ship, that there is one of John Bull's ... and not less than a
  forty-four gunner.'" The narrator, a British officer, had called her "an extra Indiaman". She was
  about six miles astern (ch. XX). In *Percival Keene*: "I caught up my glass.
  It was a sloop of war; the cut of her sails and rigging evidently English." In *Poor Jack*, an
  old sailor on the Thames, if a ship had no ensign, "would tell by their build and the cut of
  their sails what nation they belonged to".
- **Sourced.** Steel's differences in cut between the services (roach, reef bands, linings; see
  "A few terms first") are what a trained eye was reading.
- **How well set.** A man-of-war kept her sails taut and her yards trimmed exactly ("To square a
  yard ... means to bring it in square by the marks on the braces", Smyth, SQUARE YARDS). James
  records the reverse inference at close range: the American-born lieutenant of the French
  *Embuscade*, rowing out to the *Boston* off New York in 1793, "doubted, from the neat appearance
  of her rigging, whether or not she was a French ship" (vol. 1, p. 110). Neatness meant British.
  Sourced.
- **ESTIMATE, range:** colour of canvas, with a glass, as soon as the sails are seen against a
  darker sky or sea: 8 miles or more, but only as a guess. The set of the sails (slack or taut,
  yards true or not), 4 to 6 miles with a glass. The cut proper (roach, the run of the reef bands),
  2 to 4 miles with a glass, broadside on. The quarter hour of study in Marryat is a fair time for
  the considered judgement.

### How smartly her sail is handled, and how she sails

- **Sourced.** Hall, the brig off Cape Clear fired on at night: "the next instant her booms were
  rigged out, and her studding-sails, low and aloft, seen dangling at the yard-arms. The most crack
  ship in His Majesty's service, with everything prepared, could hardly have made sail more
  smartly". Seeing her row with sweeps after, "we knew to a certainty that the chase, though small,
  must be full of hands" (pp. 159–161). Speed of sail handling meant a large crew, and a large crew
  meant a warship or a privateer.
- **Sourced (fiction).** *Frank Mildmay*: of an American frigate, "evidently tried her rate of
  sailing with us occasionally: her behaviour left us no doubt that she was an American frigate"
  (ch. XXV). A merchantman ran or held her course; a man-of-war tested you.
- **Secondhand.** Rodger, on Pulo Aura (1804), thinks no experienced seaman would mistake a
  poorly manned merchant crew for a ship of the line's, and that Linois's officers "do not seem to
  have been fooled" (*Command of the Ocean*, p. 546, through Wikipedia). Handling gave the
  Indiamen away to a professional at a few miles.
- **The numbers behind it.** A 38-gun frigate carried about 280 men (**ESTIMATE**, the usual
  establishment, not checked here). James says none of Dance's
  Indiamen at Pulo Aura had more than 140, "Chinese, Lascars, &c." included (vol. 3, p. 253).
  Sourced. A merchant brig might carry 10 to 15 (**ESTIMATE**).
- **ESTIMATE, range and time:** sail-making seen with a glass wherever the rig can be read, and
  the time to set or take in a sail compared against what one's own ship would take: a minute or
  two for a man-of-war setting topgallants, several times that for a merchantman. A chase of an
  hour shows her sailing: whether she gains, and whether she tries you.

### Her paint, the ports, a painted band, the chequer

- **Sourced.** Paint did not tell the navy, still less the nation, in the 1790s. A French frigate,
  the *Didon*, had "yellow sides" in 1805 (above). The Admiralty allowed captains yellow or black
  from 1780, and the Nelson chequer became common only after Trafalgar, never compulsory
  (**secondhand**, Wikipedia citing Goodwin 2013). Nelson's own reason is instructive: with the
  ports closed his ships looked striped, with them open "chequered" (same source).
- **Sourced.** Merchantmen painted ports to look armed. Dana chased a merchant brig in 1835 till
  "we were so near as to count the painted ports on her side" (ch. XXIII). Of Indiamen, their
  resemblance to small ships of the line was "often augmented by paintwork and dummy cannon"
  (**secondhand**, Wikipedia citing Maffeo, *Most Secret and Confidential*, p. 190). In *Rattlin the
  Reefer*, a merchant master's ship had "three quakers (wooden guns) on each side", which "looked as
  if they could [bite]" (fiction, 1836). James thought blockading Toulon could be done with "a dozen
  or two of large transports, with a double row of painted ports", so poorly did a painted tier
  read at the distance of a blockade (vol. 5, p. 427).
- **Sourced.** Paint could not add height. Stewart of the *Constitution* had the captured *Cyane*
  "painted so as to resemble a 36-gun frigate", but "no efforts of the painter could make a low
  flush ship of 464 tons resemble a frigate" (James, vol. 6, p. 252). A second tier of ports needs
  topsides tall enough to hold it.
- **ESTIMATE, range:** a painted band about a metre deep along the ports is noticed (2 minutes of
  arc) by eye at about 0.9 mile and with a glass at about 7 miles, so in practice wherever the
  hull is up and the air allows, which `sighting.md` puts at about 0.41 V (V is the day's
  visibility). Real and painted ports are told apart only close: a closed real port shows its lid's
  edges and hinges, and an open one shows a gun's muzzle and a dark hole with depth. **ESTIMATE:**
  inside about a mile with a glass, and then only when she is lit from the side.

### The height of her topsides

- **Sourced.** Indiamen were taken for ships of the line chiefly for their size: their "size
  made them resemble a small ship of the line from a distance" (secondhand, Wikipedia on the Bali
  Strait incident). Cochrane in 1806 noted of the French ships in Aix roads that "They are all very
  deep, more so than vessels are in general for common voyages" (*Autobiography*, vol. 1): how low
  a ship floated was read, at gunshot, as a sign of stores for a long voyage. Glascock's officer
  reconnoitring a port notes "if light or deep; guns in, or not; (these may often be discovered by
  the sun throwing their shade on the paint)" (vol. 1, p. 73). Sourced.
- **ESTIMATE, figures:** a frigate's rail about 6.5 m above the water (`sighting.md`); a 74's about
  9 to 10 m, with two tiers of ports; a 1,200-ton Indiaman's close to a 64's. A merchant brig's
  rail about 3 m. So "a high-sided ship" sorts the two-deckers and great Indiamen from frigates
  and everything below.

### A pendant

- **Sourced.** The pendant at the main was "the badge of a ship-of-war" (Smyth). Signal pendants
  were 9 ft long (Smyth); the commissioning pendant was much longer. Like colours, it could be
  hoisted for the occasion: Rodgers's *President* "hoisted her ensign and commodore's pendant" when
  she supposed a stranger 10 miles off to be a man-of-war (James, vol. 5, p. 275).
- **ESTIMATE, range:** a pendant 0.3 to 0.5 m deep at the mast is noticed as a streamer with a
  glass at about 3 to 5 miles when it blows clear; its colours (the St George's cross in the head,
  the tail red, white or blue) inside about 2 miles. Whether a merchantman would wear one
  falsely I could not establish (see the open questions).

### How many people are aloft or on deck

- **Sourced.** Glascock's reconnoitring officer notes "whether few men on board; if clothes or
  hammocks are drying", footnoted "From the clothes, and hammocks, the number of men on board may
  perhaps be inferred" (vol. 1, p. 73, quoting Griffiths). The *Tartar* in 1804 made out her
  chase "to be a schooner, full of men, using her sweeps" an hour before she was within gunshot
  (James, vol. 3, p. 278). And the reverse trick: the Spanish frigate that nearly caught Cochrane's
  *Speedy* in 1800 was "now crowded with men, who had before remained concealed below"
  (*Autobiography*, vol. 1).
- **ESTIMATE, range:** a man is about 0.5 m wide. Single figures on a yard against the sky are
  noticed with a glass inside about 3 to 4 miles; a crowded deck or yards black with men reads as
  a thickening of the outline a little further. A ship with her hammocks stowed in the nettings
  along her rail shows a dark band above the side; this was usual in men-of-war (**ESTIMATE**,
  not checked in a source).

### Her rate of sailing

- **Sourced.** Speed told something but needed time. In *Frank Mildmay* (fiction) the narrator,
  a British officer held in an American privateer, reckons the frigate six miles astern, gaining
  about a knot and a half, will be "within gunshot in less than four hours" (ch. XX). `sighting.md` (section 2) has the *Constitution* closing the *Guerriere* over
  three hours. **ESTIMATE:** an officer can say whether she gains on his ship after 20 to 30
  minutes of bearings and the angle her masts subtend, and give her speed within a knot or so
  after an hour. A fast ship is likelier a cruiser or a privateer; an Indiaman or a laden
  merchantman is slow.

### The number of her ports

- **Sourced.** Counting ports was how force was named once the hull was up. In 1805 the
  *Cleopatra* chased a ship from daybreak and at 11 a.m. "the stranger was discovered to be a large
  frigate, with 15 ports of a side on the main deck" (James, vol. 4, p. 21). In 1801 the brig-sloop
  *Penguin* saw a ship which, "showing 12 ports of a side, appeared to be a corvette of at least
  20 guns, while her two consorts [were] apparently armed merchantmen" (vol. 3, p. 125). Cochrane in
  1806, from within gunshot of the French squadron in Aix roads: "One of three decks, 16 ports
  below; one of 80 guns, 15 ports; three of 74, 14 ports; two heavy frigates, of 40 guns; three
  light frigates, 13 ports on main-deck, and three brigs" (*Autobiography*, vol. 1). The number of
  ports in the lowest tier named the rate.
- **Sourced.** The count could mislead. The British brig *Vincejo*, "having, like a ship-sloop, a
  detached quarter-deck and forecastle with barricades and port-holes, and being, on account of the
  smallness of her ports and the spaces between them, pierced for 10 guns of a side ... appeared to
  be a much more formidable vessel than she really was" (James, vol. 3, p. 220).
- **Range:** `sighting.md` puts the count at about 7 miles with a glass, limited also by the air
  and the horizon, within 60 degrees of her beam (estimate). The cases agree in order: the
  *Cleopatra*'s count came late in a long chase, the *Penguin*'s within an hour of first sight,
  Cochrane's within gunshot.
- **Sourced.** Ports were not guns. Where a ship's guns were not known, "the ports only (a
  practice that ought to be laid aside) would be reckoned; from which, in a single-decked vessel,
  a deduction of two is always to be made for the bridle or bow ports" (James, vol. 5, p. 231).
  So a port count gives a rating, by the custom of the time, not a weight of metal.

### Taken together

- **Sourced.** Officers did call "man-of-war" well before the ports were counted. In 1811 the
  *President* and the *Little Belt*, "the two then about 10 miles apart, supposed the other to be a
  vessel-of-war" (James, vol. 5, p. 275). The *Penguin* saw "three warlike-looking ships" on first
  discovery (vol. 3, p. 125). The *Aimable* saw "two [which] appeared to be ships of war" on first
  discovery (vol. 2, p. 417). The *Entreprenante*'s master at Trafalgar: "Counted 35 sail. Supposed
  them to be of the line" (*Logs of the Great Sea Fights*, vol. 2, p. 320).
- **ESTIMATE:** the early call came from rig and sails (height, spread, number of sails set, how
  smartly), from company (a squadron of large ships together was a fleet of war, unless a convoy),
  and from behaviour (bearing down on you, or chasing). It was a supposition, and the logs say so.
  The hull and ports, once up, turned it into a statement of force.

## 4. Frigate, sloop, ship of the line or East Indiaman

### How they were told apart

- **Ship of the line:** two or three complete tiers of ports, high topsides, and a very large,
  tall rig. The Indiamen sent to look at Linois's squadron in 1804 reported "a line-of-battle ship,
  three frigates, and a brig" (James, vol. 3, p. 250); in fact a 74, two frigates, a 22-gun corvette
  and a brig, so the corvette was called a frigate. The *Centurion* at Vizagapatam saw three ships
  "at a distance of about 12 miles" at 6 a.m. and at 9:30 made them out to be "a line-of-battle ship
  and two frigates, the former with a flag at her mizen-topgallantmast-head" (vol. 3, p. 282).
  Sourced.
- **Frigate:** three masts, one complete tier of main-deck ports with guns on the quarterdeck and
  forecastle above, a tall rig. The *Constitution*'s log, 1812: "the Chace, who appeared to be a
  Frigate" (`sighting.md`, section 2). Sourced.
- **Ship-sloop:** three masts like a frigate's, but smaller in every dimension, with one tier of
  ports on a flush deck (or, in older ships, a raised quarterdeck). Her rig alone does not tell her
  from a frigate; her size does, relative to the sea and to anything near. "When first seen, the
  *Caroline* [a French frigate] was taken for the *Victor* [a sloop], but her size soon pointed out
  that she was a frigate" (James, vol. 5, p. 55). Sourced.
- **Brig-sloop:** two masts, square rig, one tier of ports, a man-of-war's spread of canvas and
  number of men. Told from a merchant brig by those, and by her ports. **ESTIMATE.**
- **East Indiaman:** three masts, big, high-sided, often with a painted second tier, carrying a
  merchantman's crew. Her look was meant to be a man-of-war's; her handling was not (above).
  Sourced in outline.

### How often mistakes were made

No source gives a rate. The cases below are the ones I found in James, the memoirs and the
secondary sources. Each says what was mistaken, at what range, and why. Sourced unless marked.

- **A frigate taken for a consort, end-on, to within gunshot.** The *Ambuscade*, December 1798,
  off the Gironde, expecting the *Stag*: "None seemed to doubt that this was the *Stag*; and, as the
  ship approached end-on, no opportunity was afforded of judging from the appearance of her hull.
  Accordingly, at the usual hour, the officers and men went unconcerned to breakfast." She was the
  French *Bayonnaise*, and the mistake was found only when, nearly within gunshot, she hauled her
  wind and ran (James, vol. 2, p. 273). About two hours from first sight. Expectation and an end-on
  approach together.
- **A British frigate taken for a French one.** Off New York in 1793 Captain Bompart of the
  *Embuscade* "mistook her [the *Boston*] for the *Concorde*, a frigate under his orders", and sent
  a boat. His lieutenant doubted from her neat rigging; a pilot assured him she was French (vol. 1,
  p. 110).
- **A sloop taken for a frigate, within hail, at dusk.** The *President* fired into the 20-gun
  ship-sloop *Little Belt* in May 1811. At the American court of inquiry one officer swore he
  "thought the Belt a heavy frigate until next day", another that he "took her for a frigate of 36
  or 38 guns". James: "her topmast heads ranged very little higher than their ship's lower
  yard-arms!" (vol. 5, p. 281). Court evidence; James is hostile to the Americans, but the testimony
  he quotes is theirs.
- **A frigate and a sloop taken for a ship of the line and a frigate, at about six miles, for
  three days.** The *President* in 1813, chased by the 32-gun *Alexandria* and the sloop
  *Spitfire*, believed she fled "the line-of-battle ship and the frigate" (an American historian
  later said "two line-of-battle ships"), though prisoners aboard and "many of the President's
  officers and men, were convinced that the chasing ships were a small frigate and a sloop-of-war".
  A whaler met a few days later "was supposed to be a large ship-of-war" until close (vol. 6,
  pp. 71–72). Chased ships see their pursuers end-on.
- **Ships enlarged by thick weather.** In 1804 French officers off Dunkirk mistook the 20-gun
  *Ariadne* for "un vaisseau rasé" (a cut-down two-decker) and her small consorts for frigates and
  corvettes. James: "Ships loom large in thick weather" (vol. 3, p. 319). In January 1797 the
  *Droits de l'Homme* saw a ship "which loomed very large in the fog ... distant very little more
  than a league" (vol. 2, p. 12).
- **A frigate disguised as a sloop.** The *Phoenix*, 1805, "had been disguised to resemble, at a
  distance, a large sloop of war, and the position in which, for a long time, she was viewed by the
  *Didon*, coupled with the assertions of the American [master who had visited her], prevented
  Captain Milius and his officers from discovering the mistake until the action ... had actually
  commenced" (vol. 4, p. 66). James does not say how she was disguised. The *Didon* had first seen
  her "topgallant-sails ... just rising out of the water" (p. 65).
- **A frigate disguised as a merchantman.** Cochrane's *Speedy*, 21 December 1800: "Seeing a large
  ship in shore, having all the appearance of a well-laden merchantman, we forthwith gave chase. On
  nearing her she raised her ports, which had been closed to deceive us ... a formidable Spanish
  frigate" (*Autobiography*, vol. 1). Range not given; "on nearing her" suggests a mile or two.
- **A brig disguised as a known neutral.** Cochrane "had the *Speedy* painted in imitation of the
  Danish brig *Clomer*; the appearance of this vessel being well known on the Spanish coast", and
  shipped a Danish quartermaster in a Danish officer's uniform (same). Individual ships were known
  by their look on a station; a copy of one was a disguise.
- **Indiamen taken for men-of-war.** In the Bali Strait in January 1797 Commodore Farquharson
  formed six Indiamen in line of battle and flew blue ensigns; the French frigate *Cybèle*, sent to
  look, reported two ships of the line and four frigates, and Sercey's six frigates withdrew
  (**secondhand**, Wikipedia, citing James vol. 2, p. 79 of the 1827 edition, and Parkinson). At
  Pulo Aura in 1804 Linois watched Dance's China fleet for a day from about three miles. Its ships,
  "having been recently painted, cut rather an imposing figure", three flew blue ensigns, and
  Linois reasoned that "if the bold front ... had been intended as a ruse ... he would have
  profited by the darkness of the night to ... escape" (James, vol. 3, pp. 251–252). He drew off.
  Rodger doubts he was fooled (secondhand, above).
- **Merchant sails on the horizon taken for a fleet.** At Cornwallis's Retreat in June 1795 the
  frigate *Phaeton* signalled to a fleet that did not exist; when sails appeared on the north-west
  horizon in the evening, Villaret took them for the Channel Fleet's van and broke off. They were
  a small merchant convoy (**secondhand**, Wikipedia, citing James vol. 1, p. 241 of another
  edition, Clowes and Woodman). Hull down, and expected, merchant topsails passed for a fleet's.
- **A ship of the line made out, but not her nation.** Off Cadiz, 19 October 1805: "perceived a
  line-of-battle ship with a brig in tow ... Made the private signal to her and proved to [be]
  H.M.S. *Agamemnon*" (the *Euryalus*'s log, 19 October 1805, *Logs of the Great Sea Fights*,
  vol. 2, p. 147). Off Newfoundland in 1796, Gardner's ship, seeing "a ship of the line to windward", "Made the
  private signal, which was not answered", and ran (*Recollections*). The private signal, not the
  look, settled friend or foe.

**ESTIMATE, how often.** The pattern is clear even without a rate. Class and force were misjudged
when she was end-on, in haze or fog, at dusk, or when the observer expected someone else. The
errors ran mostly towards making her larger. Deliberate disguise worked on merchantmen and on
cautious or expectant enemies at 1 to 3 miles, and failed against a determined professional who
watched her handling for long enough. For the game, something like one judgement in five or ten of
class at 2 to 6 miles in poor conditions might be wrong, and far fewer in clear air broadside on.
This figure is invented to be tuned; the period gives only cases.

## 5. Nation: French, British or Spanish build

- **Sourced.** Period seamen spoke of a nation's build as a recognisable thing. Falconer, BUILT:
  "the particular form or structure of a ship, by which she is distinguished from others of a
  different class or nation ... English-built, French-built, American-built". Smyth repeats it.
  Willis (2008) holds that "even the shape of the ship helped the informed observer identify the
  likely nationality of a strange vessel" (**secondhand**, through a review).
- **Sourced (fiction and memoir).** The cues named are the cut of the sails, the rigging's
  neatness, the colour of the canvas, and the build: Hall's American "from the whiteness of his
  sails"; the *Embuscade*'s lieutenant doubting the *Boston* was French "from the neat appearance
  of her rigging"; Marryat's "the cut of her sails and rigging evidently English" and Poor Jack's
  sailor naming nations "by their build and the cut of their sails".
- **What the differences were.** I found no period source that lists them, and the modern works
  that might (Lavery, Gardiner) were not available. What is commonly said (French hulls longer and
  lower for their force, with more tumblehome, the inward slope of the topsides; Spanish ships high
  and heavy; Dutch ships shallow and broad; American schooners heavily raked) is **unverified** here.
  Section 3 gives the one sourced physical basis: the sailmakers' cut differed by service, and
  probably by nation.
- **How sure.** Not very, and the period knew it.
  - Hall called his own guess "guess-work" while the ships were hull down.
  - Every ship in the cases above that could have been told by her build alone (the *Boston*, the
    *Bayonnaise*, the *Agamemnon*, the ships Gardner met) was in fact settled by signals, colours or
    behaviour.
  - Many ships were not of their navy's build. James notes the French navy was "composed wholly
    of French-built ships" (vol. 1, between pp. 56 and 61), but the Royal Navy commissioned many
    French, Spanish, Dutch and Danish prizes, and both sides' merchantmen and privateers were bought
    and taken back and forth. So "French-built" did not mean "French". The *Little Belt* was one of the Danish ships taken at Copenhagen in 1807
    (James, vol. 5, p. 231). The rest is an **ESTIMATE** from the cases.
  - Disguise exploited exactly this: the *Diamond* at Brest in 1795, "whose disguised appearance,
    aided by Sir Sidney's excellent French, had completely deceived the French captain" within hail
    (`first-command-setting.md`, A.5); the *Speedy* as the Danish *Clomer*.
- **The language.** "By the cut of her sails, a Frenchman"; "she looks Yankee-built"; "an American,
  from the whiteness of his sails"; "evidently English". Each was an opinion offered to the
  captain, to be tested by the private signal.
- **ESTIMATE, range:** a guess at the nation from the colour and set of her canvas at 6 to 10
  miles with a glass (right perhaps two times in three); from the cut of her sails and her build,
  broadside on, at 2 to 4 miles (right perhaps four times in five for a ship of her own navy's
  build, no better than chance for a prize); certainty only from the private signal, colours
  believed, a hail, or boarding.

## 6. Ranges, time and how sure

### Hull down against hull up

`sighting.md` (section 1) gives the geometry. From a frigate's deck (eye 5.5 m), another frigate's
rail rises above the horizon at about 10 miles and her whole hull shows inside about 5. From the
masthead (eye 33 m) her rail shows at about 17 miles. Three new estimates follow from the same
formula, 2.08 × (√h + √H) miles with heights in metres:

- **ESTIMATE:** a 74's lower tier of port sills (about 1.8 m up) rises from a frigate's deck at
  about 7.7 miles, her upper tier (about 4.3 m) at about 9.2. Both tiers, and so "a two-decker",
  inside about 7.7 miles from the deck, about 14.7 from the masthead, if the air allows.
- **ESTIMATE:** a merchant brig's rail (about 3 m) rises from a frigate's deck at about 8.5 miles.
- **ESTIMATE:** a frigate's main-deck port sills (2.3 m) rise from a brig-sloop's deck (eye 2.7 m)
  at about 6.6 miles, against 8 miles from a frigate's deck. A small ship sees less of the other.

In the cases, the useful judgements fall where these estimates say:

- **Hull down (beyond about 10 miles from the deck):** her rig, her tack, the colour of her canvas,
  a first guess at her character (Hall; Halkett; the *Aimable*; the *President* and *Little Belt*
  at 10 miles). Sourced.
- **Hull rising (about 6 to 10 miles):** "warlike" made firmer; a two-decker known by her height and
  tiers; "appeared to be a Frigate" (the *Constitution*, an estimated 6 to 7 miles). Sourced, with
  the ranges estimated.
- **Hull up (inside about 6 miles):** ports counted, colours read when shown, paint and band
  described ("yellow sides and royal yards rigged aloft"). Sourced, with the ranges estimated.

### How long an officer studied her

- **Sourced:** the *Constitution*, an hour from "a sail" to "a Ship" and another half hour to "a
  Frigate" (`sighting.md`). The *Phoenix*, two hours from first sight to "an enemy's frigate", in
  haze and light wind. The *Aeolus*, three and a half hours of chase to come "near enough to
  discover" the *Didon*. The *Cleopatra*, about five hours to count fifteen ports. The *Centurion*,
  three and a half hours from three ships at 12 miles to a 74 and two frigates. Most of this time
  is the range closing, not the officer looking.
- **Sourced (fiction):** the privateer's mate, "the last quarter of an hour in the most intense
  and absorbed attention to the cut of the stranger's sails", from the main top.
- **Sourced:** officers went aloft to see better (Halkett's pilot and officers; Hall's midshipman
  "to skull up to the mast-head with his glass", `sighting.md`, section 3), and in a chase "every
  glass, great and small, was in requisition" (Hall).
- **Sourced:** Linois watched Dance's fleet for a day, and judged it by its conduct through the
  night as much as by its look.
- **ESTIMATE:** the bare rig in about a minute once the glass is on her (as `sighting.md`); a
  considered opinion of her character, 5 to 15 minutes of study at a steady range; a revision each
  time the range closes by a mile or two, or she changes course and shows a new aspect.

### How sure, and the words

The logs and accounts grade their certainty by their verbs. In rising order:

- "a strange sail", "a sail", "Sail ho!" (nothing known);
- "a square-rigged vessel", "a large ship", "a ship", "a brig" (rig and size);
- "she looks very roguish" (Hall, the morning watch, first series, about p. 38); "a very suspicious,
  roguish-looking brig" (Hall); "stood for a suspicious ship" (the *Aeolus*'s log); "warlike-looking
  ships" (James);
- "supposed her to be", "supposed them to be of the line", "appeared to be a Frigate",
  "appeared to be a corvette of at least 20 guns", "apparently armed merchantmen";
- "made out to be an enemy's frigate", "discovered to be a large frigate, with 15 ports of a side"
  (said once the hull and ports were plain);
- "proved to be" (said only after colours, a hail, boarding or a fight).

Leech's account of the *Macedonian*'s masthead in 1812 shows the same climb in one conversation.
The captain hails "What does she look like?" and is told, in turn, "A square-rigged vessel, sir",
"A large ship, sir, standing toward us!", and "A large frigate, bearing down upon us, sir!"
(*Thirty Years from Home*, ch. VI). Sourced.

## 7. Telescopes: what `sighting.md` has, and three additions

`sighting.md` (section 3) has the day glass of about 24 times, the hazy-weather glass of 15, the
night glass of about 8 with an inverted image, and a useful gain of 8 on deck. Kitchiner's list is
confirmed (pp. 35–39 of the 1825 text, read again here). Three additions:

- **Field of view.** Kitchiner gives the method, not the figures: "as the apparent field of the
  Full Moon is about half a degree, if the Telescope only take in the Moon, we say its field is half
  a degree; and ... the field of view becomes smaller as the magnifying power becomes larger"
  (p. 183). Sourced. **ESTIMATE:** a terrestrial eyepiece of the period showed an apparent field of
  about 25 to 35 degrees, so the true field is that divided by the power: about 1 to 1½ degrees for
  the 24-power day glass, about 2 degrees for the hazy-weather glass, and about 4 to 5 degrees for
  the night glass, whose large eye lenses were made "for the purpose of giving a large field of
  view" (Kitchiner, p. 38). `sighting.md`'s 1 to 1½ degrees stands.
- **What the field means for study (ESTIMATE).** A frigate 45 m long fills about a quarter of a
  degree at 6 miles, half a degree at 3, and well over a degree at 1. So at 3 miles and beyond the
  day glass shows her whole; inside about 1½ miles it shows her only in parts, and the officer
  studies her bow, waist and stern in turn. On a rolling deck, holding a target within a field of
  a degree or so is itself the reason the useful gain is far below the nominal power.
- **Night.** Hall's frigate, having lost the brig at dusk, "got sight of her with our
  night-glasses" in the middle watch and was within gunshot by two in the morning (first series,
  p. 160). Sourced. **ESTIMATE:** by night, with a night glass, a sail can be held at 2 to 4 miles on
  a clear night with a moon, as a dark shape against the sky; her rig perhaps, her class rarely,
  her nation never. The *Little Belt* was taken for a frigate inside a mile at dusk.

## 8. Against `sighting.md`: what is confirmed and what is not

Confirmed:

- **The order of the stages** (a sail, her rig, her colours, her force) matches the logs and
  Leech's masthead.
- **The rig read hull down, before anything else,** and blocked end-on (Glascock's advice to hide
  the gap between the masts is direct support).
- **The glass's power and the useful gain of 8,** the night glass's power, and the field of 1 to 1½
  degrees (now an estimate with a stated basis).
- **Colours shown only by choice.** Every case agrees: the *Didon* hoisted hers at 8 a.m. before
  firing; the *President* and *Little Belt* hoisted theirs when each supposed the other a warship at
  10 miles, too far for either to read them, so the hoist was a challenge, not information.
- **Port counting at about 7 miles with a glass** is consistent with the *Cleopatra*, *Penguin* and
  *Constitution* cases, within the limits of the estimated ranges.
- **Loom.** James's "Ships loom large in thick weather" confirms Smyth, and adds that it led to real
  errors of class.

Contradicted or qualified:

- **"Her class ... at the same stage" as the port count** (`sighting.md`, section 2, "Her force").
  The cases show a class judgement ("a frigate", "ships of war", "of the line") made before ports
  could be counted, from the rig's height and spread, the size of her sails, and the height of her
  topsides. The game needs a judgement of her character between "rig" and "force": a man-of-war or
  not, and her likely class, as a supposition. See the recommendations.
- **"A chance of error for large merchantmen and prizes of foreign build"** is right but too
  narrow. The commonest errors in the cases came from aspect (end-on), light (dusk), air (haze,
  fog), expectation (a consort due) and deliberate disguise, and they hit men-of-war mistaken for
  other men-of-war as often as merchantmen.
- **The end-on rule** blocks only the rig in `sighting.md`. The *Ambuscade* could not judge the
  *Bayonnaise*'s hull end-on to within gunshot, and the *President* misjudged her pursuers' class
  end-on at six miles for three days. End-on should also block the class, and push size estimates
  upward.
- **The gap between the masts.** Steel's placing gives a 38-gun frigate's fore and main masts
  about 19.7 m apart and a brig-sloop's about 15 m, against `sighting.md`'s 17 m and 13 m, so the
  by-eye rig ranges rise from 8 and 6 miles to about 9 and 7. The difference matters only by eye.
- **The frigate's main truck.** `sighting.md` uses 47 m; `ship-shapes.md` (3.5), working from
  Steel's own table, gets 42 m, possibly 46. This note does not settle it; the two notes should
  agree.
- **The masthead sees by eye** (`sighting.md`, section 3). The cases show officers going aloft with
  glasses whenever a stranger mattered, within minutes. The game could let the captain send an
  officer aloft (an open question below).

## Recommended for the game

What an officer studying a strange ship through his glass could say, range band by range band. Each
band gives what he can tell, how sure he is, and his words. All ranges assume a frigate's deck, a
24-power glass, an ordinary clear day (V about 12 miles, `sighting.md`, section 4), and a target
within 60 degrees of her beam. Haze, dusk and an end-on aspect move every item to the next band in,
or remove it.

These are ESTIMATES built on the sourced cases above. "How sure" is a suggested chance that the
judgement is right, for the game to draw against, not a period figure.

### Beyond 6 miles (usually hull down from the deck)

- **What he can tell:**
  - a sail, and her bearing and whether she is closing (`sighting.md`'s stage 1);
  - her rig: ship, brig, schooner, lugger, cutter; three masts or two, by her topsails and the
    gaps between them (not end-on);
  - her size, large or small, from the height and breadth of her canvas;
  - her tack and point of sailing ("close-hauled on the starboard tack");
  - whether she carries a lofty rig with royals set, and the colour of her canvas;
  - for a group, a count of sail and how many look large.
- **How sure:** the rig nearly always right in clear air broadside on (95 per cent); her size
  roughly right (80 per cent, larger in haze); her character ("warlike", "a merchantman") a
  supposition, right perhaps two times in three; her nation a guess, no better than one time in two.
- **His words:** "A sail, sir, two points on the lee bow." "A ship, sir, close-hauled on the
  starboard tack." "A large ship, sir; I make her three-masted, with royals set." "She looks
  warlike, sir, but she's hull down; it's guess-work yet." "White canvas, sir; an American, I
  should think." "I'd like to go aloft with the glass, sir."

### 4 to 6 miles (hull rising, then up)

- **What he can tell:**
  - all of the above, now firm;
  - the height of her topsides, and whether she shows one tier of ports or two;
  - her paint: a band along her ports, yellow or black sides, a chequer;
  - her class as a supposition: frigate, ship-sloop, brig-sloop, two-decker, large Indiaman;
  - whether her sails are well set and her yards square, and, if she makes or takes in sail, how
    smartly;
  - her colours if she shows them and they blow clear (a frigate's ensign is read at about 5.4
    miles with the glass, `sighting.md`); a pendant as a streamer at the main, near 4 miles.
- **How sure:** man-of-war or merchantman right about four times in five; class right about three
  times in four, with errors upward (a sloop called a frigate, a frigate called a two-decker,
  an Indiaman called a 64); nation from build and canvas right perhaps two times in three.
- **His words:** "Hull up now, sir. One tier of ports, painted; yellow sides. She looks like a
  frigate." "Two tiers, sir; a two-decker, or one of the big Indiamen." "She handles her canvas like
  a man-of-war, sir." "No colours yet, sir." "Make the private signal, sir?"

### 2 to 4 miles (the designer's band)

- **What he can tell:**
  - the number of her ports on the main deck (`sighting.md`'s stage 4: about 7 miles at best,
    surely by 4 in ordinary air), and so her force;
  - her class with some confidence ("a frigate of 38 guns, by her fifteen ports");
  - her colours, if hoisted, and her pendant;
  - the cut of her sails and the look of her build, for her nation as an opinion;
  - people aloft and on deck: well manned or few;
  - whether she is cleared for action, by her ports open or closed and her guns run out
    (**ESTIMATE:** open ports with guns run out show as dark squares with muzzles inside about 3
    miles);
  - whether she answers the private signal.
- **How sure:** class and force right about nine times in ten broadside on in clear air, unless
  disguised; nation by eye right about four times in five for a ship of her own navy's build, and no
  better than chance for a prize or a disguise; man-of-war or merchantman right about nine times in
  ten, except against deliberate disguise (closed ports, painted ports, a neutral's paint), which
  holds to a mile or less.
- **His words:** "She shows fifteen ports of a side on her main deck, sir: an eighteen-pounder
  frigate." "By the cut of her sails a Frenchman, sir, though she's showing English colours." "She
  doesn't answer the private signal, sir." "She's full of men, sir; I can see them on her
  forecastle." "Her ports are closed, sir; she may be a merchantman, or she may want us to think
  so."

### 1 to 2 miles

- **What he can tell:**
  - the details of her build: her head, her stern and quarter galleries, her figurehead, the
    style of her tops and rigging; whether a ship he knows by sight ("the *Naiad*", "the Danish
    *Clomer*");
  - real ports from painted ones, when the light falls from the side;
  - her people: numbers, and in good light the dress of her officers (blue coats, red marines);
  - her guns run out, her boats, her damage.
- **How sure:** class, force and man-of-war right nearly always in daylight, broadside on (95 per
  cent); her nation by build right about nine times in ten for her own navy's build. At dusk, end-on
  or in haze, all of this can still be badly wrong: the *Little Belt* was taken for a frigate
  inside a mile, the *Bayonnaise* for the *Stag* to gunshot.
- **His words:** "She's the *Stag*, sir, I'd know her anywhere. No, sir, she's hauling her wind;
  she's no Stag." "Those are painted ports, sir; a merchantman." "French marines in her waist, sir."

### Under 1 mile

- **What he can tell:** everything that can be seen: faces, uniforms, the language of a hail,
  the guns' calibre by their muzzles.
- **How sure:** in daylight, certain of class and force; nation by a hail in the right language
  and colours believed, still open to a practised ruse (the *Diamond* at Brest, the *Wolverine*
  under Danish colours, the *Speedy* as the *Clomer*) until her colours change and she fires.
- **His words:** "She hails in French, sir." "She's hauled down the Danish colours and hoisted
  English!"

### How each judgement should behave

- **A supposition, then a statement.** Report character and class first as "appears", "supposed",
  "looks like", and only after ports, colours or the signal as "made out" and "proved". The officer
  should change his mind aloud as the range closes.
- **Time.** About a minute for the rig once the glass is on her; 5 to 15 minutes of steady study for
  an opinion of her character; a fresh look after each mile closed or each new aspect.
- **Errors lean.** Toward larger in haze, fog, dusk and end-on; toward what he expects (a consort
  due, a convoy known to be near); toward warship when she is handled smartly or is in company with
  large ships.
- **The private signal decides friend or foe,** colours decide nothing until she fires under them.
  The game already models both (`signals.md`, `first-command-setting.md`).

## Open questions for the designer

1. **Can the officers be wrong?** The period's officers often were. Should a report of class or
   nation be drawn against a chance of error, as the "how sure" figures above suggest, or always
   true but vaguer at range? The first is more faithful and harder to make fair to the player.
2. **A new stage between rig and force.** Should the game add "her character" (man-of-war,
   privateer or merchantman, and her likely class) as a supposition read at rig range from her
   sails and handling, before the port count makes it a statement?
3. **Disguise.** Should ships be able to disguise themselves: closed ports, painted ports, struck
   topgallant masts and royals, a neutral's colours, paint copying a known vessel? The first command
   already has false colours; these would extend it to the ship's look.
4. **Nation by build.** Should a ship's build (French, British, Spanish, American) be a property
   separate from her flag, so that a French-built British prize reads "French-built" to the glass?
   This is the period's real ambiguity.
5. **Expectation.** Should the officers' judgement lean toward what they expect, as the
   *Ambuscade*'s did toward the *Stag*? That would need the game to know whom they expect.
6. **Sending an officer aloft with a glass.** Should the captain be able to order it, so that the
   masthead sees with a glass for as long as he stays there?
7. **End-on and size.** Should an end-on aspect also hide class and enlarge her apparent size, as
   the *Ambuscade* and the *President* cases suggest, not only hide her rig?
8. **Paint in 1796.** The first command is set in 1796, before the Nelson chequer was common. Should
   paint then tell "warship" at all, or only "painted side, ports or not"? Yellow sides were worn by
   both navies.
9. **The frigate's truck height and the gap between the masts.** `sighting.md` and `ship-shapes.md`
   disagree (47 m against 42 to 46 m; 17 m against 19.7 m). Which should the code use?
10. **Pendants and merchantmen.** Did merchantmen or privateers wear pendants falsely, and should a
    pendant count as evidence of a man-of-war in the game? I found no source either way.
11. **What the officers say of their reasoning.** Should the officer give his reasons ("by her
    royals and the spread of her yards") or only his conclusion? The period's officers gave both;
    reasons make a wrong call fairer to the player.

## Sources

Period, read directly:

- William James, *The Naval History of Great Britain*, 1902 Macmillan printing, vols. 1–6,
  archive.org (`navalhistoryofgr01jameuoft` to `navalhistoryofgr06jameuoft`): vol. 1, p. 110 (the
  *Boston* and *Embuscade*); vol. 2, p. 12 (the *Droits de l'Homme*'s ship looming in fog), p. 273
  (the *Ambuscade* and the *Bayonnaise*), p. 417 (the *Aimable*); vol. 3, p. 125 (the *Penguin*),
  p. 220 (the *Vincejo*), p. 278 (the *Tartar*), p. 282 (the *Centurion*), p. 319 (the *Ariadne*),
  pp. 250–253 (Pulo Aura); vol. 4, p. 21 (the *Cleopatra*), pp. 56–61 (the *Aeolus* and the
  *Didon*), pp. 65–66 (the *Phoenix* and the *Didon*); vol. 5, p. 55 (the *Caroline*), pp. 275–281
  (the *Little Belt* and the *President*), p. 427 (painted ports); vol. 6, pp. 71–72 (the
  *President* chased, 1813), p. 252 (the *Cyane* painted).
- Thomas Cochrane, *The Autobiography of a Seaman*, vol. 1 (1860),
  [Gutenberg #77060](https://www.gutenberg.org/ebooks/77060): the *Speedy* and the Spanish frigate,
  December 1800; the *Pallas*'s report from Aix roads, 25 April 1806.
- Samuel Leech, *Thirty Years from Home* (1843), [Gutenberg #63273](https://www.gutenberg.org/ebooks/63273).
- James Anthony Gardner, *Recollections* (NRS, 1906), [Gutenberg #72974](https://www.gutenberg.org/ebooks/72974).
- Frederick Marryat, *Percival Keene* (1842), [Gutenberg #21572](https://www.gutenberg.org/ebooks/21572);
  *Poor Jack* (1840), [Gutenberg #14222](https://www.gutenberg.org/ebooks/14222). Edward Howard
  (ed. Marryat), *Rattlin the Reefer* (1836), [Gutenberg #21578](https://www.gutenberg.org/ebooks/21578).
- William Kitchiner, *The Economy of the Eyes, Part II* (1825), pp. 35–39 and 182–183,
  [archive.org](https://archive.org/details/b22014068).
- Local copies in `docs/references/sources/`: Hall (1831), first series, pp. 38, 159–161; Marryat,
  *Frank Mildmay* (1829), chs. XX and XXV; Glascock (1836), vol. 1, pp. 72–73,
  vol. 2, pp. 290–291; Lever (1808, 1827 printing), the foresail and the topmast studding sail;
  Steel (1794), vol. 1, about p. 37 and p. 91; Falconer (1780), BRIG, BUILT, SNOW, SCHOONER;
  Smyth (1867), BRIG, BUILT, CHEQUERED SIDES, CUT OF THE JIB, LOOM, LUGGER, MAN-OF-WAR FASHION,
  PENNANT, PRIVATE SIGNAL, RAKE, RAKISH, SCHOONER, SHIP, SNOW, SQUARE-RIGGED, SQUARE YARDS,
  STRANGE SAIL, TAUNT; Dana (1840), chs. XX and XXIII; *Logs of the Great Sea Fights*, vol. 2 (the frigate off
  Cadiz, the *Euryalus*, 19 October 1805, p. 147; the *Entreprenante* at Trafalgar, p. 320).

Secondhand:

- [Wikipedia, Battle of Pulo Aura](https://en.wikipedia.org/wiki/Battle_of_Pulo_Aura), for Rodger,
  *The Command of the Ocean* (2004), p. 546, and Maffeo, *Most Secret and Confidential* (2000),
  p. 190.
- [Wikipedia, Bali Strait incident](https://en.wikipedia.org/wiki/Bali_Strait_incident), citing
  James (1827 ed.), vol. 2, p. 79, and Parkinson, *War in the Eastern Seas* (1954).
- [Wikipedia, Cornwallis's Retreat](https://en.wikipedia.org/wiki/Cornwallis%27s_Retreat), citing
  Clowes, vol. 4, p. 259, Woodman, *The Sea Warriors*, p. 60, and James, vol. 1, p. 241.
- [Wikipedia, Nelson Chequer](https://en.wikipedia.org/wiki/Nelson_Chequer), citing Goodwin,
  *Mariner's Mirror* 99:3 (2013), p. 288.
- A review of Sam Willis, *Fighting at Sea in the Eighteenth Century* (2008),
  [JJ's Wargames](https://jjwargames.blogspot.com/2020/01/fighting-at-sea-in-eighteenth-century.html).

Other notes in this repository: `sighting.md`, `signals.md`, `ship-shapes.md`,
`first-command-setting.md` (A.5, false colours), `first-command-ships.md`.
