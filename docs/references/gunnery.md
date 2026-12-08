# Gunnery: Exercise, Sham Fights, the Lesser Frigate and Figures for the Guns, 1793–1815

Researched 2026-12-06 for `docs/design/gunnery.md`, the great guns in working up: firing at a mark,
then a sham fight with blank powder against a lesser British frigate, with notional damage ruled
aboard both ships. The questions: how the Royal Navy exercised its guns and with how much powder;
whether ships fought sham fights, and whether anyone judged them; a lesser frigate class to oppose
the Apollo; rates of fire, crews, ranges, roll and shot for calibration; and the words of command.

How to read this file:

- **Sourced** means I read the passage myself, in the edition named, and the page or article is given.
- **Secondary** means a modern book or web page that I read, but whose own sources I did not check.
- **Inference** means my own reasoning from the sourced material. It is marked as such.
- Where I could not find a source for a figure the brief asked for, I say so. I have not filled the
  gap from memory.

A correction to the brief first. The Apollo class of 1798 was a **36-gun** ship, not a 38. It carried
26 long 18-pounders on the main deck. The game's own class file says the same
(`src/ship/classes/apollo.ts`). The 38-gun 18-pounder ships of the period were classes such as the
Leda, to which Broke's *Shannon* belonged. They carried 28 long 18-pounders.

---

## 1. How RN ships exercised the great guns

### 1.1 What the Admiralty's Regulations required

Source: *Regulations and Instructions relating to His Majesty's Service at Sea* (London, 1808),
digitised at archive.org, item `b22017033_0001`. The 1808 quarto was the text in force through
1815. The page numbers below are approximate, because the scan's page numbers are noisy.

- **The captain's duty (Section V, "Regulations for Discipline...", art. IX, c. p. 144).** The
  article first orders him to quarter the officers and men to the guns, musketry and rigging, and to
  post lists of each gun's men over the gun. "He is to
  exercise the Ship's company frequently at the guns and musketry, to render them expert in time of
  battle, and the times of their being exercised are to be mentioned in the Ship's Log-book."
  Nothing more specific is prescribed: no frequency, no drill, no target.
- **The powder allowance, as the captain's chapter gives it (same chapter, art. XI, c. pp. 144-5).**
  The captain is to direct the gunner "to supply every month, for six months after the guns are
  first received on board, as many cartridges of powder, and as many round-shot for the upper deck
  guns as shall amount to one third of their number". For the musketry it allows twelve ball
  cartridges and twenty-four blank for each man of half the seamen and all the marines. "But, after
  the first six months, he is to direct the Gunner to supply only half that quantity for both guns
  and muskets."
- **The purpose, as the same article gives it.** The officers are to see that the gunner is
  "attentive to instruct the men at their respective quarters to point the guns properly". The
  powder is issued "to enable him to judge of the progress they make".
- **The same allowance, as the gunner's chapter gives it (Section VII, Chapter 2, art. XXI,
  c. pp. 220-1).** It is "not exceeding in each month, for six months after the guns are first
  received on board, one charge of powder and one round shot for one third of the number of the
  upper deck guns, in Ships of two or three decks; **or one fourth for Ships of one deck**". After
  the first six months it is not to exceed half that quantity.
- **The gunner at exercise (Section VII, Chapter 2, art. XX).** He is to see that the men "perform
  every part of their exercise with the utmost correctness". He is particularly to explain "the
  necessity of their pointing the guns well, carefully before they fire them, and of spunging them
  well".
- **Blank cartridge at exercise is mentioned (Section VII, Chapter 2, art. XXVI).** The gunner "is
  to take every possible precaution to prevent any ball cartridges being given to the men, among
  the blank cartridges issued to exercise". This article concerns musketry, but it shows that blank
  firing at exercise was normal.
- **Powder for blank firing (Appendix, table No. 29 and its note).** The table of charges has a
  separate column "For Salutes and Scaling". (Scaling means firing a small charge to clean out a
  gun's bore.) The note says white L.G. powder is for close engagements, "and that only the white
  L.G. gunpowder be used for scaling or salutes". The figures in the table did not survive the OCR.

**Inference: what the allowance means for an Apollo.** A frigate's main battery stood on her upper
deck, so her "upper deck guns" were her 26 long 18-pounders. The gunner's article gives one charge
and one shot a month for a quarter of them. That is about 6 or 7 shotted rounds a month for the
whole ship in her first six months, and about 3 a month after that. The captain's article says a
third, which gives about 9, then about 4. Either way, the whole ship's company could fire a live
round from each of its guns only once in several months. The allowance was enough for a gunner to
test a few gun crews. It was not enough for a ship to practise.

### 1.2 Dumb show against firing with powder

- **There was no standard drill until after the war.** Sir Howard Douglas, *A Treatise on Naval
  Gunnery*, 2nd edn (London, 1829), Part III, art. 119, p. 143: "No established form of Exercise
  existed in our naval service until the year 1817, when the Admiralty appointed a committee of
  officers to digest and arrange a new system of Gun-exercise." In the old practice "it must
  therefore be left to the gunner to exercise the crew to the guns, in any manner in which he may
  have been accustomed to act" (p. 144). (Archive.org item `in.ernet.dli.2015.109568`.)
- **Douglas's verdict on the wartime navy.** In Part I, pp. 3-4, he says the navy "became too
  confident by being feebly opposed; then slack in warlike exercise, by not being opposed at all;
  and lastly, in many cases inexpert, for want even of drill practice". He gives this as the cause
  of the frigate defeats of 1812.
- **A captain's printed exercise of the 1770s.** William Falconer, *An Universal Dictionary of the
  Marine* (London, 1780 edn), entry "EXERCISE". He says the great-gun exercise had been "very
  complicated, and abounding with superfluities" until the late war. He then prints the fourteen
  words of command "successfully introduced by an officer of distinguished abilities" (see section
  5). The exercise as he prints it runs from casting loose to securing, with powder, shot and
  match. It can be worked dry, without firing. (Archive.org item `universaldiction00falc`.)
- **What the evidence shows.** The run of the period was dumb show: casting loose, running out,
  pointing, then going through the motions of firing, sponging and loading without powder. Firing
  with powder came out of the small allowance in 1.1. That is the reading the sources above
  support. I did not find a figure for how often an ordinary ship fired shotted rounds. Wikipedia,
  "Naval artillery in the Age of Sail", says "The British Admiralty did not see fit to provide
  additional powder to captains to train their crews". It cites W. White, *US Naval Institute
  Proceedings*, April 1949, p. 554. That is secondary, and I did not check it.
- **Collingwood's Dreadnought, 1805.** G. L. Newnham Collingwood (ed.), *A Selection from the Public
  and Private Correspondence of Vice-Admiral Lord Collingwood* (London, 1828), vol. I, pp. 168-9.
  This is the editor's memoir, not a letter. The *Dreadnought*'s crew "had been so constantly
  practised in the exercise of the great guns, under his daily superintendence, that few ships'
  companies could equal them in rapidity and precision of firing". The passage does not say whether
  that practice was with powder. (Archive.org item `selectionfrompub01coll`.)

### 1.3 Who fired at targets, at what, at what range, how often

Broke's *Shannon* is the best-documented case. The source is the Rev. J. G. Brighton, *Admiral Sir
P. B. V. Broke, Bart., K.C.B., etc.: a Memoir* (London, 1866), compiled from Broke's journals and
letters. Archive.org item `admiralsirpbvbro00briguoft`.

- **The weekly scheme (pp. 148-9)**, "devised by Captain Broke, and carried out with the utmost
  regularity":
  - Monday and Tuesday forenoon: the watch on deck at the great guns. Afternoon: the first division
    of the watch at small arms.
  - Wednesday and Thursday forenoon: the watch on deck at the "second deck guns". Afternoon: the
    second part of the watch at small arms.
  - Friday: midshipmen at the great guns in the forenoon, and at small arms in the afternoon.
  - Saturday: washing clothes and the lower deck.
  - Sunday: church "and not any work".
- **Gun crews by watch (p. 149).** "The odd-numbered guns from the larboard watch, the even-numbered
  guns from the starboard watch". This was so that the watch below should not be disturbed, and so
  that "those men who fought together ought to be exercised together".
- **Shooting at a mark (p. 149).** "In exercising with shot at a mark each gun was allowed three
  shot. The mark was a beef-cask, with a square piece of canvas of about four feet. It was always
  cut to pieces, the distance about three to four hundred yards."
- **The surprise exercise (pp. 149-50).** "To lay the ship to, throw a beef-cask overboard, and, at
  the same time, pass the word, 'Numbers two and four main-deck guns, up to your quarters.'" Then
  the captain gave the word to "Clear for action and fire at the cask." "It was, in most instances,
  sunk; but the shot always went close enough to be called effective."
- **Sights and aids to pointing (p. 150).** "All the guns and carronades had dispart sights on them,
  and a wooden quadrant for degrees of elevation." (A dispart sight is a raised foresight that
  makes up for the gun barrel tapering towards the muzzle, so the line of sight runs parallel to
  the bore.) In addition, "to every port a compass was inscribed on the deck, by cutting grooves in
  the planks and filling them up with white putty." The compass was for training the guns to a
  bearing ordered from the quarterdeck. Broke had already fitted dispart sights in the *Druid*, a
  32-gun 12-pounder frigate, in 1805-6 (p. 56).
