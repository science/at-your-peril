# A Frigate's Boats, the Cutter Under Sail, and Hoisting Boats Out and In: Research Notes

Researched 2026-12-05 for `docs/design/working-up.md`, section 6, "The boat ahead". In that
exercise the frigate hoists out her cutter, sends it ahead under sail with a midshipman to lead
her through a course, recalls it, and hoists it in again. Two work steps need figures from this
note. C3 models the cutter as a small lug-rigged vessel class, calibrated by the same 3-DOF
sailing model as the frigate. C4 makes hoisting out and hoisting in into timed evolutions with
stages. Flag signals are covered by a separate note (`signals.md`) and are left out here.

The questions:

1. Which boats a frigate of about 1800 carried, their lengths, and where each was stowed.
2. The cutter itself: dimensions, weight, build, oars and crew, rig and sail area.
3. How fast a cutter sailed, how close to the wind, and whether it could keep ahead of a
   frigate under topsails.
4. How boats were hoisted out and in: the gear, the steps, the men, the times, and the limits
   of sea and way.
5. Boats under sail in service: leading and sounding ahead, towing astern before action, damage.
6. Recommended figures for the game.

A note on the ship. The task describes HMS *Apollo* as a 38-gun frigate. The game's class file
(`src/ship/classes/apollo.ts`) rates the Apollo class at 36 guns, which is how it was rated:
the class of 1798 carried 26 eighteen-pounders on the main deck and was a 36 on the navy list.
Her size, 943 to 956 tons burthen, lies between Steel's 36-gun table (871 tons) and his 38-gun
table (931 tons, though the OCR is unclear), so both are quoted below where they differ.

**Unverified** marks a claim seen only in a search excerpt or summary. **Secondhand** marks a
figure taken from a later source that reports someone else's measurement or record, not checked
against the original. **Estimate** marks a figure I reasoned out because no source gave it; each
says how. Period quotations come from OCR of scans, with the long s modernised.

## Main sources

