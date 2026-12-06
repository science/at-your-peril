# Signals: Flags, Answers, Boats and Legibility, 1790–1815

Researched 2026-12-06 for the signals system in `docs/design/working-up.md`, section 6, "The boat
ahead". In that exercise the frigate's cutter goes ahead under sail, commanded by a midshipman,
and leads the frigate through a course. The boat signals each alteration with her boat flags:
first a warning, then the moment to act. The masthead lookout sees that a flag is flying. The
signal midshipman on the quarterdeck reads it with his telescope, looks it up, answers it and
reports to the captain. The frigate can recall the boat by signal. Later, signals between the
ships of a squadron will be built on the same system, and haze, rain, smoke and dusk will make
signals harder to read.

The questions: how the Royal Navy's signal books of the period worked (Howe's numeral system,
Popham's vocabulary), how a signal was made, answered and carried out, what signals boats made
and received, who read signals and with what, how far away flags could be noticed and read, and
how long each step took. The note ends with a proposed small signal book for the game and a list
of recommended figures. The boats themselves (their build, sailing qualities, hoisting in and
out) are covered by a separate research note, and are left out here.

**Unverified** marks a claim seen only in a search result or a catalogue summary. **Secondhand**
marks a claim taken from a later writer who reports an original I have not read. **Estimate**
marks a figure I reasoned out because no source gave it; each says how. Period quotations come
from OCR of scans, with the long s modernised and spelling lightly regularised.

## Main sources

