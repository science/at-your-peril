# First Command: a Brig-Sloop, a French Brig, a Lugger and a Chasse-Marée, 1805–1808

Researched 2026-12-09 for the game's first career level. The player is a newly made commander in
a Royal Navy brig-sloop, attacking a small French coastal convoy off Brittany in about 1805–1808:
a French navy brig as escort, an armed lugger, and a merchant chasse-marée. Each vessel will be
built as a calibrated ship class, as the Apollo, the Thames and the 25 ft cutter were. So this note
looks for the figures a class file and its calibration targets need (compare
`src/ship/classes/thames.ts` and `src/trials/targets.ts`): length, beam, burthen, displacement,
draught, sails and their centres of effort, spars, guns by deck with their ports, complement,
boats, and speeds on each point of sail.

It does not repeat what is already in the repository:

- `docs/references/gunnery.md`: ranges of the long 32-, 24- and 18-pounders and of the British
  carronades (section 4.3), Falconer's men per gun and the height of ports above the water
  (addendum D2, sections 1 and 6), and the Froude scaling used for the Thames
  (addendum D7).
- `docs/references/ships-boats.md`: the lug rig of a ship's cutter (dipping and standing lugs,
  Steel's lug-boat proportions), how close a lug boat lies to the wind, boat establishments.
- `docs/references/sailing-models.md`: the heavy frigate's targets, Beaufort's sail table,
  studding sails, and the leeway rule.

How to read this note (the same convention as the others):

- **Sourced** means I read the passage myself and give the page, plate or URL.
- **Secondary** means a modern book or web page I read, whose own sources I did not check. Most
  class figures here are Rif Winfield's or Winfield and Roberts's, read through Wikipedia or
  threedecks.org, which cite them; I did not have the books.
- **Unverified** means seen only in a search summary or catalogue abstract.
- **Inference** or **estimate** means my own reasoning or arithmetic, with the method given.
- **Not found** means I looked and found nothing. No gap is filled from memory.

Sections 2, 3, 4 and 6 draw partly on pages read by research subagents for this note, each of
which reported its sources page by page; where I re-read a page myself it is said. Section 1 and
the Steel tables I read myself.