- **Journal entries, January 1813 (p. 141).** "12th. Seamen at target. 13th. Swivel men at target.
  15th. Mids at target and carronade." "Every day had its allotted share of warlike exercise except
  Sunday."
- **A contemporary's view.** Captain Brenton, who served in the sister ship *Spartan*, quoted by
  Brighton (p. 96) from "Captain Brenton's very patriotic volumes" (his naval history; Brighton does
  not give the first name): Broke "was most exact in his exercise of the great
  guns, and to this particular branch of his duty he was, in great measure, indebted for his
  success".
- **Not found.** I did not find a primary source for the often-repeated claims that Broke bought
  extra powder at his own expense, or that he gave tobacco as a prize for hitting. Wikipedia's *HMS
  Shannon (1806)* says crews competed at casks thrown overboard, and that "mock attacks" were staged
  after beating to quarters. It cites Padfield, *Broke and the Shannon* (1968), without pages. I did
  not see Padfield.

**Inference.** Three shot per gun at a mark is far beyond the Regulations' allowance. For the
*Shannon*'s 28 main-deck guns, one such exercise is 84 rounds. The allowance in 1.1 gave about 3 to
9 rounds a month for the whole ship. So Broke's practice cost far more powder and shot than the
Admiralty allowed. Brighton does not say where the extra came from, or how often the shotted
exercise was held.

---

## 2. Sham fights, umpires and observers

### 2.1 Sham fights at sea in and near the period

- **Plymouth, 18 August 1789: a mock battle between two divisions of the fleet, staged for George
  III.**
  - **Sourced.** Royal Collection Trust, RCIN 405921, William Elliott, *A Naval Review* (signed and
    dated 1790). The catalogue says the king "went aboard the Southampton and witnessed a naval
    review including a mock engagement between two divisions of the fleet".
  - **Secondary.** The narrative is on morethannelson.com, "The King's Naval Review at Plymouth,
    August 1789", which cites no sources. Four ships under Captain John MacBride (*Cumberland*,
    *Bellona*, *Hebe*, *Bedford*) played the French. Commodore Goodall's four (*Carnatic*, *Orion*,
    *Director*, *Goliath*) attacked them. "The signal for battle was made" and the guns fired. After
    about thirty minutes MacBride's ships wore and tacked "as if to repair damage". In the second
    phase "several ships feigned rigging damage by letting go their topsail sheets". It ended at
    about 3 p.m. when "MacBride was obliged to strike his colours".
  - **What this shows.** Damage was acted out by the ships themselves, by letting fly sheets and
    hauling off. The result was settled beforehand. The page names no judge.
- **A privateers' sham fight with notional wounded, 20 August 1709.** Woodes Rogers, *A Cruising
  Voyage Round the World* (1712; ed. G. E. Manwaring, London 1928, pp. 182-3). Archive.org item
  `cruisingvoyager00roge`.
  - The *Duke* "bore down to the Dutchess, who had Spanish Colours flying, to make a sham Fight to
    exercise our Men and the Negroes in the Use of our great Guns and small Arms".
  - "During this sham Engagement, every one acted the same Part he ought to have done, if in
    earnest, firing with Ball excepted."
  - "To imitate Business for them, I order'd red Lead mixt with Water to be thrown upon two of our
    Fellows, and sent 'em down to the Surgeons". The surgeons "actually went about to dress them".
  - These were private men-of-war, not King's ships, and the date is before the period. It is still
    the closest documented match to the designer's idea: two ships firing blank at each other, with
    casualties declared and carried below.
- **The 1840s Experimental Squadron.** A *Hampshire Advertiser* report of 7 July 1845, transcribed on
  pdavis.nl ("The 1845 Experimental Squadron"): "The ships have, during the week, exercised their
  crews in gunnery, firing blank cartridge." On 23 June 1845: "we believe a 'sham fight' will take
  place", weather permitting. On 12 July 1845: "Nearly the whole of the squadron exercised this
  morning in target practice". This is thirty years after the period.
- **Reviews.** The 1853 Spithead review ended in a staged action ("Review of the Fleet at Spithead
  by her Majesty, Aug 11, 1853, commencement of the Action", Royal Museums Greenwich, collections object
  rmgc-object-148169). I found no account of a mock action at the 1773 Spithead review or at
  the Allied Sovereigns' review of June 1814.
- **"Squadron of evolution".** Falconer (1780, "EXERCISE") uses "exercise" for fleets as well:
  forming "our fleets into orders of sailing, lines of battle, &c. an art which the French have
  termed evolutions". This means manoeuvring by signal, without firing. A standing "Squadron of
  Evolution" as a named body appears in 1831 under Codrington (Wikipedia, "Experimental Squadron
  (Royal Navy)", citing *Nautical Miscellany*, 1832). The article is tagged as needing citations.
- **Not found.** I found no documented case, 1793-1815, of two King's ships at sea firing blank at
  each other as a training exercise. It may exist in a logbook or the *Naval Chronicle*, but I could
  not find it.

### 2.2 Umpires and observers

- **Not found for the age of sail.** None of the period sources I read describes anyone judging hits
  or damage in an exercise. The 1789 action was settled by prearrangement, and Rogers's wounded were
  chosen by the captain.
- **Umpires in the late Victorian fleet manoeuvres.**
  - **Sourced.** House of Commons, 5 August 1887 (Hansard vol. 318, cc. 1376-7). The First Lord, Lord
    George Hamilton: "I have not yet received the Report of the umpires." On 4 August 1887 he said
    the Admiralty had framed regulations to approximate wartime conditions.
  - **Secondary.** By 1893 umpires were ruling ships out of action. A Commons entry lists "1
    battleship; 9 cruisers; 3 torpedo gunboats, and 26 gunboats" as "allowed by the umpires to have
    been disabled" (Hansard, 1 September 1893, vol. 16, c. 1704, as summarised by a search result; I
    did not open the page).
  - **Secondary.** The first annual exercises were 1885, under Hornby (M. Allen, "The origins,
    conduct and outcome of the British naval exercises of 1885", *Mariner's Mirror* 91:3 (2005),
    pp. 421-35; I saw only the bibliographic entry).
- **Inference.** Umpired naval exercises are a creation of the 1880s, as the brief supposed. Nothing
  in the period resembles an umpire, unless one counts a flag officer's prearranged script, as in
  1789.

---

## 3. A lesser British frigate, and the Apollo for comparison

### 3.1 Apollo class (the player's ship)

Wikipedia, "Apollo-class frigate", citing Gardiner, *The Heavy Frigate* (1994), and Winfield,
*British Warships in the Age of Sail 1793-1817* (2008), without pages. The game's own figures in
`src/ship/classes/apollo.ts` agree.

- Design: Sir William Rule, 1798. 27 ships built 1798-1819.
- Rating: 36 guns, fifth rate.
- Gun deck 145 ft. Beam 38 ft 2 in (38 ft 4 in for HMS *Apollo* herself).
- Burthen 943 53/94 tons as designed (956 for *Apollo*).
- Complement 264.
- Armament: 26 long 18-pounders on the upper deck. Quarterdeck: 2 long 9-pounders and 10
  32-pounder carronades. Forecastle: 2 long 9-pounders and 4 32-pounder carronades.

### 3.2 Candidates for the lesser frigate

**Best candidate: the Thames class, 32 guns, 12-pounders, launched 1804-06.** These were new ships
built during the war, the same years as the later Apollos. Their 26 long 12-pounders give a clear
step down from the Apollo's 18-pounders. Source: Wikipedia, "Thames-class frigate", citing Winfield
(2008) and Gardiner, *The First Frigates* (1992).