- **Signal books, primary:**
  - *Signal-Book for the Ships of War. Day and Fog* (Admiralty, 1796): the Howe system between
    its 1790 and 1799 editions. "Explanatory Instructions" articles I to XI, the preparative
    flag, the course-altering signals, private ships' signals (answer, not understood, danger,
    soundings) and the "Signals with Jacks, Pendants, and Whefts"
    ([archive.org](https://archive.org/details/bim_eighteenth-century_signal-book-for-the-ship_1796)).
  - Lord Howe's signal book as used on 28 May to 1 June 1794, printed from Captain Schomberg's
    manuscript copy in T. Sturges Jackson (ed.), *Logs of the Great Sea Fights, 1794–1805*, vol. 1
    (Navy Records Society, 1899), pp. 9–20; the same volume's ships' logs give signal times.
    Local copy: `docs/references/sources/logs-of-the-great-sea-fights-vol1.txt`.
  - Sir Home Popham, *Telegraphic Signals; or Marine Vocabulary* (1803 edition, with the 1800
    introduction), "Instructions for the Flags used with this Vocabulary only" and "General
    Observations", pp. 3–9 ([archive.org](https://archive.org/details/bub_gb_qxZEAAAAYAAJ)).
  - The 1799 *Signal Book for the Ships of War* (Madras reprint, University of Rhode Island,
    [digitalcommons.uri.edu](https://digitalcommons.uri.edu/sc_pubs/15)). The download was
    refused to an automated client, so I know this edition only through Perrin and Flags of the
    World (below).
- **Regulations:** *Regulations and Instructions relating to His Majesty's Service at Sea*, 13th
  edition (1790)
  ([archive.org](https://archive.org/details/bim_eighteenth-century_instructions-1766-re_great-britain-royal-nav_1790)).
  I did not find a scan of the 1808 edition.
- **Officers' manuals and dictionaries (local copies in `docs/references/sources/`):**
  W. N. Glascock, *The Naval Service, or Officer's Manual* (1836): "Signal Midshipman", vol. 1,
  pp. 63–73; "Charge of Boats", vol. 1, p. 47; "Flag-Lieutenant", vol. 2, pp. 201–205;
  "Communicating by Signal", vol. 2, pp. 288–289. William Falconer, *An Universal Dictionary of
  the Marine* (1780), entries SIGNALS and WAFT. W. H. Smyth, *The Sailor's Word-Book* (1867),
  entries ANSWER, DISTINGUISHING PENDANT, PENNANT, SIGNAL-MAN, SIGNAL-OFFICER, SIGNALS, WAFT,
  GLASS, LOOK-OUT. J. M'Neill Boyd, *A Manual for Naval Cadets* (2nd ed., 1860), "Handling Boats",
  p. 367; "Anchoring", p. 390; "Sailing in Line", pp. 426–427; man overboard, p. 430.
- **Memoir and fiction by serving officers (local copies):** Frederick Marryat, *Frank Mildmay*
  (1829), a novel drawn from his own service from 1806; Basil Hall, *Fragments of Voyages and
  Travels* (1831–33), p. 341.
- **Secondary:** W. G. Perrin, *British Flags* (1922), chapter VI, "(iii) The Invention of
  Numerary Signals" and "(iv) The Vocabulary Signal Book"
  ([Project Gutenberg](https://www.gutenberg.org/ebooks/46370)). Flags of the World pages on the
  1799 signal book ([fotw.info](https://www.fotw.info/FLAGS/xf~1799.html)) and on signal flag
  sizes ([fotw.info](https://www.fotw.info/flags/xf-ics.html)). K. G. Baker, "The True Story of
  Nelson's Famous Signal", *Naval Historical Review*, December 1995
  ([navyhistory.au](https://navyhistory.au/the-true-story-of-nelsons-famous-signal/)). Wikipedia,
  [England expects that every man will do his duty](https://en.wikipedia.org/wiki/England_expects_that_every_man_will_do_his_duty)
  and [Maritime flag signalling](https://en.wikipedia.org/wiki/Maritime_flag_signalling), which
  cite Barrie Kent, *Signal! A History of Signalling in the Royal Navy* (1993).
- **Later codes, used only for comparison:** Frederick Marryat, *A Code of Signals for the Use of
  Vessels Employed in the Merchant Service* (1817; 1847 edition read)
  ([archive.org](https://archive.org/details/acodesignalsfor01marrgoog)); *Code of Flotilla and
  Boat Squadron Signals for the United States Navy* (1861)
  ([archive.org](https://archive.org/details/codeofflotillabo00unit)); US Army Signal Corps,
  *Visual Signaling* (1910) ([Project Gutenberg](https://www.gutenberg.org/ebooks/43515)).
- **Not consulted:** Brian Tunstall, *Naval Warfare in the Age of Sail* (1990), and Kent's
  *Signal!* itself. Both are in copyright and not online. Where Kent is cited, it is through
  Wikipedia, so **secondhand**.

## A few terms first

- **Flag, pendant, pennant.** A flag here is a rectangle of bunting (thin woollen cloth). A
  pendant (the period's usual spelling; "pennant" is the same word) is a long narrow tapering
  flag. Both were bent (tied) onto a light line, the **signal halyard**, and hoisted.
- **Hoist.** One group of flags run up together on one halyard, read from the top down. The word
  also means the height of a flag along the line, as opposed to its **fly**, the length from the
  line to its free end (Smyth, HOIST).
- **Masthead, yardarm, peak.** The masthead is the top of a mast (in a frigate, the top of the
  topgallant mast, the highest of the three pieces of each mast). A yardarm is the outer end of a
  yard, the spar a square sail hangs from. The peak is the outer end of the gaff, the spar that
  angles up and aft from the mizzen mast. The ensign staff is the flagpole at the stern.
- **Private ship.** Any ship that is not the admiral's. Signal books had "signals by the Admiral"
  and "signals by private ships" (to the admiral).
- **Glass.** A telescope ("the usual appellation for a telescope", Smyth, GLASS).

## 1. The signal books

### Before Howe: flags in places

Until the 1770s a signal was a particular flag in a particular place. "Engage the enemy" was a
red flag at the fore topmast head; the same flag in the fore topmast shrouds meant "prepare for
battle". Perrin counts about 50 flags, each used in about seven positions, for some 330 signals
by 1780, and says the system had become unworkable: there were too many flags to keep their
designs distinct, and too many positions that could not be seen well (Perrin, chapter VI (iii)).

### Howe's numeral system (1790)

The numeral, or "numerary", system gave each of the figures 0 to 9 its own flag and numbered the
signals. A signal was the flags of its number, hoisted together. The book was then a list of
numbered meanings. It no longer mattered where the flags flew. Wikipedia's summary is "the
number indicated the message, not the mast from which the flags flew" (**secondhand**).

The idea was older (Mahé de la Bourdonnais in the 1730s, described in print in 1769). Kempenfelt
and Howe both tried numeral codes about 1778–82. Howe's *Signal Book for the Ships of War* of
1790, which he brought in when he took the Channel Fleet, made it standard (Perrin). Its main
features, from Perrin and from the 1794 copy printed in *Logs of the Great Sea Fights*:

- **About 200 admiral's signals, numbered from 10.** Each was made by its numeral flags, the
  upper flag giving the tens. Signals by private ships still used an older "tabular" method,
  in which two flags gave a number by looking up a chequerboard table; the 1799 edition dropped
  that and numbered everything in one series, about 340 signals.
- **Single flags had their own meanings too.** The ten numeral flags, hoisted alone, meant 1
  enemy in sight, 2 and 3 forms of order of sailing, 4 take and keep station, 5 engage, 6 signal
  not understood, 7 chase, 8 anchor, 9 leave off chase, 0 negative answer (Perrin; the 1794
  copy gives a longer list of single-flag signals, *Logs* vol. 1, pp. 9–10).
- **Special flags** besides the numerals (1790, per Perrin): affirmative, annul ("white with red
  border"), a flag to call officers (the Union), rendezvous, a "transpose the numeral flags"
  flag, four compass flags for the quarters of the compass, a blue cornet (a swallow-tailed flag),
  the **substitute** ("red and white striped. To repeat the flag next above it"), the
  **preparative** ("blue and white striped") and a white flag with several meanings.
- **Pendants** added to a signal named a ship, a division, or modified the meaning. A chequered
  blue and yellow pendant said the flags were plain figures (a depth, a count of ships); a
  quartered red and white pendant made the signal a question (Perrin).
- **Compass signals** gave a bearing or course: a compass flag for the quarter, with a coloured
  pendant over or under it for the point (1796 book, p. 67).

The 1799 edition kept Howe's numeral flags with small changes. Perrin says flag 1 became yellow,
red, yellow in horizontal stripes and the substitute became plain white. Flags of the World,
from the University of Rhode Island copy, lists the 1799 numerals as: 1 red; 2 white with a blue
cross; 3 blue with a white vertical stripe; 4 yellow with black borders; 5 quartered red and
white; 6 divided diagonally white and blue; 7 blue with a yellow saltire (diagonal cross); 8
divided vertically yellow and blue; 9 blue, white and red in horizontal stripes; 0 blue "pierced
white" (with a white centre); substitute white. It notes that the URI copy shows flag 1 red,
against Perrin and the older writers (**secondhand**, and the two disagree on flag 1).

**Changing the flags.** In 1803 the schooner *Redbridge* was taken off Toulon with an unofficial
copy of the signal book. The Admiralty did not renumber the signals; it changed which flag stood
for which figure (circular of 4 November 1803, in force in the Mediterranean from 16 January
1804). The Trafalgar flags were these transposed ones, used until 1810 (Perrin; also Papers Past
and Flags of the World search results, **unverified** for the dates). An earlier transposition
had been used in Hood's Mediterranean fleet from 1793 to 1799 (Perrin). So "the numeral flags"
of the period are one set of ten designs whose figure values changed at least twice.

**The pendant board.** Each commander in chief kept a table assigning two pendants to each ship
of his fleet. Hoisting those pendants with a signal addressed it to that one ship. Nelson made
"engage the enemy more closely" to the *Africa* alone at Trafalgar in this way before making it
general (Perrin).

### Popham's Telegraphic Signals, or Marine Vocabulary (1800, 1803)

The signal book held set sentences. It could not say anything its compiler had not foreseen.
Popham wrote his vocabulary in 1800, off Copenhagen, "to facilitate the conveyance of messages",
and says plainly it was "by no means intended to interfere with the established signals, as a
single signal is certainly the most efficient for military evolutions" (Popham, Introduction,
p. 3). The 1803 edition added a second list of words and a third of sentences, about 3,000
entries in all (Perrin).

How it worked (Popham 1803, pp. 6–8, primary):

- The ten numeral flags of the Admiralty book stand for figures. One flag is units; with two
  flags the upper is tens; with three, the top is hundreds. Thousands are shown by a pendant or a
  ball above (1000s) or below (2000s) the hoist.
- "When the substitute flag is hoisted under other flags, it is to represent the same figure as
  the flag immediately above it": 33 is flag 3 over the substitute. Without it a ship would need
  two of every numeral flag.
- Numbers 1 to 25 spell letters, for words not in the vocabulary.
- A "Preparative", a "diagonal red and white flag", is hoisted before any message. It came to be
  called the telegraph flag. "Message finished" is a diagonal blue and yellow flag, "or the
  telegraph flag hauled down".
- "Message understood": "the affirmative flag hoisted at the last station and repeated."
  "Message not understood": the affirmative flag with a white pendant under it.
- **On doubt:** "It is recommended in cases of doubt, that the ship repeat the signal instead of
  hoisting the answering pendant." If one word of a message was not understood, the receiver
  hoisted the numeral pendant with that word's place in the message (4 for the fourth word), and
  the sender repeated it or chose another word.
- **A ship's name** is made "with the union jack, and her number as in the list of the navy."
- **Where the flags fly:** "In blowing weather, or when much sail is set, as it may be
  inconvenient to hoist three flags and a pendant at the same place, the two upper flags may be
  hoisted at one part of the ship, and the two others at another, taking the places in the
  following progression ...: 1st main, 2d fore, 3d mizzen, 4th gaff, 5th ensign-staff."

The vocabulary was officially issued in 1803 (Wikipedia, **secondhand**). Glascock, writing in
1836, complains that officers used it too much: "One number is sooner answered than fifty"
(vol. 2, p. 289, note).

**"England expects", 21 October 1805.** Nelson asked for "England confides that every man will do
his duty". His signal officer, Lieutenant John Pasco, suggested "expects", which was in the
vocabulary, because "confides" would have to be spelt out; "duty" was spelt anyway (Baker,
quoting Pasco). Perrin gives the hoists: telegraph flag; 253 (England); 269 (expects); 863
(that); 261 (every); 471 (man); 958 (will); 220 (do, with the substitute as the second 2); 370
(his); then 4, 21, 19, 24 (d, u, t, y). That is twelve hoists after the telegraph flag. Pasco
put it at "about a quarter to noon". The figure of about four minutes to make it, with four to
six men, comes from Kent and a hobbyist source via Wikipedia, which itself says it "is believed"
(**secondhand, hedged**). Ships' logs record it answered "at a quarter before 12" (one ship),
repeated by the frigate *Euryalus* at 11.56, and answered "at noon" by others (*Logs* vol. 2,
pp. 149, 213, 228). Pasco then hoisted No. 16, close action, "to the main topgallant mast head
and there it remained until shot away" (Baker, quoting Pasco).

### How a signal was composed and where it flew

- **The signal itself:** the numeral flags of its number, top to bottom, with a substitute for a
  repeated figure.
- **To whom:** with no ship named, the signal was general. To address one ship, her
  distinguishing pendants (from the pendant board) or her number went up with it (1796 book,
  Explanatory Instruction I; Perrin). Boyd, much later, describes ships arriving "within signal
  distance" making their number and the senior officer replying with the ship's pendants
  (p. 390).
- **Where:** the masthead was the usual place. Pasco's "main topgallant mast head" is one
  example. Glascock gives a practical caution: signals "should not be hoisted close up to the
  truck. The eddy wind from it, and more so from a vane at the masthead, are very apt to prevent
  the upper flag from blowing out" (vol. 1, p. 66, note, quoting Griffiths). The truck is the
  wooden cap at the very top of the mast. Popham's progression (main, fore, mizzen, gaff, ensign
  staff) tells the order in which hoists were split across the ship when one place could not
  carry them. The yardarm and the peak were used for some pendant and weft signals.
- **Speed tricks:** a flagship's flags were "rolled up in round balls, which were not broken
  loose until they had reached the mast-head", so that the repeating frigate's signal officers
  "had to make out the number of the flag during its passage aloft in disguise. This was done by
  the power of good telescopes, and from habit, and sometimes by anticipation of the signal that
  would be next made" (Marryat, *Frank Mildmay*, Trafalgar chapter; fiction by an officer who
  served from 1806).

### The preparative and the executive

There was a separate warning flag, and the executive was its hauling down. The 1796 book says
(p. 9 of the admiral's signals, primary):

> This Preparative Flag, whenever it is hoisted, signifies that the Fleet, or Parts thereof
> denoted therewith, are to be held in Readiness to execute the Purpose of the Signal made at the
> same Time; and when the Preparative Flag is hauled down, the Signal for the intended Purpose
> left flying, the same is to be forthwith put into Execution. But when both the Preparative Flag
> and Signal Flags are hauled down together, the Purpose of such Signal Flags is not to take
> Effect until the Signal for the intended Movement is subsequently made alone.

So the sequence was: hoist the signal with the preparative above it (warning); wait until it is
answered; haul down the preparative and leave the signal flying (execute now). For movements
"together" a gun was fired at the same moment. Howe's 1794 book, signal 79, to tack together:
"When the preparative flag is hauled down and a gun fired is the time for putting the helm a-lee"
(*Logs* vol. 1, p. 15). Glascock warns flag lieutenants against "keeping the preparative flag
flying for several seconds after the movement has been commenced on board of the admiral's
ship", which gave the flagship's own crew a head start in drills aloft (vol. 2, p. 204). That only
makes sense if hauling down the preparative was the moment to begin.

Ships' logs show how long the preparative stayed up in a fleet:

- Howe on 1 June 1794: "28 minutes past 8, Lord Howe made signal 36 with the preparative. 37
  minutes past 8, preparative was hauled down, and a gun fired" (*Niger*, *Logs* vol. 1, p. 167).
  Nine minutes.
- The same signal as logged by *Venus*: made 8.30, preparative hauled down 8.45 (p. 177). Fifteen
  minutes.
- *Royal Sovereign*, 29 May: "3.30 Repeated signal No. 84 with preparative. 3.49 Hauled down the
  preparative and fired a gun" (p. 60). Nineteen minutes.

These are the time for a whole fleet, spread over miles, to see, repeat and answer. They are not
reading times.

### In succession and together

The two ways of turning a column were separate signals in the book, not a modifier (1796 book,
"Bearing" and course signals, primary):

- **In succession:** "For the Ship leading the Line of Battle ... and the others in Turn to alter
  Course one Point (and so of one Point more, as often as the Signal is repeated) to Starboard in
  Succession, or to the Point of the Compass denoted by Compass Signal." Each ship turns when she
  reaches the place where the leader turned, so the column follows the leader's track.
- **Together:** "For the Ships of the Fleet always keeping the same relative Bearing from each
  other at such Times, to alter Course one Point to Starboard together." The note adds that "the
  Preparative Flag shewn with this Signal will be hauled down and a Gun fired, when the
  Alteration of the Course is to be made by the Ships together." Every ship turns at once, so the
  formation turns as a block.
- A point is 11.25 degrees, one of the 32 divisions of the compass.

The same entry says that while the admiral leads the line, a change of course "will be
sufficiently denoted by his Example": the fleet follows his motions without a signal. Howe's
signal 20 is the opposite: "Course not to be altered by the Admiral's example, and his motions are
no longer an example to the fleet" (*Logs* vol. 1, p. 11). **This is the period's version of the
game's standing order "follow her motions".**

Boyd gives the working rule for turning in succession in a line: "The rule for going about in
succession in close order in the line is, to put the helm down when your next ahead is four points
on the weather bow; in open order, five points. In wearing, begin when he is on your lee bow"
(p. 427). He adds that "in every evolution 'in succession', the eye of the Chief is on each
performer as he goes round" (p. 426).

## 2. The answering pendant

### What it was and who hoisted it

The ship a signal was made to showed that she had seen it by hoisting an answer, and kept the
answer up until the signal came down. The 1796 book, Explanatory Instruction III:

> The Observance of Signals made to the Fleet, or to any Ships, Squadron, or Division thereof, is
> to be denoted in the Ships to which they are addressed by the Signal 7 ...; which answering
> Signal is to be kept abroad, until the Admiral's Signal is taken in.

In the 1796 book the answer was a private ship's signal (number 7 in that book's table) rather
than a single dedicated pendant. By 1803 Popham writes of "the answering pendant" as a thing every
officer knew, and Boyd in 1860 lists "the answering pendant" among the flags every boat should
know (p. 367). I have not established its exact design in 1799–1815. The later answering pendant
of the 1857 commercial code was divided vertically red and white (Perrin, chapter VI (iv)).

The signal midshipman answered on his own authority. Glascock tells him "to answer with celerity
signals when discerned; but on no account to answer any general or telegraphic combination until
every symbol composing it be distinctly seen; nor, in his endeavours to distinguish signals from
distant ships, is he to imagine colours, anticipate purports, or in any way to permit thought to
occupy the place of sight" (vol. 1, p. 64). Boyd's footnote shows how small a thing it was in
handling: "the answering pendant is easily but slowly hauled down by one boy" (Boyd, mechanics
chapter, footnote).

### "At the dip" and "close up": a later convention

The game design has the answering pendant hoisted "at the dip" (part way up: seen but not yet
understood) and then "close up" (all the way up: understood). **I found this only in later
sources.** Perrin describes it for the commercial code of 1901: the ship addressed hoists the
answering pendant "at the 'Dip', that is, some little distance below its position when hoisted
'close up'", hauls it close up when the hoist "is noted down and translated", and lowers it to the
dip again for the next hoist. Twentieth-century US Navy manuals use the same rule. Marryat's
merchant code of 1847 uses "dip" for the telegraph flag ("not necessary ... to haul down the
Telegraph Flag, but merely to dip it"), which shows the word was in use by then, for something
else.

For 1790–1815 the sources give a different pattern:

- the answer was hoisted once the signal was made out (1796 Instruction III; Glascock);
- if the signal was not clear, the ship said so with a separate "not distinct" or "not
  understood" signal (1796 Instruction IV: "Notice thereof is to be given from the Ships
  concerned, by the Signal 9"; Howe 1790's single flag 6, "signal not understood"), and a distant
  ship was "to stand back towards the Admiral ... until the Purport of it is fully understood";
- or, Popham's advice, "in cases of doubt, that the ship repeat the signal instead of hoisting the
  answering pendant", so that the sender can see what was read.

### How long ships took to answer

Fleet logs record answers to the minute at best, and usually to the quarter hour. They measure a
whole chain: the admiral's hoist, the repeating frigates, the distance, and the ship's own
attention. Some examples:

- Camperdown, 1797. The frigate *Circe*, looking for Duncan's fleet, made the signal for the
  enemy and for speaking the admiral: "After it was up about 20 minutes, the British fleet bore
  down and soon after answered the signal. When the fleet was near enough to distinguish signals,
  I made a signal of the force of the enemy" (Captain Halkett, *Logs* vol. 1, p. 313). Long range,
  probably beyond reading distance at first.
- 2 June 1794, *Royal Sovereign*: "4.43 Made the *Niger*'s signal for a lieutenant ... 6.40
  Answered our signal for a lieutenant" (p. 63). Two hours; an unhurried routine signal.
- 1 June 1794: the preparative intervals of nine to nineteen minutes above, during which the
  whole fleet answered.

These are not useful for a boat two cables ahead. They do show that the period expected minutes,
not seconds, at fleet distances.

### When a signal was not answered or not obeyed

The signal was repeated, and a gun was fired to draw attention to it. The 1796 book says signals
"will be generally made without Guns ... unless ... it does not appear to have been timely
observed" (Instruction II). If a ship seemed not to have noticed, any ship better placed could
repeat the signal, "or ... the distinguishing Pendant of the Ship thrown out, to denote
Inattention to the Admiral's Signals in that Ship" (Instruction VI): a public rebuke. Logs show
the gun in use:

- *Russell*, 29 May 1794: "12.36. Signal to tack in succession. 12.38 do. repeated with a gun"
  (p. 127). Two minutes.
- *Russell*, 31 May: "3.23. To haul to the wind together on the larboard tack. 28m. Do. repeated
  with a gun" (p. 129). Five minutes.
- *Royal Sovereign*, 2 June: "8.50 Signal No. 47 with *Montagu*'s pennant ... 9.15 Repeated signal
  No. 47 with *Montagu*'s pennant, with a gun ... 9.55 Made signal No. 47 with a gun and
  *Montagu*'s pennant" (p. 63). Twenty-five minutes, then another forty.

Glascock adds the caution that a "ceaseless succession of signals not infrequently fails to
attract attention", with Collingwood's anger at having his ship's signal made "five or six times
for two bags of onions" (vol. 2, pp. 201–202).

## 3. Boats and signals

### Boats sent to sound and lead

Sending a boat ahead to sound was normal practice, and the signal books provided for it:

- Theseus at the Nile, 1798: "we hove up our best bower and ran down directly for the Tonnant,
  with the master sounding in a boat ahead" (Captain Miller's letter, *Logs* vol. 2, p. 48). The
  same letter has "the master being employed sounding within us" and a mate sent "to sound
  between us and them", with the captain waiting for "the report of the officer on that service"
  before moving the ship.
- Howe's 1794 book: signal 159, "Particular ships to make sail on the specified bearings and
  sound"; 160, "Particular ships to sound immediately and denote depth of water (or no ground) by
  the proper signals by private ships"; 161, "To repeat signals between the Admiral and ships sent
  to sound"; 148, ships "having a pilot or qualified person on board to lead the fleet through any
  intricate navigation" (*Logs* vol. 1, pp. 18–19). These are ships, not boats, but the idea of a
  sounding leader that signals depths back is the same.
- The 1790 *Regulations* tell a captain anchored in a strange road "to cause the Master, or some
  other careful Officer, to sound, at least, as far as two or three Cables Distance round the
  Ship" (chapter on the captain). Nothing there on boats leading a ship under way.
- The National Maritime Museum holds a manuscript, "Boat signals when sounding by oars, used when
  leading a sailing ship", among the papers of Captain Henry George Hamilton (1808–1879),
  undated (HTN/91/B,
  [rmg.co.uk](https://www.rmg.co.uk/collections/archive/rmgc-object-501885)). The catalogue gives
  no contents. It confirms that such a set of signals existed, probably a generation after our
  period (**unverified** as to content).

### How a sounding leader reported depths

The 1796 book gives a method for private ships, under SOUNDINGS (pp. 64–65, primary). A ship
showed the soundings signal; once the admiral had answered it, she hauled it down and rehoisted it
once for each unit of depth:

- "Not finding Ground" was its own signal.
- Above twenty fathoms: "to be hauled down once for every ten Fathoms. Being hoisted half up
  denotes five Fathoms."
- Under twenty fathoms: hauled down "once for every five Fathoms".
- Under ten fathoms, and in shoal water: "hauled down once for every single Fathom."

A fathom is six feet. The same trick, hauling a flag down once per unit after it had been
answered, counted strange sail (once for every five) and enemy ships of the line. It is a
period-correct way for a boat to report a depth without numeral flags.

The 1796 book also has DANGER, "Discovering it. And may be denoted by the Bearing from the Ship
making the Signal", a version "When necessary to give speedy Notice of it ... With two Guns", and
"That particular Ships ... are standing near or towards it" (p. 62).

### Did boats carry flags?

Yes, though I found little on their size. Boats wore colours (an ensign at a staff in the stern),
and flag officers' boats flew small versions of their flags (Perrin, chapter on admirals' flags).
Glascock's midshipman in charge of a boat is told to keep "a watchful eye ... on his own ship. The
midshipman in command of the boat will depute one of the crew to perform this necessary duty. By
this precaution signals of 'recall' will be instantly seen, and ships spared the shame of
proclaiming, in broad bunting, their own insubordinate state" (vol. 1, p. 47). His footnote:
ships at Spithead flying "Dutch ensigns at the main, French at the fore, or Spanish at the
mizzen ... To recall a lazy mid in a paltry jolly-boat." So in harbour, at least, boats were
recalled by flags whose meaning was set by the ship or the port.

Boyd (1860) lists what a boat should be able to read: "Boats should have their particular recall,
the general recall, their distinguishing pendant, a 'pull to starboard' pendant, a 'pull to port'
pendant, the 'answering pendant', and a 'you go very well' pendant, painted on a board fastened on
their inside in some safe place. Boats may be manoeuvred with much effect with these few 'general
signals'" (p. 367). The board is a reference card for the boat's officer, not a display. In a man
overboard, the ship bends on "the boat's pendants and the 'pull to port', 'pull to starboard', and
'you go well' signals ... so as to be ready to hoist and correct each other" (p. 430): the ship
steering her own boat by pendant from afar. He also expects "a boat officer ... to have his
spy-glass, watch, and signal-book at hand", and a box in each boat with "a pistol, flash-pan,
powder, caps, a rocket and blue light" (p. 368). This is 1860, but the pattern of a few boat
signals plus the boat's own pendant is a good model.

The US Navy's boat squadron code of 1861 has the same elements: a general recall flag, a recall
pendant for each boat, and the rule that a signal "with the Preparatory Pendant above it will not
be executed until it is repeated without" it (instructions 7–10, 20–21). Later and foreign, for
comparison only.

### The weft (waft, wheft)

A weft is a flag gathered and tied so that it cannot spread, hoisted as a signal in itself.
Definitions differ in how it was tied:

- Falconer (1780), WAFT: the ensign "furled up together into a long roll", hoisted to the head of
  its staff, "particularly used to summon the boats off from the shore to the ship whereto they
  belong; or as a signal for a pilot to repair aboard."
- 1796 signal book, "Whefts": "The Whefts to be made of any Flag, stopped only at the Head, the Fly
  loose" (p. 66).
- Smyth (1867), WAFT: "any flag or ensign, stopped together at the head and middle portions,
  slightly rolled up lengthwise". At the ensign staff it meant a man overboard; at the peak, a wish
  to speak; "at the mast-head, recalls boats".
- Perrin calls the knotted ensign the oldest signal of distress.

The 1796 book's weft signals (p. 66):

- **"For the particular Ships Boat to return on board. May be shewn according to the Distance, at
  the" main topgallant masthead or the ensign staff.** This is the period's own recall for one
  ship's boat.
- To speak with the admiral, a weft at the fore topgallant masthead, repeated by intermediate
  ships "until seen to be observed by the Admiral".

The 1790 *Regulations* use a weft too: a hospital ship with men ready to return puts "abroad their
Ship's Signal and a Weft, that a Boat may be sent for them." And the 1796 book recalls all the
fleet's boats by sail and gun: "For all Boats, and every Person" belonging to the fleet to repair
on board, the fore topgallant sail loosed and hoisted with the topsail yard down, with one gun.

### Recall, summarised

In the period, a frigate recalling her own boat at sea would most plausibly hoist a weft (any
flag stopped at the head) at the main topgallant masthead, or at the ensign staff if the boat was
close, and fire a gun if the boat did not respond. A boat-specific "recall pendant" or "particular
recall" is documented from Boyd (1860) and the US code (1861), and a "boats recall" appears on an
undated card of Royal Navy signals at Greenwich (SIG/D/22,
[rmg.co.uk](https://www.rmg.co.uk/collections/archive/rmgc-object-1151319), **unverified** date).
The design doc's "the cutter's number with the recall flag" is closer to these later forms.

## 4. Who read signals

- **Signal midshipman.** In a frigate the signal officer was a midshipman ("SIGNAL-OFFICER. In a
  repeating frigate, a signal-midshipman; in a flag-ship, a flag-lieutenant", Smyth). Glascock's
  whole section is his duties: a constant look-out on the senior officer's ship; answering
  quickly but only when every flag is distinctly seen; reporting every sign of a coming movement
  to the officer of the watch "in time", with "the precise period their execution commences";
  checking the signal halyards in each watch, slacked in wet weather; flags "made up in one
  undeviating form, toggles clear, taut in the skin"; and keeping the signal log (vol. 1, pp.
  63–70). Marryat's narrator, as signal midshipman, was rebuked "for inattention to signals"
  when his glass was pointed at the shore instead of the flagship.
- **Flag lieutenant.** In a flagship, the lieutenant who composed and made the admiral's signals
  and kept the signal log book (Glascock, vol. 2, pp. 201–205). At Trafalgar that was Pasco.
- **Yeoman of signals.** A seaman who kept the flags and worked the halyards. Smyth (1867):
  "SIGNAL-MAN. The yeoman of the signals; a first-class petty officer in the navy." Marryat has
  "the yeoman of the signals" on a flagship's poop about 1806. In a frigate of 1800 I would expect a
  quartermaster or a steady seaman told off for the duty (**estimate**). Glascock's own word in
  1836 is "the signalman".
- **The slate and the log.** The signal midshipman was "careful to record on the signal-slate the
  time, the number, and character of every signal which may be made during his watch" (Glascock,
  vol. 1, p. 70); the slate was copied into the signal log. For Popham's code "the signalman should
  invariably note down the letters", because "from similitude in the sound of such letters as P, T,
  V, M, N, mistakes constantly occur" and he is not to be "singing out letters from one end of the
  ship to the other" (same page).
- **The masthead lookout.** "MAST-HEAD MEN. The men stationed aloft to keep a look-out" (Smyth).
  The lookout saw first, and the officer with the glass identified. Hall describes a lookout
  reporting a "whale" and the lieutenant telling "the signal midshipman ... to skull up to the
  mast-head with his glass, to see what he made of the look-out man's whale" (Hall, p. 341).
- **The glass.** Officers carried a "day glass" (a long refracting telescope for daylight) and
  for night a "night glass" (a short telescope with a wide objective, which shows the image upside
  down). An 1828 description of the night glass, quoted by a dealer, gives "about two feet" long
  and magnifying "from six to ten times" (**unverified**, from a search result). I found no
  measured magnification or field for a day glass of 1800. **Estimate:** a single-draw day glass
  of that time magnified roughly 10 to 20 times with a field of view of 1 to 2 degrees. On a
  moving deck, hand-held, the useful gain is lower, perhaps 6 to 10 times, because the image
  shakes.

## 5. Legibility

### Flag sizes

- **Ship flags.** I found no Admiralty specification for signal flag sizes in 1790–1815. The
  nearest figure is Marryat's merchant code of 1817: "The Flags used in this Code of Signals
  should be six feet in the standing part by eight in the fly; and the Pendants four feet by
  eighteen" (1847 edition, front matter, primary). Smyth (1867) gives navy "signal pennants" as
  "9 feet long, tapering from 2 feet at the mast to 1 foot". A later British navy series of
  signal flag sizes runs from 183 × 229 cm down to 30 × 38 cm (Flags of the World, **secondhand**,
  modern). **Estimate:** a frigate's numeral flags of 1800 were about 6 by 8 feet (1.8 by 2.4 m),
  the size an experienced naval officer chose for merchant ships in 1817. Ensigns were far bigger,
  but they are not signal flags.
- **Boat flags.** No source found. **Estimate:** about 2 by 3 feet (0.6 by 0.9 m). Reasoning: a
  frigate's cutter of about 20 to 25 feet carries lug masts of perhaps 15 to 18 feet; a flag much
  over 3 feet in the fly would foul the sail and rigging and be a handful in a boat; flags of about
  this size (30 × 36 inches is a modern small signal flag) are still the small end of a ship's set.

### How far: noticing a flag and reading it

No period source gives a distance at which flags could be read. The sources only describe the
practice that followed from the limits:

- Repeating frigates were posted out of the line because "the extent of the line of battle, and
  the fire and smoke of the action ... will frequently prevent the admiral's signals from being
  seen throughout the fleet" (Falconer, SIGNALS).
- Ships stayed "within signal distance" of a senior officer (Boyd, p. 390), a phrase that implies
  a known working range without stating it.
- *Circe* at Camperdown waited until the fleet "was near enough to distinguish signals" before
  making the numbers of the enemy (above).
- A modern summary, citing no figures, says ships of a fleet could keep masthead-to-masthead
  touch about a dozen miles apart and that a man at the masthead with a glass could read a ship
  hidden from the deck (search result, **unverified**).

**Estimate: a rule from the size of the flag in the eye.** A flag can be noticed when it is a
distinct coloured speck, and read when its pattern and colours can be told apart. Normal sight
resolves about 1 minute of arc (1/60 degree) for black on white. Colours on small targets are
harder: blue and yellow in particular merge when the target is small. I take:

- **notice:** the flag's hoist subtends at least 2 minutes of arc (0.00058 radians);
- **read:** the flag subtends at least 8 minutes of arc (0.0023 radians), so that each half or
  stripe is about 4 minutes.

Then distance = flag size ÷ angle. With the glass, multiply by its useful gain (6 to 10 on a
deck, call it 8). Applied to the two flag sizes:

- **Ship flag (1.8 m hoist):**
  - noticed by eye at about 3,100 m, roughly 1.7 nautical miles;
  - read by eye at about 780 m, roughly 4 cables;
  - read with the glass at about 6 km, roughly 3 nautical miles.
- **Boat flag (0.6 m hoist):**
  - noticed by eye at about 1,000 m, roughly 5½ cables;
  - read by eye at about 260 m, roughly 1.4 cables;
  - read with the glass at about 2 km, roughly 1.1 nautical miles.

A cable is a tenth of a nautical mile, about 185 m. The results fit what little the sources show:
a fleet reading signals across a line two or three miles long with glasses and repeaters, and
needing frigates to repeat beyond that. They also fit the game well. At the exercise's station of
1.5 to 2.5 cables astern, the masthead lookout can see that the boat has a flag up without a
glass, but the boat's flags lie just beyond reading by eye, so the signal midshipman needs his
glass. That is the division of labour the design already has.

The horizon does not limit these ranges. The distance to the horizon in nautical miles is about
1.17 × √(height in feet). A lookout 100 feet up sees the sea horizon at about 11.7 miles, and a
flag 15 feet up in a boat is above the horizon for a further 4.5 miles.

### The angle of the flag to the eye

A flag streams downwind of its halyard, in the direction of the **apparent wind** at its own
vessel (the wind as felt aboard her, combining the true wind with her own motion). Seen from a
point along that line, from dead upwind or dead downwind of the flag, it is edge-on: a flapping
strip whose colours overlap. No period source states this outright; Glascock's concern that the upper flag be free to
"blow out" (section 1) is as close as they come. **Estimate:**

- Let θ be the angle between the line of sight and the line the flag streams along. The flag's
  apparent width is its fly × sin θ.
- Below about θ = 20 degrees (sin θ about 0.34) the flag is unreadable at any distance: it shows
  a third of its width or less, and its flapping shows both faces.
- Between 20 and 40 degrees reading is slower and mistakes more likely.
- A simple model: reading range = full reading range × sin θ, and zero below 20 degrees.

**This matters for the boat ahead.** With the frigate in the cutter's wake:

- When the cutter runs before the wind, her apparent wind is from astern and her flags stream
  straight ahead, directly away from the frigate. They are end-on and cannot be read.
- When she is close-hauled, her apparent wind is perhaps 25 to 35 degrees off her bow, her flags
  stream aft at about that angle from her centreline, and from dead astern θ is about 30 degrees:
  readable, but poorly.
- On a reach (wind on the beam), her flags stream out to leeward at 60 degrees or more from the
  line astern: easy to read.

So a frigate keeping exactly in the boat's wake will sometimes be unable to read her. The real
remedy would be to open out on her quarter. That costs points under the current judging rule
("within half a cable of the boat's wake": half a cable off at two cables astern is only about 14
degrees). See the open questions.

### Calm, colour, sun, haze and smoke

- **Calm.** "Flags at sea have to be distinguished not only when a fair breeze is unfurling them
  plainly to the view; they have also to be distinguished in a dead calm when they hang down along
  the halyards" (Perrin). Signals of the 1790s also used the position of the hoist (half up,
  hauled down a number of times), which reads in a calm.
- **Colour.** Perrin's rules from experience: colours limited to red, blue, yellow, black and
  white, and two-colour flags only in the pairs red and white, yellow and blue, blue and white,
  black and white, because other pairs "merge" at a distance. The flags dropped from Howe's first
  code were the ones that "would look like purple at a distance" (quartered red and blue and the
  like).
- **Haze.** Glascock warns that "with an easterly haze, objects become deceptive to the eye, and
  frequently assume a variety of forms" (vol. 1, p. 73). **Estimate:** in haze or rain with
  meteorological visibility V (the distance at which a large dark object can just be seen), the
  contrast of a distant object falls off as exp(−3.9 × distance ÷ V). If noticing needs 5 per cent
  of the flag's own contrast and reading needs 20 per cent, noticing is possible out to about
  0.77 V and reading out to about 0.41 V. Use the smaller of this and the clear-weather range.
- **Sun behind the flag.** No source found. **Estimate:** bunting is thin, so a flag against the
  sun shows dark, with its pattern seen through from behind. Halve the reading range when the sun
  is within about 15 degrees of the line of sight beyond the flag.
- **Gunsmoke.** The reason repeating ships existed (Falconer). Treat smoke as local patches of
  very low visibility.
- **Dusk and night.** Flags were replaced by lanterns, false fires, rockets and guns, which are a
  separate system (Glascock, vol. 1, pp. 71–72; 1799 night signal book). Out of scope here.

## 6. Times

Few sources time the individual steps. What there is:

- **Making a signal.** Glascock condemns "the idle and tardy practice of hoisting signals
  'hand-over-hand'" and describes the quick way: the halyard led to each side, a separate "tack"
  (the short line the flags are toggled to) kept coiled in a small tub, so "any number of flags,
  by means of a small snatch-block, may with celerity be run up to the mast-head" (vol. 1, pp.
  65–66). "England expects", twelve hoists, is said to have taken about four minutes
  (**secondhand**), which is about 20 seconds a hoist with the flags prepared in advance.
- **Reading.** Glascock wants the signal answered "with celerity" but only once every flag is
  distinctly seen. A practised repeater read flags while they were still going up (Marryat).
- **Fleet answers and enforcement:** minutes, as logged above; a gun after 2 to 5 minutes when a
  signal was ignored.

**Estimates** for the boat-ahead exercise (clear weather, short range, a small book the
midshipman knows by heart):

- frigate: bend on two or three flags and hoist to the masthead, 20 to 40 seconds for a smart
  crew with the flags in their locker in order, 60 to 90 seconds for a slack one;
- cutter: bend on and hoist at her lug masthead, 30 to 60 seconds; her crew is small and busy
  sailing the boat;
- masthead lookout notices a new hoist: 5 to 20 seconds, a matter of where he is looking, not of
  eyesight, at these ranges;
- signal midshipman reads it: 10 to 30 seconds once his glass is on the boat, longer near the
  limit of range or angle; looking a number up in the book adds 10 to 20 seconds if he does not
  know it;
- answering pendant close up: 10 to 20 seconds after he has read it;
- **total from the boat's flags breaking out to the frigate's answer:** about 30 seconds to a
  minute and a half;
- **in succession at two cables:** the frigate reaches the boat's turning point about 2.4
  minutes after the boat turned, at 5 knots (370 m at 2.6 m/s), so there is time to read, answer
  and report before she must act.

## 7. A small signal book for the game

**This book is the game's invention, modelled on the period's form.** It follows the 1796 and
1799 books in its shape: numbered signals made with numeral flags; a substitute for a repeated
figure; a preparative flag as the warning, hauled down as the executive; an answer kept flying
until the signal comes down; a boat's own pendant to address her; and a weft to recall her. Its
entries and numbers are its own.

### The flags

- **Numerals 1 to 9 and 0:** the ten 1799 designs listed in section 1 (1 red; 2 white, blue cross;
  3 blue, white vertical stripe; 4 yellow, black borders; 5 quartered red and white; 6 diagonally
  white and blue; 7 blue, yellow saltire; 8 vertically yellow and blue; 9 blue, white, red in
  horizontal stripes; 0 blue with a white centre). One historical set, all in Perrin's safe colour
  pairs. The frigate carries one of each; so does the boat, in the small size.
- **Substitute:** plain white. Placed under a flag, it repeats it (22 is 2 over the substitute).
- **Preparative:** blue and white horizontal stripes (Howe 1790; the 1799 version had five
  stripes). Above a signal it means "stand by"; hauled down with the signal left flying it means
  "now".
- **Answering pendant:** a pendant divided vertically red and white (the design of the later
  answering pendant; the period's own design is not established). Hoisted by whoever receives a
  signal, close up when it is read, kept up until the signal comes down.
- **Interrogative pendant:** quartered red and white (Howe 1790's question pendant). Hoisted alone
  by the receiver it means "your signal is not distinct; make it again", the period's
  "not understood" (1796 Instruction IV).
- **Annul:** white with a red border (Howe 1790). "Disregard the signal just made."
- **The cutter's pendant:** a small pendant assigned to the cutter (red, say). Hoisted with a
  signal by the frigate, it addresses the signal to the cutter; the cutter flies it to say who is
  speaking. This plays the part of a ship's distinguishing pendant or a boat's "particular
  recall" in Boyd.
- **The weft:** any flag (the ensign, by custom) stopped at the head with the fly loose (1796).

### Where they fly

- **Cutter:** at the masthead of her main (after) lug mast, one hoist at a time, at most three
  flags. Her answering pendant goes on the same halyard when she is not signalling, or on a short
  staff in the stern.
- **Frigate:** signals to the cutter at the main topgallant masthead, where the boat's crew will
  look; the answering pendant at the mizzen topgallant masthead or the peak, so it is never read
  as part of a signal; the weft at the main topgallant masthead, or the ensign staff if the boat
  is close (1796).

### The entries

Signals made by the cutter, warning first, then executive (preparative hauled down). The frigate
answers each hoist. "In succession" means the frigate turns where the cutter turned, not when the
preparative comes down: the executive marks the moment and place of the boat's turn.

- **21** (2 over 1). Alter course in succession one point to starboard.
- **22** (2 over substitute). Alter course in succession two points to starboard.
- **24** (2 over 4). Alter course in succession four points to starboard.
- **31** (3 over 1). Alter course in succession one point to port.
- **32** (3 over substitute). Alter course in succession two points to port.
- **34** (3 over 4). Alter course in succession four points to port.
- **40** (4 over 0). Stand on. The way is clear; follow in my wake.
- **45** (4 over 5). Danger ahead of me. Keep off, and heave to. Made without the preparative and
  carried out at once; a musket fired with it (by analogy with the 1796 "speedy notice ... with two
  guns").
- **50** (5 over 0). Shorten sail. You are closing me.
- **51** (5 over 1). Make more sail. You are dropping astern.
- **60** (6 over 0). I am heaving to. Heave to.
- **70** (7 over 0). My course is completed. Prepare to hoist me in.

Signals made by the frigate, with the cutter's pendant above:

- **Recall:** the weft at the main topgallant masthead (or ensign staff), with the cutter's
  pendant; a gun if not answered within a set time. "Return on board."
- **90** (9 over 0). Come alongside under my lee, to be hoisted in.
- **Interrogative pendant**, alone: "Your signal is not distinct. Make it again." The player's
  order "repeat" maps to this.
- **Annul**, with the cutter's pendant: "Disregard my last signal."

Either side:

- **Answering pendant.** Close up when a signal has been read; kept up until the signal is hauled
  down; then lowered.

A possible later addition, period-correct and needing no new flags: **soundings**. The cutter
shows a soundings signal and, once it is answered, hauls it down once for every fathom of depth
in shoal water (1796, SOUNDINGS).

## 8. Recommended figures for the game

Each is marked **sourced** (from a source of the period or close to it), **secondhand** (a later
writer's report) or **estimate** (reasoned, see the section above).

- **Ship signal flag size:** 6 × 8 feet (1.8 × 2.4 m). Sourced for Marryat's merchant code of 1817;
  estimate for a frigate's navy flags.
- **Ship pendant:** 9 feet long, 2 feet at the hoist tapering to 1 foot (Smyth 1867), sourced but
  late; Marryat's merchant pendants were 4 × 18 feet. Pick one; see the open questions.
- **Boat flag size:** 2 × 3 feet (0.6 × 0.9 m). Estimate.
- **Notice threshold:** flag hoist subtends 2 minutes of arc. Estimate.
- **Read threshold:** flag hoist subtends 8 minutes of arc. Estimate.
- **Useful gain of the day glass on deck:** 8 (nominal magnification 10 to 20). Estimate.
- **Ship flag ranges, clear weather, broadside on:** noticed by eye about 1.7 nautical miles; read
  by eye about 4 cables; read with the glass about 3 nautical miles. Estimate.
- **Boat flag ranges, clear weather, broadside on:** noticed by eye about 5 cables; read by eye
  about 1.4 cables; read with the glass about 1.1 nautical miles. Estimate.
- **Edge-on angle:** unreadable when the line of sight is within 20 degrees of the line the flag
  streams along; reading range × sin θ above that; slower and error-prone between 20 and 40
  degrees. Estimate.
- **Calm:** below about 3 knots of apparent wind at the flag, the flag hangs and only the top flag's
  colour can be made out. Estimate, from Perrin's remark.
- **Haze, rain and fog:** notice out to 0.77 × visibility, read out to 0.41 × visibility.
  Estimate.
- **Sun behind the flag (within 15 degrees):** reading range halved. Estimate.
- **Frigate bends on and hoists a signal:** 20 to 40 seconds (smart) to 60 to 90 seconds (slack).
  Estimate, consistent with about 20 seconds a hoist for "England expects" (secondhand).
- **Cutter bends on and hoists:** 30 to 60 seconds. Estimate.
- **Lookout notices a new hoist:** 5 to 20 seconds. Estimate.
- **Midshipman reads a hoist:** 10 to 30 seconds with his glass on it, plus 10 to 20 seconds if he
  must look it up. Estimate.
- **Answering pendant close up after reading:** 10 to 20 seconds. Estimate.
- **Preparative flying before the executive:** until the signal is answered. In a fleet, 9 to 19
  minutes (sourced, 1794 logs); for the boat, as soon as the frigate answers, or after about one
  minute if she does not. Estimate for the boat.
- **Repeat with a gun when not answered:** 2 to 5 minutes in a fleet (sourced, 1794 logs);
  **estimate** 60 to 90 seconds for a boat two cables away.

## Open questions and contradictions for the designer

- **"At the dip" is later than our period.** It is documented for the commercial code of 1901 and
  for twentieth-century navies. The period's pattern was an answer hoisted when the signal was made
  out, and a separate "not distinct" signal, or a repeat of the signal back, when it was not. The
  dip would be a small, harmless anachronism. The period alternative fits the existing design
  (the midshipman's reading is late or uncertain; he hoists the interrogative pendant instead of
  the answer).
- **Wake-keeping against legibility.** A frigate dead in the cutter's wake cannot read her flags
  when the cutter runs before the wind, and reads them poorly when she is close-hauled. Choices:
  widen the station rule to allow standing on the boat's quarter; let the boat's officer hold a
  flag out on a boat-hook or wave it (not found in the sources; an estimate of what a sensible
  midshipman would do); lay the course on reaches; or keep the difficulty as part of the
  exercise.
- **Which recall.** The period form for one ship's boat is a weft at the main topgallant masthead
  or the ensign staff (1796). The design doc's "the cutter's number with the recall flag" matches
  Boyd (1860) and the US code (1861). Section 7 combines them: the weft with the cutter's pendant.
- **Which numeral flags.** The 1799 designs (this note's choice) were transposed in value in 1804,
  and the sources disagree on flag 1 (plain red, or yellow, red, yellow). Since the game's book is
  its own, any consistent set will do, but the god view and the player guide should show one set.
- **Pendant size.** Smyth's 9-foot navy signal pennant and Marryat's 18-foot merchant pendant
  differ by a factor of two in length.
- **Should the boat wait for the answer before executing?** The period's practice was to keep
  the preparative up until the signal was answered. A boat officer who executes unanswered risks
  the frigate missing the turn. The recommended figure above lets him wait about a minute.
- **The answering pendant's period design** is not established. The red-and-white vertical
  pendant is the later one.
- **The 1808 Regulations and Instructions** were not found online. I found no Admiralty
  instruction for boats sent ahead to sound. The Hamilton manuscript at Greenwich (HTN/91/B) has
  such signals, but only its title is known.
- **All legibility ranges and all step times are estimates.** No period source gives a distance
  at which flags could be read, or a timed signal drill below the fleet level. The ranges come
  from the size of the flag in the eye; if they feel wrong in play, the two thresholds (2 and 8
  minutes of arc) and the glass's gain (8) are the three numbers to tune.
- **"England expects" taking four minutes** is a modern belief, hedged even in its sources. Use it
  as an order of magnitude, not a fact.
