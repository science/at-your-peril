# Sighting: the Horizon, the Glass, Fog and Making Out a Strange Sail, 1793–1815

Researched 2026-12-09 for the captain's view (`docs/design/the-captains-view.md`), models 1, 2 and
4. Model 1 is one rule of sight, `clarity(observer, target)`, from 0 (not seen) to 1 (plain). It is
the least of three things: how much of the target stands above the horizon from the observer's
height of eye, how far one can see through the weather along the line between them, and the
target's size. Model 2 is fog: banks with edges that drift with the wind, inside which the visible
distance is short. Model 4 is sighting in stages: a vessel is known first as **a sail**, then by
**her rig** (ship, brig, lugger; under sail or lying to), then by **her colours**, then by **her
force** (her ports, her class). Each stage needs a range by eye and with a glass, cut short by the
weather.

The questions: how far off the horizon lies from a given height of eye, and how high the eyes and
mastheads of each kind of vessel stood; how far off a sail, a rig, colours and gun ports were made
out in practice, by eye and with a telescope; what telescopes officers used and how much they
gained on a moving deck; what visibility and fog were like in the Channel and Biscay, and how fog
banks behave; and how long the lookout took to see and report. The note ends with a list of
recommended figures for the game.

**Unverified** marks a claim seen only in a search result or a catalogue summary. **Secondhand**
marks a claim taken from a later writer who reports an original I have not read. **Estimate**
marks a figure I reasoned out because no source gave it; each says how. Period quotations come
from OCR of scans, with the long s modernised and spelling lightly regularised. The flag figures
here follow `docs/references/signals.md`, section 5, so that one rule serves both notes.

## Main sources

- **Ships' logs and officers' accounts, primary:** T. Sturges Jackson (ed.), *Logs of the Great
  Sea Fights, 1794–1805*, Navy Records Society, vol. 1 (1899) and vol. 2 (1900). Local copies:
  `docs/references/sources/logs-of-the-great-sea-fights-vol1.txt` and `-vol2.txt`. Used here: the
  fog of 29 to 31 May 1794 in the logs of *Barfleur*, *Bellerophon*, *Defence*, *Thunderer* and the
  *Royal George*, and a letter from an officer in the *Royal George* (vol. 1, pp. 52–134); the
  *Swiftsure* off Alexandria, 1798 (vol. 2, pp. 69–70); *Excellent* at St Vincent, 1797 (vol. 1,
  p. 227); Captain Peter Halkett of the *Circe* at Camperdown, 1797 (vol. 1, pp. 312–313); Captain
  Samuel Hood of the *Zealous* at the Nile, 1798 (vol. 2, pp. 20–21); *Britannia* and *Naiad* at
  Trafalgar, 1805 (vol. 2, pp. 211, 302–303).