- Design: a revival of William Bately's Richmond class of 1757.
- Gun deck 127 ft. Keel 107 ft 4 in. Beam 34 ft. Depth in hold 11 ft 9 in.
- Burthen 657 88/94 tons.
- Complement 215, later 220.
- Armament as planned: 26 long 12-pounders on the upper deck; quarterdeck 2 long 6-pounders and 6
  24-pounder carronades; forecastle 2 long 6-pounders and 2 24-pounder carronades. Wikipedia says
  all the 6-pounders were replaced by 24-pounder carronades before the first ship was completed.
- Ships: *Circe* (launched 1804), *Pallas* (1804), *Jason* (1804), *Thames* (1805), *Hebe*,
  *Minerva*, *Alexandria*. *Medea* was cancelled.

**Alternative: the Amazon class of 1771, 32 guns, 12-pounders.** This was the standard British
12-pounder 32 of the American war. Most of its 18 ships were still in service in the 1790s and
1800s. Source: threedecks.org, "British Amazon Class"; Wikipedia, "Amazon-class frigate (1773)",
citing Winfield (2008), p. 193.

- Design: John Williams, approved 1770.
- Gun deck 126 ft. Keel 104 ft. Breadth 35 ft. Depth in hold 12 ft 2 in.
- Burthen 677 62/94 tons as designed (689 for the class on Wikipedia, 687 for *Amazon*).
- Complement 220.
- Armament: 26 long 12-pounders. Quarterdeck: 4 long 6-pounders and 4 18-pounder carronades.
  Forecastle: 2 long 6-pounders and 2 18-pounder carronades. Threedecks lists the carronades as
  design armament. I could not confirm when they were added.
- In service 1793-1815 (threedecks): *Cleopatra* (broken up 1814), *Orpheus* (wrecked 1807), *Juno*
  (broken up 1811), *Andromache* (broken up 1811), *Syren* (broken up 1822), *Castor* (sold 1819),
  *Terpsichore* (broken up 1830), and others lost earlier.

**A third option with a story attached: HMS *Druid* (1783), Hermione (Andromeda) class, 32 guns,
12-pounders.** Broke commanded her from April 1805 to August 1806, before the *Shannon*, and fitted
her guns with dispart sights (Brighton, p. 56). Source for her figures: Wikipedia, "HMS Druid
(1783)", citing Winfield and Brighton.

- Keel 107 ft 9 in. Beam 35 ft 8 in. Depth in hold 12 ft 8 in. Burthen 717 57/94 tons.
- Complement 220.
- Armament: 26 long 12-pounders. Quarterdeck: 4 long 6-pounders and 8 24-pounder carronades.
  Forecastle: 2 long 6-pounders and 2 24-pounder carronades.

**Inference: the gap in weight of metal.** An Apollo's broadside of long guns is 13 x 18 lb plus 2 x
9 lb, about 252 lb. A Thames's is 13 x 12 lb, 156 lb. Each side's carronades add to this at short
range. That is the right size of gap for a "lesser frigate" sparring partner.

---

## 4. Gunnery figures for calibration

### 4.1 Rates of fire

- **A crack ship.** Collingwood told the *Dreadnought*'s crew "that if they could fire three
  well-directed broadsides in five minutes, no vessel could resist them; and, from constant
  practice, they were enabled to do so in three minutes and a half" (Newnham Collingwood, 1828, vol.
  I, pp. 168-9). That is about 100 seconds a round for his standard, and 70 seconds for what the
  *Dreadnought* achieved. These are broadsides from a three-decker's guns (she was a 98), not a
  frigate's 18-pounders.
- **An average crew.** I found no period figure. Popular sources say 90 seconds for the British and
  3 to 5 minutes for the French and Spanish at Trafalgar. I could not trace that to a primary source.
- **Carronades.** I found no period rate-of-fire figure.
- **A limit on sustained fire.** The 1808 Regulations, Appendix No. 29, note: experiments showed that
  "after firing twenty rounds repeatedly at only the interval of five minutes between each round, the
  gun has become so violently heated, as to render extremely hazardous to continue the firing at
  that rate". The context is double-shotting. The note also says captains have reduced charges "when
  the pieces become warm in a longer engagement".

### 4.2 Gun crews

- **No British table of men per gun found for 1793-1815.** (Found since: Falconer's, 1780, in the
  addendum below, section 6.) Douglas (1829, p. 173) prints the French
  1815 manual's table, but the OCR is unreadable. Modern web pages give 14 men for a 32-pounder and
  "eight men and a boy" for a 12-pounder. None cites a period source I could check.
- **One crew, two guns (sourced, for the *Shannon*).** Douglas (1829), pp. 147-8: "For action on
  both sides, the 2d captain of each gun became acting captain of the opposite piece, and the 2d
  loader, its charger, and so on." The *Shannon*'s gun numbers were "1st and 2d captains, loaders,
  loader's mate, 2d loader — these taken from the ablest and most intelligent men; then tackle-men,
  powder-men, lantern-men". Boarders, sail-trimmers and firemen were drawn from the first class, and
  small-arm men from the second.
- **The French rule in the same book (p. 178).** The starboard battery is served by the crews of the
  odd-numbered guns and the larboard by the even. "When both batteries are manned, the people
  belonging to each gun serve that piece and the next on its right." Carronade crews were too small
  to divide, so "only half the pieces can be served in fighting both sides" (p. 181).
- **French carronade crew (p. 173):** captain of the carronade 1, privates 2, provider 1: four men.
- **Inference: crew size from the complement.** An Apollo had 264 men. If about two thirds stood at
  the guns, about 175 men worked 13 long 18-pounders, 2 long 9-pounders and 7 carronades on one
  side. That leaves roughly 9 to 11 men for each 18-pounder, which is consistent with the modern
  figures. This is an estimate, not a source.

### 4.3 Ranges

**Long guns.** Ralph Adye, *The Bombardier and Pocket Gunner* (London, 1804 edn), p. 159, "Ranges
with Sea Service Iron Guns. 1796", for 32-, 24- and 18-pounders together. I read this from the page
image (archive.org item `bombardierpocket00adye`, leaf 183). The ranges are to the first graze (the
first bounce on the water). The powder charge is given as a fraction of the shot's weight.

- 2 degrees, 1/3 charge, single shot: 1,200 yards.
- 2 degrees, 1/4 charge, single shot: 1,000 yards.
- 2 degrees, 1/4 charge, two shot ranged close together: 500 yards.
- 4 degrees, 1/3 charge, single shot: 1,600 yards.
- 4 degrees, 1/4 charge, single shot: 1,500 yards.
- 7 degrees, 1/3 charge, single shot: 2,150 yards.
- 7 degrees, 1/4 charge, single shot: 2,020 yards.
- 2 degrees, 1/4 charge, one round shot and one round of grape "will range with effect together"
  to 600 yards.
- 4 degrees, 1/4 charge, one round of grape alone: 1,000 yards.
- 2 degrees, 1/4 charge, one double-headed or bar shot, to the first graze: 800 yards.
- The table gives no point-blank figure. No separate figure for the 12-pounder was found.

**Carronades.** Adye (1804), p. 72, "Ranges with Carronades, 1798" (read from the page image, leaf
96). The charge is 1/12 of the shot's weight, with one shot and one wad. The line of fire is 6 to 9
feet above the water.

- 32-pounder (charge 2 lb 10 oz): point blank 330 yards; 1 degree 560; 2 degrees 830; 3 degrees 900;
  4 degrees 970; 5 degrees 1,087.
- 24-pounder (charge 2 lb): point blank 300; 1 degree 500; 2 degrees 780; 3 degrees 870; 4 degrees
  920; 5 degrees 1,050.
- 18-pounder (charge 1 lb 8 oz): point blank 270; 1 degree 470; 2 degrees 730; 3 degrees 800; 4
  degrees 870; 5 degrees 1,000.
- 12-pounder: point blank 230; 1 degree 400; 2 degrees 690; 3 degrees 740; 4 degrees 810; 5 degrees
  870.
- Note on the same page: "The highest charge for carronades is 1/8 the weight of the shot; the
  lowest 1/16."
- **Douglas's warning (1829, pp. 118-19).** He says this 1798 table overrates the carronade. The
  battery stood 9 to 12 feet above the water, and the figures are grazes on the water below, not
  ranges on the level of the gun. He gives a 24-pounder carronade's point-blank as "only about 218
  yards with 2 lb. of powder" (p. 119, his Table XV). He adds that carronades on a frigate's
  quarterdeck, laid at the long guns' point-blank, "would hit too low" (p. 120).

**Point blank in general.** Falconer (1780), "RANGE": point-blank is "the extent of the apparent
right line, described by a ball discharged from a cannon". A piece "cannot be levelled... at an
object... if that object is not within the distance of the point-blank range; for beyond that, the
stroke is very uncertain." "Random shot", at the gun's greatest elevation, "is rarely used in the
sea-service".