- **David Steel, *The Elements and Practice of Rigging and Seamanship* (1794), vol. 1**
  ([archive.org](https://archive.org/details/bim_eighteenth-century_the-elements-and-practic_steel-david_1794_1)).
  "Masts, yards, &c. for boats", p. 41, read from the page image because the OCR loses every
  fraction; "Boat's lug sail", p. 137, also from the page image; the glossary ("Explanation of the terms used in
  rigging") entries BOATSKIDS, GRIPES, STAY TACKLES and YARD TACKLES (the last two on p. 178); "Necessary ropes" for boats, pp. 231–232.
- **Steel 1794, vol. 2** (`sources/steel-1794-rigging-and-seamanship-vol2.txt`): the rigging
  tables for the 36- and 38-gun ship, which list the boats' running rigging; "Naval Tactics" on
  hoisting boats out before an engagement.
- **David Steel, *The Elements and Practice of Naval Architecture*** (first published 1805; the
  archive.org copy is catalogued 1822)
  ([archive.org](https://archive.org/details/elementspractice00stee)). "Description of boats",
  pp. 181–182, and the table "Dimensions and Scantlings of Boats", folio LVII, read from the page
  image: breadth and depth for launches, a barge, pinnaces, cutters, yawls and a wherry.
- **William Falconer, *An Universal Dictionary of the Marine* (1780)**
  (`sources/falconer-1780-universal-dictionary.txt`): entries BOAT, CLOSE-HAULED, LUG-SAIL.
- **Later manuals, used as secondhand evidence for practice that changed little:** W. N.
  Glascock, *The Naval Service, or Officer's Manual* (1836); William Brady, *The Kedge-Anchor*
  (1848), §§ 269–270, pp. 152–153; John M'Neill Boyd, *Manual for Naval Cadets* (1860), "Boats",
  pp. 285–290, and "Handling Boats", pp. 367–390; S. B. Luce, *Seamanship* (1868), "Purchasing
  boats", pp. 248–253, and chapter XVIII, "Boats", about pp. 328–335 (the OCR's page heads are
  unreliable there, so that chapter is cited by number); B. J. Totten, *Naval Text-Book*
  (1862), ¶¶ 273–282 and 694 ([archive.org](https://archive.org/details/cu31924030898583)). Boyd
  was a Royal Navy officer; Brady, Luce and Totten wrote for the United States Navy. All but
  Totten are in `docs/references/sources/`.
- **Service records:** T. Sturges Jackson (ed.), *Logs of the Great Sea Fights* (1899–1900),
  vol. 1, pp. 147–148 (Culloden, 1 June 1794) and vol. 2, pp. 14, 48–49 (the Nile, 1798);
  J. G. Brighton, *Admiral Sir P. B. V. Broke: a memoir* (1866), p. 135
  ([archive.org](https://archive.org/details/admiralsirpbvbro00briguoft)); Basil Hall,
  *Fragments of Voyages and Travels* (1831–33), the wreck of HMS *Atalante* (1807).
- **Secondary, secondhand only:** W. E. May, *The Boats of Men-of-War* (rev. ed. 2003), as cited
  in the Wikipedia articles [Cutter (boat)](https://en.wikipedia.org/wiki/Cutter_(boat)) and
  [Launch (boat)](https://en.wikipedia.org/wiki/Launch_(boat)); Royal Museums Greenwich catalogue
  entries for a cutter model of about 1838
  ([SLR0772](https://www.rmg.co.uk/collections/objects/rmgc-object-66733)) and the plan of the
  *Bounty*'s 23 ft launch ([ZAZ7848](https://www.rmg.co.uk/collections/objects/rmgc-object-1160773)).
  I could not read May or Brian Lavery's *The Arming and Fitting of English Ships of War
  1600–1815* directly; both are the standard references and should be checked if the
  establishment matters to the game.
- **Modern lug-rigged boats as a proxy:** the Atlantic Challenge "Bantry Bay gig", a replica of a
  French admiral's barge of 1796 with three dipping lugs
  ([navalofficer.com.au](https://www.navalofficer.com.au/bantry-gigs/),
  [Atlantic Challenge](https://atlanticchallenge.org/new-page)).

## 1. The establishment of boats for a frigate around 1800

### Which boats

The period names, as Falconer (1780, BOAT) and Steel (1805, pp. 181–182) give them:

- **Long-boat and launch.** The largest boat. The long-boat was built to sail; the launch was
  "more flat in its bottom, and lower ... less fit for sailing, but better calculated for rowing
  and approaching a flat shore", and better for weighing an anchor or under-running a cable.
  Steel says the launch is "now most frequently taken to sea in lieu" of the long-boat (1805,
  p. 181). May dates the change to the second half of the 18th century (**Secondhand**, via
  Wikipedia, May pp. 41–43).
- **Barge.** Long, light and narrow, ten or twelve oars, for carrying the captain or an admiral.
  Falconer calls barges "very unfit for sea".
- **Pinnace.** A smaller barge, "never row more than eight oars", for the lieutenants.
- **Cutter.** "Broader, deeper, and shorter than the barges and pinnaces; they are fitter for
  sailing, and are commonly employed in carrying stores, provisions, passengers, &c. to and from
  the ship." Clinker built (Falconer's "clinch-work": each plank overlaps the one below it).
- **Yawl.** "Something less than cutters, nearly of the same form", six oars.
- **Jolly boat.** The smallest working boat, about 16 to 18 ft. Lever's glossary (1808) lists the
  ship's boats as "the Long Boat, the Launch, the Cutter, the Yawl, and the Jolly Boat".

### How many and how long

No source I could read gives an Admiralty list of boats for a 36- or 38-gun frigate in
1795–1810. What can be said:

- **Steel's rigging tables (1794, vol. 2)** give boats' running rigging for each rate. For the
  36- and 38-gun ship they cover a longboat, a pinnace, and a "yawl or cutter". So a frigate
  carried at least those three rigged boats. Boats that were only rowed would not appear.
- **Steel's boat table (1805, folio LVII)** lists the sizes the dockyards built: launches of 24,
  30, 33 and 36 ft; long-boats of 19 to 32 ft; a 37 ft barge; pinnaces of 17, 25, 28 and 32 ft;
  **cutters of 16, 21, 25 and 30 ft**; yawls of 16 and 26 ft. It does not say which ship drew
  which size.
- **Search excerpts (Unverified):** one forum post gives HMS *Amethyst* (1799, an 18-pounder
  36) "a 26 foot launch ..., a 30 foot pinnace, and three cutters from 18 to 24 foot long".
  Another gives a 74 of 1805 a 32 ft launch, 32 ft barge, 28 ft pinnace, two 25 ft cutters and
  an 18 ft jolly boat. A modelling book is quoted as giving a frigate a 28 ft launch, two 25 ft
  cutters, a 26 ft pinnace and an 18 ft jolly boat.
- **Captains varied it.** Captain Miller of the *Theseus* wrote after the Nile (1798) of "the
  pains I had taken to get carver-built boats, and more capacious than the regular allowed ones"
  (*Logs*, vol. 2, p. 49). "Carver" is carvel: planks laid edge to edge, not overlapping.
- **A later rule as a cross-check (Secondhand, US Navy 1868).** Luce gives the launch's length
  as 2.6 times the square root of the ship's length, its breadth a quarter of its length, and the
  first cutter 0.9 of the launch (ch. XVIII). For *Apollo*'s 145 ft gundeck that gives a launch of
  31 ft and a first cutter of 28 ft. That is a larger scale than the Royal Navy's of 1800.

**Estimate, for the game:** a launch of about 28 to 30 ft, a pinnace or barge of about 28 ft, a
first cutter of 25 ft, a second cutter of about 18 to 21 ft, and a jolly boat of 16 to 18 ft.
Five or six boats, as `working-up.md` already says.

### Where they were stowed

- **On the booms amidships.** The "booms" were the spare spars stowed in the waist between the
  forecastle and quarterdeck, on **boat skids**: "Long square pieces of fir, extending across the
  ship from the gang-boards, and on which the boats, spare masts, &c. are [stowed]" (Steel 1794,
  vol. 1, glossary). Boats sat in chocks on the skids and were held down by **gripes**, "short
  ropes with dead eyes, used to confine the boats to the deck" (same). Steel's main course is cut
  so its foot "drops to clear ... the boat upon the booms" (vol. 1, sail-making, main course),
  and the game already omits lower studding sails on the main yard because they would foul the
  boats.
- **Nested.** Smaller boats rode inside larger ones. Brady (1848, p. 152) describes a frigate's
  two nests: "The launch is stowed on the larboard side; the first cutter on the starboard side;
  the second cutter, inside the launch, and the third cutter inside the first", and notes that
  smaller single-deck ships have one nest (**Secondhand**, US Navy, a generation later). Larger
  boats nested in the waist became "boom boats" in later usage.
- **Davits.** A davit is a timber or iron crane projecting over the side or stern, with a tackle
  at its end, from which a boat hangs ready to lower. Two dates have been suggested for the Royal
  Navy, both seen only in search excerpts (**Unverified**): quarter davits in the 1790s (Peter
  Goodwin) and stern davits on many ships "of the 1800s" with quarter davits in use by 1805
  (Lavery). A hobby site says *Victory*'s two 25 ft cutters hung in davits, ready for action, in
  1805 (**Unverified**). One period account settles that both kinds were in service by 1807: when
  the sloop *Atalante* struck off Halifax, "the quarter boats were then lowered into the water
  with some difficulty; but the jolly-boat ... struck against one of the stern davits", while the
  captain had ordered "the yard tackles to be hooked, in order that the pinnace might be hoisted
  out" (Hall, *Fragments*). By the 1830s Glascock writes routinely of "the boats stowed on the
  booms, as well as those hoisted to the quarters" (1836).

**Estimate, for the game:** by 1800 to 1805 an *Apollo* would carry her launch and the larger
boats on the booms, with a cutter nested in the launch or on its own chocks beside it; a smaller
cutter or jolly boat at the quarter davits; and possibly a jolly boat at a stern davit. The
exercise in `working-up.md` hoists the cutter from the booms. Section 4 gives the times for both.

## 2. The cutter in detail

### Origin, build and oars

- The cutter came from Deal, the Kent boatbuilding town that served shipping in the Downs. By
  1740 "substantial numbers of cutters were being bought from Deal boatbuilders to equip Navy
  ships" (**Secondhand**, May pp. 32–33, via Wikipedia).
- **Clinker built**, of elm in Boyd's day (1860, p. 285), with rowlocks cut down into the top
  strake, not thole pins, which kept the sides high for sailing (May, **Secondhand**). Steel 1805:
  "shorter, broader, and deeper, in proportion. They are much lighter, are clincher built, and
  constructed for sailing or rowing" (p. 182).
- **Oars.** May gives the Royal Navy schedule of 1886: cutters of 20 to 26 ft pulled 8 oars; 16
  and 18 ft, 6 oars; 28 ft, 10; 30 to 34 ft, 12 (**Secondhand**, late). Smaller boats were
  single-banked (one man to a thwart), larger ones double-banked. Falconer describes a
  "twelve-oared cutter that rows double banked", used mostly in ships of the line because it
  needs twelve rowers. What she held is in "What a boat holds", below.

**Estimate:** a 25 ft frigate's cutter of 1800 pulled 8 oars single-banked, so a normal crew is
the officer, a coxswain and eight oarsmen: ten men.

### What a boat holds

Looked into again 2026-12-30 (T289), because the game had two figures for a cutter of 20 feet. The rule in the code is `src/ship/boat-holds.ts`.

- **May,** *The Boats of Men-of-War*, p. 87 (**Secondhand**, via Wikipedia, "Cutter (boat)"): "For transporting large numbers of men, in moderate weather conditions, a 34 ft cutter
  could carry a total of 66 men, a 26 ft cutter, 36 men and a 20 ft cutter, 21 men." It stands beside a schedule of 1886. The 26 men that `src/orders/ferry.ts` gave to a boat of 20 feet is not in it.
- **The Navy's boats of 1905** (Kipling Society, readers' guide to "The Navy's boats", rg_navyboats): a column of "life-saving capacity". A cutter of 34 ft saved 66 men, a dinghy of
  16 ft 14, one of 13½ ft 10, a pinnace of 36 ft 80, a launch of 42 ft 140, and a whaler of 27 ft, much narrower, 27. The 66 is May's figure, so the two are one rule.
- **Does it count the crew?** May's word is "a total", and a boat's life-saving capacity is everybody in her. So it is taken that it does. ESTIMATE: May's page has not been read.
- **The three boats of the *Pelican*,** ESTIMATES. Between the lengths in the lists a boat holds by the square of her length: the cutter of 21 ft 23 men,
  the jolly boat of 16 ft 14. Steel's launch of 24 ft is 7 ft 10 in broad, where a cutter of 24 ft would be about 6 ft 9 in, a sixth less: so a launch of 22 ft holds 30.
- **A check on the launch:** the *Bounty*'s, of 23 ft but only 6 ft 9 in broad, held nineteen men with their stores and was then dangerously deep, for the open sea.

### A sloop's boats

- **How many.** Quoted from May on a model builders' forum (**Secondhand**; https://shipsofscale.com/sosforums/threads/ships-boat.16911/, which refuses to be fetched by a program):
  sloops had two boats from 1761 till 1777, and three after it; and there is a further change in 1781.
- **A launch.** A schedule of 1815 gives launches in fifteen lengths, from 34 ft for a ship of 100 guns "down to 16 ft for a 200 ton sloop" (**Secondhand**, Wikipedia, "Launch (boat)"). The
  *Pelican* is of 367 tons, and a launch of 22 ft is on the large side for her. The *Epervier*, a brig-sloop of 18 guns, had a launch in 1814.
- **Davits.** A model of an 18-gun brig of about 1810 has a pair of boats at her quarter davits (Royal Museums Greenwich, SLR0348). The sloop *Atalante* had a jolly boat at her stern in 1807.
- **For the game** (the user, 2026-12-30): three, a launch, a cutter and a jolly boat. The second cutter that she had till then is gone.

### Dimensions

From Steel's table (1805, folio LVII), "Breadth moulded" and "Depth in midships" (moulded means
measured to the outside of the frames, inside the planking):

- **25 ft cutter:** breadth 6 ft 10 in; depth amidships 2 ft 8 in; depth at the ends 3 ft 3 in
  forward and 3 ft 4 in aft (the sheer); transom 3 ft 1 in broad; keel sided 3¾ in, 3½ in deep
  below the rabbet.
- **21 ft cutter:** breadth 6 ft 7 in; depth 2 ft 6 in.
- **30 ft cutter:** breadth 7 ft; depth 2 ft 10 in.
- **16 ft cutter:** breadth 6 ft; depth 2 ft 3 in.
- For comparison, the 25 ft pinnace is 6 ft broad and 2 ft 7 in deep, and the 24 ft launch
  7 ft 10 in by 3 ft 3 in. The cutter is the beamiest boat of its length after the launch.

Steel's table gives no length on the waterline, draught or displacement. These are **estimates**
for a 25 ft cutter:

- **Length on the waterline about 6.9 m (22.5 ft).** The boat's nominal length is taken along
  the top; the stem and transom rake, so the waterline is shorter, typically by about a tenth.
- **Beam on the waterline about 1.85 m.** The moulded breadth is 2.08 m; the outside of the
  planks about 2.13 m. A round-bilged boat floating at about a third of her depth is narrower at
  the waterline than at the gunwale.
- **Weight of the empty boat 550 to 750 kg.** Boyd's table of Royal Navy boats (1860, p. 286)
  gives a 25 ft cutter as 11 cwt 2 qr, about 585 kg, a 23 ft cutter 10 cwt 2 qr (535 kg) and a
  20 ft cutter 8 cwt 2 qr (430 kg) (**Secondhand**). Luce's formula (weight in pounds = breadth
  squared × length × a factor; 1.4 for a second cutter, 1.9 for a first cutter, 1.0 for a
  quarter boat) gives 530 to 1,000 kg on Steel's dimensions (**Secondhand**, US Navy). Take
  **650 kg** for the hull, and about **100 kg more** for oars, masts, yards, sails, rudder and
  gear.
- **Displacement in service about 1.6 tonnes**: the boat 750 kg, ten men at 75 kg (750 kg), and
  about 100 kg of water breaker, lead line, grapnel, boat compass and flags. Compare the
  *Bounty*'s 23 ft launch (beam 6 ft 9 in, depth 2 ft 9 in), quoted at about 2.5 tons when
  loaded with 19 men (**Secondhand**, a model-kit guide).
- **Draught about 0.45 m** to the bottom of the keel when loaded. Reasoning: 1.56 m³ of
  displacement on a 6.9 m by 1.85 m waterline with a block coefficient (the hull's fullness, the
  ratio of its volume to the box around it) of about 0.45 gives a hull body about 0.27 m deep,
  plus about 0.12 m of keel and a little for the round of the bottom.
- **Freeboard about 0.5 m amidships.** The depth of 0.81 m plus the keel, less the draught.
- **Stability (Estimate).** Treating the boat as a box-like waterplane: the metacentric radius
  (how far the centre of buoyancy swings out as she heels) is about 1.2 m; the centre of buoyancy
  is about 0.25 m above the bottom of the keel; the centre of gravity, with the crew sitting low
  as the manuals require, about 0.55 m. That gives a metacentric height of roughly **0.8 to
  0.9 m**. Her lee gunwale goes under at about 25 to 28 degrees of heel, and she will ship water
  well before that in a sea. An open boat that heels to about 20 degrees is in danger.

### The rig

Two-masted lug rig. A **lug sail** is a four-sided sail laced to a yard that is hoisted on the
mast at a point about a third of the way along it, so that more of the yard lies abaft the mast
than before it. Falconer calls it "a square sail, hoisted occasionally on the mast of a boat, or
small vessel, upon a yard which hangs nearly at right angles with the mast". Its corners are the
tack (forward lower), the clew (after lower), the nock (forward upper) and the peak (after upper).

- A **dipping lug** has its tack made fast forward of the mast, so the whole sail sets on one
  side. To tack, the yard must be lowered, carried round the mast and rehoisted on the new lee
  side. "Dipping a lug is the neatest handed affair a boatman has to do", with the bowmen bearing
  the fore part out, two men passing the sheet round, the after hands shifting the sheet hook,
  and the halyards shifted (Luce, ch. XVIII, p. 335; Boyd says the same). A **standing lug** has its tack at
  the foot of the mast and stays on one side through every tack; it is easier to handle and a
  little less efficient on one tack.
- **Period rig of a ship's cutter.** In 1761 the larger Deal cutters set spritsails, "soon
  changing to a dipping lug foresail and sprit mizzen" (**Secondhand**, May pp. 91–96, via
  Wikipedia). Steel 1794 gives proportions for "Launches and cutters with lug-sails" with fore,
  main and mizen masts (below). His rigging tables give the 36- and 38-gun ship's "yawl or
  cutter" two pairs of halyards "if cutters", and iron travellers, the rings that hoist a lug yard
  up its mast. Luce in 1868: "The most common rig for cutters is the lug" (ch. XVIII). The
  common later rig was a dipping lug forward and a standing lug aft (May, **Secondhand**).
- **Steel's mast and yard proportions** (1794, vol. 1, p. 41, read from the page image),
  "Launches and cutters with lug-sails":
  - main-mast twice and three-quarters the breadth of the boat;
  - fore-mast eight-ninths of the main-mast; mizen-mast five-eighths of the main-mast;
  - main-yard nine-seventeenths of the main-mast; fore-yard nine-seventeenths of the fore-mast;
  - the mizen's sprit two feet longer than its mast; the outrigger (a short spar over the stern
    to sheet the mizen) two-thirds of the mizen-mast.
- **Applied to the 25 ft cutter (6 ft 10 in breadth):** main-mast 18 ft 9 in, fore-mast 16 ft
  8 in, main-yard 9 ft 11 in, fore-yard 8 ft 10 in, mizen-mast 11 ft 9 in, sprit 13 ft 9 in,
  outrigger 7 ft 10 in. The mast lengths run from the step on the keel; about 2 ft 8 in of each
  is inside the boat, so the main-mast stands about 16 ft above the gunwale.
- **Steel's boat's lug sail** (1794, vol. 1, p. 137, from the page image): canvas No. 7 or 8
  (light canvas; No. 1 is the heaviest); "the head is bent to a yard, which hangs obliquely to
  the mast at one third of its length"; "the fore-leech is as deep as the length of the head,
  and the after-leech is longer than the fore-leech by nearly half the depth of the fore-leech";
  "two reefs parallel with the foot, the upper one is half way up the fore-leech, and the other
  is equally distant from that and the foot". His worked example of the canvas: 6 square cloths
  (the average number of cloths in head and foot) by a medium depth of 4 yards, 24 yards plus
  3¼ for the gores and 1 for the reef bands, 28¼ yards in all. Navy canvas was 24 inches wide
  (Steel's glossary, CANVAS).

**Estimate of sail area.** Steel's worked example fits the 25 ft cutter's main lug almost
exactly: a head of about 9 ft 4 in (the 9 ft 11 in yard less the clearance at the cleats) is
about 5 cloths, a foot of about 13 ft is 7 cloths, average 6; a luff of 9 ft 7 in and a leech of
14 ft 5 in average 12 ft, which is his 4 yards. Six cloths of 24 in canvas, less about 1½ in of
seam overlap each, make a sail 11¼ ft wide by 12 ft deep: **about 135 sq ft (12.5 m²)**. Smyth's
rule that a lug's yard is two-thirds of its foot (1867, LUG-SAIL) gives the same foot. The fore
lug, on a mast and yard eight-ninths as long, is about 0.8 of that: **about 105 sq ft (10 m²)**.
A sprit mizen on an 11 ft 9 in mast might add **35 to 40 sq ft (3.5 m²)**. Total: **about
22.5 m²** for the two lugs, about 26 m² with the mizen. Two reefs take the main to about 70 and
45 percent of full area.

For comparison, the Royal Navy's 27 ft Montagu whaler of the 20th century set a balance lug of
137 sq ft and a jib of 30 sq ft (a classic-boat database, **Unverified**). The estimate's
sail-area-to-displacement ratio (about 17 with two lugs) is typical of a working open boat.

**Estimate of centres of effort.**

- **Heights above the waterline:** main lug about 2.2 m, fore lug about 2.0 m, mizen about
  1.6 m; about **2.1 m** for the two lugs together. Reasoning: the sails' feet sit about a foot
  above the gunwale, the gunwale about 0.5 m above the water, and the centre of a lug is about
  40 percent of the way up its height of roughly 3.5 to 4 m.
- **Fore and aft, measured from amidships:** fore lug centre about 2.0 m forward (the fore-mast
  is stepped through the foremost thwart, and the lug's area lies mostly abaft it); main lug
  centre about 0.5 m aft (main-mast a little forward of amidships); mizen centre about 3.3 m aft.
  These need tuning so that the boat carries slight weather helm close-hauled. The calibration
  harness should set them, as it set the frigate's.

**Ballast.** I found no period rule. Boats sent away carried their crew, a water breaker and
stores, and the crew's weight, sitting low, was the ballast: "Keep your weights amidships, and
never belay the sheets" (Boyd, p. 369); "insist upon the crew sitting down on the bottom boards"
(Luce, ch. XVIII, p. 334). **Estimate:** no fixed ballast; model ten men as fixed weight low in the boat.

## 3. A cutter's speed under sail

No period source I found gives measured speeds for a ship's cutter. The figures below come from
the boat's dimensions, period statements about pointing, one long period voyage in a similar
boat, and modern lug-rigged replicas.

### How close to the wind

- Falconer (1780, CLOSE-HAULED): a ship's keel close-hauled "commonly makes an angle of six
  points with the line of the wind; but sloops, and some other small vessels, are said to sail
  almost a point nearer. All vessels, however, are supposed to make nearly a point of lee-way,
  when close-hauled, even when they have the advantage of a good sailing-breeze and smooth
  water." A point is 11¼ degrees, so six points is 67½ degrees.
- Smyth (1867, CLOSE-HAULED): "cutters, luggers, and other fore-and-aft rigged vessels will sail
  even nearer". "Cutter" there means the decked vessel, but luggers are lug-rigged.
- Open boats have little grip on the water. Of the Bantry Bay gigs: "without a proper sailing
  keel like modern yachts, considerable leeway is made when tacking into the wind"; crews often
  "drop the masts and use the oars to make ground upwind" (navalofficer.com.au). Boyd's picture
  of a badly handled cutter: "So much lee-way has been made, that it is not possible to weather
  the nearest ship" (p. 370).
- One web calculator gives 50 to 55 degrees off the true wind for a two-masted dipping lug; it
  reads like generated content (**Unverified**, not used).

**Estimate:** a cutter heads up to about **5½ points (62 degrees) off the true wind**, and makes
about 1 point (11 degrees) of leeway in force 3 to 4 and 1½ points in force 5 with a sea. Her
course made good to windward is therefore about **73 to 80 degrees off the true wind**, a little
worse than the frigate's.

### Speed

- **Hull speed.** For a displacement hull the practical top speed is about 1.34 × the square root
  of the waterline length in feet, in knots. For a 22.5 ft waterline that is **6.4 knots**. A
  loaded open boat reaches about 85 to 90 percent of it in a good breeze.
- **A period voyage.** After the *Bounty* mutiny (1789), Bligh sailed her 23 ft launch, 6 ft 9 in
  broad and 2 ft 9 in deep, about 3,600 nautical miles in 41 days with 19 men aboard, mostly
  before the south-east trade wind. That averages **3.7 knots** day and night, grossly
  overloaded (**Secondhand**: Pitcairn Islands Study Center and Royal Museums Greenwich; the
  average is my arithmetic). A properly loaded 25 ft cutter in daylight should do clearly
  better.
- **Modern replicas.** The Bantry Bay gigs (38 ft, three dipping lugs) are quoted at about
  10 knots under sail "in good conditions" and 6 knots under oars (**Secondhand**, Atlantic
  Challenge). They are half as long again as a cutter, which scales the speed down by about the
  square root of the length ratio, so roughly 8 knots for a 25 ft boat in the same conditions.
  The gig is also much finer and lighter for her length, so that is an upper bound.
- **Under oars.** Eight oars can drive a 25 ft cutter at about 4 knots for a short spell and
  2½ to 3 knots for an hour (**Estimate**, from the gig's 6 knots with ten oars on a finer hull).

**Estimate, speeds through the water for a 25 ft cutter with ten men, full sail unless stated:**

- **Force 2 (4–6 knots of wind):** close-hauled 1.5–2 knots; reaching 2.5–3; running 2–2.5.
  Rowing is as fast.
- **Force 3 (7–10 knots):** close-hauled 3–3.5; beam reach 4–4.5; broad reach 4–4.5; running
  3.5–4.
- **Force 4 (11–16 knots):** close-hauled 3.5–4.5; beam reach 5–5.5; broad reach 5–5.5; running
  4.5–5.
- **Force 5 (17–21 knots), one reef in the main:** close-hauled 4–4.5 with heavy leeway; beam
  reach 5.5–6; broad reach 5.5–6.5; running 5–6.
- **Force 6 and above:** two reefs in both lugs, or the double-reefed fore lug alone, wet and
  dangerous. (An earlier estimate here had the fore lug lowered and the main kept. The model
  shows why not: under the main lug alone all her sail is abaft her centre of lateral
  resistance, and she will not bear away. See `decisions.md`, 2026-12-06, C3b.) Boyd: "If it comes
  on to blow when you are detached, you will most probably be signalled to remain where you are
  till it moderates" (p. 375).

**Check on heel (Estimate).** With 22.5 m² of sail, a centre of effort 2.1 m up and the
stability above, a close-hauled cutter heels about 10 degrees in force 4 and about 20 degrees in
force 5 under full sail. That is why she reefs at force 5, as Steel's two reef bands allow.

**Tacking.** Each tack dips both lugs. **Estimate:** 20 seconds for a smart crew, 30 to 45 for
an average one, a minute or more for a poor one, losing most of her way and sometimes missing
stays and needing an oar to bring her round. Boyd's two descriptions of making sail, the smart
crew and the "nominal officer" whose sail "binds against the mast, and will not come down"
(pp. 369–370), are a ready model for the boat's crew quality.

### Can a cutter keep ahead of a frigate under topsails?

Only off the wind, and only in moderate breezes. In force 3 to 4 a frigate under topsails alone
makes about 5 to 7 knots on a reach, the cutter 4 to 5½. Close-hauled the cutter is slower still
and sags to leeward. So the frigate must slow down further: shiver or back the main topsail, or
carry only the fore topsail. That is already the master's task in `working-up.md`. In force 5
the cutter must reef, and the gap grows. In force 2 the cutter does relatively well, because
light airs barely move a frigate, and the boat can row.

**Implications for the course:** keep the boat's legs between a close reach and a broad reach
(about 70 to 140 degrees off the true wind), and run the station in force 3 to 4. That matches
the fallback already in the design: if the cutter is too slow, give this station a lighter wind.

## 4. Hoisting boats out and in

### The gear

- **Yard tackles.** A tackle hung from each lower yard-arm. Steel (1794, vol. 1, glossary):
  "composed of double and single blocks; the double blocks are spliced into the lower ends of
  pendents, and the single blocks are strapped, with hooks and thimbles: they are used to hoist
  the boats in or out." Lever adds that the yard-tackle pendents are "used for hoisting in the
  boats, provisions, &c. and when not wanted, are triced up to the Yard by a line called a
  Tricing Line". The lower yard, topped up and braced, becomes the jib of a crane.
- **Stay tackles.** Tackles hung from the fore and main stays (the ropes supporting each mast
  from forward), "for getting the provisions, &c. out of the fore and main hold, and for getting
  the boats in or out" (Steel, glossary). They lift the boat vertically over the deck. The yard
  tackle lifts it outboard; working the two against each other swings the boat across the
  ship's side. Brady: "haul over on the main stay, easing away the fore and main yards".
- **The triatic stay.** A span between the fore and main mastheads, with pendants hanging to
  plumb the bow and stern of the boat's chocks, to which the stay tackles hook (Luce, p. 250). It
  lets both ends of a long boat be lifted squarely over her stowage.
- **Burtons and lifts.** Extra tackles from the topmast head to the yard-arm, and the yard's
  lifts hauled taut, to carry the weight of the boat on the yard (Luce, pp. 248–249).
- **Slings.** Rope or chain slings in the boat's bow and stern, or ring-bolts in stem and stern
  post, for the tackle hooks (Steel 1794, p. 231; Luce, p. 252).
- **For heavy boats** the runner and tackles or a special launch purchase replaced the yard
  tackle (Boyd, pp. 288–289). A 25 ft cutter of about 750 kg needs only the yard and stay
  tackles.

### The sequence

Luce (1868, pp. 250–252) gives the fullest drill. It is American and 60 years late, but the
gear and order are the same as Steel's, so it is used here as a **secondhand** model. Brady
(1848, p. 152) gives a short version.

1. **Call the hands.** "When all hands are called to 'in' or 'out boats,' these men are to be
   ready at the ladders to go aloft when ordered, while a portion of the fore and main-topmen
   are stationed to clear away the booms for the reception of the boats, or in clearing away the
   boats to be hoisted out. Some of the boats' crew are stationed in the boats to pass out the
   oars, masts, sails, &c., to haul them alongside, and to be in readiness to hook the
   purchases." Each part of the ship had its station: forecastlemen at the fore yard tackle,
   fore-topmen at the fore stay tackle, quarter gunners at the main yard tackle, main-topmen at
   the main stay tackle.
2. **Rig the purchases.** "Lay aloft!", "Lay out!": men on the yards hook the burtons and secure
   the tackles as they are swayed up. "Trice up, brace in!": "the main-yard is braced up, the
   fore-yard in", the purchases go up to the yards, the triatic stay to the tops, and the yards
   are secured by lifts and burtons.
3. **Hook on.** The lower blocks of the yard and stay tackles are hooked to the slings and the
   hooks moused (lashed shut with a turn of yarn).
4. **Sway up.** "Man the yards!" (man the falls of the yard tackles), "Walk away with the
   yards!": the men walk aft along the deck with the fall, and the boat rises.
5. **Sway over.** "Turn with the yards! Man the stays! ... Walk away with the stays!" For
   hoisting out the order of yards and stays reverses: lift on the stays clear of the chocks,
   then haul on the yard tackles and ease the stays so the boat swings outboard.
6. **Lower away.** Both tackles are lowered together; for hoisting in, "she is landed on the
   chocks ... the carpenter and his mates being ready, as she is lowered, to place her properly".
7. **Unhook and clear.** In the water: "unhook the after tackle first" (Boyd, p. 389), so a ship
   with headway does not tow the boat stern-first. Then "Lay out! ... Square away!": the purchases
   come down, the yards are squared, the men come down from aloft.

For hoisting in, add before step 3: the boat comes alongside under the lee, "hauled up with a
rope from well forward, a careful hand steering her meanwhile, and the foremost tackle should be
hooked first"; the boat's crew go up the side except two to four boat-keepers; the plug is taken
out "the moment the boat leaves the water" to drain her (Boyd, p. 389); and on deck the gripes
are passed. Brady: "have a few hands in the boat to keep her clear of the ship's side".

**Davit boats** skip steps 2, 5 and most of 6. The boat already hangs outboard on two tackles.
Lowering: "have a boat rope from well forward, outside all; ship rudder and tiller, put the plug
in, and quarter ladders over; boat-keepers hold on by life-lines ... unhook the after tackle
first" (Boyd, pp. 388–389).

### How a boat came alongside to be hoisted in

Boyd (pp. 375–376) is the best account:

- "Before going alongside a vessel under weigh and hove to, observe if she have head or
  sternway, and in any case get the masts down before closing her; otherwise, if the bowman fail
  to catch hold, and the mast head be fouled, a capsize is nearly a certainty."
- "Wait until the ship has gathered headway, and then go alongside. ... Do not shove off during
  sternway, else the ship in settling to leeward and falling off will bring you under her bows,
  and with her stem and dolphin striker cut you down."
- Returning in a breeze: "either round to ahead, down masts, out oars and drop down; or else, if
  you have confidence, shoot up under the stern, and down masts before getting under the quarter
  boats".
- "The boat should be baled out, slings hooked, and otherwise prepared for hoisting, before
  reaching the ship."
- The side is the lee side. Brady: "Taking a boat in at sea.—Back the main-topsail, get the boat
  to leeward, secure the lower yards as before directed, and hoist her in. The boat coming in to
  leeward, tackles will be necessary to get her to windward sufficiently to lower away."

So the boat's officer's coded approach is: sail up to a position ahead and to leeward of the hove-to
ship, round to, lower masts and sails, out oars, pull or drift down to her lee side abreast the
main yard, throw or catch a bow rope, hook on forward then aft.

### Hove to, or with way on

- **Hove to was the rule.** Luce, "Hoisting in a launch at sea, by the wind": "brace aback the
  main-yard and secure it ... hoist it up to leeward ... Then fill away" (p. 252). Brady: "Back
  the main-topsail". Totten on lowering a boat for a man overboard: "Great care must be taken to
  lower the boat at the proper moment, as soon as the vessel's headway has sufficiently ceased,
  to insure the safety of the boat" (¶ 694a).
- **With way on it could be done, with special preparation.** Luce, "To hoist in boats at sea,
  having the wind aft": put the ship before the wind and take "a stout hawser from the port
  quarter ... to the stern of the launch", because "the moment the boat is freed from the
  resistance she meets with in moving through the water, she will surge forward with a violence
  in proportion to the velocity of the vessel, and not only endanger the yard and purchases, but
  also the rings to which the purchases are hooked". He says the USS *Constitution* did this in
  her chase by a British squadron in July 1812 (p. 253). Boyd warns the same of a stern boat:
  "the boat will suddenly fly forward, as she leaves the water" (p. 390).

### Sea state and danger

- Boyd (p. 289): "Merely tossing a boat out or in, during fine or previous to bad weather, is
  such a trifling operation, that it seems unaccountable why boats should be left in the water
  for any considerable period, especially at night; but it becomes a grave affair when a heavy
  launch is scending in a seaway from under the main-yard to the fore; and too many precautions
  can scarcely be taken." ("Scending" is a boat or ship pitching and surging up and down.)
- In a sea: hook the main yard tackle forward and the fore yard tackle aft, or pass guys from
  forward and aft outside everything; run in the guns and lower the ports; "If rolling, the boat
  is bound to the side as she rises by slip ropes from the ports" (Boyd, p. 289). For davit boats
  in a seaway, "cross the life lines, and have hook ropes fast to the slings from the ship through
  the ports well attended, so as to bind the boat as she rises to the side" (p. 389).
- An unsecured boat can damage the yard: Luce warns that boats are often "taken in with the yards
  very inadequately secured", though "a boat may be fully equal to striking an unsupported yard
  injuriously" (p. 253).
- Boats were stove against the side or a davit. *Atalante*'s jolly boat "struck against one of
  the stern davits, bilged and went down" (Hall). A hoisted boat that is not guyed can also strike
  the waist anchor stock or the fore rigging (Boyd, p. 289; Brady, p. 152).
- A man overboard in a gale is the limit case: Totten allows that "in a gale of wind with a heavy
  sea, or in a dark squally night" a captain may rightly refuse to lower a boat (¶ 697).

**Estimate of limits:** routine in force 0 to 4 and a slight to moderate sea; possible with care
in force 5; risky in force 6 (stove boats, men hurt); refused in force 7 and above. Way on at the
moment of hooking on or unhooking should be under about 1 knot; over 2 knots without the quarter
hawser risks the boat being dragged under or torn from the tackles.

### Men and time

**Men.** Luce's station bill puts the forecastlemen, both tops' men, the quarter gunners and the
mast men at the purchases, plus the boat's crew. A 750 kg cutter on a yard tackle of about four
parts needs perhaps 8 to 10 men walking away with each fall, a few on each stay tackle, a few
aloft, and boat-keepers. **Estimate: 35 to 45 men** for hoisting the cutter from the booms; 10 to
12 for a davit boat. The watch on deck of a frigate (about 100 men) can do it without calling all
hands.

**Times.** No period source gives a timed drill for hoisting a boat out or in. What there is:

- Luce (ch. XVIII, p. 333): "Three minutes from the time a boat is called away, till she is at the gangway,
  manned, is very good time." That is for a boat already in the water at the boom, in port.
- Melville's *White-Jacket* (1850), drawn from his service in the frigate *United States* in
  1843–44, for a man overboard: "'Clear away the cutters!' ... In less than three minutes the
  three boats were down" (**Secondhand**; a novel, but the routine is credible). Those boats hung
  at davits.
- Boyd calls tossing a boat in or out "a trifling operation" in fine weather (p. 289).
- Later Royal Navy drill times exist (fleet competitions in "out boats" were common by the 1860s)
  but I could not find a timed figure in any accessible source.

**Estimate, stage times for the 25 ft cutter from the booms, average crew, smooth water, ship
hove to.** Smart and poor crews in brackets. The reasoning: each stage is a handful of shouted
orders, a few men going aloft or a fall walked aft 20 to 30 m; and three minutes from "away"
to a manned boat at the gangway was "very good" for a boat already afloat.

Hoisting out:

- **Clear away** (cast off gripes and cover, clear the nest, send men aloft, purchases up, yards
  braced and secured): 3 minutes (2; 6).
- **Hook on** (yard and stay tackles to the slings, hooks moused): 40 seconds (30 s; 90 s).
- **Sway up** clear of the chocks and hammock nettings: 40 seconds (30 s; 90 s).
- **Sway out** over the side (stays eased, yard tackles taking her): 60 seconds (40 s; 2 min).
- **Lower** to the water and unhook, after tackle first: 45 seconds (30 s; 90 s).
- **Man the boat** (crew down the side, rudder shipped, masts stepped, lugs hoisted, shove off):
  2 minutes (1; 4).
- **Total, "hoist out the cutter" to the boat under sail:** about 8 minutes (5½; 16).
- The yards are squared and the purchases sent down while the boat makes sail; the frigate can
  fill and stand on once the boat is clear, about 1 minute after unhooking.

Hoisting in:

- **Approach and lie alongside** (boat rounds to, masts down, oars out, drops down to the lee
  side, bow rope caught): 2 minutes (1; 4). Depends on the boat officer's skill and the sea.
- **Rig the purchases** if they were sent down: 3 minutes (2; 6). Can be done while the boat
  approaches; if the frigate kept them triced up after hoisting out, skip this stage.
- **Hook on** forward then aft, crew up the side except the boat-keepers: 60 seconds (40 s;
  2 min).
- **Sway up** clear of the water and the side, plug out: 45 seconds (30 s; 90 s).
- **Sway in** over the deck (man the stays, ease the yards): 60 seconds (40 s; 2 min).
- **Lower into the chocks** and pass the gripes: 90 seconds (1; 3).
- **Total, from the boat alongside to stowed:** about 4½ minutes (3; 9); from the recall to
  stowed, add her sailing time to the ship.

From davits, for comparison (Estimate, after Melville):

- **Lower a quarter boat:** 1 to 1½ minutes from the order to the boat in the water and
  unhooked (smart 45 s; poor 3 minutes).
- **Hoist in to the davits:** 2 to 3 minutes from the boat alongside (smart 90 s; poor 5).

Sea-state multipliers (Estimate): ×1 in force 0–3, ×1.3 in force 4, ×1.7 in force 5, ×2.5 in
force 6, with a chance of damage rising from force 5 and with way on over 1 knot.

## 5. Boats under sail in service

- **Sounding and leading ahead.** At the Nile, the morning after the battle (2 August 1798),
  Captain Miller took the *Theseus* down on the French *Tonnant* "with the master sounding in a
  boat ahead" (*Logs*, vol. 2, p. 48). Another ship's log for 3 August: "Sent a boat with the master and
  sounded round the Bellerophon" (p. 29). Boyd describes an officer "with the cutters" sounding
  ahead and marking the line for a bower anchor at night with "flash pans or light" (p. 412).
  Nelson's boats are often said to have sounded and buoyed the channel at night before
  Copenhagen (1801) (**Unverified**: I did not check a source). The master sounded in person when
  it mattered; for routine boat duty the officer was a midshipman or master's mate. Glascock's
  and Luce's chapters on boat duty assume a midshipman in charge, and the boat's coxswain under
  him (Glascock, pp. 52–53; Boyd, p. 376).
- **Towing boats astern, and casting them adrift.** Steel (1794, vol. 2, "Naval Tactics") says
  disabled ships should be "towed out of the line by the boats of the fleet, which, for that very
  purpose, should always be hoisted out from each ship before the engagement begins". In the
  chase of the *Constitution*, July 1812, Broke's *Shannon* towed and finally "Cut our boats
  adrift, but all in vain; the Constitution sailed well and escaped" (Brighton, p. 135). The
  *Constitution*, by Luce's account, hoisted hers in with the wind aft rather than heave to.
  Boats were hoisted out in calms to tow ships apart (Hall, *Fragments*) and signals for "boats
  to tow" recur in the fleet logs (*Logs*, vol. 1, pp. 206, 212, 236).
- **Boats shot up on the booms.** Miller of the *Theseus* at the Nile had kept "three out of the
  way of shot during the action. Of those in, two were destroyed and the launch shot through"
  (*Logs*, vol. 2, p. 49). Another Nile log: "the barge shot through" (vol. 2, p. 14). On 1 June
  1794 the *Culloden* "hoisted out all our boats (except the launch which was shot through)" to
  save the crew of the sinking *Vengeur* (vol. 1, pp. 147–148).
- **Sailing a boat badly.** Boyd's portrait of the careless officer who lets his crew stand up,
  hoists the mizen first, gets the foresail aback, makes so much leeway he cannot weather the
  next ship, and then "crack on" until a reef is needed with no preparation (pp. 369–370), is a
  period view of what goes wrong and could drive the boat officer's failure modes.

## 6. Recommended figures for the game

The cutter (C3):

- **Length 25 ft (7.62 m), breadth 6 ft 10 in (2.08 m), depth 2 ft 8 in (0.81 m).** Sourced:
  Steel 1805, folio LVII.
- **Waterline length 6.9 m, waterline beam 1.85 m, draught 0.45 m, freeboard 0.5 m.** Estimate
  (section 2).
- **Empty weight 650 kg, plus 100 kg of gear; 1.6 t displacement with ten men.** Estimate from
  secondhand weights (Boyd 1860; Luce 1868).
- **Crew: a midshipman, a coxswain and 8 oarsmen.** Estimate (May's 8 oars for 20–26 ft,
  secondhand).
- **Rig: dipping lug fore, main lug, optional small sprit or standing lug mizen.** Sourced in
  outline (Steel 1794, p. 41; May, secondhand); the choice of a standing lug aft is the
  designer's.
- **Spars: main-mast 18 ft 9 in, fore-mast 16 ft 8 in, main-yard 9 ft 11 in, fore-yard 8 ft
  10 in, mizen-mast 11 ft 9 in.** Sourced proportions (Steel 1794, p. 41), applied by me.
- **Sail areas: main lug 12.5 m², fore lug 10 m², mizen 3.5 m²; two reefs to about 70 and 45
  percent.** Estimate from Steel's proportions and worked example (p. 137).
- **Centre of effort about 2.1 m above the waterline; fore lug about 2.0 m forward of amidships,
  main about 0.5 m aft, mizen about 3.3 m aft.** Estimate; tune by calibration.
- **Metacentric height about 0.8 m; swamping risk from about 20 degrees of heel.** Estimate.
- **Closest heading about 62 degrees off the true wind; leeway about 11 degrees in force 3–4 and
  17 degrees in force 5.** Estimate guided by Falconer (1780) and Smyth (1867).
- **Calibration targets, knots through the water:**
  - force 3: close-hauled 3.25, beam reach 4.25, running 3.75;
  - force 4: close-hauled 4.0, beam reach 5.25, broad reach 5.25, running 4.75;
  - force 5, one reef: close-hauled 4.25, beam reach 5.75, broad reach 6.0.
  All estimates, with about ±0.75 knot tolerance. Upper bound 6.4 knots (hull speed).
- **Sail limits:** full sail to force 4; one reef force 5; two reefs in force 6, in both lugs
  or in the fore lug alone with the main lowered; the boat should not be sent away above
  force 5. Estimate.
- **Under oars:** 4 knots for a short spell, 2.5 to 3 knots sustained. Estimate.
- **Tacking (dipping both lugs):** 20 s smart, 35 s average, 60 s or more poor, with a chance of
  missing stays for a poor crew. Estimate. (The first figure, for lugs dipped round the mast. The
  game's lugs are standing lugs, and T42 below supersedes it.)
- **Going about, T42 (ESTIMATE; the user, 2026-12-13: "you can always rotate out of irons" in a boat
  this size).** A tack takes 12 to 14 s in force 4 to 5, and about 17 s in force 2 to 3 and in
  force 6 under two reefs. That is timed from the helm going down until she lies within 10° of
  close-hauled on the other tack; "ready about" adds about 5 s before it. A wear takes 17 to
  21 s in force 4 to 6, and 29 to 35 s in force 2 to 3: she turns through about 236° against a
  tack's 124°, so it cannot be as quick at the same rate of turn. Hard over on a beam reach she
  turns on a circle 2.3 to 2.8 of her lengths across (18 to 21 m). Her tactical diameter, the
  ground she makes square to her old course by the time she has turned 180°, is 3 to 5 lengths,
  more at speed. She never lies head to wind with no way for more than a few seconds. All of
  this is measured in the game (`test/crew/boat-going-about.test.ts`). The reasoning:
  - Her hands sit at their stations, so the helm goes down at the word. The fore lug's sheet is
    held as she passes the wind, and is pushed aback by hand to pay her head off. The main
    sheet is let fly once she is head to wind, so the main lug does not hold her head up. With
    sternway on her the helm is shifted.
  - With under three knots of way, two oars help her head round: the bow oar pulled on one side
    and the stroke oar backed on the other. Each man puts about 200 N on his blade about 3 m
    from her middle, about 1,200 N·m between them. Against the water's resistance to her
    turning, that holds her at 6 to 7° a second with no way on her. It is the "little motor" the
    user offered, which historically was the oars.
  - In a gybe the lugs go across with the wind in one swing. Eased across at the sheets' rate,
    they lay aback for some seconds and stopped her.
  - The turning circle is her rudder's, unchanged: about 10° a second hard over at four knots
    (the class's note).
  - A boat that does lie in irons (headed with no way, not going about) has her oars out after
    3 s, not the 20 s of T41.
- **The sea, T42 (ESTIMATE; the user, 2026-12-13: "The issue with these boats is heavy seas and
  being swamped: they are open boats").** One rule, `seaRisk` in `src/orders/boat-officer.ts`:
  - A boat away and manned is at risk from force 6. That is the force in which she carries her
    last reef, and hoisting a boat out is risky (section 4).
  - (Superseded by T44: running before the sea no longer puts her at risk from force 5. The user
    holds it her safest heading; see below.)
  - An empty boat in tow (T36) is at risk from force 5 as well, because nobody is in her to bail
    or to meet the sea. This is T36's figure, now read through the same rule.
  - While she is at risk the hoisting's dice for the sea are thrown for her once each half hour:
    one in ten in force 5, one in three in force 6 or more.
  - Her officer acts before it comes to that. As soon as she is at risk by the mean wind, he
    gives up his errand, makes for the ship and hoists signal 71, "too much sea for the boat: I
    am returning to you". He has already reefed by his plan as the wind rose.
  - Swamped, she lies with her gunwale awash while her people bail her out, for 300 s: a ton or
    two of water, eight men with buckets and the bailer, and the sea coming aboard as they work.
    Her errand is lost. Each of her people is lost with a chance of 1 in 20: they are thrown out
    as she fills, and most hold on to her gunwale, for she floats. The lost are counted with
    the ship's killed. Then she comes back to the ship.
  - No period figure was found for any of these.
- **The signal of distress, T44 (sources below; that a boat flew it is an ESTIMATE).** A boat at
  risk hoists her ensign union down. The period's signal of distress was something unusual
  displayed with the ensign:
  - Vice-Admiral Arbuthnot's "Additional Signals for the North American Station" (as quoted in
    Hilary Mead, *Sea Flags*, 1938): "When any ship is in distress she will hoist her Ensign,
    Union downwards."
  - A pocket book of "Signals to be made by One Man", which Mead dates to the very beginning of
    the nineteenth century: the ensign at the peak end, union down, "the ship to be in a sinking
    state"; the ensign at the main with the fly fastened, "the greatest distress".
  - Earlier and alongside it, the waft or wheft: an ensign stopped or knotted. Lord Howe's
    *Signals and Instructions* (1776) makes a wheft "by stopping the Head-part of the Flag only,
    and leaving the Fly loose", and uses one at the fore topgallant masthead, with two guns, for a
    ship needing another's attendance into port. Falconer's *Dictionary of the Marine* (1780,
    "WAFT") gives the waft's commonest use as summoning a ship's boats off from the shore.
  - Guns fired as a signal of distress are in Howe's book and later codes. A boat has no gun.
  The game uses the ensign union down: a boat carried an ensign at her stern, and the waft is
  already the game's recall (the cutter's pendant over a weft), so a knotted ensign would read
  as that. No source names a ship's boat making any of these signals. Sources: the Flags of the
  World page "Flags flown upside down" (fotw.info/flags/xf-flip.html, quoting Mead, Howe, Perrin
  and Gordon); Falconer, *An Universal Dictionary of the Marine*, 1780 edition, "WAFT".
- **Her officer's judgement in a dangerous sea, T44 (ESTIMATE; the user, 2026-12-14: "beating up
  to the ship would be more dangerous than running down to the prize ship or just into the
  weather ... the worst strategic option being 'run down with the wind' but if all other options
  are too dangerous, then that's the one he has to choose").** `seaRoute` in
  `src/orders/boat-officer.ts`:
  - Her heading to the sea multiplies the sea's dice (`seaFactor`): 1.5 beating into it (nearer
    the wind than 80°: she ships it green over the bow at every plunge), 1 on a reach (T42's
    figure, the seas on her beam), 0.5 running before it (more than 135° off the wind, slowly,
    rising to the seas).
  - A route's danger is the chance of her swamping on the way: her time at risk at 4 knots on a
    reach or 3 running, a throw each half hour. A route that would have her beat into the sea is
    not taken.
  - Of the ship and our prizes, he makes for the least dangerous shelter, the ship before a prize
    when equal, if its danger is not over 0.3 (`TOO_DANGEROUS`). In force 6 or more that is the
    ship or a prize within about a mile and two thirds on a reach, or two and three quarters
    downwind.
  - Otherwise he runs before the sea, the last choice, under the double-reefed fore lug: the least
    sail that keeps her ahead of the seas and answering her helm (under bare poles she would
    broach). No period drogue for a ship's boat was found, so none is used.
  - At a prize, within 40 m of her lee side a line is hove to him: she is taken in tow astern of
    the prize, and her people go aboard. In tow under a prize she is not thrown for.
  - The sea gone down below force 6, his signal comes down and he makes for the ship.

The frigate's part:

- **Station-keeping:** the frigate needs topsails only, often with the main topsail shivering or
  backed, to hold two cables astern of the cutter in force 3 to 4. Estimate.
- **Course design:** keep the cutter's legs between about 70 and 140 degrees off the true wind;
  avoid long beats. Estimate.

Hoisting out and in (C4), average crew, smooth water, ship hove to (estimates; smart and poor in
brackets):

- **Hoist out from the booms, to the boat under sail:** clear away 180 s (120; 360); hook on
  40 s (30; 90); sway up 40 s (30; 90); sway out 60 s (40; 120); lower and unhook 45 s (30; 90);
  man the boat and make sail 120 s (60; 240). Total about 8 minutes (5½; 16).
- **Hoist in to the booms, from the boat alongside:** hook on 60 s (40; 120); sway up 45 s (30;
  90); sway in 60 s (40; 120); lower into the chocks and gripe 90 s (60; 180). Total about
  4½ minutes (3; 9). Add 180 s (120; 360) to rig the purchases if they were sent down, and about
  120 s (60; 240) for the boat's own approach.
- **From davits:** lower 75 s (45; 180); hoist in 150 s (90; 300). The game (T35) adds manning the
  boat, 120 s as from the booms, to the lowering, and splits the hoisting in as hook on 45 s, hoist up
  60 s and secure at the davits 45 s (Estimate).
- **Men:** 35 to 45 from the booms, 10 to 12 at davits. Estimate.
- **Way on:** under 1 knot to hook on or unhook; over 2 knots, the boat is liable to be dragged
  or torn from the tackles unless a quarter hawser is rigged (the special case in Luce). Sourced
  in kind (Luce, Boyd, Totten); thresholds estimated.
- **Sea state:** time multipliers ×1 (force 0–3), ×1.3 (force 4), ×1.7 (force 5), ×2.5 (force
  6); damage possible from force 5, likely in force 6; refused in force 7. Estimate.
- **Sent from tow (T36), a boat towed astern rigged and empty:** haul her up alongside on her painter
  and boat rope, 30 to 60 s (the line hauled in at about a metre a second, out to the lee quarter and
  up the side to abreast the main mast: about 35 s for the sloop); her crew and the prize crew down
  the side by the man ropes, 30 s (20; 60), lengthened by the sea as the hoisting is; then making sail
  and casting off as from the boat rope, about 25 s for the cutter in force 3 (measured in the game).
  About 1½ minutes in all, against about 3 from davits and 8 from the booms. **ESTIMATE**: no period
  figure was found. The reasoning: the "man the boat" stage of hoisting out (120 s) includes stepping
  the masts and shipping the rudder, done before she is veered astern, so only the men remain. Hauled
  up only with two knots or less on the ship, as for any boat coming alongside (Luce, Boyd: with more
  she is liable to be dragged or torn from her fastenings).
- **Towed astern:** a little drag (about 200 N at five knots for the cutter, from her wetted hull with
  its wave-making and her sheering on the painter; about 0.06 m² as a drag area, a longer or shorter
  boat by her length squared); in force 5 or more she may swamp or her painter part, at the hoisting's
  sea chance once in each half hour. **ESTIMATE.**
- **Approach rule for the boat's officer:** come up ahead and to leeward, round to, lower masts,
  drop down under the lee on oars, catch the bow rope, hook on forward first; never go alongside
  while the ship has sternway. Sourced (Boyd 1860, pp. 375–376, 389; Brady 1848, p. 153).

## Open questions and contradictions

- **The establishment is not sourced from an Admiralty list.** The 25 ft first cutter fits
  Steel's sizes and the 1805 search excerpts, but the *Amethyst* excerpt gives frigate cutters of
  18 to 24 ft. May or Lavery would settle it.
- **Booms or davits.** The design hoists the cutter from the booms with yard and stay tackles.
  By 1805 a frigate may well have hung a cutter at the quarter davits, which would cut the
  hoisting-out time from about 8 minutes to under 2 and make the exercise mostly about the
  sailing. The booms make the better exercise; the davits are probably the more common practice
  for a boat sent away briefly.
- **Two masts or three.** Steel's lug proportions include a mizen with a sprit and outrigger; May
  describes the cutter as two-masted (dipping lug fore, sprit or standing lug mizen). Whether the
  game's cutter is two lugs, or two lugs and a mizen, is a choice.
- **Dipping or standing lugs.** A dipping lug on both masts makes every tack a crew evolution; a
  standing lug aft makes the boat simpler. The period evidence is thin.
- **No measured speeds.** The calibration targets are reasoned, not recorded. If the cutter turns
  out too slow to lead in the station's wind, the design's fallback (a lighter wind) applies.
- **No timed hoisting drills before about 1850.** The stage times are estimates. A Times report
  or an RN station bill with "out boats" times would replace them.
- **Lever's *Sheet Anchor*** (the 1827 printing on disk) has no section on hoisting boats, only
  the yard-tackle pendents' use. The figures for that section, if any, were not in the OCR text.