Two period terms used throughout. **Tons burthen** (written "bm", builder's measurement) is a
measure of a hull's size computed from its keel length and breadth, not its weight; a ship's
displacement (its true weight) is a different and usually larger number. **Gundeck length** is
the length of the deck that carries the guns, from the inside of the stem to the inside of the
sternpost; it is the length the Royal Navy quoted, and it is close to the waterline length.

---

## 1. The Cruizer-class brig-sloop (Royal Navy, 18 guns, from 1797)

A **brig-sloop** is a sloop of war (a warship commanded by a commander rather than a post
captain, below the rated ships) rigged as a **brig**: two masts, both square-rigged, with a large
fore-and-aft sail on the main mast spread by a gaff above and a boom below. The Cruizer class was
the most numerous class of warship the Royal Navy ever built under sail.

### 1.1 Design, numbers, ships

- **Designer and date.** Sir William Rule, Surveyor of the Navy. The prototype *Cruizer* was
  ordered 19 December 1796 and launched by Stephen Teague at Ipswich on 20 December 1797
  (Secondary: Wikipedia, "HMS Cruizer (1797)", citing Winfield 2008, p. 282). The design beat a
  rival by Sir John Henslow (Wikipedia, "Cruizer-class brig-sloop").
- **Numbers.** Threedecks lists 105 ships of the class launched 1797 to 1815; Wikipedia's class
  article gives 110 ordered, including two completed as ship-sloops and three cancelled, and
  elsewhere 106 built. The ships were built in large numbers from 1803 to 1809: the NMM's framing
  plan ZAZ4140 (dated 1 December 1802) lists 72 of them, all launched 1803–1809, and notes six
  built of fir, *Raven*, *Saracen*, *Beagle*, *Harrier*, *Elk* and *Reindeer*, all of 1804
  (Sourced: RMG catalogue entry, rmgc-object-83931).
- **The ship-rigged twin.** *Snake* and *Victor* were the same hull with three masts as
  ship-sloops (Sourced: RMG plan ZAZ4574, rmgc-object-84365, "altered in March 1797" for them).
- **Ships on the French Atlantic coast** (the game will use an invented name):
  - *Doterel* (1808): "Action at Sables d'Olonne", February 1809, on the Vendée coast (Secondary:
    threedecks, ship 3953). That is the action of 24 February 1809, when Stopford's squadron drove
    three French frigates ashore.
  - *Beagle* (1804): captured French privateers in the Channel in 1808–1809; a reader's note on
    threedecks puts her at the Basque Roads (off Rochefort) in April 1809, which the page itself
    does not confirm (Secondary: threedecks, ship 3254).
  - *Foxhound* (1806) took the chasse-marée *Susanne* on 28 June 1808 (Unverified: search summary
    of shipindex/Wikipedia; place not given).
  - **Not found:** a documented action between a Cruizer-class brig and a French brig escorting a
    coastal convoy off Brittany. The class's best-known fights with French brigs were elsewhere:
    *Carnation* taken by the brig *Palinure* in the West Indies, 3 October 1808, and *Alacrity*
    taken by *Abeille* off Bastia, 26 May 1811 (section 2.4).

### 1.2 Dimensions and tonnage

The draught (plan) of 1797 carries a table of "Dimensions, Number & Nature of Guns" (Sourced:
read from the image of RMG plan ZAZ4574, `collections.rmg.co.uk/media/2/438/536/j4871.jpg`,
signed by Henslow and Rule; the threedecks class page, Winfield's figures, agrees):

- **Length on the range of the deck (gundeck):** 100 ft 0 in (30.48 m).
- **Keel for tonnage:** 77 ft 3½ in (23.56 m).
- **Breadth extreme:** 30 ft 6 in (9.30 m). **Breadth moulded** (inside the planking): 30 ft 0 in.
- **Depth in hold:** 12 ft 9 in (3.89 m).
- **Burthen:** 382 41/94 tons.
- **As built, ship by ship** (Secondary, Winfield via Wikipedia and threedecks): *Beagle* 100 ft 0
  in × 30 ft 6¼ in, 382 90/94 bm; *Doterel* 100 ft 2 in × 30 ft 8 in, depth 12 ft 10 in, 386 11/94
  bm; *Pelican* (1812) 100 ft × 30 ft 9 in, 385 41/94 bm; *Epervier* (1812) 100 ft 5 in × 30 ft
  8½ in, 389 68/94 bm. The ships came out of the yards within a few inches and a few tons of the
  design.
- **The hull's form.** The Wikipedia class article calls the hull "exceeding fine", with "a noted
  deadrise amidships and a sharp sheer" (Secondary, uncited sentence). **Deadrise** is the rise of
  the bottom from the keel outward: a sharp V rather than a flat floor, which makes a fast but
  tender hull with little room for stores. The plan's body sections (the end-on view) show this V
  (Sourced, from the image).

**Draught.** Winfield records the draught of several ships, apparently as measured at launch or
first fitting; Wikipedia's infoboxes copy them under the labels "laden/unladen", which reads like
a misreading of "forward/aft":

- *Reindeer* (1804): 5 ft 3 in forward, 10 ft 6 in aft (Secondary: Wikipedia, citing Winfield
  2008, p. 294).
- *Pelican* (1812): 6 ft 6 in and 11 ft 1 in (Secondary: Wikipedia, citing Winfield pp. 301–2).
- *Grasshopper* (1806): 6 ft 6 in and 10 ft 6 in; *Emulous* (1806): 6 ft 10 in and 11 ft 0 in;
  *Leveret* (1806): 6 ft 8 in and 10 ft 0 in (Unverified: Wikipedia infoboxes as summarised in a
  search).
- **Inference.** These are light draughts with the keel deeply raked: about 5 ft more water aft
  than forward. Stored for sea, with guns, water, provisions and ballast, she would float perhaps
  1½ to 3 ft deeper. **Estimate for the class file: 10 ft forward, 12½ ft aft, about 11¼ ft
  (3.4 m) mean, at sea.** Steel's rule that a sloop's port sills stand 4 to 5 ft above the water
  (gunnery.md, addendum D2, 1.1) is consistent with this.

**Displacement. Not found.** Estimates:

- **By form (inference).** Waterline about 90 ft (27.4 m; the gundeck less the rake of stem and
  stern), waterline beam about 29 ft (8.8 m), mean draught 3.4 m, and a block coefficient (the
  fraction of the enclosing box the hull fills) of 0.45 to 0.50 for a fine, sharp-floored hull:
  27.4 × 8.8 × 3.4 × (0.45 to 0.50) × 1.025 t/m³ = **about 375 to 420 tonnes**.
- **By the French brigs (section 2).** Winfield and Roberts give the French 16-gun brigs a laden
  displacement of 290 to 374 tonnes for 320 to 343 tons burthen, a ratio of 0.9 to 1.1. Applied to
  382 bm that is 345 to 420 tonnes.
- **For the class file: about 420 tonnes at sea (ESTIMATE),** to be checked against the heel
  target at calibration. The game's frigates use 1.4 times their burthen; the brig's sharp floor
  argues for less.

### 1.3 Armament, ports and men

- **Armament.** The 1797 plan's table reads "to carry 16 — 32 [pdr] Carronades, 2 — 6 [pdr] Guns,
  18" (Sourced, from the image). Threedecks and Winfield agree: 16 × 32-pounder carronades on the
  single (upper) deck and 2 long 6-pounders as bow chasers, a broadside of 262 lb. The prototype
  was first armed with 18 long 6-pounders and then given the carronades (Secondary: Wikipedia,
  "HMS Cruizer (1797)"). Older or weaker ships were later given 24-pounder carronades instead:
  *Reindeer* by 1814 carried 16 × 24-pounder carronades, 2 × 6-pounders and a 12-pounder carronade
  boat gun "because of her age and weakness" (Secondary: Wikipedia, citing James 1837, vol. 6, pp.
  428–32). For 1805–1808 the 32-pounder carronade is right.
- **Why the 24s (T99, a first search 2026-12-18).** The sources found give the reason as the hull,
  not the sailing. The Diligence class's 32-pounder carronades "proved too heavy for these
  vessels", and most were given 24s (Secondary: Wikipedia, "Diligence-class brig-sloop"). The
  *Reindeer* had 24s "because of her age and weakness" (above). Neither source says how the
  weight showed: strained frames, opened seams and leaks, or the side worked by the recoil, are
  the likely ways. No period figure for it was found. The model's own weighing (T99) makes the
  swap worth under a tenth of a knot and a tenth of a degree of heel, with the shot counted she is
  a little less stiff. So a choice of 24s that mattered at sea would rest on the hull's strength
  over a commission (strain, leaks, a weaker ship as she ages), not on her speed or stiffness in a
  single fight. Unverified beyond these two secondary sources; Admiralty letters or the class's
  history in Winfield would be the next to read.
- **A carronade** is a short, light, large-bore iron gun on a slide mounting, firing a heavy ball
  with a small charge. It hits very hard at short range and is weak at long range. Its ranges are in
  gunnery.md, 4.3, with Douglas's warning that the 1798 table overrates it; section 6 below adds the
  corrected table.
- **Ports (inference from the plan's image, which is only 1280 pixels wide).** The profile shows
  **ten gunports a side** on the single flush deck, about 9 ft apart (a scale of about 22.6 pixels
  to the foot in the enlarged image), the aftmost about 12 ft forward of the stern end of the deck
  and the foremost about 6 ft from the stem. In midships terms, the ports run from about 38 ft
  (11.6 m) abaft amidships to about 44 ft (13.4 m) forward. Eighteen guns in twenty ports leaves a
  spare pair, which suits the two long 6-pounders being shifted between a bow port and the
  broadside. Between the gunports the plan shows small square ports low in the side: **sweep
  ports**, for long oars. Brig-sloops did row: *Reindeer*'s crew worked the sweeps for about six
  hours in a chase in 1805 (Secondary: Wikipedia, citing London Gazette 15870). A larger copy of
  the plan (RMG ZAZ4574, or ZAZ4575, the deck plan) would fix the ports' places exactly.
- **Height of the sills: estimate 4½ ft above the water amidships**, by Steel's rule for sloops,
  "from four to five feet" (gunnery.md, addendum D2, 1.1). Height of a carronade port's sill above
  the deck: not found; about 2 ft is an estimate.
- **Complement: 121** (the 1797 plan's establishment, Winfield and threedecks). Marines: 15 before
  1808, 20 from 1808, under a sergeant, with no marine officer (Secondary: Wikipedia, class
  article).
- **Men at the guns (inference).** With one side manned: 8 carronades at 4 to 6 men (gunnery.md,
  addendum D2, section 6; Griffiths, 1856, allows 7 for a 17 cwt 32-pounder carronade) and one long
  6-pounder at 5 (Falconer) is 40 to 60 men, leaving 60 or more for the sails, the helm, the
  marines and the powder.

### 1.4 Masts and spars

**Not found:** the class's own masting warrant, or Lees's figures for it. A ship-modelling forum
summary says no definitive spar list or sail plan is known for the class (Unverified).

**Steel's table for a navy brig (Sourced).** Steel, *The Elements and Practice of Rigging and
Seamanship* (1794), vol. 1, p. 50, "Dimensions of Masts and Yards in the Royal Navy", column
"Brigs of 200 Tons", read from the page image (archive.org item
`bim_eighteenth-century_the-elements-and-practic_steel-david_1794_1`, leaf 67). Under the column
Steel gives his rule: "The Depth in Hold is added to the Length and Breadth, and ½ is the Length of
the Main Mast. Brigs may be masted by this Proportion." The "length" is the length of the deck and
the breadth the extreme breadth (his note for cutters in the next column says so).

Steel's brig of 200 tons, length by diameter (in inches):

- Main mast 56 ft 0 in × 19; main topmast 31 ft 0 in × 10; main topgallant mast 23 ft 6 in × 6¼
  (the topgallant and royal masts in one spar, since the royal-mast line is blank).
- Fore mast 49 ft 0 in × 17; fore topmast 31 ft 0 in × 10; fore topgallant mast 23 ft 6 in × 6¼.
- Main yard 42 ft 0 in × 9¾; main topsail yard 31 ft 6 in × 7; main topgallant yard 23 ft 6 in ×
  5; main royal yard 15 ft 9 in × 3½.
- Fore yard 42 ft 0 in × 9¾ (the same as the main); fore topsail yard 31 ft 6 in × 7; fore
  topgallant yard 23 ft 6 in × 5; fore royal yard 15 ft 0 in × 3½.
- Bowsprit 34 ft 0 in × 17; spritsail yard 31 ft 6 in × 7; jib boom 24 ft 0 in × 7; sprit
  topsail yard 23 ft 6 in × 5.
- Main boom 45 ft 0 in × 10½; gaff 28 ft 0 in × 7¼.
- Lower studding-sail boom 23 ft 6 in × 4¾, its yard 13 ft 6 in × 2¾; topmast studding-sail booms
  21 ft 0 in × 4⅛, yards 12 ft 0 in × 2½; topgallant studding-sail booms 11 ft 9 in × 2¼, yards
  6 ft 9 in × 2. (Each pair of booms is listed for both the main and the fore; the lower studding
  sail is on the fore.)
- Ensign staff 20 ft × 3½; jack staff 10 ft × 2½.

Steel's brig rule for diameters (p. 44, read in the OCR): "The main-mast of brigs to be one inch
to every [yard] in length, and the foremast [a fraction lost in the OCR] of the diameter of the
main-mast." The table bears this out: 56 ft is 18.7 yards and the mast is 19 in.

**Applied to the Cruizer (inference).** Steel's rule gives her main mast as (100 + 30½ + 12¾) / 2 =
**71 ft 7½ in (21.8 m)**, 1.28 times his 200-ton brig's. Scaling every spar of his table by the same
ratio:

- Main mast 71.6 ft (21.8 m), about 24 in; fore mast 62.7 ft (19.1 m).
- Topmasts 39.6 ft (12.1 m); topgallant masts with royal poles 30.1 ft (9.2 m).
- Main and fore yards 53.7 ft (16.4 m); topsail yards 40.3 ft (12.3 m); topgallant yards 30.1 ft
  (9.2 m); royal yards 20.1 ft (main) and 19.2 ft (fore) (6.1 and 5.9 m).
- Bowsprit 43.5 ft (13.3 m); jib boom 30.7 ft (9.4 m).
- Main boom 57.6 ft (17.5 m); gaff 35.8 ft (10.9 m).
- Lower studding-sail boom 30.1 ft, yard 17.3 ft; topmast studding-sail booms 26.9 ft, yards 15.3
  ft; topgallant studding-sail booms 15.0 ft, yards 8.6 ft.
- A cross-check from the same page: Steel's 20-gun ship of 429 tons has a main mast of 72 ft 0 in,
  and his ship-sloop of 300 tons 63 ft 0 in. The Cruizer, at 382 tons, falls between them.
- A second cross-check: the American lake brig *Niagara* of 1813 (110 ft 8 in between
  perpendiculars, 32 ft beam, 492 tons burthen) had masts of 113 ft 4 in and 118 ft 4 in overall
  (Secondary: Wikipedia, "USS Niagara (1813)", citing Magoc 2001, p. 40). Those heights are from
  heel to truck, lower mast, topmast and topgallant together. For the Cruizer the same sum is about
  71.6 + 39.6 + 30.1 less two overlaps of about 9 ft each, roughly 123 ft: the same size.

**Where the masts stand.** Steel (1794), vol. 1, p. 2 (Sourced, from the page image, leaf 19):
"Brigs, or vessels with two masts, have the main-mast placed about two-thirds of their whole length
abaft the head of the stem, and the foremast three twentieths of the above length. The main-mast
inclines aft at the head, from a perpendicular with the keel, three quarters of an inch in every
yard of its length; the foremast a full eighth part of an inch in every yard of its length." On a
100 ft deck that puts the fore mast about 15 ft abaft the stem, **35 ft (10.7 m) forward of
amidships**, and the main mast about 67 ft abaft the stem, **17 ft (5.1 m) abaft amidships**. The
1797 plan's two brig masts, read from the image, stand about 17 ft and 63 ft from the stem, which
agrees within the accuracy of the picture. (The plan also carries red mast positions for the
three-masted *Snake* and green alterations for *Victor*; they are not the brig's.)

**Inference: the boom overhangs the stern.** A 57½ ft main boom on a mast 33 ft from the taffrail
reaches about 24 ft beyond the stern. Large overhangs were usual in brigs, but this one should be
checked against a sail plan before it is modelled; it matters for the boom mainsail's centre of
effort and for gybing.

### 1.5 Sails

**What a navy brig set (Sourced).** Steel (1794), vol. 1, the introduction to sail-making: "The
sails of a brig with 2 masts are also similar to those on the main and fore masts of a ship,
excepting the main sail, which is set in the plane of her keel, and is extended by a gaff at the
head and a boom at the foot; the foremost leech being fastened by hoops round the main-mast." His
navy table (above) gives each mast a course yard, topsail, topgallant and royal yard, a bowsprit
with jib boom, and studding-sail booms on the fore yard and on both topsail and topgallant yards.
So the sails are:

- **Fore mast:** fore course (the lowest square sail), fore topsail, fore topgallant, fore royal;
  fore lower, topmast and topgallant studding sails (narrow extra sails set outside the square
  sails' edges on light booms, in fair winds).
- **Main mast:** a square main course on the main yard (Steel's table gives a main yard as long as
  the fore yard; **inference**: it was set over the boom, its foot well above the deck), main
  topsail, topgallant and royal; main topmast and topgallant studding sails.
- **The boom mainsail** (Steel calls it the brig's mainsail): fore-and-aft, on the main mast, gaff
  and boom. It does the work of a frigate's spanker but is much larger.
- **Head sails:** fore topmast staysail and jib, probably a flying jib on the jib boom
  (estimate). Steel's table still lists a spritsail yard under the bowsprit, a square sail of the
  older kind, rarely set by this date (inference).
- **Staysails between the masts:** main staysail and main topmast staysail, perhaps a main
  topgallant staysail (estimate).

**Steel's brig's mainsail (Sourced, vol. 1, p. 119, read in the OCR):** canvas No. 5 or 6. "The
fore-leech is in depth nearly the length of the main-mast from the under part of the hounds to the
boom ... The depth of the after-leech is about one-third more than the depth of the fore-leech. The
head is bent to the gaff, and spreads within 9 inches of the cleats on the outer end; and the foot
is extended by the boom ... and spreads within 18 inches of the sheave-hole at the outer end." It
"has three reef-bands ... parallel to the foot. The upper one is nearly half way up the
fore-leech", and sometimes a "balance-reef" from the forward upper corner to the upper reef on the
after edge. (The **hounds** are the shoulders near the head of the lower mast on which the
rigging rests.)

**Sail areas: not found** for any brig of the class. **Estimates** from the scaled spars above,
for the class file and its calibration. Square sails are taken as trapezia whose head spreads 0.9
of its yard and whose foot spreads 0.9 of the yard below (0.95 of its own yard for a course); a
course's depth as 0.55 of its yard (shallow, to clear the boom and the boats); topsail and
topgallant depths as the distance between their yards when hoisted:

- Main course about 135 m²; fore course about 125 m².
- Main and fore topsails about 115 m² each (head 11.1 m, foot 14.7 m, depth 9 m).
- Topgallants about 58 m² each; royals about 20 m² each.
- **Boom mainsail about 200 m²** by Steel's own rules: foot 17.1 m, head 10.7 m, luff 13 m (the
  lower mast above the boom), after leech a third longer, 17.3 m, which puts the gaff about 16°
  above the horizontal.
- Head sails, jib and fore topmast staysail together, about 90 m²; staysails between the masts
  about 75 m² (rough estimates).
- **Total plain sail about 1,000 m²,** studding sails extra (each topmast studding sail perhaps a
  third of its topsail, as in `apollo.ts`).
- **Cross-checks.** The lake brig *Niagara*, about 10% longer, set 12,665 sq ft (1,177 m²) on two
  masts (Secondary: Wikipedia, citing Magoc 2001, p. 40); scaled by the square of the length that
  is about 960 m². The French brigs of section 2 are given 750 m² (Secondary: Wikipedia, uncited).
  Sail area against displacement to the two-thirds power is about 18 here and about 16.5 for the
  game's Apollo: a brig was more heavily canvassed than a frigate, as she should be.

**Centres of effort (estimates).** Fore and aft, measured from amidships: fore mast sails at +10.7
m; main mast square sails at −5.1 m; boom mainsail about −12 m (its centre about 6.8 m abaft the
mast); head sails about +17 m; main staysails about +3 m. Heights above the waterline, taking the
deck about 1 m above the water amidships, the lower masts housed about 4.1 m below the deck, and
mastheads (the overlap with the mast above) of about 2.5 m: main course about 11 m, main topsail
about 19.5 m, main topgallant about 27 m, main royal about 32 m; fore course about 9 m, fore
topsail about 17.5 m, fore topgallant about 25 m, fore royal about 30 m; boom mainsail about 10.5
m. As with the Apollo, these are to be set finally by calibration, so that she carries a little
weather helm close-hauled in force 5.

### 1.6 Boats

- **Not found:** the establishment of boats for an 18-gun brig-sloop.
- The NMM's model of an 18-gun brig of about 1810, "probably" a Cruizer, shows "a pair of boats
  slung from davits" at the quarters (Sourced: RMG catalogue, SLR0348, rmgc-object-66309; the model
  is to 1:48 and the catalogue gives the ship as 100 ft on the gundeck, 31 ft beam, 384 tons).
- *Epervier* in 1814 exchanged "her launch" with two chase guns for two 18-pounder carronades
  (Secondary: Wikipedia, citing James 1837, vol. 6, pp. 291–4), so a launch was carried.
- The lake brig *Niagara* carried two cutters and a yawl (Secondary: Wikipedia, citing Magoc
  2001, p. 45).
- **Estimate:** three boats, as May has it for a sloop after 1777 (ships-boats.md, "A sloop's boats"; the user,
  2026-12-30): a launch of 20 to 23 ft on the booms amidships; a cutter of 21 ft at the
  quarter davits; a jolly boat of about 16 ft. Until then the game gave her a second cutter of 18 ft. Steel's 1805 table of boat sizes
  (ships-boats.md, section 1) has cutters of 16 and 21 ft and long-boats of 19 to 32 ft.

### 1.7 Sailing qualities

- **"Fast sailers and seaworthy"** (Secondary: Wikipedia, class article; the sentence is not
  tied to a citation, though the article's sources are Winfield and Gardiner).
- **The trial of 1799 (Unverified).** The National Archives holds ADM 1/2689/70, a letter of 17 July
  1799 from Commander Charles Wollaston of the *Cruizer* at Leith Roads, reporting a sailing trial
  against the ship-rigged *Victor* (the same hull). As summarised in the catalogue (seen only
  through a search result; the catalogue page refused the fetch), the *Cruizer* beat the *Victor*
  on every point of sailing, most of all close-hauled, making almost seven knots to the *Victor*'s
  five, she being lightly laden; the margin was smaller before the wind. The wind's strength is not
  in the summary. Read the letter itself before using the figures.
- **Light airs.** Brig-sloops used their sweeps in calms (section 1.3).
- **Faults.** "A single hit to the brig-sloop's rig could render it unmanageable" (Secondary:
  Wikipedia, class article): with only two masts, losing one cripples her, and a brig cannot back
  a mizzen topsail to manoeuvre as a ship-sloop can. Stowage for water and provisions was small,
  which limited her endurance (Secondary: Wikipedia, "Brig-sloop"). Carronades left her "at the
  mercy of a frigate armed with long guns" (same). The top hamper could go in a squall: *Cruizer*
  lost her main topgallant mast in a gust during a chase in 1800 (Secondary: Wikipedia, "HMS
  Cruizer (1797)").
- **Behaviour in a sea, rolling, weatherliness in degrees: not found.**

**Calibration targets (inference, for the class file).** As for the Thames (gunnery.md, D7), no
measured speeds exist, so the frigate's targets can be scaled by Froude's law of comparison, speed
as the square root of length: √(100/145) = 0.83. That gives, in force 5: close-hauled 5.8 knots,
beam reach 7.9, broad reach 9.1, running 6.6; force 7 close-hauled 3.3. **These are a floor, not a
best guess.** The class was reputed fast, carried proportionally more sail than a frigate, and a
brig's boom mainsail helps her to windward; the 1799 trial's "almost seven knots" close-hauled
(wind unknown) is above the scaled 5.8. A defensible alternative is to keep the frigate's speeds
unscaled for the reaches (7 and 9.5 knots close-hauled and abeam in force 5), giving her the edge
in a fresh breeze that a sloop needed to chase privateers. Heel: she was tender (sharp floor,
large rig); 12° to 14° close-hauled in force 5 is an estimate. Pointing: six points (67½°) as for
the frigate; no source gives a brig's.

---

## 2. A French navy brig of 16 guns

The French called these **bricks** or **brick-corvettes**. Two classes by the engineer François
Pestel cover the ships of 1805–1808. Measurements are given in the old French foot, the **pied du
roi**, 0.3248 m, 6.6% longer than the English foot; it is divided into 12 **pouces**.

### 2.1 Which class: the Abeille class ("bricks de 24")

**Recommended: the Abeille class**, sometimes called the Sylphe class in British books. It was the
standard French navy brig of the Empire: Pestel's design, the first four ordered 24 December 1800
and built 1801–1812 (Secondary: Wikipedia, "Abeille-class brig", citing Roche, *Dictionnaire des
bâtiments de la flotte de guerre française*, vol. 1, 2005). The French model society ANCRE counts
about sixty brigs of this "brick de 24" type, 1801–1813, carrying 24-pounder carronades
(Secondary: ANCRE, monograph of the *Cygne*). Threedecks credits the design to Sané in 1803 and
lists 25 ships; that attribution disagrees with Roche, ANCRE and a plan titled "Brick de seize
caronnades de 24, de Mr Pestel", and is probably wrong.

Why this class:

- It was built at and served from the Biscay ports. *Néarque* was built at Caudan (Lorient) in
  1804; *Faune* at Nantes in 1804; *Sylphe* lay in the Île d'Aix roads off Rochefort from April
  1806 to January 1807 and at Lorient in January 1807, fought in the action of 25 September 1806
  off Rochefort, and was taken by HMS *Comet* near the Île d'Yeu on 11 August 1808 (Secondary:
  Wikipedia, "HMS Seagull (1808)", citing Winfield and Roberts p. 216, Winfield 2008 p. 319,
  Roche p. 428, James vol. 5 p. 77).
- Its armament changed in exactly the game's years, from long 6-pounders to 24-pounder carronades
  (2.3), which lets the scenario choose.
- A full monograph with plans exists: Boudriot and Berti, *Le Cygne 1806–1808, brick de 24 de
  l'ingénieur Pestel* (ANCRE, 1981). It is the source to buy if the class is built.

**The alternative: the Palinure class**, also Pestel's, of 1803, about 20 brigs of which the Royal
Navy took 18 (Secondary: Wikipedia, "Palinure-class brig", citing Winfield, *British Warships
1817–1863*, pp. 684–5). *Palinure* was built at Lorient-Caudan in 1804 and *Griffon* at Rochefort in
1806; *Griffon* lay at Rochefort and the Île d'Aix in 1806–1807. Slightly smaller than the Abeilles.

### 2.2 Dimensions

**Abeille class.**

- **French measure (Secondary: ANCRE, *Cygne*):** 90 pieds long, 26 pieds 6 pouces beam at
  midships, 13 pieds 6 pouces depth. In metres (inference): 29.2 × 8.61 × 4.38 m. In English feet
  (inference): 95 ft 11 in × 28 ft 3 in × 14 ft 5 in.
- **Metric, Roche via Wikipedia:** length 32 m (inference: probably overall), beam 8.7 m,
  **draught 3.5 m**, displacement 350 tonnes, complement 84.
- **British measurement of *Sylphe* after capture (HMS *Seagull*):** 98 ft 5 in (gundeck,
  inference from Winfield's practice) × 28 ft 4⅝ in, keel 79 ft 11⅝ in, depth in hold 12 ft 10 in,
  342 68/94 bm, displacement 374 (Secondary: Wikipedia, citing Winfield and Roberts). Threedecks
  gives *Sylphe* 95 ft 8 in × 27 ft 7 in, which disagrees.
- **HMS *Fawn* (ex-*Faune*):** about 95 ft × 28 ft, about 325 bm (Secondary: Wikipedia).
- **Displacement, Winfield and Roberts via Wikipedia:** *Faune* 158 t light, 290 t laden; *Génie*
  190 t light, 374 t laden.
- **For the class file:** gundeck about 96–98 ft (29.5 m), beam 28 ft 4 in (8.65 m), draught 3.5 m
  (11 ft 6 in) mean laden, displacement about 350 t (Roche) to 374 t (W&R). So she is a little
  shorter and narrower than the Cruizer, about 10% lighter, and draws much the same water.

**Palinure class (British measurement of HMS *Snap*, ex-*Palinure*):** 91 ft 1 in × 28 ft 1½ in,
keel 73 ft 1½ in, depth in hold 12 ft 9 in, 319 56/94 bm, 290 t displacement (Secondary: Wikipedia,
citing W&R p. 215). The NMM holds *Snap*'s lines (ZAZ4360, 1:48, Sheerness 1811) and a deck plan of
*Achates* of the same class (ZAZ4500) (Sourced: RMG catalogue entries; no figures given).

### 2.3 Armament, French guns and complement

- **Abeille class, by ship and year (Secondary: Wikipedia, citing W&R and Roche):**
  - Designed, per the plan's title: sixteen 24-pounder carronades.
  - *Faune*, 1805: 16 long 6-pounders. *Palinure* in French service: 16 long 6-pounders.
  - *Sylphe*: 16 long 6-pounders at first; in February 1806, 10 long 6-pounders and 6 carronades
    (given as 16-pounders, an odd calibre; unverified); from 1807, 16 × 24-pounder carronades and 2
    long 9-pounders.
  - *Cygne* and *Renard*: 14 × 24-pounder carronades and 2 long 6-pounders as chasers (Roche);
    ANCRE gives *Cygne* 2 long 8-pounders.
  - *Génie*: 14 × 24-pounder carronades and 2 × 8-pounders, or 18 carronades.
  - *Abeille* in 1811: 20 × 24-pounder carronades, a broadside of 240 lb (James, via Wikipedia,
    "HMS Alacrity (1806)").
  - *Griffon* (Palinure class), 1806–1808: 14 × 24-pounder carronades and 2 long 6-pounders.
- **The trend:** long 6-pounders until about 1806, then fourteen or sixteen 24-pounder carronades
  with two long 6- or 8-pounders as chasers. James describes the French brigs of 1808 as armed "we
  believe" with 24-pounder carronades and long sixes as bow chasers (vol. 5, pp. 77–78, from a
  search excerpt; Unverified).
- **No obusiers.** The bronze *obusier de vaisseau* of 36 (a short naval howitzer of 1787) was
  replaced by iron carronades from 1795 and was gone by 1804 (section 6.3). No source found puts
  one in these brigs.
- **The French pound is heavier.** A French "24-pounder" ball weighs 24 livres, about 25 lb 14½ oz
  English (section 6.4). So a broadside of ten French 24-pounder carronades, 240 nominal pounds
  (the figure Wikipedia gives for *Abeille* after James), is about 259 English pounds, nearly the
  Cruizer's 262. Whether James's 240 was already in English pounds is not clear from the page.
- **Complement:** 84 (Roche) to 98 (*Sylphe*); *Faune* 94, with 98 to 120 aboard when taken;
  *Griffon* 105; *Palinure* 94. **For the class file: about 95.** The Cruizer's 121 outnumbers her.

### 2.4 Rig and sailing qualities

- **Rig:** a brig, as the Cruizer. Sail area 750 m² (Secondary: Wikipedia's class infobox,
  uncited); another Wikipedia page gives about 250 m² for *Génie*, which is far too small for a 30 m
  brig and is likely an error. **Not found:** spar dimensions. The *Cygne* monograph has them.
- **Sailing qualities.** Captain Barton of the *Goliath* called the captured *Faune* "extremely
  fast" and a fit addition to the Royal Navy (Secondary: Wikipedia, citing the *Naval Chronicle*
  vol. 14, pp. 166–7). In August 1808 *Diligente* outran HMS *Comet* while *Sylphe* and *Espiègle*,
  carrying stores (so laden), were caught. *Griffon* ran seven hours from a frigate before she was
  taken. *Abeille* "outmanoeuvred" *Alacrity* in 1811. **Not found:** speeds, weatherliness,
  stiffness.
- **For calibration (inference):** the Cruizer's targets scaled by Froude's law to her length
  (√(96/100), about 2% slower), the same pointing. A design choice for the game: French hulls had
  a reputation for speed, and nothing found argues that she was slower than the Cruizer.

### 2.5 Did such brigs escort Breton coastal convoys?

- **Not found:** a documented action, 1805–1810, in which an Abeille- or Palinure-class brig
  escorting a coastal convoy off Brittany fought a British brig-sloop.
- The pages read show these brigs mostly as dispatch and supply vessels: *Sylphe*, *Espiègle* and
  *Diligente* left Lorient in 1808 carrying supplies for Guadeloupe, under orders to avoid action
  (Secondary: Wikipedia, "HMS Seagull (1808)" and "HMS Comet (1807)", citing London Gazette 16171
  and James vol. 5 p. 77).
- A real convoy escort by an Abeille-class brig, in another sea: on 17 June 1812 *Renard* and the
  schooner *Goéland* escorted 33 sail from Genoa to Marseille, and *Renard* fought HMS *Swallow*
  (18) off Saint-Tropez (Secondary: Wikipedia, "French brig Renard (1810)", citing Roche p. 376).
  That is the closest documented parallel to the scenario.
- See section 4.4 for how the Breton coastal convoys were usually escorted.

---

## 3. A French navy armed lugger

A **lugger** (French *lougre*) is a vessel rigged with lug sails, four-sided sails laced to a yard
that hangs obliquely on the mast (ships-boats.md, section 2, "The rig", explains the lug and the
difference between dipping and standing lugs). The war lugger had three masts. The type was the
favourite of Channel privateers and was used by the French navy for scouting and coastal escort.

### 3.1 Documented examples

**The French navy built few luggers in these years, and they are thinly recorded.** Neither
Winfield and Roberts's list of navy luggers nor any navy lugger of 1803–1808 with dimensions was
found online. Three examples bracket the type:

- **Affronteur class (French navy, two ships), recommended as the navy lugger.** *Affronteur* was
  built at Dieppe by Michel Colin-Olivier, laid down 1794, launched 18 July 1795, the designer
  possibly Forfait (Secondary: Wikipedia, "Affronteur-class lugger" and "French lugger Affronteur
  (1795)", citing Winfield and Roberts p. 242; I re-read the class article).
  - British measurement after capture: 84 ft 2¼ in long × 20 ft 7½ in beam, 151 26/94 bm; other
    figures for her tonnage are 156 and 158 bm (Winfield 2005, pp. 672, 752; threedecks). No French
    measurement found; no draught found.
  - Armament: 16 long 6-pounders as built (class article, after W&R); 14 long 9-pounders (ship
    article, after Roche p. 23); 12 nominal guns (threedecks). Sources disagree.
  - Complement 87 to 120; 92 aboard when HMS *Doris* took her off Ushant on 18 May 1803. Her
    sister *Vautour* was taken by HMS *Boadicea* on 25 November 1803.
  - In British service as *Caroline* she carried 12 × 12-pounder carronades and 2 × 6-pounders
    with 52 to 60 men, rated a gun-brig.
- ***Bon Marcel*, privateer lugger of Boulogne, 1809, later HMS *Defender*: the best pair of
  French and English measurements** (Secondary: Wikipedia, "HMS Defender (1809)", citing Demerliac
  2003, p. 247, and Winfield 2008, p. 366).
  - French: 70 tonneaux, 120 t displacement, 20.4 m long, 18.0 m keel, 5.25 m beam, **2.44 m
    draught**.
  - British: 65 ft 0½ in overall, keel 54 ft 2½ in, beam 17 ft 2½ in, depth in hold 7 ft 4 in, 139
    23/94 bm.
  - 14 guns and 60 men as a privateer; 8 × 12-pounder carronades and 40 men as HMS *Defender*.
    Her captor called her "one of the fastest sailers out of Boulogne".
  - **The NMM holds her lines taken off at Sheerness, 25 April 1810, by George Parkin (ZAZ4734,
    1:32), "with a table of mast and spar dimensions"**, and her fitting as an 8-gun lugger
    (ZAZ4735) (Secondary: RMG catalogue entries, rmgc-object-84525 and 84526; the table's values are
    not online). These plans are the best single source for building a lugger class.
  - Inference: here British burthen is about twice the French tonneaux.
- ***Coureur*, French navy lugger of 1776** (before the period, but the best-drawn): built at
  Dunkirk, gundeck 66 pieds (21.44 m), keel 56 pieds 6 pouces, breadth 20 pieds 4 pouces (6.60 m),
  depth in hold 11 pieds (3.57 m); 2 × 3-pounders, 8 × 2-pounders and 6 swivels; 50 men (Secondary:
  threedecks, ship 19238). Lines at the NMM (ZAZ6170, Plymouth 1778) and a monograph with plates by
  Boudriot and Berti (ANCRE; Unverified, search excerpt).

**Privateer luggers of the Channel and Brittany, for the spread of sizes** (all Secondary, read by
the subagent on the pages given in the source list):

- *Adolphe*, Dieppe 1803: 17.86 m overall, 4.26 m beam, 1.95 m draught, 43 tonneaux, 70 t
  displacement, three masts; 14 × 3- or 4-pounders and 2 × 1-pounders; 39 to 60 men (Demerliac 2003,
  p. 250).
- *Sorcière*, Saint-Malo 1803–06: 45 tonneaux, 10 × 4-pounders, 42 to 46 men, taken after a
  nine-hour chase.
- *Sorcier*, Saint-Malo 1805: 14 guns (ten thrown overboard in the chase), 60 men, taken off Brest
  by the gun-brig *Attack* on 28 January 1806; her consort *Voltigeur*, 6 × 9-pounders, pierced for
  14, 66 men.
- *Spéculateur*, Saint-Malo 1806: 50 tonneaux, 14 to 16 × 6-pounder carronades, 55 to 80 men.
- *Vimereux*, Saint-Valery 1805: about 60 tons, 14 guns and 4 swivels, 69 men.
- *Mamelouck*, Boulogne 1810: 97 bm, 16 guns, 45 men.
- **The NMM's contemporary model of a French 8-gun lugger of about 1800** (SLR0606, 1:24, original
  sails, clinker-built): full size 76 ft overall by 20 ft beam, about 110 tons burden; "The
  clinker-built hull has fine lines, and, with the tall masts, ... proved to be very fast and able
  to sail close to the wind" (Sourced: RMG catalogue, rmgc-object-66567, which I read).

### 3.2 Recommended figures for the class file

- **Size:** the *Affronteur*'s 84 ft × 20 ft 7½ in (25.7 × 6.29 m), 151–158 bm, is the navy lugger
  of 14 to 16 guns. A Saint-Malo privateer of the same armament was smaller, 45 to 70 tonneaux and
  65 to 70 ft.
- **Draught (estimate):** *Bon Marcel*'s 2.44 m scaled by length to the *Affronteur* gives about
  3.0 m (10 ft).
- **Displacement (estimate):** 140 to 220 t. Scaling *Bon Marcel*'s 120 t by burthen gives about
  135 t; scaling by length × beam² gives about 220 t. About **180 t**, to be set at calibration.
- **Armament:** 14 long 6-pounders (French), or the privateer's 14 to 16 × 4-pounders or
  6-pounder carronades. Swivels on the rails.
- **Complement:** 90 to 120 for the navy lugger, 40 to 80 for a privateer. A lugger needed many
  hands to work her sails, and privateers needed men to put into prizes (inference).

### 3.3 The rig

- **Three pole masts:** *misaine* (fore), *grand mât* (main) and *artimon* or *tapecul* (mizzen),
  with lug sails (*voiles au tiers*, "sails at the third", from the yard slung a third of its
  length from the forward end), topsails (*huniers*) over the fore and main lugs and sometimes
  topgallants (*perroquets*), a jib on a long running bowsprit (*bout-dehors*), and the mizzen
  sheeted to an outrigger over the stern (Secondary: French Wikipedia, "Lougre", citing the
  *Dictionnaire Gruss* and Vergé-Franceschi). The bowsprit and the outrigger (bumkin) could be run
  in or topped up in harbour (Secondary: Wikipedia, "Chasse-maree"). War luggers were fine, light,
  often clinker-built and heavily canvassed (French Wikipedia, same).
- **Dipping or standing lugs: not settled.** English Wikipedia ("Lugger") says three-masted French
  luggers set mainly standing lugs, which stay on one side of the mast when tacking, and describes
  the dipping lug, lowered and carried round the mast on each tack, as "time and labour consuming".
  I found no period source either way. **Inference for the model:** treat the fore and main as
  dipping lugs (the slow tack ships-boats.md describes for the cutter) only if a source is found;
  otherwise standing lugs, which the game's cutter already models.
- **Spars and sail areas: not found.** The spar table on RMG ZAZ4734 (*Bon Marcel*) is the lead.
  **Estimate:** a war lugger was canvassed at least as heavily as a brig for her displacement. At
  the Cruizer's ratio (sail area about 18 times the displacement in tonnes to the two-thirds power)
  a 180 t lugger sets about 570 m²; the plausible range is 400 to 600 m², the main lug the largest
  sail (about 40%), the fore lug next (about a third), the mizzen and the topsails about a tenth
  each, the jib the rest.

### 3.4 Speed and weatherliness

- **Period remarks, all qualitative.** "Very fast and able to sail close to the wind" (NMM model,
  above). HMS *Greyhound* (32) needed an eleven-hour chase to take *Vimereux*, which "sails so well,
  that had we not been greatly favoured by frequent changes of wind" she would have escaped (London
  Gazette, 1805, via threedecks). HMS *Rosario*'s captain in 1810: "knowing their superiority of
  sailing, I immediately ran the nearest one along-side" (London Gazette, 15 December 1810). Chases
  of nine hours and of sixty miles, ending with the guns thrown overboard, recur in the captures
  listed above.
- **Weaknesses** (inference from the above and ships-boats.md): a dipping lug is slow to tack; a
  lug rig runs worse before the wind than a square rig, the sails blanketing each other (the same
  reason the cutter's running targets are left out in `targets.ts`); a large crew is needed.
- **Not found:** speeds in knots, or how close a lugger lay in points.
- **Calibration targets (inference).** Scale the 25 ft cutter's targets (`CUTTER_TARGETS`, from
  ships-boats.md section 6) by Froude's law to a waterline of about 75 ft: √(75/22.5) = 1.83. In
  force 4 that gives close-hauled 7.3 knots, beam reach 9.6, broad reach 9.6; in force 5 with a reef
  close-hauled 7.8, beam 10.5. Pointing: five and a half points (62°) as for the cutter, perhaps five
  points (56°) for a fine-lined war lugger. These figures make her faster than the brig on and off
  the wind in moderate weather, which matches every period remark found; the brig should gain on
  her only running, and in a heavy sea.

---

## 4. The Breton chasse-marée

The **chasse-marée** ("tide-chaser", originally a fast boat carrying fresh fish inland) was the
common decked coaster of southern Brittany: two or three masts, lug-rigged, built in great numbers
in the yards of Auray and Vannes. A merchant coaster's size was given in **tonneaux** (*tonneaux de
mer*), the French measure of capacity: one tonneau held four barrels of Bordeaux wine. It is not
the English ton burthen.

### 4.1 Size and crew around 1800

- **Definition.** A small decked coaster of two or three masts for coasting or carrying fresh fish
  (Secondary: the CNRTL dictionary, via French Wikipedia, "Chasse-marée (bateau)"). Two masts raked
  aft, often with a third (*tapecul*), and nine tenths of what the Auray and Vannes yards built
  (Unverified: search excerpt of Danielo's thesis on those yards).
- **Typical tonnage of Breton coasters** (Secondary: *Presses universitaires de Rennes*, chapter V
  of a study of the coasting trade, books.openedition.org/pur/88116, from the Guyenne admiralty
  records): barques usually about 50 tonneaux, rarely over 100; the mean of vessels bound for
  Brittany 43 tonneaux in 1787; vessels of Brest about 50, of Quimper about 32. A Quiberon
  chasse-marée, *Marie Vincente*, measured only 8 tonneaux. Sardine carriers from Concarneau to
  Bordeaux were about 30 tonneaux and salt carriers 18 to 30 (Nières, books.openedition.org/pur/11025).
- **Crew:** about five, a master, three seamen and a boy (the same chapter); the coastal mean in
  1745 was 39.5 tonneaux and six men.
- **Prizes in the war:** *Courier de Nantes*, chasse-marée of about 20 tons burthen, sold at
  Plymouth in 1807 (Secondary: Wikipedia, "HMS Conflict (1805)"); coasters of 8 to 13 tons with two
  or three men carrying wine from Nantes to Vannes in 1800 (Wikipedia, "Hired armed cutter
  Lurcher"). Two of nine chasse-marées taken from a convoy of sixteen on 27 July 1807 were armed, one
  with 2 × 4-pounders, one with 4 swivels (Wikipedia, "HMS Growler (1804)").
- **No dimensions of a chasse-marée of about 1800 were found,** nor a plan at the NMM. Proxies:
  - *Corentin* (Quimper, 1990–91), a replica built from mid-nineteenth-century plans: 17.2 m hull,
    4.96 m beam, 69 t, 217 m² of sail (Secondary: vivierboats.com, the builder); a blog gives about
    18 × 5 m, 1.90 m draught and about 120 m² (Unverified). Sources disagree on the sail area.
  - *Grand Léjon*, a replica of the two-masted lougre *Jeanne d'Arc* of 1896: 13.40 m on deck, 2.10
    m draught (Secondary: the ship's site); about 100 m² of sail (Unverified, a journalist).
  - *Adolphe*, the Dieppe privateer of 43 tonneaux (section 3.1): 17.86 m overall, 4.26 m beam,
    1.95 m draught, 70 t displacement. A merchant hull of the same tonnage would be fuller and
    shorter (inference).
  - *La Cancalaise* (a bisquine of 1905) and *Le Corbeau des Mers* (a lobster boat of 1931) are not
    chasse-marées and are not used.
- **Recommended for the class file (estimate):** a chasse-marée of about 40 tonneaux: 15 to 16 m
  long, 4.6 m beam, 2.0 m draught laden, about 60 to 70 t laden displacement, crew 5 or 6, sail area
  about 150 to 200 m² on two or three lug masts with a fore and main topsail and a jib, unarmed or
  with a pair of swivels.

### 4.2 Cargoes bound for Brest

- September 1804: HMS *Pickle* took two chasse-marées laden with supplies for the fleet at Brest
  (Secondary: Wikipedia, "HMS Pickle (1800)", citing the *Naval Chronicle* vol. 12, p. 420).
- 7 May 1807: four luggers from Bordeaux bound for Brest cut out at the Île de Ré, three laden with
  wine and brandy, one with canvas (Wikipedia, "HMS Pomone (1805)", citing London Gazette 16040).
- 5 June 1807: a convoy from Nantes to Rochefort, escorted by three armed brigs, lost fourteen
  vessels, among them a chasse-marée laden with wheat, flour and provisions (same page). The 1807
  Gazette list also has "a French Chasse Maree ... from Naval Stores" driven ashore and bilged near
  Les Sables-d'Olonne on 5 June 1807 (Unverified: search excerpt of London Gazette 16040).
- 1806, a chasse-marée laden with salt; July 1807, chasse-marées carrying wheat (Wikipedia, "HMS
  Growler (1804)").
- September 1805: Spanish brigs carrying 5,000 sweeps and 400 grindstones from San Sebastián to
  Brest (Wikipedia, "Hired armed brig Colpoys").
- So the cargoes were wine and brandy, wheat and flour, salt, canvas, naval stores and provisions
  for the fleet. Timber was named in the brief; no instance was found.

### 4.3 Speed

- "It required a smart vessel to overtake, or escape from, a chasse-marée in a breeze" (Secondary,
  late: Leslie, *Old Sea Wings, Ways and Words*, 1890, read in the archive.org text by the
  subagent).
- **Inference:** laden, a merchant chasse-marée was slower than the war lugger and much slower
  than the brig off the wind. For calibration, scale the cutter's targets by Froude's law to a
  waterline of about 14 m (factor 1.43): close-hauled 5.7 knots and beam reach 7.5 in force 4,
  less about a tenth laden.

### 4.4 How the coastal convoys were run

- **Escorts were mostly small craft.** 30 January 1807: the navy cutter *Printemps* (about 80 t,
  19.5 × 6.5 × 3.3 m, 12 guns) and gunboats nos. 21 and 22 escorted 25 sail from Saint-Malo to Brest
  and beat off British boats. 8 May 1811: gunboat no. 93 (24.7 m on the waterline, 10 × 4-pounders,
  50 to 77 men, "crank and over-rigged") escorted six to eight grain vessels from Perros to Brest;
  HMS *Scylla* took her and one prize, the rest escaped among the rocks. The navy lugger *Granville*
  of Calais also escorted convoys. (Secondary: histoiremaritimebretagnenord.fr, "La guerre en mer",
  citing Corbière 1833 and Girard and Lecomte 1837.)
- **Brigs did escort on the Biscay coast:** the Nantes–Rochefort convoy of June 1807 had three
  armed brigs (above). Whether they were navy brick-corvettes or smaller gun-brigs the page does not
  say.
- **Shelter under the coast.** March 1805: fifteen gunboats coasting near Penmarch sheltered under
  the rocks there (Wikipedia, "HMS Growler (1804)"). The Brittany heritage inventory describes
  convoys supported by gunboats stationed in the anchorages and a class of coastal batteries built
  to protect the coasting trade (Unverified: search excerpt of patrimoine.bzh, IA29002285). In 1805
  Napoleon complained there were "no gunboats, no pinnaces to protect coastal trade" (Unverified:
  search excerpt of the Service historique de la Défense inventory, BB8).

---

## 5. The alternative: a sixth-rate post ship of 22 guns

A **post ship** is a ship rated in the sixth rate (20 to 28 guns) and so commanded by a post
captain, not a commander. A newly made commander would not normally have one; it fits only if the
player is posted (promoted to captain) for the level. Two classes were designed in 1805, at the
right date. Both are three-masted and full-rigged.

- **Banterer class** (Sir William Rule, ordered 30 January 1805; six ships, four launched 1806 and
  two 1807). Gundeck 118 ft 0 in (36.0 m), keel 98 ft 7⅛ in, beam 32 ft 0 in (9.75 m), depth in
  hold 10 ft 6 in, 537 2/94 bm. Complement 155, later 175. Armament as ordered: 22 long
  9-pounders on the upper deck; 6 × 24-pounder carronades on the quarterdeck; 2 long 6-pounders and
  2 × 24-pounder carronades on the forecastle. Later the upper deck's 9-pounders were replaced by
  22 × 32-pounder carronades (Secondary: Wikipedia, "Banterer-class post ship", citing Winfield).
- **Laurel class** (Sir John Henslow, 1805; six ships, three launched 1806, two 1807 and one
  1812). Gundeck 118 ft 0 in, keel 98 ft 7¼ in, beam 31 ft 6 in (9.60 m), depth 10 ft 3 in, 526
  39/94 bm. Complement 155, later 175. Armament as for the Banterers, the 9-pounders likewise later
  replaced by 32-pounder carronades (Secondary: Wikipedia, "Laurel-class post ship", citing
  Winfield).
- **Inference:** either is about 40% larger than the Cruizer by burthen, with long 9-pounders that
  outrange both French escorts. Against a 16-gun brig and a lugger the fight would be lopsided.

---

## 6. Gun figures the simulator lacks

gunnery.md already holds the ranges of the long 32-, 24- and 18-pounders (Adye, 1796 table) and the
1798 carronade table (section 4.3). Below are the long 6-pounder, the French 8- and 6-pounders,
the French carronade and obusier, the French pound, and Douglas's corrected carronade ranges.

Sources new here: Ralph Adye, *The Bombardier and Pocket Gunner*, Boston 1804 printing of the
second London edition (Project Gutenberg #73283; page numbers from the book's index); F. A.
Griffiths, *The Artillerist's Manual*, 1856 (Gutenberg #73341), later than the period but listing
the same 6-pounder; Douglas, *A Treatise on Naval Gunnery*, 2nd edn 1829 (archive.org); William
James, *Naval History of Great Britain*, vol. I, p. 41 (rootsweb transcription, read through the
Wayback Machine). These were read by a research subagent for this note; I re-read Griffiths's
range and ordnance tables myself and checked the unit conversions, but not Adye's, Douglas's or
James's pages.

### 6.1 The British long 6-pounder (the chasers of the Cruizer)

- **The Royal Navy had no 8-pounder.** Adye's tables of English iron guns (p. 155) and of the
  ordnance of every ship in the navy (p. 207) list 42, 32, 24, 18, 12, 9, 6, 4 and 3-pounders only.
  An 8-pounder in British hands was a captured French gun (inference).
- **Lengths and weights (Adye 1804, p. 155):** 8 ft 0 in, 22 cwt (1,118 kg); or 6 ft 0 in, 16 cwt 2
  qr (838 kg). Griffiths (1856) lists 7 ft 6 in at 21 cwt and 6 ft at 17 cwt. (A **cwt**,
  hundredweight, is 112 lb.)
- **Bore 3.668 in (93.2 mm); shot 3.498 in (88.8 mm), so a windage (gap) of 0.17 in** (Adye, pp.
  153, 255, 276). Shot weight 6 lb (2.72 kg).
- **Charge:** one third of the shot's weight for round shot, a quarter for case (Adye, p. 81): 2 lb.
- **Ranges to first graze, 17 cwt gun, 2 lb** (Griffiths 1856, p. 75): point blank 320 yd; 1° 655;
  2° 985; 3° 1,238; 4° 1,400; 5° 1,520; 6° 1,610. These are an upper bound for 1805, since windage
  was reduced after about 1810–20.
- **Muzzle velocity:** about 1,500 ft/s with 1½ lb and 1,760 ft/s with 2 lb from a 6 ft gun
  (Douglas 1829, p. 110). Hutton's figure, quoted by Adye (p. 273), is 1,673 ft/s.
- **Case shot:** 40 balls of 2 oz, 5 lb 2 oz filled (Adye, about p. 250).
- **Crew:** 5 (Falconer, gunnery.md addendum D2, 6).

### 6.2 The French long 8- and 6-pounders

- **The French navy's calibres** under the regulation of 1786 were 36, 24, 18, 12, 8, 6 and 4,
  the three smallest for upper decks and small craft (Secondary: napoleon-empire.org, uncited;
  Wikipedia gives the regulation as 1788).
- **The long 8 (Adye 1804, p. 155, "French Iron Guns, in English Weights"):** 8 ft 7 in, 24.6
  calibres, 24 cwt 1 qr (about 1,230 kg). A short 8: 6 ft 0 in, 16 cwt (813 kg). Bore 4.18 in
  (106 mm; Douglas, p. 74, gives 47 lignes, the same); French shot 4.027 in (Adye, pp. 153, 255).
  The French Wikipedia gives 975 kg and 7 pieds, apparently for the Spanish gun; the English
  Wikipedia gives 1,120 kg. Sources disagree; Adye's is the period figure.
- **The 8's charge: not found** for the navy; one third of the shot by the general rule (about
  2⅔ livres, inference); Adye gives the French land 8-pounder 2½ livres (p. 82).
- **The 8's ranges: not found** for the navy gun. Land figures only: the brass field 8-pounder,
  2½ livres, 640 to 1,020 yd at 1° to 2½° (Adye, p. 162, converted from toises). **Inference for the
  model:** treat the French long 8 as the British long 9 (point blank about 330 yd, 1,000 yd at 2°,
  Griffiths), since the ball is 8.6 English lb against 9.
- **The French 6-pounder: not found** at all. **Inference:** a ball of 6.5 English lb, bore about
  3.8 in, and ranges as the British long 6.

### 6.3 French carronades and the obusier de vaisseau

- **The obusier de vaisseau** (bronze naval howitzer, model 1787): 36-pounder only, 85 cm long,
  about 350 kg, crew 5; used with round shot and case because shells were thought too dangerous
  aboard; replaced by iron carronades from 1795 and gone by 1804 (Secondary: English and French
  Wikipedia, citing Boudriot and Berti, *L'Artillerie de mer*, 1992). An obusier of 24 was planned
  and probably never made.
- **French carronades:** in privateers and merchantmen from 1795, in the navy officially from 1804
  (Secondary: French Wikipedia, "Caronade", citing Boudriot 1992). The navy's iron carronades of
  "an XIII" (1804–05) copied the British, in 36 for ships of the line and 24 for frigates and brigs
  (Secondary: napoleon-empire.org, uncited). The only weight found: Paixhans in 1822 gives the 36
  as 2,500 livres, about 1,224 kg (Secondary, Wikipedia).
- **The French 24-pounder carronade's length, charge and ranges: not found. Inference for the
  model:** use the British 24-pounder carronade (below), with a ball of 25.9 English lb.

### 6.4 The French pound

- **1 livre = 1.0792 lb avoirdupois (489.5 g against 453.6 g).** Adye (about p. 182) gives 1 lb =
  8,538 Paris grains; the livre is 9,216 grains.
- **French shot in English weight** (James, vol. I, p. 41): 36, 38 lb 14 oz; 24, 25 lb 14½ oz; 18,
  19 lb 7 oz; 12, 12 lb 15¼ oz; **8, 8 lb 10 oz; 6, 6 lb 7½ oz.** James adds that French shot
  "usually weigh an ounce or two more" than nominal.
- In kilograms (inference): 6-livre ball 2.94 kg; 8, 3.92 kg; 24, 11.75 kg.

### 6.5 Carronade ranges corrected

Douglas (1829, pp. 117–19) held that the 1798 table in gunnery.md, 4.3, overrates the carronade.
Griffiths (1856) prints the corrected table, which agrees with Douglas's 218 yd point blank for
the 24. Yards to first graze, point blank then 1° to 6°:

- **32-pounder carronade:** 235, 485, 705, 905, 1,100, 1,260, 1,400.
- **24-pounder carronade (2 lb):** 225, 435, 650, 826, 1,000, 1,150, 1,300.
- 18-pounder: 220, 430, 620, 787, 950, 1,100, 1,250. 12-pounder: 205, 375, 580, 738, 880, 1,000,
  1,100.
- Windage: 0.15 in for 68- to 32-pounder carronades, 0.14 for the 24, 0.12 for the 18 and 12
  (Adye 1804, p. 276). Charge usually 1/12 of the shot, at most 1/8, at least 1/16 (p. 81).
- Crew: Griffiths allows 7 men to a 17 cwt 32-pounder carronade.
- **Weights and sizes** (Griffiths 1856, "Range, Charge, Elevation, &c., of Iron Ordnance", which I
  read in the Gutenberg text): 32-pounder carronade 17 cwt (864 kg), 4 ft 0 in long, bore 6.25 in,
  charge 2 lb 10 oz; 24-pounder carronade 13 cwt (660 kg), 3 ft 9 in, bore 5.68 in, charge 2 lb.
  For comparison the long 9-pounder is 26 cwt, 7 ft 6 in, bore 4.2 in, charge 3 lb, and its ranges
  are point blank 330 yd, then 685, 1,015, 1,278, 1,460, 1,600 and 1,730 at 1° to 6°. The same page
  reprints the old 1798 carronade table unchanged beside the new one.

### 6.6 Not found

The French navy 6-pounder; the 8-pounder's charge and ranges; any dimension, charge or range of a
French carronade except Paixhans's weight for the 36; reliable rates of fire for any of these guns.
The primary French tables (*Tables et dessins des canons de fer pour la marine*, 1787; the
*Encyclopédie méthodique: Marine*, 1786) are probably on Gallica and were not reached.

---

## 7. Against the scenario as described

Nothing found makes the scenario impossible, but five findings bear on it.

1. **A 16-gun navy brig as a Breton convoy's escort is plausible but not typical.** The documented
   Breton escorts were navy cutters, gunboats (*chaloupes canonnières*), luggers and armed brigs of
   uncertain kind, with the convoy creeping from one battery to the next (4.4). The Abeille-class
   brigs in the record mostly carried dispatches and stores to the colonies (2.5). The closest
   parallel is *Renard*'s escort of a Genoa–Marseille convoy in 1812. The scenario can stand, or
   its escort could be a brig on passage that takes the convoy under her protection.
2. **The two escorts together outgun the brig-sloop.** The Cruizer's 262 lb broadside and 121 men
   against the Abeille's 14 or 16 French 24-pounder carronades and two long guns (about 240 to 260
   English lb) and about 95 men is close to an even match by itself. Add a navy lugger of 14 or 16
   guns and 90 or more men and the French are stronger. British brig-sloops usually attacked such
   convoys by cutting out with the boats or by driving the vessels ashore, not by fighting the
   escort ship to ship. A first level may want the escorts separated, the lugger a smaller
   privateer, or the brig still armed with long 6-pounders.
3. **The year decides the French brig's guns.** Until about 1806 the Abeilles carried long
   6-pounders; from 1807 mostly 24-pounder carronades (2.3). With long sixes (320 yd point blank,
   985 yd at 2°) she can stand off and hit a carronade brig that cannot reply effectively beyond
   about 500 yd (6.1, 6.5). With carronades the fight is close and bloody. 1805–06 and 1807–08 are
   two different scenarios.
4. **The convoy can go where the brig cannot.** The chasse-marées drew about 2 m and the lugger
   about 3 m; the Cruizer about 3.4 to 3.8 m aft (1.2). The record is full of convoys escaping
   "among the rocks" and under batteries (4.4). The level needs pilotage, shoals and shore
   batteries, or it will not be the coast of Brittany.
5. **Navy luggers were scarce by 1805–08.** The only navy-built luggers found of the period are the
   two Affronteurs of 1795, both taken in 1803; the luggers on this coast in 1805–08 were mostly
   Saint-Malo and Channel privateers (3.1). An armed lugger sailing with the convoy is better made
   a privateer, or a navy lugger like *Granville* lent to escort duty.

The Cruizer class itself fits the brief exactly: over a hundred were built, most in 1803–1809, and
a newly made commander was more likely to be given one than any other ship.

---

## Sources read

Read by me:

- David Steel, *The Elements and Practice of Rigging and Seamanship* (London, 1794), vol. 1:
  p. 2 (placing a brig's masts, leaf 19), p. 44 (masting proportions, OCR), p. 50 ("Dimensions of
  Masts and Yards in the Royal Navy", leaf 67, from the page image), the sail-making introduction
  and "A Brig's Mainsail" p. 119 (OCR).
  https://archive.org/details/bim_eighteenth-century_the-elements-and-practic_steel-david_1794_1
- Royal Museums Greenwich: plan ZAZ4574, Cruizer, Snake and Victor (lines, 1797, image read)
  https://www.rmg.co.uk/collections/objects/rmgc-object-84365 and
  https://collections.rmg.co.uk/media/2/438/536/j4871.jpg ; ZAZ4575, Cruizer's decks
  https://www.rmg.co.uk/collections/objects/rmgc-object-84366 ; ZAZ4140, framing of 72 of the class
  https://www.rmg.co.uk/collections/objects/rmgc-object-83931 ; ZAZ4608, inboard profile
  https://www.rmg.co.uk/collections/objects/rmgc-object-84399 ; model SLR0348, an 18-gun brig
  https://www.rmg.co.uk/collections/objects/rmgc-object-66309 ; model SLR0606, a French lugger
  https://www.rmg.co.uk/collections/objects/rmgc-object-66567 ; notebook LUB/39/20
  https://www.rmg.co.uk/collections/archive/rmgc-object-508385
- threedecks.org: Cruizer class https://threedecks.org/index.php?display_type=show_class&id=30 ;
  *Beagle* https://threedecks.org/index.php?display_type=show_ship&id=3254 ; *Doterel*
  https://threedecks.org/index.php?display_type=show_ship&id=3953
- Wikipedia: https://en.wikipedia.org/wiki/Cruizer-class_brig-sloop ;
  https://en.wikipedia.org/wiki/HMS_Cruizer_(1797) ; https://en.wikipedia.org/wiki/HMS_Pelican_(1812) ;
  https://en.wikipedia.org/wiki/HMS_Reindeer_(1804) ; https://en.wikipedia.org/wiki/HMS_Epervier_(1812) ;
  https://en.wikipedia.org/wiki/Brig-sloop ; https://en.wikipedia.org/wiki/USS_Niagara_(1813) ;
  https://en.wikipedia.org/wiki/Battle_of_Les_Sables-d%27Olonne ;
  https://en.wikipedia.org/wiki/Abeille-class_brig ; https://en.wikipedia.org/wiki/Affronteur-class_lugger ;
  https://en.wikipedia.org/wiki/Laurel-class_post_ship ; https://en.wikipedia.org/wiki/Banterer-class_post_ship
- F. A. Griffiths, *The Artillerist's Manual* (1856), range and ordnance tables.
  https://www.gutenberg.org/ebooks/73341
- Search summaries only (Unverified): The National Archives, ADM 1/2689/70 (Wollaston's trial of
  1799), https://beta.nationalarchives.gov.uk/catalogue/id/C21108836 (the page refused the fetch);
  draughts of *Grasshopper*, *Emulous* and *Leveret* from Wikipedia infoboxes.

Read by research subagents for this note (their reports gave the figures and pages quoted):

- French brigs: https://en.wikipedia.org/wiki/HMS_Seagull_(1808) ;
  https://en.wikipedia.org/wiki/French_corvette_Faune_(1804) ;
  https://en.wikipedia.org/wiki/French_brig_Cygne_(1806) ;
  https://en.wikipedia.org/wiki/French_brig_G%C3%A9nie_(1808) ;
  https://en.wikipedia.org/wiki/Palinure-class_brig ; https://en.wikipedia.org/wiki/French_brig_Palinure_(1804) ;
  https://en.wikipedia.org/wiki/French_brig_Griffon ; https://en.wikipedia.org/wiki/French_brig_Renard_(1810) ;
  https://en.wikipedia.org/wiki/HMS_Alacrity_(1806) ; https://en.wikipedia.org/wiki/HMS_Comet_(1807) ;
  https://en.wikipedia.org/wiki/Fran%C3%A7ois_Pestel ;
  https://threedecks.org/index.php?display_type=show_class&id=32 ;
  https://threedecks.org/index.php?display_type=show_ship&id=6547 ;
  https://ancre.fr/en/monograph/35-monographie-du-cygne-brick-1806.html ;
  https://www.rmg.co.uk/collections/objects/rmgc-object-84151 ;
  https://www.rmg.co.uk/collections/objects/rmgc-object-84291
- Luggers and chasse-marées: https://en.wikipedia.org/wiki/French_lugger_Affronteur_(1795) ;
  https://en.wikipedia.org/wiki/Lugger ; https://en.wikipedia.org/wiki/Lug_rig ;
  https://en.wikipedia.org/wiki/Chasse-maree ; https://fr.wikipedia.org/wiki/Lougre ;
  https://fr.wikipedia.org/wiki/Chasse-marée_(bateau) ;
  https://en.wikipedia.org/wiki/Adolphe_(1803_privateer_lugger) ;
  https://en.wikipedia.org/wiki/Sp%C3%A9culateur ; https://en.wikipedia.org/wiki/Sorci%C3%A8re_(privateer) ;
  https://en.wikipedia.org/wiki/HMS_Defender_(1809) ; https://en.wikipedia.org/wiki/HMS_Conflict_(1805) ;
  https://en.wikipedia.org/wiki/HMS_Growler_(1804) ; https://en.wikipedia.org/wiki/Hired_armed_brig_Colpoys ;
  https://en.wikipedia.org/wiki/HMS_Pomone_(1805) ; https://en.wikipedia.org/wiki/HMS_Pickle_(1800) ;
  https://en.wikipedia.org/wiki/Hired_armed_cutter_Lurcher ;
  https://rmg.co.uk/collections/objects/rmgc-object-84525 ;
  https://www.rmg.co.uk/collections/objects/rmgc-object-84526 ;
  https://www.rmg.co.uk/collections/objects/rmgc-object-85961 ;
  https://threedecks.org/index.php?display_type=show_ship&id=13147 ;
  https://threedecks.org/index.php?display_type=show_ship&id=19238 ;
  https://threedecks.org/index.php?display_type=show_ship&id=19475 ;
  https://threedecks.org/index.php?display_type=show_ship&id=23370 ;
  https://threedecks.org/index.php?display_type=show_ship&id=25779 ;
  https://www.vivierboats.com/en/?p=16361 ; https://sites.google.com/view/legrandlejon/english ;
  https://books.openedition.org/pur/11025 ; https://books.openedition.org/pur/88116 ;
  https://www.histoiremaritimebretagnenord.fr/activit%C3%A9s-maritimes/la-guerre-en-mer-1/ ;
  https://archive.org/stream/oldseaswingsways00leslrich/oldseaswingsways00leslrich_djvu.txt
- Guns: Adye, *The Bombardier and Pocket Gunner* (1804), https://www.gutenberg.org/ebooks/73283 ;
  Douglas, *A Treatise on Naval Gunnery*, 2nd edn (1829),
  https://archive.org/details/in.ernet.dli.2015.109568 ; James, *Naval History*, vol. I, p. 41,
  http://web.archive.org/web/20201123063729/https://sites.rootsweb.com/~pbtyc/Naval_History/Vol_I/P_041.html ;
  https://en.wikipedia.org/wiki/Obusier_de_vaisseau ; https://fr.wikipedia.org/wiki/Obusier_de_vaisseau ;
  https://en.wikipedia.org/wiki/8-pounder_long_gun ; https://fr.wikipedia.org/wiki/Canon_de_8_livres ;
  https://fr.wikipedia.org/wiki/Caronade ; https://en.wikipedia.org/wiki/Carronade ;
  https://en.wikipedia.org/wiki/32-pounder_gun ; https://www.napoleon-empire.org/en/weapons-revolution-empire.php

Not seen, and the places to look next: Winfield, *British Warships in the Age of Sail 1793–1817*
and Winfield and Roberts, *French Warships in the Age of Sail 1786–1861* (the class tables
directly); Lees, *The Masting and Rigging of English Ships of War* (the Cruizer's spars); the NMM
plans ZAZ4574, ZAZ4575 and ZAZ4734 at full resolution (ports, mast positions, the *Bon Marcel*'s spar
table); Boudriot and Berti's monographs on the *Cygne* and the *Coureur*; ADM 1/2689/70.