### 4.4 Engagement ranges

- **Broke's target range: 300 to 400 yards** (Brighton, p. 149, above).
- **Shannon and Chesapeake, 1 June 1813.** The *Chesapeake* came down and "when she arrived within
  pistol-shot... rounded-to on the starboard quarter of her opponent" (Brighton, pp. 168-9). The
  cannonade lasted "only eleven minutes" before she fell aboard (p. 195). Broke's letter: "The whole
  of this service was achieved in fifteen minutes from the commencement of the action" (p. 187).
- **The words used.** Pistol-shot, musket-shot, half-cable and point-blank are the period's range
  words. I found no source that fixes them in yards.

### 4.5 Hit rates

- **Not found.** I found no period figure for the proportion of shot that hit. The only qualitative
  evidence is Broke's cask, "always cut to pieces" at 300 to 400 yards, with three shot a gun
  (Brighton, p. 149). Douglas (1829, p. 3) describes French frigates firing "batteries of twenty or
  thirty heavy guns" at British vessels "without more effect than might easily have been produced by
  one or two well-directed pieces".

### 4.6 Time to clear for action

- **Not found in the first reading.** The game's own figure, ten minutes
  (`docs/design/quarters.md`), is marked there as a placeholder. Broke's surprise exercise (above)
  had only two guns' crews clear and fire, which suggests it was meant to be quick, but Brighton gives
  no time.
- **Found later (2026-12-07, section 4.9):** Glascock (1836), vol. II p. 267: "A frigate should be
  perfectly prepared in five or six minutes at most"; a ship of the line not in "less … than a
  quarter of an hour". USN *Ordnance Instructions* (1866), art. 203: fire "could be commenced in
  three minutes from the beat of drum, the guns being secured for sea" (loaded).

### 4.7 Roll and heel

- **The usual rule.** Douglas (1829), p. 236, art. 186: "The rule generally laid down for observance
  in action, is, to fire when the vessel is nearest on an even keel, that is, upright."
- **Douglas's own view (pp. 236-8).** Fighting the weather side (the side towards the wind), he
  would "fire at the pause immediately before the commencement of the declining motion", with the
  ship on the top of a wave. He calls these "very important, but very difficult questions, on which
  I rather wish to invite discussion".
- **The French rule, as Douglas gives it (pp. 174-5).** Point the gun when the ship is on an even
  keel, then fire as the line of sight passes the object. "The guns ought never to be fired when the
  ship rolls to the side which is in action, but always when that side rises; because, in the rising
  motion, the shot which miss the hull may take effect in the masts or rigging." Bar shot and grape
  "should not be used at a greater distance than 400 metres or two cables length".
- **Broke's aim, 1813 (Brighton, p. 167).** "Don't try to dismast her. Fire into her quarters;
  maindeck into maindeck; quarterdeck into quarterdeck. Kill the men and the ship is yours."
- **Falconer (1780, "EXERCISE", the closing notes).** In a large swell or squally weather, "as the
  ship may be liable to be suddenly much heeled", the port-tackle fall is to be kept in hand to haul
  the port shut. A train-tackle is always used with the lee guns, to stop the gun running out at the
  wrong time.

### 4.8 Shot types and their uses

- **Falconer (1780), "SHOT".** The kinds used in the navy are "bullets, bar-shot, chain-shot,
  case-shot, and grape-shot".
  - Round shot: "a ball or globe of iron".
  - Double-headed or bar shot: half-balls "joined together by a kind of iron bar".
  - Chain shot: two balls chained together, "principally designed to destroy the masts and rigging".
  - Grape: balls in a thick canvas bag, corded into a cylinder the diameter of the bore.
  - Case shot: musket balls in a tin canister, "principally used by the French to scour the decks of
    the enemy".
- **Ranges for grape, double shot and bar shot:** see Adye's table in 4.3.
- **Double shot.** The 1808 Regulations, Appendix No. 29, note: "the use of two shots for each round
  in guns should be restrained as much as possible", because of heating. Douglas (1829, p. 22)
  recommends teaching crews "the great uncertainty of this practice at long ranges".
- **Douglas on dismantling shot (c. p. 263, arts. 196-7).** In strong winds, a ship is "more easily
  crippled... by endeavouring to tear her sails", so dismantling shot "should in such cases be freely
  used against her canvass; but in light winds, masts and spars should be chiefly aimed at". In a
  chase, "the cool and careful use of one well-served gun" is better than "the random aim of a whole
  broadside battery".

---

### 4.9 The guns at quarters, and the times of the drill's steps (researched 2026-12-07)

For `docs/design/every-order-understood.md`. Read from the archive.org and Gutenberg copies.

**The guns were kept loaded at sea.** Prudent officers drew the charge and loaded fresh before an
action, and at least one ship shotted her guns only after clearing for action.

- Douglas, *Treatise on Naval Gunnery*, 2nd edn 1829, p. 150, art. 122: "As the guns ought always
  to be loaded when the ships are out of harbour, the Exercise begins according to this
  supposition." The same for carronades, p. 164.
- Glascock (1836), vol. II p. 33: "Guns should never be kept shotted in port." Vol. II pp. 41-42,
  "Re-loading the Guns": before action the gunner should re-load the guns; "The first broadside is
  half the battle." (The lead-in may be paraphrased.)
- Falconer (1780), ENGAGEMENT: the gunner examines the guns "to see that their charges are
  thoroughly dry and fit for execution", which assumes them loaded.
- Leech, *Thirty Years from Home* (1843), ch. VI, the *Macedonian*, 1812: the guns "were released
  from their confinement", and later "The guns were shotted; the matches lighted".
- USN *Ordnance Instructions* (1866), art. 203: "It is customary to keep the guns of the Battery
  loaded at sea".
- Masefield, *Sea Life in Nelson's Time* (1905, secondary): "The guns at sea were invariably kept
  loaded, but the charges were frequently drawn."

**The ports went up as the guns were cast loose,** before loading and running out, where the
sources say anything.

- USN (1866), art. 206: under "Cast Loose and Provide", the "portlid unbarred ready for tricing up,
  or half ports taken out"; art. 216, the tacklemen help trice up the port in the same step.
- Masefield, ch. VII: the crews "cast their guns loose from their lashings, struck their ports
  open"; later the order "that the guns should be loaded and run out".
- Falconer, ENGAGEMENT: silent on the lids: "The whole artillery … is run out at the ports".
- Lower-deck ports were kept shut in a seaway (Douglas 1829, p. 176); not a frigate's main deck.
  Keeping the ports shut to hide the guns until the last moment is plausible as a captain's choice
  (inference; no source).
- A housed gun is "run in clear of the port", the muzzle "against the side above the port" (Smyth,
  1867, HOUSED), so once cast loose it still has to be run out. Boyd (1860), p. 365, allows guns
  secured "square on the ports", which may be why Douglas's exercise (1829, pp. 153-4) goes from
  casting loose straight to priming and pointing.

**Times.** No period source found times running out on its own, for any navy or gun, 1790 to 1870.

- The whole round: Douglas, 5th edn 1860, p. 264 (also 4th edn 1855), HMS *Excellent*, 18 October
  1838, a 56 cwt 32-pounder at 400 yards: "the time in which all the 11 rounds were fired was 7
  mins. 10 seconds", about 39 s a round; Dahlgren, *Shells and Shell-Guns* (1857), p. 271: "39
  seconds for the 32-pdr." Ward (1861), p. 194, and USN (1866), art. 182: a sustained rate of a
  shot "once in 75 seconds".
- Loading: Hocker, ISBSA 14 proceedings, p. 197, a live-firing replica of the *Vasa*'s 24-pounder:
  "The actual loading time is only about 30 seconds." Douglas (1829), p. 128: ramming a tight wad
  can "take up two or three minutes", a needless waste.
- To windward: USN (1866), art. 222: "If to windward, 2d Captain heaves up Carriage fully on Roller
  Handspike", and two more men on the side tackles; to leeward the gun "will rush out violently
  unless prevented". Douglas (1860), pp. 532-5: handspikes under the axletree "to diminish the
  friction in running out".
- **Inference, running out.** In a 39-second round, after some 30 s of loading, fewer than 10 s
  are left for running out, pointing and firing. A 2-ton gun rolls about a metre; the side tackles
  give 8 to 10 men far more pull than it needs, even at 8 to 10 degrees of heel.

**Figures recommended for the model (inference, not sourced):**