- **USS *Constitution*'s log, 1812,** transcribed from the National Archives copy by The Captain's
  Clerk ([thecaptainsclerk.com](https://thecaptainsclerk.com/shiplogs/log04.html)): the entries of
  17 July and 19 August 1812. An American frigate, but the one log I found that times each stage of
  making out a stranger.
- **Officers' manuals and dictionaries (local copies in `docs/references/sources/`):** W. N.
  Glascock, *The Naval Service, or Officer's Manual* (1836), vol. 1: "Look-out Men", p. 75, and
  "Mast-head, and Look-out Men", pp. 101–102. W. H. Smyth, *The Sailor's Word-Book* (1867): entries
  HALF-TOPSAILS (UNDER), HULL-DOWN, SAIL HO!, RIGHT AWAY!, LOOK-OUT, MAST-HEAD MEN, RAISE, LOOM, DIP,
  HAZE, FOG-BANK, GLASS, KENNING-GLASS. William Falconer, *An Universal Dictionary of the Marine*
  (1780): LOOK-OUT. William Hutchinson, *A Treatise on Practical Seamanship* (1777), on chasing at
  nightfall, pp. 180–181.
- **Memoirs (local copies):** Basil Hall, *Fragments of Voyages and Travels*, first series (1831),
  the chase of a French brig off Cape Clear, about pp. 159–163: hull-down guesswork, telescopes
  hoisted to the crosstrees, the night glass. Abraham Crawford, *Reminiscences of a Naval Officer*
  (1851), vol. 2. Frederick Marryat, *Frank Mildmay* (1829), a novel drawn from his own service.
- **Telescopes:** William Kitchiner, *The Economy of the Eyes, Part II: Of Telescopes* (London,
  1825), chapter III, "Telescopes to be used at Sea" and "The Night-Glass", pp. 35–39
  ([archive.org](https://archive.org/details/b22014068)). Royal Museums Greenwich catalogue entry
  for a Dollond night telescope of 1833
  ([rmg.co.uk](https://www.rmg.co.uk/collections/objects/rmgc-object-43701)).
- **Masts:** "Dimensions of Masts, Yards, and Spars for 36 Gun Frigates", enclosed with Henry Knox
  to Tench Coxe, 18 July 1794, Papers of the War Department
  ([wardepartmentpapers.org](https://wardepartmentpapers.org/document/78170/)); an American
  schedule, read through the site's machine transcription. Wikipedia,
  [HMS Trincomalee](https://en.wikipedia.org/wiki/HMS_Trincomalee), a surviving British 38-gun
  frigate of the *Leda* class (launched 1817).
- **Flags:** Flags of the World, "United Kingdom: Flags from the War of 1812" (David Prothero,
  2009, citing C. H. J. Snider), on the *Macedonian*'s ensign
  ([crwflags.com](https://www.crwflags.com/fotw/flags/gb%5Ew1812.html)).
- **Horizon and visibility:** Wikipedia, [Horizon](https://en.wikipedia.org/wiki/Horizon) (the
  formulas, with and without refraction). Armagh Observatory, "Table 4: Code for observing and
  reporting visibility", the old international visibility code
  ([climate.armagh.ac.uk](https://climate.armagh.ac.uk/scans/abbrev/Table4.html)). Met Office,
  marine forecast glossary ([weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/guides/coast-and-sea/glossary),
  read through a search summary, so **unverified**) and "What's the difference between mist, fog
  and haze?" (2025, [metoffice.gov.uk](https://www.metoffice.gov.uk/blog/2025/whats-the-difference-between-mist-fog-and-haze)).
  WMO International Cloud Atlas, image 5032, sea fog over Lyme Bay, 6 May 2013
  ([cloudatlas.wmo.int](https://cloudatlas.wmo.int/imgviewer-5032.txt)). Wikipedia,
  [Fog](https://en.wikipedia.org/wiki/Fog).
- **Size of small things:** "Judging distance at sea by eye", quoting *The Yachtsman's Weekend
  Book* (undated, probably mid-twentieth century) ([intheboatshed.net](https://intheboatshed.net/tag/how-to/)).
- **Deception:** Wikipedia, [Battle of Pulo Aura](https://en.wikipedia.org/wiki/Battle_of_Pulo_Aura)
  and [Battle of the Nile](https://en.wikipedia.org/wiki/Battle_of_the_Nile).
- **Other notes in this repository:** `signals.md` (flag legibility, the glass's gain);
  `first-command-setting.md` (Channel fog, false colours, the *Boston* and *Wolverine* cases);
  `gunnery.md` (port heights above the water); `first-command-ships.md` (the brig-sloop's rig).
- **Not consulted:** Brian Lavery, *Nelson's Navy*, and James Lees, *The Masting and Rigging of
  English Ships of War*, which would settle the mast heights; both are in copyright and not online.
  I found no Met Office climatology of Channel visibility.

## A few terms first

- **Height of eye:** how high the observer's eye stands above the sea. Everything about the horizon
  follows from it.
- **Truck:** the cap at the very top of a mast, so the highest point of a ship. It is the first
  thing of her to rise above the horizon.
- **Crosstrees:** the horizontal timbers at the head of a topmast, which spread the rigging of the
  mast above. The masthead lookout usually sat or stood there. The **top** is the larger platform
  lower down, at the head of the lower mast.
- **Hull down:** "Is said of a ship when at such a distance that, from the convexity of the globe,
  only her masts and sails are to be seen" (Smyth). **Hull up** is the opposite: her hull shows.
- **Refraction:** the bending of light in the lower air, which lets one see a little past the
  geometric horizon. Under standard conditions it lengthens the horizon by about 8 per cent.
- **Meteorological visibility (V):** the greatest distance at which a large dark object can just be
  made out against the sky. It is what a weather report means by "visibility 5 miles".
- **Glass:** "The usual appellation for a telescope" (Smyth). A **day glass** is a long telescope
  with an upright image. A **night glass** is short and wide, gathers more light, magnifies less and
  shows the image upside down.
- **Minute of arc:** a sixtieth of a degree. Good eyesight just resolves about one minute for black
  on white. An object's angular size is its size divided by its distance.

## 1. The horizon and heights of eye

### The formulas

- **Geometric horizon:** d = √(2Rh), where R is the Earth's radius. With h in metres this is
  d ≈ 3.57 √h kilometres, or **1.93 √h nautical miles** (Wikipedia, *Horizon*).
- **With standard refraction:** d ≈ 3.86 √h kilometres, or **2.08 √h nautical miles**. Wikipedia
  derives it by using an effective Earth radius of 7/6 of the real one. Bowditch's familiar form is
  1.17 √(height in feet), which is 2.12 √h with h in metres (**secondhand**, through a search
  summary); older editions used 1.144, which is 2.07. The differences are 2 per cent, smaller than
  the day-to-day variation of refraction itself.
- **When two things see each other:** the target is just visible when the two horizons meet, at
  D = 2.08 (√h + √H), with h the observer's height of eye and H the height of the target's top.
- **How much of a target is hidden.** At range D (nautical miles) an observer at height h sees
  nothing below a height
  - h_hidden = ((D − 2.08 √h) / 2.08)² metres, when D is beyond his own horizon,
  - and nothing is hidden when D is within it.

  This is the inverse of the formula above. A frigate's hull dips first, then her courses, then
  her topsails, as the range opens.
- **Refraction varies.** Smyth notes that an object "is said to be dipping when by refraction it is
  visible just above the horizon", and that in light fogs distant ships "loom" large (LOOM, DIP).
  Over a sea colder than the air, the season of sea fog, light bends more and the horizon is longer;
  over a warmer sea it is shorter. **Estimate:** ±10 per cent on the horizon distance covers most
  days. The game can ignore this.

### Heights of eye and of mastheads

- **A frigate's quarterdeck.** Steel (1822) gives the port sills of a 36- or 38-gun frigate 7 ft 8
  in (2.3 m) above the water (`gunnery.md`, section 1.2). The sill stood about 2 ft above the main
  deck, so that deck lay about 1.7 m above the water. The quarterdeck was some 6½ ft higher, about
  3.7 m. A man standing there has his eye at about **5.5 m** (**estimate** from those figures). The
  game's code puts it at 5.9 m (`src/ship/heights.ts`), close enough.
- **A frigate's masts.** The American schedule of 1794 for a 36-gun frigate gives the main mast 93
  ft 4 in long with a 12¾ ft head, the main topmast 56 ft with a 7¼ ft head, and the main topgallant
  mast, royal pole included, 44 ft 8 in. Stacking them, with the heel of the lower mast about 18 ft
  below the waterline (**estimate** from a draught of about 20 ft), gives:
  - the main top about 19 m above the water;
  - the main topmast crosstrees about **34 m**;
  - the main truck about **47 m**.

  The *Trincomalee*, a *Leda*-class 38 of 1817, has her mainmast at 46.6 m (153 ft) by one account
  and "over 160 ft (49 m) above the waterline" by her restoration trust (both through a search
  summary, **unverified**). So a frigate's main truck at about 47 m is well supported. A 32-gun
  frigate's would be a tenth lower. The game's Apollo has 48 m.
- **The masthead lookout's eye.** "There is always a look-out kept from the forecastle,
  foretopsail-yard, or above" (Smyth, LOOK-OUT). Glascock calls them "mast-head-men" (pp. 101–102),
  and Hall's officers hoisted their telescopes "to the cross-trees". **Estimate:** a frigate's
  masthead lookout sits at the topmast crosstrees with his eye at about **33 m**. A man sent to the
  topgallant masthead or the royal yard would be at about 40 m, which adds only 1.3 miles to his
  horizon.
- **A brig-sloop.** She is flush-decked, with no raised quarterdeck. Steel's rule puts a sloop's
  port sills 4 to 5 ft above the water, so her deck stands about 1 m up (`first-command-ships.md`),
  and her officer's eye at about **2.7 m**. From the rig estimated in that note (main topgallant
  sail's centre about 27 m, royal about 32 m), her main topmast crosstrees stand at about 23 m, her
  lookout's eye at about **24 m**, and her truck at about **35 m** (**estimates**).
- **A lugger and a chasse-marée.** Deck about 0.8 m above the water, eye about **2.4 m**. The game's
  lugger has her highest sail's head at about 18 m and the chasse-marée at about 13.5 m (from the
  class files). A man sent up the main mast of a lugger would sit at about **12 m**, of a
  chasse-marée at about 9 m (**estimates**). Small craft often sent no one aloft.
- **A ship's boat.** Eye about **1.2 m** sitting, 1.6 m standing; her lug masts reach about 4 to 6 m.
- **Hull heights for "hull up".** A frigate's rail and hammock nettings stand about 6.5 m above the
  water, her port sills 2.3 m, her port lids' tops about 3.1 m. A brig-sloop's rail is about 3 m,
  her sills about 1.4 m. A lugger's rail about 2 m. (**Estimates** from the port heights.)

### What shows at what range

Computed with the formula above, standard refraction. Frigate observer's eye 5.5 m on deck and 33
m at the masthead; the target heights are those just listed.

- **The observers' own horizons:** deck 4.9 nautical miles, masthead 11.9; a brig-sloop's deck 3.4
  and masthead 10.2; a lugger's deck 3.2; a boat 2.3 to 2.6.
- **A frigate seen from a frigate's masthead:**
  - her truck rises above the horizon at 26 miles;
  - her topsail yards at about 23 miles;
  - her rail at 17 miles ("hull up" begins);
  - her whole hull, down to the water, inside 12 miles.
- **A frigate seen from a frigate's deck:** truck at 19 miles, topsail yards at 16½, rail at 10,
  whole hull inside 5.
- **A brig-sloop seen from a frigate's masthead:** truck at 24 miles, rail at 15½.
- **A lugger seen from a frigate's masthead:** truck at 21 miles, rail at 15.
- **A boat seen from a frigate's masthead:** mast head at 16 miles. In practice she is lost far
  sooner, for her size (section 2).
- **How much of a frigate is hidden from her consort's deck:** nothing at 4 miles, 2.3 m at 8, 6 m
  (the whole hull) at 10, 12 m at 12, 29 m (up to her topsails) at 16, 53 m (all of her) at 20.
  From the masthead: nothing out to 12 miles, 1 m at 14, 4 m at 16, 15 m at 20, 34 m at 24.

**A cross-check from the period.** Smyth defines "UNDER HALF-TOPSAILS. Said of a chase about 12
miles distant, the rest being below the horizon." From a frigate's deck at 12 miles the formula
hides only 12 m of her, which is her hull and half her courses, not half her topsails. With no
refraction and a lower eye (3 m, a sloop's deck) the hidden height is about 20 m, which reaches the
foot of her topsails. So Smyth's figure fits a low observer on a day of weak refraction, or is a
rule of thumb rounded down. Either way the formula's order of magnitude is right.

**The horizon is rarely what stops the eye.** In clear weather a frigate's masthead could in
principle see another frigate's topgallant sails at 23 to 26 miles. Period first sightings are
nearer 9 to 15 miles (section 2). The difference is the air: a speck of sail at 20 miles stands out
from the sky only on an exceptionally clear day.

## 2. How far off a strange sail was made out

### The first sighting

"SAIL HO! The exclamation used when a strange ship is first discerned at sea—either from the deck
or from the mast-head" (Smyth). The answer to the officer's "Where away?" was a bearing: "RIGHT
AWAY! It is a habit of seamen answering when a sail is discovered from the mast-head; 'Right away
on the beam, sir,' or 'on the bow,' &c." (Smyth).

Distances recorded at first sight, or soon after:

- **The fleets of June 1794.** "At 8, the enemy's fleet bore NW. Distance 3 or 4 leagues"
  (*Thunderer*, 29 May; a league is 3 nautical miles, so 9 to 12 miles). "The centre of the enemy's
  fleet bearing NW by W distant 3 leagues" (*Defence*, 30 May).
- **Trafalgar, 21 October 1805:** "At daylight the enemy's fleet ESE 4 leagues, consisting of 33
  line-of-battle ships and several frigates" (*Britannia*). Twelve miles, at first light, in light
  airs and cloudy weather.
- **The Nile, 1 August 1798.** "At about half-past 1 o'clock the man at the mast-head said he saw a
  sail and instantly a fleet at anchor. I sent a glass up and they told me there were sixteen or
  eighteen large ships, they thought sixteen of the line" (Hood of the *Zealous*, vol. 2, p. 20).
  No distance is given. Wikipedia says the French lookouts in the *Heureux* saw the British fleet
  "approximately nine nautical miles off", while two British 74s about 3 miles further west were
  out of sight (**secondhand**). Land, or the haze of an Egyptian afternoon, may explain the second
  point.
- **Trafalgar, the day before:** "At 10, saw a strange sail on the lee beam about 4 miles, and she
  being a ship of the line, supposed her to be an enemy" (*Naiad*, 20 October). A first sighting at
  only 4 miles after a gale, in fresh breezes and cloudy weather.
- **From the deck against the masthead.** At Camperdown Captain Halkett of the *Circe*, keeping
  touch with the Dutch fleet, could signal its force to Duncan, yet "at that time we could not see
  the enemy from the deck" (vol. 1, p. 313). The masthead saw what the deck did not, exactly as the
  formula predicts.

A fleet is a far bigger mark than one ship. **Estimate:** a single frigate in clear weather was
first reported from the masthead at about 10 to 15 miles, and from the deck at about 6 to 10.
Popular modern figures of "12 to 20 miles" from the masthead are possible only on a very clear day,
and I found no period source for them.

### The stages in one case: the *Constitution* and the *Guerriere*, 1812

The *Constitution*'s log of 19 August 1812 records each stage:

- "at 2 PM, discovered a sail to the Southwards, made all sail in chace";
- "at 3 PM perceived the chace to be a Ship with her Starboard Tacks on board, close hauled by the
  Wind" (the rig, the tack and the point of sailing, an hour after the first sighting);
- "at ½ past 3 PM closing fast with the Chace, who appeared to be a Frigate" (the class, half an
  hour later);
- "at ¼ before 5 PM the Frigate lay her Main Topsail to the Mast" (she hove to);
- "She at that time discovering herself to be an Enemy by hoisting three English Ensigns" (her
  colours, about 5 PM, when she chose to show them);
- "at 5 minutes after 5 PM, she discharged her Starboard broadside at us".

The log gives no distances. **Estimate:** with the *Constitution* closing at about 5 knots, the
stages fall at roughly 14 miles (a sail), 9 (her rig), 6 to 7 (a frigate) and 1 to 2 (colours,
hoisted then). The last figure says when the *Guerriere* hoisted her colours, not how far off they
could have been read.

### Her rig

- **Ship against fishermen.** At Camperdown "several vessels were seen ahead, but reported to me to
  be fishermen, but on the pilot and officers going aloft, [they] called down from aloft that they
  saw mizen topsails" (Halkett). A mizen topsail meant a three-masted ship, so a fleet. The officers
  went aloft, presumably with glasses, to see what the lookout could not.
- **Guesswork when hull down.** Hall, off Cape Clear: "two strange sails in sight; one of them a
  ship, which we 'calculated' was an American, from the whiteness of his sails—the other a very
  suspicious, roguish-looking brig; but as both of them were hull down, much of this was
  guess-work." So hull down, the rig (ship or brig) was known, and the nation was a guess from the
  canvas.
- **The rig as a disguise.** William James thought that had the brig *Mutine* "been rigged with
  three masts instead of two, and approached somewhat nearer", a French 74 "in all probability,
  would have fled" (`first-command-setting.md`, A.5). Rig was read before anything else.
- **Estimate from the eye.** Telling a ship from a brig means seeing the masts as separate groups of
  sail. Take a confident judgement to need the gap between masts to fill **4 minutes of arc**,
  twice the noticing threshold used for flags. A frigate's fore and main masts are about 17 m
  apart, a brig's about 13 m, a lugger's about 7 m. By eye that gives about 8 miles for a frigate,
  6 for a brig-sloop and 3¼ for a lugger. With a glass of useful gain 8 the eye is no longer the
  limit: the horizon and the air are. This fits the hour between first sight and "a Ship" in 1812.
- **End on, the masts overlap.** Seen from ahead or astern a ship's masts stand in one line.
  **Estimate:** the rig cannot be read when the line of sight is within about 20 degrees of her
  fore-and-aft line, the same angle the signals note uses for a flag streaming end-on.
- **Under sail or lying to.** A ship lying to has one topsail aback and makes no headway; the
  difference shows in the set of her yards and, over a few minutes, in her bearing. **Estimate:**
  read at the same range as the rig, with a glass, after a minute or two of watching.

### Her colours

- **Size.** The *Macedonian*'s ensign of 1812 was 16 ft 4 in by 9 ft 6 in (5.0 m by 2.9 m), made
  from thirteen strips of 9-inch bunting (Snider, through Prothero, **secondhand**). A surviving
  white ensign of 1787 was 20 by 40 ft, a size for a great ship in battle (same page). **Estimate:**
  a brig-sloop's ensign about 2 m in the hoist, a lugger's or a chasse-marée's about 1.4 m, a boat's
  about 0.6 m.
- **The rule, from the signals note.** A flag is read when its hoist fills 8 minutes of arc, and the
  glass gains 8 on a deck (`signals.md`, section 5; `src/orders/signals.ts`, `GLASS = 8`). Then:
  - a frigate's ensign (2.9 m): read by eye at about 0.7 mile, with a glass at about 5.4 miles;
  - a brig-sloop's (2 m): by eye 0.45 mile, with a glass 3.7 miles;
  - a lugger's (1.4 m): by eye 0.3 mile, with a glass 2.6 miles.
- **Period checks.** Off Alexandria on 1 August 1798, the *Swiftsure*, "distance offshore about 2
  leagues", "saw a great number of French ships lying in the old port of Alexandria and French
  colours hoisted on the castles" (Captain Hallowell's journal, vol. 2, pp. 69–70). Six miles, with
  a glass and flags far bigger than a ship's. The *Boston*'s disguise failed at about 3 miles in 1793, to a private
  signal answered wrongly (`first-command-setting.md`, A.5). At Camperdown, in dark squally weather,
  "we could distinguish colours very well" (Halkett) at the range of a fleet bearing down.
- **Colours are flown, not worn.** Ships at sea hoisted their colours when a stranger came near or
  when asked, and the *Guerriere* showed hers only on heaving to. The stage is "her colours are
  read", which needs her colours to be up (`first-command-setting.md` covers false colours).

### Her force

- **Counting ports.** A frigate's main-deck ports were about 0.8 m square, about 2.3 m apart centre
  to centre, so with about 1.5 m of side between them (**estimate** from `gunnery.md`). Many ships
  were painted with a light strake along the ports, which made them stand out. Take counting to need
  the gap to fill **3 minutes of arc**. Then ports are counted by eye at about **0.9 mile**, and
  with a glass at about **7 miles**. Two further limits apply:
  - the ports must be above the observer's horizon, which from a frigate's deck means inside about
    8 miles, and from her masthead inside about 15;
  - she must lie more or less broadside on. **Estimate:** the count needs the line of sight within
    60 degrees of her beam; nearer end-on the ports crowd together.
- **Class, and being deceived.** A port count gives the force, but the class needs judgement, and
  judgement was often wrong. East Indiamen were "augmented by paintwork and dummy cannon" to look
  like ships of the line, and at Pulo Aura in 1804 Commodore Dance's Indiamen hoisted blue ensigns
  to suggest a naval squadron; Linois observed them for a day before attacking cautiously
  (Wikipedia, **secondhand**; Rodger doubts that Linois was fooled). The *Naiad* judged a stranger
  "a ship of the line" at 4 miles. The *Constitution* judged the *Guerriere* "a Frigate" at an
  estimated 6 to 7 miles.
- **Estimate:** her force, by port count, at the port range above; her class, if she is one the
  officers would know, at the same range, with a chance of error for large merchantmen and prizes of
  foreign build.
- **Qualified by `identifying-a-ship.md` (2026-12-20), and built so (T133,
  `docs/design/the-glass-far-off.md`):** a judgement of her character and likely class comes before
  the port count, as a supposition that may be wrong, from her rig, canvas and handling; end-on hides
  her class as well as her rig; a pendant within about 4 miles is strong evidence; and an officer
  sent aloft gives the masthead a glass.
- **The figures the game reads (T133, question 9).** The stages read the ship shapes
  (`src/ship/heights.ts`, `shape.ts`; `ship-shapes.md`), the figures the deck page draws by, so that
  what the officers report matches what the captain sees. The heights are this note's (a frigate's
  main truck 47 m, a brig-sloop's 35 m; `ship-shapes.md` 3.5 works a frigate's to about 42 m from
  Steel, which is not used). The gap the rig is read by is from her foremost to her aftmost mast, so
  it is larger than this note's fore-to-main figures: about 26 m in a frigate (with the mizzen), 15 m
  in a brig-sloop or gun-brig, 16 m in a lugger, 12 m in a chasse-marée. By eye that reads a rig
  further off than the ranges below; with a glass the air or the horizon limits first, so it matters
  only at the masthead by eye.

### Small things are lost sooner

- A yachtsman's guide with an eye 8 ft above the water: "At two miles distance ... a large
  navigation buoy should be visible, in smooth water, but its shape and colour will as yet be
  indistinguishable to the naked eye. At a distance of 1½ miles small-sized navigational buoys can
  be made out in smooth water. At a distance of 1 mile to 1¼ miles the shape of the smaller buoy can
  be made out" (*The Yachtsman's Weekend Book*, quoted by In the Boatshed).
- Marryat's lookout reported "something on the weather bow, which he thought was a boat" before the
  "boat" hailed the ship from under her jib-boom: close, in other words.
- The game's present rule, that anything under 5 m high is lost beyond 2½ miles
  (`src/orders/clarity.ts`), agrees with the buoy figures and with the eye: a boat's 3 m of sail
  fills 2 minutes of arc at 2.8 miles. **Estimate:** halve it in a sea of force 5 or more, where a
  boat is hidden in the troughs and among white water.

## 3. Telescopes of the period

- **Every officer had one.** "It is become a matter indispensable for every Vessel to have one or
  more telescopes; and every officer is careful to be in possession of a good Glass" (Kitchiner,
  1825, p. 35). Glascock's kit list for a midshipman begins "Spy-glass—quadrant—navigation book".
  In a chase "every glass, great and small, was in requisition, from the pocket spy-glass of the
  youngest midshipman, to the forty-inch focus of the captain. Each telescope in its turn was
  hoisted to the cross-trees" (Hall).
- **The day glass in ordinary use.** "The Telescope in ordinary use is of Two feet focal length,
  with a magnifying power of about 24 times ... This is by seamen denominated a Deck Glass, a
  Look-out, or a Mast-head glass; and is scarcely ever out of the officer's hand: the size and
  shortness of it enabling a Midshipman to secure it under his jacket, and take it aloft with
  safety" (Kitchiner, pp. 35–36; the diameter of its object glass is lost in the OCR).
- **A full sea set** (Kitchiner, p. 36): a three-foot glass with an object glass of about 2¼
  inches, magnifying 20 and 28 times with a spare eyepiece "for Hazy weather"; a three-foot glass
  of 2 inches magnifying 25; the best two-foot glass magnifying 24; and "a Night or Day Telescope,
  but this may be more properly termed a Hazy-weather-glass; it has a very wide field of view, with
  a magnifying power not more than 15 times".
- **The four-foot glass** of 30 to 80 times "can seldom be used with advantage at Sea, as it
  requires a firm stand for the glass, and a steady position for the observer; both of which are
  prevented by the continual motion of the Vessel" (Kitchiner, p. 37). So the motion of the ship
  set the upper limit of useful power at about 25 times.
- **The night glass.** "A telescope of small power, increasing the diameter of objects only about
  eight times. It has a large field-glass; and, in order to save the interception of light, has one
  lens fewer than usual, which omission has the effect of inverting the object" (Hall). Kitchiner
  gives night glasses of 2 to 4 inches aperture and 1 ft 3 in to 2 ft 6 in long, used "of sweeping
  the horizon, and thereby discovering a ship at sea" (pp. 38–39). Greenwich's Dollond night glass
  of 1833 has a 67 mm objective and an inverted image, and was one of a pair with a day glass.
- **Field of view.** No source gives one. **Estimate:** a 24-power day glass of the period showed
  about 1 to 1½ degrees of sea, so finding a reported sail took a few seconds of sweeping along the
  bearing. A frigate's length at 5 miles is about a quarter of a degree, well inside the field.
- **The useful gain on a moving deck.** The nominal 24 is not the gain in what can be made out.
  The image shakes with the ship and the arm. **Estimate, as in the signals note:** a useful gain of
  **8** on deck and perhaps **6** aloft, where the motion is worse. The glass multiplies what the
  eye can resolve. It does not see through haze: contrast lost in the air is lost to the glass too,
  which is why Kitchiner's hazy-weather glass had lower power and a wider field.
- **Who had the glass at the masthead.** The lookout himself usually did not. Hood "sent a glass
  up" to the masthead man at the Nile; at Camperdown the pilot and officers went aloft; in Hall's
  ship the midshipman was told "to skull up to the mast-head with his glass" to see what the lookout
  had seen (`signals.md`, section 4). **Estimate:** the masthead sees by eye until an officer goes up
  with a glass, which takes him 2 to 3 minutes.

## 4. Visibility and weather

### The scales

- **Fog by definition:** visibility under 1,000 m; **mist** is the same obscurity with visibility
  of 1,000 m or more; **haze** is a dry obscurity of dust or smoke (Met Office, 2025). Public
  forecasts call fog under 180 m "fog" and under 100 m "dense fog" (same page).
- **The old international visibility code** (Armagh, Table 4):
  - X, dense fog: under 20 m;
  - E and 0, thick fog: 20 to 100 m;
  - 1 and 2, fog: 100 to 400 m;
  - 3, moderate fog: 400 to 1,000 m;
  - 4, very poor visibility: 1 to 2 km;
  - 5, poor visibility: 2 to 4 km;
  - 6, moderate visibility: 4 to 10 km (2 to 5 nautical miles);
  - 7, good visibility: 10 to 20 km (5 to 11 nautical miles);
  - 8, very good visibility: 20 to 40 km (11 to 22 nautical miles);
  - 9, excellent visibility: over 40 km (over 22 nautical miles).
- **The shipping forecast's words** (Met Office glossary, **unverified**): very poor, under 1,000
  m; poor, 1,000 m to 2 nautical miles; moderate, 2 to 5 miles; good, over 5 miles.
- **The game's existing levels** use 4 miles, which is "moderate" by either scale: a hazy day.

### How sea fog behaves

- **How it forms.** Sea fog is advection fog: "relatively warm, moist air moves (advects) over a
  cooler sea surface and the temperature of the air near the surface is cooled to saturation by
  contact with the cooler water" (WMO Cloud Atlas 5032, Lyme Bay). The Lyme Bay fog of 6 May 2013
  "was confined to the sea and immediate coastline, lifting into low Stratus and readily
  dissipating inland".
- **Season and wind** (from `first-command-setting.md`, A.6, citing Singleton and the Met Office):
  in the Channel commonest in late spring and early to mid summer; it can come with "quite strong
  winds", but over about force 4 to 5 it becomes low cloud and poor visibility rather than fog.
  Collingwood off Brest in July 1803 spoke of "the foggy weather which we constantly have".
- **By day and night.** Fog over land forms at night and is "thickest shortly after sunrise", then
  lifts as the sun warms the air (Wikipedia, *Fog*). Sea fog over open water changes little between
  day and night, because the sea's temperature hardly changes. Near a coast it retreats out to sea
  as the land warms by day, and returns in the evening and night. "Moderate turbulence will
  typically transform a fog bank, lifting it and breaking it up" (Wikipedia). **Estimate for the
  game:** fog thickest and widest from the evening to just after daybreak, breaking up in the
  forenoon if it breaks at all, and closing in again towards evening.
- **Banks and edges.** "FOG-BANK. A dense haze, presenting the appearance of a thick cloud resting
  upon the horizon ... From its frequent resemblance to land it has obtained the name of Cape
  Fly-away" (Smyth). A fog area seen from a satellite is commonly tens of miles across, ragged at its
  edges, with holes and outlying patches. I found no measured sizes of patches. **Estimates:** a
  bank a ship can sail into and out of, 1 to 5 miles across; a fog area tens of miles across, with
  clear lanes and holes; the banks carried bodily with the wind near the wind's own speed, while
  forming and thinning in place.
- **How long.** The fog of 1794 began on the evening of 29 May and cleared on the afternoon of 31
  May, with intervals: "The fog at intervals cleared away. ... At 10, foggy weather" (*Defence*,
  31 May). Two days, then, broken by clear spells of an hour or so.

### Fog and haze in the period accounts

- **A fleet lost in fog:** "The fog so thick, lost sight of every ship in the fleet. Made the usual
  fog signals to keep in company. At 5, heard a gun, supposed from the Admiral" (*Defence*, 30 May
  1794). "We were in so thick a fog that we could scarce distinguish each other" (letter from the
  *Royal George*). Ships of a fleet sailed about two cables (370 m) apart, so visibility was under a
  few hundred metres: "fog" to "thick fog" on the scale above.
- **The enemy seen through and after fog:** "At noon foggy. Saw the enemy to leeward 4 or 5 miles"
  (*Bellerophon*, 30 May); "About two, it began to clear up a little, saw the enemy to leeward 8 or 9
  miles" (31 May). "The fog cleared up to leeward, we saw the French fleet, distance 8 or 9 miles"
  (*Thunderer*). "At ½ past 2, the fog cleared away, saw the French fleet bearing NNW" (*Barfleur*,
  Collingwood's journal). So a bank lay between fleets that were in clear air, and lifted to show
  them 8 or 9 miles off: exactly the case the design samples along the line of sight.
- **Numbers hidden:** at St Vincent, "perceived 5 sail on the lee bow, and more ships to windward
  bearing down towards the leeward ships, but it being foggy weather, could not distinguish their
  number" (*Excellent*, 14 February 1797). A sail was seen; the force was not.
- **Haze:** "Moderate breezes and hazy weather. 1. The haze cleared away; saw 7 or 8 sail of the
  enemy NW" (*Royal George*'s log, 31 May 1794, vol. 1, p. 52). Glascock warns that "with an easterly haze, objects become deceptive to the
  eye, and frequently assume a variety of forms" (vol. 1, p. 73). Smyth: haze is "less dense than a
  fog, and therefore does not generally exclude objects from sight".
- **A lugger met in fog:** the sloop *Wolverine* off Boulogne in January 1799, "in very foggy
  weather, discovered two large French luggers" and closed them under Danish colours
  (`first-command-setting.md`, A.5).
- **A chase lost at nightfall:** "it often happens in chasing, that night comes on, which makes it
  very uncertain how long, or whether the chase can be seen or not, though many may pretend to see
  her plain, long after she has been lost sight of by the commander" (Hutchinson, p. 180). His
  remedy was to test the claimed sightings by altering course in secret and seeing whether the
  lookouts' bearings agreed.

### How the air cuts each stage short

- **The law of contrast.** A distant object's contrast against the sky fades as exp(−3.9 D / V),
  where V is the meteorological visibility; at D = V a large dark object is down to the eye's
  threshold of 2 per cent of its own contrast. This is Koschmieder's law, and the game's
  `src/weather/visibility.ts` already uses it.
- **Estimate, following `signals.md`:** each stage needs more of the object's own contrast to
  survive the air:
  - a sail is noticed at about **V** (a ship is a large mark; a sunlit sail may stand out less, see
    the open questions);
  - her rig needs about 10 per cent, so it is read out to about **0.59 V**;
  - her colours and her ports need about 20 per cent, so they are read out to about **0.41 V**.
- **What a "clear" day means.** I found no climatology of Channel visibility. **Estimate:** the
  logs' 9 to 12 miles for fleets at first sight suggest that an ordinary clear day at sea had a V of
  about **12 miles** ("very good" on the old code). An exceptionally clear day after a cold front
  might give 20 miles or more, when the horizon becomes the limit. A hazy summer day, 4 to 6 miles.
  In fog, a few hundred metres.
- **A check against the *Constitution*:** with V = 15 miles, a frigate is first seen at about 14
  miles from the masthead, her rig is read with a glass at about 9, and her ports are counted at
  about 6. That matches the log's hour to "a Ship" and its half hour more to "a Frigate" at a
  closing speed of about 5 knots.

## 5. Time: the lookout and his report

- **Aloft at daybreak.** "The mate-of-the-watch should order the mast-head-men aloft with the dawn
  of day. When relieved, and they descend on deck, they will report to the officer-of-the-watch
  whatever is in sight around" (Glascock, vol. 1, pp. 101–102). Hence the commonest opening of a
  log entry: "At daylight saw ...". At night the lookouts stood on deck, at the forecastle, the
  gangways and the quarters, and were not to be called away "to 'let go' or 'clap on' a rope"
  (Glascock, p. 75).
- **Calling the lookout.** "The officer of the watch accordingly calls frequently from the
  quarter-deck to the mast-head-man appointed for this service, 'Look out afore there'" (Smyth;
  Falconer has the same for the forecastle). Glascock disliked men who "hailed the deck from the
  mast-head" needlessly, but the sighting of a sail was the one hail always wanted.
- **Relief.** No source gave how often the masthead men were relieved. **Estimate:** every one or
  two hours, as the watch's other stations; a man aloft longer loses his edge (Marryat, mast-headed
  for a day as a punishment, slept up there).
- **Fleets spread to see.** A fleet "in extended line abreast, in order to command a wider range of
  view" (Crawford, vol. 2, of Nelson's fleet in 1798); frigates "sent on the look-out" ahead of a
  fleet (Steel, 1794, vol. 2).
- **How long to report and identify.** The sources give only the order of events:
  - the man at the masthead "said he saw a sail and instantly a fleet at anchor" (Hood), and the
    glass sent up gave the count soon after;
  - at Camperdown the officers went aloft, read the rig, and the fleet signal was being hoisted
    within minutes; Duncan's fleet answered "after it was up about 20 minutes";
  - in 1812 an hour passed from "a sail" to "a Ship", half an hour more to "a Frigate", while the
    range closed.
- **Estimates for the game:**
  - the masthead lookout notices a sail that is plainly above his limits within about 1 to 3
    minutes, for he is sweeping the whole horizon; a sail just at the limit may take 5 to 15
    minutes, or be noticed only when she has come nearer;
  - the deck, whose people are not looking out for sails, notices later, say twice as long;
  - the hail, "Sail ho!", "Where away?", "Two points on the lee bow, sir", takes 10 to 20 seconds;
  - an officer sent aloft with a glass is there and has her in his field in 2 to 3 minutes;
  - with the glass on her, the rig is read in about a minute, the ports counted in about two.

## 6. Recommended figures for the game

Each is marked **sourced** (from a source of the period or close to it), **secondhand** (a later
writer's report) or **estimate** (reasoned, see the section above).

- **Horizon constant:** 2.08 nautical miles × √(height of eye in metres), with standard
  refraction; 1.93 without. Sourced (Wikipedia, *Horizon*: 3.86 and 3.57 km).
- **Hidden height at range D:** ((D − 2.08 √h) / 2.08)² metres, and 0 inside the observer's own
  horizon. Derived from the same formula.
- **Frigate (36 to 38 guns), deck eye:** 5.5 m. Estimate from Steel's port heights.
- **Frigate, masthead lookout's eye:** 33 m, at the main topmast crosstrees. Estimate from the 1794
  mast schedule (crosstrees about 34 m).
- **Frigate, main truck:** 47 m (a 32-gun frigate about 43 m). Estimate from the 1794 schedule,
  supported by the *Trincomalee*'s 46.6 to 49 m (unverified).
- **Brig-sloop, deck eye:** 2.7 m, for she is flush-decked with her deck about 1 m above the water.
  Estimate from Steel's rule for sloops.
- **Brig-sloop, masthead eye:** 24 m. Estimate from the rig in `first-command-ships.md`.
- **Brig-sloop, main truck:** 35 m. Estimate, same source.
- **Lugger:** deck eye 2.4 m, a man aloft 12 m, truck 18 m. Estimates from the class file.
- **Chasse-marée:** deck eye 2.3 m, a man aloft 9 m, truck 13.5 m. Estimates from the class file.
- **Ship's boat:** eye 1.2 m sitting, 1.6 m standing; mast 4 to 6 m; no one aloft. Estimate.
- **Hull heights:** frigate rail 6.5 m, port sills 2.3 m; brig-sloop rail 3 m, port sills 1.4 m;
  lugger rail 2 m; boat 0.6 m. Estimates from the port heights (sourced for the frigate's sills).
- **Stage 1, a sail:** the top quarter of her height above the horizon (the code's `PLAIN_ABOVE`),
  and within about V of the observer. Estimate; it gives a frigate seen from a frigate's masthead at
  about 12 to 15 miles on a clear day, matching the logs' 9 to 12 miles for fleets.
- **Stage 2, her rig:** half her truck's height above the horizon; the gap between her masts filling
  4 minutes of arc (frigate 17 m, about 8 miles by eye; brig-sloop 13 m, 6 miles; lugger 7 m, 3¼
  miles; with a glass the air or the horizon limits first); within 0.59 V; and not within 20 degrees
  of end-on. Estimate.
- **Under sail or lying to:** with her rig, after about a minute of watching with a glass. Estimate.
- **Stage 3, her colours:** ensign hoist filling 8 minutes of arc, as `legible()` reads signal
  flags, and within 0.41 V. Ensign hoists: frigate 2.9 m (secondhand, the *Macedonian* 1812),
  brig-sloop 2 m, lugger and chasse-marée 1.4 m, boat 0.6 m (estimates). Frigate's ensign read by eye
  at about 0.7 mile, with a glass at about 5.4. Only when they are hoisted.
- **Stage 4, her force:** the gaps between her ports (about 1.5 m) filling 3 minutes of arc, which is
  0.9 mile by eye and 7 miles with a glass; her port sills above the observer's horizon; within
  0.41 V; and within 60 degrees of her beam. Her class, if one the officers know, at the same stage,
  with a chance of mistaking a large merchantman for a man of war. Estimate.
- **Things under 5 m high:** lost beyond 2½ miles, as now; halved in a sea of force 5 or more.
  Sourced in outline (the yachtsman's buoy distances); the halving is an estimate.
- **Useful gain of the glass:** 8 on deck, 6 aloft. It multiplies the arc thresholds, never the air's
  limit or the horizon. Estimate, consistent with Kitchiner's sourced 24-power deck glass.
- **Who has a glass:** the officer of the watch, the signal midshipman and the captain on deck; the
  masthead lookout sees by eye unless an officer is sent up, which takes 2 to 3 minutes. Sourced in
  practice (Hood, Halkett, Hall, Kitchiner); the time is an estimate.
- **Night glass:** magnifies about 8, wide field, image inverted. Sourced (Hall). Night is outside
  this build.
- **Visibility, clear air:** an ordinary clear day 12 miles; a very clear day 20 miles; a hazy day 5
  miles; the existing levels 4 miles; mist 1 to 2 km (0.5 to 1 mile). Estimates, set against the old
  visibility code (sourced) and the logs' first sightings.
- **Visibility inside a fog bank:** ordinary fog 400 m; thick fog 150 m, at which ships two cables
  apart lose each other; dense fog under 50 m, for special scenes only. Sourced scale; the choice
  is an estimate.
- **Fog banks:** 1 to 5 miles across, inside a fog area of tens of miles with clear lanes; carried
  with the wind at about the wind's speed; lasting hours to two days with clear intervals of an hour
  or so. Estimates, with the 1794 logs for the duration (sourced).
- **Fog and wind:** fog only in winds of force 4 or less; at force 5 and over it lifts into low
  cloud and poor visibility (2 to 4 km). Secondhand (Singleton, through `first-command-setting.md`).
- **Fog through the day:** thickest from evening to just after daybreak; breaking up, if at all,
  in the forenoon; closing in again towards evening. Over open sea the change is small. Estimate
  from the behaviour of radiation and sea fog (secondhand, Wikipedia and the WMO).
- **Lookout notices a new sail:** 1 to 3 minutes when she is plainly within his limits; 5 to 15
  minutes at the edge; the deck twice as long. Estimate.
- **The hail and answer ("Sail ho!", "Where away?"):** 10 to 20 seconds. Estimate.
- **Reading each stage once the glass is on her:** rig about 1 minute, ports about 2 minutes;
  colours as signals are read, 10 to 30 seconds (`signals.md`). Estimate.
- **Masthead manned:** from dawn to dusk; relieved every one to two hours. Sourced for the dawn
  (Glascock); the relief is an estimate.

## Open questions and contradictions for the designer

- **The brig-sloop's deck eye.** The code puts it at 4.3 m (`src/ship/heights.ts`, from her length).
  A flush-decked brig-sloop's deck stood about 1 m above the water, so the eye is about 2.7 m, and
  her deck horizon 3.4 miles, not 4.3. The same rule gives the lugger 3.5 m against about 2.4 m.
  The frigates' figures agree with this note.
- **When fog breaks.** The design has banks "thin and shrink towards daybreak and grow towards
  evening". Fog is thickest about daybreak and breaks up, if it does, in the forenoon as the sun
  warms the air. The first command's story (the fog lifts and the convoy is found) fits a forenoon
  clearing equally well.
- **A sail at V or at 0.77 V.** V is defined for a large dark object. A sunlit sail against a bright
  sky has less contrast than that, and the signals note's noticing figure (0.77 V) would apply. A
  sail against the light, or a dark hull, is at V. The note recommends V for simplicity; 0.77 V is
  the alternative if first sightings feel too far off.
- **Smyth's "half-topsails at 12 miles"** fits a low eye and weak refraction better than the
  standard formula from a frigate's deck. It is a rule of thumb; the formula is kept.
- **The masthead's relief interval** and **the time a lookout takes to notice a sail** were not
  found in any source. Both are estimates to tune in play.
- **The rig, colours and ports thresholds** (4, 8 and 3 minutes of arc, and the 10 and 20 per cent
  contrast fractions) are estimates. If a stage feels too early or too late, these are the numbers to
  tune, with the glass's gain of 8 shared with the signals.
- **Colours at sea.** Whether a ship in the game flies her colours all the time or hoists them on
  sighting a stranger is a design choice. The period's practice was the second, which makes stage 3
  depend on her captain's decision as well as on the range.
- **The Nile's "out of sight at 12 miles"** (Wikipedia) is not explained by the horizon. Land or
  haze is the likely reason; it was not followed up.
- **No climatology of Channel visibility** was found. The figures for a clear day are fitted to the
  logs' first sightings, which is circular but the best available.