- running out, an average crew, level: about 15 s (10 to 20), and about 5 s more to trice up a
  shut port; to windward heeled 5 to 10 degrees, 25 to 30 s; at 15 degrees or more, about 45 s; a
  crack crew about 8 s level and 15 s to windward;
- casting loose (lashings, tompion, tackles, gear laid by, port opened): about 90 s for an average
  crew, 45 s for a crack one, every gun at once;
- loading from empty: about 45 s for an average crew, 25 to 30 s for a crack one.

Leads not read: Lavery, *Nelson's Navy*; "The gunnery at Trafalgar: Training, tactics or
temperament?" (*Journal for Maritime Research*, 2005); the RN *Manual of Gunnery* (1880); the
*Boy's Manual of Seamanship and Gunnery* (1871).

## 5. Vocabulary and who did what

### 5.1 The exercise words of command

Falconer (1780), "EXERCISE", the fourteen words as he gives them. The details in brackets are
summaries of his notes.

1. Silence. (Everyone attends to the officers.)
2. Cast loose your guns. (Muzzle lashing off and made fast above the port; lashing tackles cast
   loose; sponge, crow and handspike laid by the gun. In action, the seizing of the breeching is cut
   so the gun recoils fully.)
3. Level your guns. (Breech raised so the bed and quoin can be set under it.)
4. Take out your tompions. (The tompion is the plug in the muzzle.)
5. Run out your guns. (Hauled out by the tackles, falls laid in fakes so they run clear on recoil.)
6. Prime. (Cartridge pierced with the priming wire; vent and pan filled with powder from the horn.)
7. Point your guns. (Elevated by the side sights, then trained by the upper sight with crow and
   handspike; the match-man kneels by the gun, blowing on the match.)
8. Fire.
9. Spunge your guns.
10. Load with cartridge. (The captain of the gun keeps his priming wire in the vent to feel the
    cartridge home.)
11. Shot your guns. ("One (or two, according to the order at that time)" shot, with a wad.)
12. Put in your tompions.
13. House your guns.
14. Secure your guns.

Mountaine's *Seaman's Vade-Mecum* (1783 edn, archive.org item
`bim_eighteenth-century_the-seamans-vade-mecum-_mountaine-william_1783`) prints a longer, older form
with separate words such as "Handle the Priming Wire", "Handle the Powder-horn", "Prime", "Bruise
the Priming". This is the "complicated" exercise Falconer says was replaced.

### 5.2 How the guns were fired

- **As the guns bear.** Broke "gave orders to the maindeck captains of guns to 'fire on the enemy as
  soon as the guns bore on his second bow-port'" (Brighton, p. 169).
- **By broadside.** Collingwood's "three well-directed broadsides in five minutes" (above).
- **By divisions.** I found no period source describing firing by divisions as a separate mode.
- **Training to a bearing.** The *Shannon*'s compass cut into the deck at every port (Brighton, p.
  150) let the guns be trained together to a bearing given from the quarterdeck. This is the nearest
  thing in the sources to directing a broadside at one point.

### 5.3 Who did what

- **The captain:** exercises the company and logs it (Regulations 1808, as in 1.1).
- **The lieutenants:** the ship's company is divided "into as many divisions as there are Lieutenants
  allowed to the Ship". Each division is subdivided under master's mates and midshipmen (Regulations
  1808, Section V, art. XII). This is the divisional system for discipline. In Broke's action "the
  maindeck was most ably officered by Wallis and Falkiner" (Brighton, p. 168).
- **The midshipman commanding a number of guns:** at beating to arms he checks each gun has its
  sponge, powder-horn, priming wires, shot, crow, handspike, bed, quoin and train tackle, and has
  each gun captain do the same (Falconer, "EXERCISE").
- **The captain of the gun:** points and fires; feels the cartridge home with the priming wire
  (Falconer). The *Shannon* had a 1st and a 2nd captain at each gun (Douglas, p. 147).
- **The gunner:** instructs the men in pointing and sponging during exercise; supplies the exercise
  powder (Regulations 1808, Section VII, Chapter 2, arts. XX-XXI). Prepares the quarters and wets the
  screens round the hatchways before opening the magazine (art. XVII).
- **Quarter gunners:** Mountaine (1783) lists "Quarter Gunner 1 to 4" in his table of a ship's
  people, that is, one quarter gunner to every four guns. The OCR of this table is poor; check the
  page before relying on it.
- **The man who takes care of the powder:** stands on the opposite side of the deck from the side
  engaged (amidships if fighting both sides) and gives a cartridge only to the man appointed to serve
  the gun with it (Falconer, "EXERCISE"). The *Shannon* called them "powder-men" (Douglas, p. 147).
  "Powder monkey" and "powder boy" do not appear in the sources I read.

---

## Sources read

- *Regulations and Instructions relating to His Majesty's Service at Sea* (London, 1808).
  https://archive.org/details/b22017033_0001
- Sir Howard Douglas, *A Treatise on Naval Gunnery*, 2nd edn (London, 1829).
  https://archive.org/details/in.ernet.dli.2015.109568
- J. G. Brighton, *Admiral Sir P. B. V. Broke: a Memoir* (London, 1866).
  https://archive.org/details/admiralsirpbvbro00briguoft
- William Falconer, *An Universal Dictionary of the Marine* (London, 1780).
  https://archive.org/details/universaldiction00falc
- Ralph Adye, *The Bombardier and Pocket Gunner* (London, 1804).
  https://archive.org/details/bombardierpocket00adye
- G. L. Newnham Collingwood (ed.), *Correspondence of Lord Collingwood*, vol. I (London, 1828).
  https://archive.org/details/selectionfrompub01coll
- Woodes Rogers, *A Cruising Voyage Round the World* (1712; ed. Manwaring, 1928).
  https://archive.org/details/cruisingvoyager00roge
- William Mountaine, *The Seaman's Vade-Mecum* (London, 1783).
- Royal Collection Trust, RCIN 405921. https://col.rct.uk/collection/405921/a-naval-review
- morethannelson.com, "The King's Naval Review at Plymouth, August 1789".
  https://morethannelson.com/?p=2759
- Hansard, HC Deb 5 August 1887, vol. 318, cc. 1376-7.
  https://api.parliament.uk/historic-hansard/commons/1887/aug/05/admiralty-the-naval-manoeuvres-reported
- pdavis.nl, "The 1845 Experimental Squadron". https://www.pdavis.nl/Times.php?id=504
- Wikipedia: "Apollo-class frigate", "Thames-class frigate", "Amazon-class frigate (1773)", "HMS
  Druid (1783)", "HMS Shannon (1806)", "Experimental Squadron (Royal Navy)", "Naval artillery in the
  Age of Sail", "List of frigate classes of the Royal Navy".
- threedecks.org, "British Amazon Class".
  https://threedecks.org/index.php?display_type=show_class&id=201

Not seen, though named in the brief: Lavery, *Nelson's Navy*; Caruana, *The History of English Sea
Ordnance*; Padfield, *Broke and the Shannon*; Gardiner, *Frigates of the Napoleonic Wars*; Winfield,
*British Warships in the Age of Sail* (only as cited by Wikipedia and threedecks).

---

## Addendum (D2): ports, arcs, roll and gun crews

Researched 2026-12-06 as an addendum to `docs/references/gunnery.md`. It does not repeat that
note. It answers six questions for the gunnery model: how high the ports stood above the water,
how big they were, how far a gun could be elevated, depressed and trained, how a frigate rolled,
and how many men worked each gun.

How to read this file (the same convention as the main note):

- **Sourced** means I read the passage myself, in the edition named, and give the page. Where I
  read a table from the page image rather than the OCR, I say so.
- **Secondary** means a modern book or web page that I read, but whose own sources I did not check.
- **Inference** means my own reasoning from the sourced material. It is marked as such.
- **Not found** means I looked and did not find it. I have not filled gaps from memory.

The main source new to this addendum is David Steel, *The Elements and Practice of Naval
Architecture* (London: Simpkin and Marshall, 1822 printing of the 1805 work), archive.org item
`elementspractice00stee`. Its "Tables of Dimensions and Scantlings" give, for ten typical ships
from a 110 down to a 32-gun frigate, the height of the ports above the water, the height of the
port sills above the deck, and the size of the ports. The OCR of these tables is unusable, so every
figure from them below was read from the page image (leaf numbers given).

Steel's table columns, in order, are: 110 and 98 guns ("Of Three Decks"); 80, 74, 64 and 50 ("Of Two
Decks"); 44, 38, 36 and 32 ("Frigates"). His 36 has a gun deck of 137 ft and a moulded breadth of
37 ft 6 in, so it is an older and smaller 18-pounder 36 than the Apollo (145 ft). His 38 is 154 ft.
His 32 is 129 ft long and 34 ft 10 in moulded breadth, close to the Thames class (127 ft, 34 ft).
(Gun-deck lengths and breadths read from Folio I, leaf 488.)

---

### 1. Height of the battery above the water

#### 1.1 The design rule

- **Sourced.** Steel (1822), p. 124: "the first thing to be considered in the construction of a
  ship of war is, to determine on the height of the gun-deck ports above the water at the lowest
  place, which is commonly at ⊗, or the midships. This we find, in line of battle ships, should
  invariably be from five to six feet; in frigates, from six to seven feet; and in sloops, cutters,
  &c. from four to five feet." The figure is for a ship "with six months stores, provisions, &c. on
  board" (p. 194, "Of the Gravity, Displacement, and Tonnage": "in all ships of war there is a fixed
  height for the lower sill of the midship port above the load-water line").
- **Sourced.** The same page gives the reason, in words close to a period remark on lee ports: "a
  three-decked ship that cannot open her lower tier of ports upon a wind, but in smooth water only,
  may be taken by a seventy-four-gun ship, properly constructed, so as to keep her lower-deck ports
  open. The same may be said of a seventy-four-gun ship, not having sufficient stability; for she
  may be as easily taken by a thirty-eight-gun frigate, that can make use of all her guns".

#### 1.2 Steel's table: "Height of the Lower Ports above the Water in Midships"

**Sourced** (Steel 1822, Folio I, leaf 488, read from the page image). The "lower ports" are the
gun-deck ports, which for a frigate means her single battery.

- 110 guns: 5 ft 6 in
- 98 guns: 5 ft 0 in
- 80 guns: 5 ft 6 in
- **74 guns: 6 ft 0 in** (load draught 20 ft 3 in afore and abaft)
- 64 guns: 5 ft 6 in
- 50 guns: 5 ft 3 in
- 44 guns: 7 ft 0 in
- **38-gun frigate (18-pounders): 7 ft 8 in** (load draught 17 ft 9 in afore, 19 ft 0 in abaft)
- **36-gun frigate (18-pounders): 7 ft 8 in** (17 ft 4 in afore, 18 ft 4 in abaft)
- **32-gun frigate (12-pounders): 7 ft 0 in** (16 ft 7 in afore, 17 ft 7 in abaft)

#### 1.3 Measured ships of the line

- **Sourced.** Steel (1822), p. 140 (leaf 158, read from the image), heeling trials ordered by
  Admiral Leveson Gower: "Lowest port above water": *Formidable* (98) 5 ft 6 in, *Barfleur* (98)
  4 ft 6 in, *Bombay Castle* (74) **5 ft 1½ in**. So a real 74 in service could sit nearly a foot
  lower than the design figure.
- **Sourced, but American and later.** William Brady, *The Kedge-Anchor* (1848; local copy
  `docs/references/sources/brady-1848-kedge-anchor.txt`), p. 384, table for the U.S. ship-of-the-line
  *North Carolina* (74, launched 1820): "Height from Water to Port-sill 7.6" (7 ft 6 in). Also
  "Height from Port-sills to ... Main Gun-deck 1.11½ ... to Lower Gun-deck 2.2".

#### 1.4 The two classes in the game

- **Not found.** I found no port-height figure for the Apollo class or the Thames class
  specifically. Admiralty sailing-quality reports and Gardiner's books (*The Heavy Frigate*, *The
  First Frigates*, *Frigates of the Napoleonic Wars*) are the likely places; I could not see them.
- **Inference.** Steel's 36 and 38 (7 ft 8 in) bracket the Apollo, and his 32 (7 ft 0 in) is nearly
  a Thames. Taken with his rule of "six to seven feet" for frigates, a fair design figure is about
  **7 ft 6 in for the Apollo and 7 ft for the Thames**, at load draught with six months' stores.
  The *Bombay Castle* case shows a ship in service could float several inches to a foot deeper.

#### 1.5 Ports that could not be opened in a seaway

**The *Droits de l'Homme*, 13-14 January 1797: confirmed.**

- **Sourced.** William James, *The Naval History of Great Britain*, new edn (London: Macmillan,
  1902), vol. II, pp. 13-14 (archive.org item `navalhistoryofg02jame`). The *Indefatigable* first
  made her out as "an enemy's two-decker without a poop, and with her lower-deck ports shut"
  (p. 13). Then (p. 14): "her lower-deck ports, being nearer to the water's edge by 14 inches than
  those of the generality of French 74s, were obliged to be shut almost as soon as opened, to keep
  out the quantity of water that was rushing through them, and which actually poured down upon the
  prisoners in the cable-tier. It was not merely the roughness of the sea, but the heavy rolling of
  the ship for the want of sails to steady her, that thus rendered her lower battery useless to
  her". (She had lost her fore and main topmasts in a squall at 4.15 p.m., p. 13.)
- **Sourced, James's footnotes (p. 14).** The 14 inches comes from the French account. "A British
  army officer, who was a prisoner on board, and whose 'Narrative, &c.' is given at p. 465, vol. vii.
  of the 'Naval Chronicle,' says, 'two feet and a half lower than usual;' but the above account, as
  taken from the French themselves, is probably the more correct." The water in the cable-tier is
  from "Lieutenant Pipon's Narrative".
- **Sourced.** Edward Osler, *The Life of Admiral Viscount Exmouth*, ch. V (Project Gutenberg
  ebook #17929): "The lower-deck guns of the enemy were nearer the water than is usual in
  line-of-battle ships, and in consequence of the heavy sea, she could use them only occasionally."
- **Sourced, the frigates' own trouble in the same action (Osler, ch. V).** "On the main-deck of the
  *Indefatigable*, the men were often to the middle in water. Some of her guns broke their
  breechings four times; others drew the ring-bolts, and from some, the charge was obliged to be
  drawn after loading, in consequence of the water beating into them." "The *Amazon*, being a
  smaller ship, experienced still greater difficulties". (The *Indefatigable* was a razeed 64 and the
  *Amazon* a 36 with 18-pounders.)
- **Secondary.** Wikipedia, "Action of 13 January 1797", says the same and cites James (Conway
  reprint, 2002), p. 12, and Gardiner (ed.), *Fleet Battle and Blockade* (1996), p. 159.

**Other period remarks.**

- **Sourced.** Basil Hall, *Fragments of Voyages and Travels* (1831-33; local copy
  `hall-1831-fragments-of-voyages.txt`), chapter "A Seaman's Grave": in a rising gale, in "the
  flag-ship, on the coast of North America", "The lower deck ports lay completely under water, and
  several times the muzzles of the main-deck guns were plunged into the sea". (Not in action.)
- **Sourced.** W. H. Smyth, *The Sailor's Word-Book* (1867; local copy), "SPUNGE": the rope-sponge
  "is used for service with lower-deck guns in bad weather when the ports cannot be opened except
  at moments for firing".
- **Sourced.** Fincham, *A History of Naval Architecture* (London, 1851; archive.org
  `ahistorynavalar00goog`), p. 237, quoting Captain Rowley's report of the 1845 trials: "Before the
  wind, and in a heavy swell, the *Rodney* would fight her lower-deck guns better, and with more
  safety than the *Albion*." Captain Collier of the *Rodney*: she "can fight and work her lower-deck
  guns well, and has shipped but little water in any of the different exercises" (p. 238).

---

### 2. Port size, sill height above the deck, and height of the gun

#### 2.1 Steel's figures for the upper-deck (frigate battery) ports

**Sourced** (Steel 1822, Folio XXXII, "Upper Deck — continued", leaf 550, read from the image).
For a frigate the upper deck is the gun deck. For a two-decker it is the second battery (18-pounders
in a 74). "Height from the plank to the port sills", then "Ports, deep" and "fore and aft":

- 74 (upper deck): sill 2 ft 0 in above the deck; port 2 ft 8 in deep by 2 ft 10 in fore and aft
- 44: sill 2 ft 2 in; port 2 ft 7 in by 3 ft 0 in
- **38 (18-pdr): sill 2 ft 1 in; port 2 ft 6 in deep by 3 ft 0 in fore and aft**
- **36 (18-pdr): sill 2 ft 2 in; port 2 ft 5 in deep by 2 ft 10 in fore and aft**
- **32 (12-pdr): sill 1 ft 9 in; port 2 ft 4 in deep by 2 ft 6 in fore and aft**

The same table gives the distance between ports as 7 ft 2 in for the 38 and 36 and 6 ft 9 in for the
32, and the number of upper-deck ports as 30, 26 and 26.

#### 2.2 The 74's lower deck, for comparison

**Sourced** (Steel 1822, gun-deck table, leaf 524, read from the image). "Height from the upperside
of the Deck-plank to the upperside of the lower sills": 2 ft 4 in for every ship of the line
(110 down to 50). The 74's gun-deck ports: 2 ft 9 in deep by 3 ft 5 in fore and aft, 7 ft 6 in
apart, 28 in number.

#### 2.3 Rules of proportion

- **Sourced.** Falconer (1780), "PORTS" (local copy): the ports are cut "of a sufficient extent to
  point and fire the cannon, without injuring the ship's side by the recoil", and "the shipwrights
  have established certain dimensions, by which they are cut in proportion to the size of the
  cannon". "The lower and upper edges of the ports are always parallel to the deck, so that the
  guns, when levelled in their carriages, are all equally high above the lower extremity of the
  ports which is called the port-cells [sills]."
- **Sourced.** Falconer (1780), "CANNON": "the heighth of the cheeks and diameter of the trucks must
  conform to the heighth of the gun-ports above the deck". The lower-tier carriages are made so that
  with the breech on the hind axletree the muzzle bears against the top of the port, for securing.
- **Secondary.** J. Bunyard, "The Development of the Naval Truck Gun Carriage" (MA thesis, East
  Carolina University, 2019), p. 38, summarising John Muller, *Treatise of Artillery* (1757),
  pp. 95-97: the cheek's greatest height is 4¾ shot diameters; fore trucks 4 shot diameters, hind
  trucks 3½, "however, this will change dependent on the height of the ship's portholes".

#### 2.4 Height of the gun's axis above the deck

- **Not found.** I found no period or modern figure for the height of the bore's axis (or the
  trunnions) above the deck for a British 18- or 12-pounder.
- **Inference, from Steel and the 1858 instructions (section 3).** The 1858 rule measures the
  room for elevation and depression at the muzzle, with the gun level. It allows 6° to 7° down and
  10° to 11° up. Take an 18-pounder port of 2 ft 5 in to 2 ft 6 in, its sill 2 ft 1 in to 2 ft 2 in
  above the deck, and an assumed 5 ft from trunnions to muzzle (not sourced; the 1858 sweep-piece
  rule uses a 5 ft 6 in radius from the port). Then the muzzle's underside sits about 7 in above the
  sill and its top about 11 in below the port's upper edge, which leaves about 11-12 in for the
  muzzle itself. That puts the axis about **3 ft 2 in above the deck (roughly 36 to 40 in)** for an
  18-pounder, a little below the middle of the port. For the 12-pounder (sill 1 ft 9 in, port
  2 ft 4 in) the same reasoning gives about **2 ft 9 in**. Treat these as estimates good to a few
  inches.

---

### 3. Elevation and depression of a long gun on a truck carriage

- **Sourced, but 1858.** *Instructions for the Exercise and Service of Great Guns, etc., on board
  Her Majesty's Ships* (London, 1858; archive.org `instructionsfor00navygoog`), p. 73 ("Disparting
  Instruction", read from the page image): "Ship's ports usually allow of from 10° to 11° of
  elevation, and from 6° to 7° of depression." The method (pp. 72-3) measures the gap between the
  muzzle and the lower sill (for depression) and the upper sill (for elevation), with the gun level.
  This is the port's limit, not the carriage's.
- **Sourced, as quoted by a modern author.** F. L. Robertson, *The Evolution of Naval Armament*
  (1921; Project Gutenberg #56777), ch. VI, summarising a letter of 1825 by Captain S. J. Pechell to
  the Mediterranean commander-in-chief: "The truck carriages still gave insufficient depression,
  preventing a ship from firing her weather guns at point-blank when listed more than four
  degrees." So the carriage, not the port, limited depression to about 4° in practice.
- **Sourced.** Douglas (1829), p. 223: the only pointing scales issued were "the quarter-sights
  engraved on the sides of the base-rings, in quarter degrees from point-blank to two or three
  degrees". Smyth (1867), "QUARTER-SIGHTS", says the same.
- **Sourced.** Douglas (1829), p. 240: in the *Shannon*, chocks were put under the hinder part of
  the carronade slides "when fighting the weather side, so as to lift them nearly to a horizontal
  plane when the vessel was heeling seven or eight degrees". (Fighting the weather side at that
  heel needs 7° to 8° of depression, which the carronade could not give unaided.)
- **Sourced.** Douglas (1829), p. 175 (the French manual): "Should it be necessary to point
  carronades higher than the elevating-screw will allow, it must be taken off, and the quoin used."
  No figure.
- **Already in the main note.** Adye's 1796 range table for sea-service guns runs to 7° elevation.
- **Not found.** Caruana, Lavery's *Arming and Fitting*, and Spearman's *British Gunner* (1828 edn,
  archive.org `india.history.resource.111918`, which deals with land service) gave me no degree
  figures I could read.
- **Inference.** For 1793-1815, about **7° to 10° of elevation** and **about 4° to 6° of
  depression** is a fair model: the port allowed more depression (6° to 7°) than the quoin and
  carriage did (Pechell's 4°). A ship heeled more than about 4° to 5° could not lay her weather guns
  level without chocking.

---

### 4. Training: how far forward and aft

- **Sourced, as quoted by a modern author.** Robertson (1921), ch. VI, on Sir Charles Douglas in
  the *Duke* (1779-81): he "cleared away all possible obstructions on the gun decks of the *Duke*,
  removing and modifying knees, standards and pillars to allow his guns to be pointed a full four
  points before and abaft the beam: a degree of obliquity hitherto unknown in the navy for broadside
  armament." Robertson quotes Douglas's letter to Lord Barham: "We now dare to fire our guns without
  running them out ... even to the obliquity of three points before or abaft the beam." The same was
  adopted in the *Formidable* and the *Union*. (Four points is 45°; three points is about 34°.)
- **Sourced, but 1858.** *Instructions* (1858), p. 73 (read from the image): "Ships' ports usually
  allow of from 40° to 44° of training each way." The 1843 *Instructions* (archive.org
  `bub_gb_3JBmvXU0AesC`, words of command for running out and pointing; page not noted) describe "Extreme Training": the side tackles are
  shifted "to the Eye-bolt of the next Port", the train tackle to the next ring-bolt, and
  "Handspike-men will train at the rear of the Carriage". "The established Sweep-pieces ... are
  necessary to perform this evolution properly."
- **Sourced, for contrast.** Douglas, *A Treatise on Naval Gunnery*, 4th edn (London, 1855;
  archive.org `bub_gb_PK50sbOOfjUC`), on heavy guns in the French steamers *Caméléon* and *Pluton*:
  ports "the sweep or open of which is limited to about 14° or 15° on each side of the directrix".
- **Sourced.** Douglas (1829), pp. 174-5 (the French manual): when passing an object quickly, "the
  guns should not be traversed fore and aft, to anticipate the object, but should be pointed square
  in the ports". "A very oblique fire is very uncertain; it strains the ship's sides, the shot hit
  with less force, and meet with more resistance."
- **Secondary.** A wargames forum post (theminiaturespage.com, "Guns arc of fire") gives about two
  points either side for an ordinary 18th-century broadside gun, citing Tunstall and Tracy. I did not
  check that source.
- **Carronades: not found.** No source I read gives a number for a carronade's arc on its slide.
  The 1843 *Instructions* say only that "Carronades are laid and pointed by the Elevating-screw and
  Train-ropes".
- **Inference.** Before Douglas's reforms a broadside gun trained perhaps two points (about 22°)
  each way; Douglas's "hitherto unknown" four points implies less was normal. In 1793-1815 a fair
  model is **about 20° to 30° each side of square** for an ordinary ship, up to about 45° in a ship
  fitted as the *Duke* was. A carronade pivots on a bolt under its port, so its port need only clear
  the barrel; it probably trained at least as far, but that is unsourced.

---

### 5. Rolling: period and amplitude

- **Sourced.** Douglas (1829), pp. 232-3: "suppose a vessel, in action, be rolling eight degrees,
  performing each roll in about four seconds of time." A delay of one second between trigger and
  discharge then moves the elevation two degrees. Glascock (1836; local copy), p. 27, quotes the same
  passage.
- **Sourced.** Douglas (1829), p. 240: the *Shannon* fitted her carronades to fight the weather
  side "when the vessel was heeling seven or eight degrees".
- **Sourced, two-deckers in 1845.** Fincham (1851), pp. 237-8, from the trials of the experimental
  squadron. In light wind "with a rolling swell", by pendulum: *Albion* 15° to starboard and 16° to
  port; *Rodney* 9° and 7°; *Superb* 9° and 10°; *Canopus* 10° and 11°. Captain Collier: the
  *Rodney*'s "extreme rolling has been 27°, while that of the *Albion*, *Vanguard*, and *Superb*, I
  hear, has been from 40° to 45°". The *Superb*'s rolling was quick, "in proportion to the
  *Canopus*, as about three to two". No periods in seconds are given.
- **Sourced, stability of a 74.** Steel (1822), p. 141 (leaf 159, read from the image): the centre of
  gravity below the metacentre (the metacentric height) was 3 ft 5.1 in in the *Formidable* (98),
  3 ft 9.2 in in the *Barfleur* (98) and **4 ft 5.7 in in the *Bombay Castle* (74)**.
- **Not found.** No measured roll period in seconds for any frigate or 74 of the period; no
  metacentric height for a frigate. Inman and Harland were not seen.
- **Inference: the period.** Douglas's "each roll in about four seconds" most naturally means one
  swing from side to side, so a full period of about 8 seconds. As a check, the textbook formula
  T = 2πk / √(g·GM), with the radius of gyration k taken as 0.35 to 0.40 of the beam (a modern rule
  of thumb, not sourced here), gives for the *Bombay Castle* (GM 4.48 ft, breadth about 48 ft from
  Steel's 74) a full period of **9 to 10 seconds**. For a frigate of 38 ft beam with a GM of 3 to 5 ft
  it gives **7 to 9 seconds**. A model value of **about 8 seconds full period for the Apollo**, a
  little less for the narrower Thames, fits all three.
- **Inference: the amplitude.** About 8° each way in a moderate sea in action (Douglas), 7° to 15°
  in a swell with little wind (1845), and 25° to 45° at the extreme in heavy weather.

---

### 6. Men per gun

- **Sourced, British, the best period table found.** Falconer (1780), "QUARTERS" (local copy
  `falconer-1780-universal-dictionary.txt`, about line 14320): "The number of men appointed to manage
  the artillery is always in proportion to the nature of the guns, and the number and condition of
  the ship's crew. They are, in general, as follow, when the ship is well manned, so as to fight both
  sides at once occasionally":
  - 42-pounder: 15
  - 32-pounder: 13
  - 24-pounder: 11
  - **18-pounder: 9**
  - **12-pounder: 7**
  - **9-pounder: 6**
  - 6-pounder: 5
  - 4-pounder: 4
  - 3-pounder: 3

  "This number, to which is often added a boy to bring powder to every gun, may be occasionally
  reduced, and the guns nevertheless well managed." The main note said no British table was found;
  this one was in a local source all along.
- **Sourced, how a quarter bill was made.** Glascock, *The Naval Service, or Officer's Manual*
  (1836; local copy), p. 235: "the crew of each gun and its opposite, are to consist of equal
  numbers of men from both watches", odd numbers to the starboard watch. His footnote: "When an odd
  number of men are stationed as the crew of a gun, such as nine, eleven, or thirteen, the odd man
  should be alternately of the larboard and starboard watch." So 9, 11 and 13 were ordinary crews.
- **Sourced, the 1843 standard.** *Instructions* (1843), opening section on stationing the men (page not noted): "the complements of all classes of
  Her Majesty's Ships ... will admit of the crew of each Gun being composed of six persons and the
  Powderman", any more being "Auxiliaries" for running out and training. The 1858 *Instructions*
  have exercises "with 14 Men to a Lower, Middle, or Main Deck Gun" and "with 9 Men to an Upper Deck
  Gun" (the guns of the 1850s).
- **Carronades.** No British figure found. The French manual (Douglas 1829, p. 163, art. 136) gives
  four: "Captain of carronade 1, Privates 2, Provider 1", with a "taught breeching" (non-recoil).
- **Already in the main note.** Douglas (1829), pp. 147-8: in the *Shannon* one crew served a gun
  and its opposite, and when both sides fought the 2nd captain took the opposite gun.
- **Not found.** Lavery's *Nelson's Navy* quarter bills, the 1817 committee's exercise, and the
  Navy Records Society volumes other than *Logs of the Great Sea Fights* (which has none) were not
  available to me.
- **Inference.** Falconer's is a "well manned" figure for one gun when the ship could man both
  sides. For the model: **18-pounder 9 (plus a powder boy), 12-pounder 7, 9-pounder 6**. For a
  32-pounder carronade, about 4 to 6 men: the French four, plus a powder boy, plus a man or two for
  the train-ropes. Check against the Apollo's 264: 13 × 9 + 2 × 6 + 7 × 5 ≈ 165 men for one side,
  which fits the estimate in the main note (section 4.2). The Thames, with 215 men: 13 × 7 + about
  5 carronades × 4 ≈ 111 for one side.

---

### Sources read for this addendum

- David Steel, *The Elements and Practice of Naval Architecture* (London: Simpkin and Marshall,
  1822 printing of the 1805 work). https://archive.org/details/elementspractice00stee (tables read
  from leaves 158, 159, 488, 524 and 550).
- William James, *The Naval History of Great Britain*, new edn, vol. II (London: Macmillan, 1902).
  https://archive.org/details/navalhistoryofg02jame
- Edward Osler, *The Life of Admiral Viscount Exmouth*. https://www.gutenberg.org/ebooks/17929
- Sir Howard Douglas, *A Treatise on Naval Gunnery*, 2nd edn (London, 1829).
  https://archive.org/details/in.ernet.dli.2015.109568 ; 4th edn (London, 1855),
  https://archive.org/details/bub_gb_PK50sbOOfjUC
- *Instructions for the Exercise and Service of Great Guns, on board Her Majesty's Ships* (London,
  1843). https://archive.org/details/bub_gb_3JBmvXU0AesC
- *Instructions for the Exercise and Service of Great Guns, etc., on board Her Majesty's Ships*
  (1858). https://archive.org/details/instructionsfor00navygoog
- F. L. Robertson, *The Evolution of Naval Armament* (London, 1921).
  https://www.gutenberg.org/ebooks/56777
- John Fincham, *A History of Naval Architecture* (London, 1851).
  https://archive.org/details/ahistorynavalar00goog
- J. Bunyard, "The Development of the Naval Truck Gun Carriage" (MA thesis, East Carolina
  University, 2019).
  https://thescholarship.ecu.edu/bitstream/handle/10342/7250/BUNYARD-MASTERSTHESIS-2019.pdf
- Local copies in `docs/references/sources/`: Falconer (1780), "QUARTERS", "PORTS", "CANNON";
  Brady (1848), p. 384; Hall (1831-33); Glascock (1836), pp. 27, 235; Smyth (1867), "SPUNGE",
  "QUARTER-SIGHTS".
- Wikipedia, "Action of 13 January 1797"; theminiaturespage.com, "Guns arc of fire"
  (http://theminiaturespage.com/boards/msg.mv?id=218769).

Not seen: Gardiner's frigate books, Lavery's *Arming and Fitting* and *Nelson's Navy*, Caruana,
Harland, Inman, the 1817 exercise, Pipon's narrative in the *Naval Chronicle* vol. VII.

## Addendum (D7): the Thames class's sailing

Searched 2026-12-07 for the class's sailing qualities, to set the *Circe*'s targets.

- **Found (secondary only):** Wikipedia's article on the Thames class, after Winfield, gives the
  class between 9½ and 12 knots by the weather, half a knot to a knot slower than Bately's
  Richmonds of 1757, of which it was a revival. It calls the ships still fairly weatherly, but
  says the Richmonds' excellent heavy-weather qualities were mostly lost, and that they were
  harder to handle when stored for a long voyage.
- **Not found:** any log or sea-trial figure for a single ship of the class. The National
  Maritime Museum holds Henslow's specifications for *Circe* and *Pallas* (1804); their contents
  were not read.
- **Used:** the Apollo's targets with every speed scaled by Froude's law of comparison to the
  gundeck lengths, √(127/145), about 6% slower, with the same heel, leeway and pointing
  (`THAMES_TARGETS`, `src/trials/targets.ts`). That gives 8.9 knots on a beam reach and 10.3 on a
  broad reach in force 5, inside the 9½ to 12 the secondary sources give for the class in
  stronger winds. The heavy-weather fault is not modelled.
- **Sources:** https://en.wikipedia.org/wiki/Thames-class_frigate;
  https://en.wikipedia.org/wiki/HMS_Circe_(1804);
  https://www.rmg.co.uk/collections/objects/rmgc-object-461224 (the specifications, not read).
