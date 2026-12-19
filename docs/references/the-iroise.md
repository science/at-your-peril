# The Iroise: the Approaches to Brest, for Mission 3

Research for mission 3's phase 1, the coast of the Iroise (`docs/design/the-fleet-is-out.md`; the coordinator's request,
2026-12-19). It has three parts:

1. Faden's *Petit Neptune Français* on this coast. The sailing directions are given verbatim, as in
   `faden-extracts.md`, and the two plates that cover it are described.
2. What the game's coast model needs for the Iroise. This covers depths and bottoms, the tide and its streams, the
   leading marks and the dangers, each said against the pipeline built for Saint-Brieuc (`the-coast.md`).
3. How the inshore watch on Brest was actually kept, from Howe's instructions of 1795, Pellew's frigates in 1796 and
   1797, and St Vincent's advanced squadron under Saumarez in 1800, in their own words.

`the-brest-fleet-1796.md` already holds the December 1796 sortie: the ships, Pellew's days, the weather and the
news. It is not repeated here.

## Sources

- **Faden.** *Le Petit Neptune Français: or, French Coasting Pilot.* London: W. Faden, 1793. This is the same scan
  as before (Google Books 6C8BAAAAQAAJ, kept outside the repository, `~/dev/sources/at-your-peril/`). "p" is the
  PDF's page, and the book's own page follows in brackets. The words are as printed, with the long s read as s.
  - The text layer drops every fraction ("about of a league", "at least 4 league"). Each fraction and each compass
    quarter below was read from the page image instead (session 21, 2026-12-19).
- **Faden's measures.**
  - His soundings are French fathoms of five French feet, about 1.62 m (p10; `faden-extracts.md`).
  - His leagues are taken here as marine leagues of three nautical miles, twenty to a degree. The book does not say
    so on these pages.
- **Edward Osler,** *The Life of Admiral Viscount Exmouth* (London, 1835), written "under the eye" of Pellew's
  brother Fleetwood. Read in Project Gutenberg's text, eBook 17929
  (<https://www.gutenberg.org/ebooks/17929>), which is in the public domain.
- **Sir John Ross,** *Memoirs and Correspondence of Admiral Lord de Saumarez* (London, 1838), volume 1. Read in
  Project Gutenberg's text, eBook 26031 (<https://www.gutenberg.org/ebooks/26031>), which is in the public domain.
  - It prints Howe's instructions of 5 February 1795 to the ships watching Brest.
  - It prints St Vincent's orders of 7 and 8 August 1800 to the advanced squadron.
  - It prints Saumarez's own letters from the Black Rocks and Douarnenez bay.
- **WarHistory.org,** "The Western Squadron", on Hawke's blockade of 1759:
  <https://warhistory.org/article/the-western-squadron?amp=0>. It is a secondary source, used only for the rates of
  the tide and the shape of the coast, both of which agree with the other sources here.
- **Modern figures for the streams:**
  - [Wikipedia, Raz de Sein](https://en.wikipedia.org/wiki/Raz_de_Sein) and
    [its French page](https://fr.wikipedia.org/wiki/Raz_de_Sein);
  - [Wikipedia, Fromveur Passage](https://en.wikipedia.org/wiki/Fromveur_Passage) and
    [Passage du Fromveur](https://fr.wikipedia.org/wiki/Passage_du_Fromveur);
  - [Wikipedia, Goulet de Brest](https://en.wikipedia.org/wiki/Goulet_de_Brest);
  - Yachting Monthly, ["Raz de Sein pilotage advice"](https://www.yachtingmonthly.com/cruising-guides/raz-de-sein-pilotage-advice-for-cruising-sailors-91674)
    (Ken Endean, 2023);
  - [bateaux.com on the Chenal du Four](https://www.bateaux.com/article/31865/conseils-pour-passer-le-chenal-du-four).
  - None of these is SHOM's tidal-stream atlas, which is not open. They are good enough to set the game's zones, as
    the Fédération Voile-Aviron's guide was for Bréhat (`data/coast/streams.json`).
- **The tide gauge at Brest:**
  - SONEL, ["The historical French heritage"](https://sonel.univ-lr.fr/The-historical-French-heritage.html);
  - REFMAR, [300 years of sea-level observations at Brest](https://refmar.shom.fr/sites/default/files/2024-07/300ans_observations_niveau_mer_Brest_JR2022.pdf).

## A few terms first

- **The Iroise (Passage de l'Iroise):** the open sea in front of Brest. It lies between the islands south of Ushant
  (Molène and Béniguet) and the Raz, "about 6 leagues wide".
- **The Four (Passage du Four, the Chenal du Four):** the inshore channel between the mainland and the islands, from
  the rock called the Four south to Saint-Mathieu. It is the short way to Brest from the Channel. Faden also uses
  "the Four" for the rock itself.
- **The Raz (Passage du Raz):** the channel between the Bec du Raz and the Île de Sein. It is the short way south.
  Faden also calls it the "Raz de Fontenay" and the "Raz des Saints".
- **The Fromveur:** the channel between Ushant and Molène. Faden does not name it.
- **The Goulet:** the narrow entrance to Brest water, between the Pointe des Capucins and the Pointe du Portzic.
  Faden calls it the "Bay of Brest" and gives its north and south channels.
- **The Black Rocks:** the Noires, which the inhabitants call the "Bossevins" (Faden, p102). They lie about a league
  west of Saint-Mathieu. The inshore squadron's station was named after them.
- **The Saints, or Seams:** the Île de Sein and its reef, the Chaussée (Faden's "Pont de Sains").
- **HW Brest:** high water at Brest. Every stream in the Iroise is timed from it, today as then.

## 1. Faden on the coast from the Four to the Raz

These directions run south, in the order a ship coming from the Channel meets them. All are in Chapter III,
"Directions for Sailing on the Coast of France in the Atlantic Ocean", book pages [53] to [64].

### The Four and the inshore passage (p100, book page [53])

> **The FOUR.**
> THE Four, "the oven," is situated on the westernmost point of the coast of Bretagne. It is a huge black Rock, never
> covered, and shaped like an oven, whence it takes its name. This rock is a good ¼ league distant from land, and is
> the chief mark to pass by the Isle of Ouessant, or Ushant, to Brest, or the Raz de Fontenay, most commonly called
> Passage du Four: it is distant from Ushant 3 or 4 leagues E N E and W S W.

> **Directions for sailing to the ISLAND of USHANT.**
> From the Four to the Point of Conquet the land runs 4 good leagues southwards, with a number of rocks above and
> below water all along the coast. But there are several rocks above water, which are wide of all the rest, and along
> which you must sail at within one or two cables length, steering south, and S ¼ E as far as Point Conquet, to which
> also you give a birth of one or two cables length, and because of a rock under water, called La Vinotiere, which is
> directly west of the point. When you have doubled this point, and begin to open the port of Conquet, you must steer
> farther off, on account of the rocks called Les Mulées, that lie south of Conquet, and stretch a good way out into
> the sea.

> **LES PLATRESSES.**
> Two leagues to the S W ¼ S of the Four, and above 2½ N W ¼ W of Point Conquet are some very dangerous rocks under
> water, called the Platresses; they lie about half way between the isles south of Ushant and the main land.
> The marks when you are turning into this passage are as follows, viz. in your entrance or going out, at Point of
> Conquet you see too vallies, the westernmost of which is the larger; when you have brought St. Matthew's Cloister

### The Platresses' marks, and the islands (p101, book page [54])

> in a line with the little valley, or a little more to the east, you are then near the land, and must therefore tack
> about and stand to the west; and when the said Cloister comes a little without Point Conquet, you are immediately
> to tack about to land, for should it fall two ships lengths to the west of Conquet Point, you are very near the
> Platresses. There is a mill directly E ¼ S of them; when this mill is bearing S E you are to the north of the
> Platresses; and when it bears east, you are to the south of those rocks.
> Between the Platresses and the land are also two Rocks under water, having at least from 15 to 18 feet upon them at
> low water, spring tides, and which have been discovered by the king's ships. The marks for these are, a mill on the
> land, and a little tower that stands on the brink of the sea: when you have brought these two in a line, you are
> then directly abreast of the nothernmost rock, called La Valbelle; and when you keep the same mill in one with a
> high rock, which is the most southerly of all those that appear above water, you are then abreast the southernmost
> rock, called Le Tendéoc.
> West of the Platresses, and about half way between them and the islands south of Ushant, is a high rock, which
> appears like a ship under sail. This rock is called La Haile, and from it to the isles is no passage, because of the
> rocks between.
> The isles to the S E of Ushant are seven in number; and the last, which is the southernmost, and called Beniguet,
> is distant from Ushant 3 leagues S W. It is dangerous sailing about all these isles, both on the eastern and western
> sides, because of the numbers of rocks that surround them. There are however several channels, but they are known
> only to the inhabitants of the place. West of these islands, and near a league off at sea, are two banks of Rocks
> under water, which ought to be avoided by those who sail near the coast.
> Four leagues S S E of Ushant and 2 leagues W S W of the south end of Beniguet, is also a bank of rocks under water;
> and between this bank and the Noires, two bulky rocks above water; about a league south of Beniguet Island, you
> meet with a number of rocks above and below water, which are very dangerous, and should be carefully avoided.

("The isles to the S E of Ushant ... Beniguet ... 3 leagues S W" is as printed. Béniguet lies south-east of Ushant,
not south-west.)

### The Black Rocks, Blanc Sablon, Saint-Mathieu (p102, book page [55])

> South of the Noires is also a great rocky ledge contiguous to the above rocks, and running near half a league to
> the south. To the east of the easternmost of these rocks are several small reefs, at the distance of about two
> cables length. The two rocks which I call the Noires (the black),* because they are better known by that name, the
> inhabitants have named the Bossevins. They are about a league west, inclining a little to the south of St.
> Matthew's Point; and Beniguet lies about ¾ of a league to the westward of Ochriste Church, which stands half way
> between Conquet and St. Matthew. To the north of Isle Beniguet is a great rocky Bank, which runs almost half a
> league northward.
> * These are what the English sailors call the Black Rocks.

> **BLANC SABLON.**
> To the north of Point Conquet is the Bay of Blanc Sablon, where you may anchor in 8, 9, or 10 fathoms water, sandy
> bottom. Between this bay and the point very near the land, a rock lies under water, named La Petite Vinotiere. This
> coast must not be approached within a cable's length, nor are you to keep wide of it more than two lengths, because
> of the Grand Vinotiere, another rock to the west of Point Conquet.
> *The tides are very strong in this passage, the flood setting north and the ebb south; the moon in the W S W and
> E N E points makes high water.*

> **St. MATTHEW'S POINT.**
> From Point Conquet to St. Matthew's Point the land runs ¾ of a league south. Point St. Matthew, known by its
> light-house, has several rocks above water, called Les Moines (the monks), and wide of them to the S W are others
> under water, which stretch at least ¼ league in the sea: off St. Matthew's there is a passage between the former
> rocks and the land, but very narrow; and south of Conquet harbour, a ridge of rocks extends at least two or three
> cables length in the sea to westward: wherefore when you come from the Four, and have doubled Point Conquet, you are
> immediately to stand off from the western coast to avoid them, as was before directed.

### Ushant, the Cock, the Buzec (p103, book page [56])

> **USHANT, or OUESSANT.**
> Ushant, 3 leagues distant from the main land of Britanny, is a steep and craggy island almost all round, 1½ league
> in length N E and S W, and ¾ of a league in breadth. It has a harbour on the S W end, but of difficult access, and
> frequented only by the inhabitants. A light-house stands at the entrance of this harbour, and on the S westernmost
> point of Ushant. The rest of the island is almost surrounded with rocks, except on the northern side, where there is
> also anchorage. Between Ushant and another small island, named Queler, which is very near it, a vessel lies
> sheltered from all winds.

> **ROCK, called the COCK.**
> From St. Matthew's Point to that of Bertheaume the land runs to the east about 1¼ league, and, between the two, a
> good ¼ of a league off the shore, is the rock called the Cock. It lies directly to the north of the Parquette,
> having between it and the land a passage in 10 or 12 fathoms water. In coasting near the land, if you would pass
> wide of the Parquette, in your course to Brest, you must keep Isle Beniguet clear of Point St. Matthew, so that you
> may have it in full view, and steer thus till you have brought Point Bertheaume to bear north, after which you may
> stand to the east.

> **BUZEC ROCK.**
> About ½ a league to the south of Point Bertheaume is the Buzec, a rock very dangerous to large ships at low water.
> To avoid this rock you must observe that on a small island to the west of Point Bertheaume there is a little tower,
> or beacon; when you bring it in a line with another tower that stands close to the shore in Bertheaume cove,
> directly north of the first mark, and till two other small towers, which are on the east point of the great cove of
> Bartheaume are likewise in a line, you are then upon the said rock of Buzec; but if you do not bring these marks on
> with each other at the same time, you are passing to the north or south of the said rock. There is also another
> mark, which is of service only in clear weather: it is a tower on the south shore of Poldavid bay, which must be
> brought on with a high steeple called

### Bertheaume road, the Goulet, Camaret (p106, book page [57])

> Buzec, from the name of the rock. The anchorage in the road of Bertheaume is from 8, 10, to 12 fathoms; the bottom
> sand and mud, and you are sheltered from the north, N E, and N W winds.

> **BAY of BREST.**
> Those who would enter the Bay of Brest may range along both sides of the coast, and have nothing to fear: but not
> in the middle of the Channel, on account of the rocks called Les Fillettes, and the Mingan; the former of which are
> never uncovered but at spring tides; and the other is always above water, except at spring tides.
> When you come by the north channel, you range along the north coast without any fear; and in sailing through the
> south channel you must steer along the south coast, keeping the castle of Brest in full view, clear of Penaleuch
> point. When you have brought the two steep points of the land which lie east of Camaret into a line, and have also
> the castle of Brest hid by the point of Penaleuch, you are then upon the Fillettes. It is very dangerous passing
> between the Mingan and the Fillettes, because of the rocks under water. Within the Bay of Brest you anchor where
> you please, in 8, 10, or 16 fathoms water, muddy ground.
> *It is high water there at half an hour after four o'clock, and the sea rises 4 fathoms (French measure)
> perpendicular.*

> **CAMARET.**
> Without the Bay of Brest, on the south side, is the road of Camaret, in a great cove, where the anchorage is from 8
> to 10 fathoms, on a muddy bottom, and safe from the E S E, south, and S W winds. There is a little harbour in this
> cove, fit only for small ships, where they are sheltered from all winds; but it is dry every tide.

> **TOULINGUET ROCKS.**
> About half a league to the west of Camaret bay, is the cape of that name, off which a number of rocks under water
> extend above a cable's length to the S W. Without them is a high and big rock, called Toulinguet: you

### Toulinguet, the Parquette and the shoals south of it (p107, book page [58])

> pass between it and Camaret point, steering close by the rock, and from thence standing away towards the Raz des
> Saints, or Raz de Fontenay, which is commonly called Passage du Raz (the race channel). You may also pass by the
> west of Toulinguet, keeping off it two or three ships length. But when you are past the south point of Toulinguet,
> you must steer two or three cables length to the S E, to avoid the rock Le Bellen; after this you take your course
> for the Raz.

> **LA PARQUETTE ROCK.**
> Above 1¼ league to the W S W of Point Camaret, and near 1¾ league S S E of Point St. Matthew, lies La Parquette, a
> rock most commonly above water; when it is covered the sea always breaks over it, unless in an extraordinary calm,
> or at the time of high water. Between this rock and Toulinguet you meet with nothing but rocks, mostly under water,
> and though there are several passages between them, they are known only to the inhabitants.

> **ROCKS called LE GOUEMONT and LA VANDREE.**
> About ¾ of a league to the W S W of the Parquette stands the rock Le Gouemont, ½ a league due south of Point St.
> Matthew. About 4 or 5 cables length from this rock to the west, inclining a little to N W is another, named La
> Vandrée. These two rocks have at least between 12 and 13 feet water upon them at low water, spring tides.

> **LES BASSES DU LIS and LE MENJAN.**
> About a league due south of the Parquette are several rocks, named Les Basses (the shoals) du Lis, from the ship Le
> Lis, which touched upon them; before which accident they were unknown: at low tide they have at least 14 or 15
> feet water; and one league to the E S E of this rock is another, named Le Menjan, which lies as deep as the other.

> **POINTE DES PEZEAUX.**
> Half a league and more to the south of Point Camaret is situated Pointe des Pezeaux, which consists of steep cliffs.
> South of this point are 5 or 6

("½ a league due south of Point St. Matthew" for the Gouemont is as printed. It does not agree with "¾ of a league to
the W S W of the Parquette", which is itself 1¾ leagues SSE of the point. One of the two is a misprint.)

### The Tas de Pois, Douarnenez bay, the coast to the Raz (p108, book page [59])

> great rocks, which go by the name of Tas de Foin, (or hay-ricks) on account of their similitude to heaps of hay.

> **LE BEC DE LA CHEVRE.**
> Two leagues S E ¼ S of Point des Pezeaux lies the point called Le Bec de la Chevre (the she-goat's bill); between
> them lies the bay of Dinan, which is much to the east. Le Bec de la Chevre is forked, and makes two points, from
> whence project little banks of rocks, which extend a good ¼ of a league into the sea.

> **ROCKS called LE BOUC, LA CHEVRE, and LE CHEVREAU.**
> Above three quarters of a league N W of Le Bec de la Chevre lies the rock called Le Bouc (the goat); and above half
> a league north of this, another rock, called La Chevre (the she-goat). These two rocks are always above water. Above
> half a league almost north of the Goat stands another rock, named Le Chevreau (the kid), which is covered and
> uncovered every tide.

> **BAY of POLDAVID, more commonly known by the name of DOUARNENEZ BAY.**
> Within Le Bec de la Chevre is the Bay of Douarnenez, which runs up 3 leagues within the land. The road of Poldavid
> lies at the south-easternmost angle of it, under the town of that name, and the anchorage is in 6, 7, or 8 fathoms
> water. Poldavid is situated above 3 leagues S E ¼ E of Le Bec de la Chevre.
> From Poldavid to the Bec du Raz, (the race bill) the coast runs above 6½ leagues to the W ¼ N W. The land is all
> high and steep, and makes a number of points, which project into the sea; and some of them are beset with rocks,
> which make it dangerous to range too near them.
> From Point St. Matthew to the Raz the course is above 6 leagues south.
> *Due regard must be had to the tides; for at the opening of the bay of Brest the flood sets to the N N E, and the
> ebb to the S S W.*

### The Raz (p109, book page [60])

> **Rocks called LA VIEILLE and LA PLATTE.**
> West of Bec du Raz are a number of high rocks above water, the highest of which, named La Vieille, (the old woman),
> stands farthest off the land. Half a cable's length farther towards the sea is another rock under water, called La
> Platte (the flat). When you pass by the Raz you steer wide of all these rocks, leaving the Old Woman two cables
> length to the landward of you.

> **ISLE DES SAINS, LE CHATS, and LE CORNET.**
> One league and a third westward of the Bec du Raz lies the Isle of Sains. It is a very flat spot of land, but
> however inhabited by fishermen. Three quarters of a league eastward of this isle, bearing a little towards the Old
> Woman, are two ledges of rocks, of which the nearest to the island is named Le Pont de Chats (the cat's bridge), and
> the other, Le Cornet (the horn). The passage of the Raz lies between those ledges and the Old Woman, with a depth of
> 14 or 15 fathoms water; sandy bottom.
> *The tides are here very strong; the flood bears to the north; the ebb to the south; and the moon in the S W ¼ W,
> and N E ¼ E, makes high water.*

> **LIVENET ROCK.**
> Three quarters of a league N E ¼ N off the Isle of Sains, and a good league and half W N W from Bec du Raz, stands a
> high and big rock, called Livenet, encompassed with a number of other rocks under water, which require great
> caution in sailing from the Raz, especially as the current sets over them.

> **STEVENEC ROCK.**
> In sailing from the south, when you are under a necessity of turning in the Raz, you ought to tack towards the land,
> because of the current just mentioned. There is no passage between the Livenet and the Isle of Sains on account of
> the Stevenec.

> **ROCKS, called LE PONT DE SAINS, or SAINTS.**
> From the Isle of Sains a great ridge, or ledge of rocks runs west and

### The Saints, the Iroise, and the tides (p112, book page [61])

> W ¼ S, about 3 leagues into the sea. These rocks are called Le Pont de Sains, or bridge of Saints; the greatest
> part of them lie under water, and the other appear above it, according to the tides. The farthest in the offing are
> distant from Bec du Raz 4 leagues westward, bearing a little on the south, and from Ushant near 9 leagues, about
> north and south.

> **The CHANNEL, called PASSAGE DE L'IROISE.**
> Between the isles which lie to the south of Ushant and the Raz is a large channel, about 6 leagues wide, called
> L'Iroise, through which is the common track for ships to and from Brest, &c. Its depth is from 40 to 45 fathoms; on
> a bottom of putrid shells, and mouldering pieces of old rocks.
> *The tides are here from 4 to ½ an hour after 4 o'clock; the flood sets to the N E, and the ebb to the S W.*

> **TIDES AND CURRENTS.**
> In the Passage du Four the currents are very strong; the flood sets north, and the ebb south; and the highest tides
> are when the moon is in the W S W, or E N E.
> At the opening of the Bay of Brest the flood sets N N E, and the ebb S S W.
> In the Bay of Brest the tides rise 5 fathoms perpendicular, and it is high water at ½ past 4 o'clock.
> In the Passage du Raz the currents are very strong; the flood sets to the north; the ebb to the south; and the
> highest tides are when the moon is in the S W ¼ W, and N E ¼ E.
> In the Passage de l'Iroise the flood sets to the N E, and the ebb to the S W; and it is generally high tide at 4
> o'clock, or ½ an hour after.

The rise at Brest is "4 fathoms (French measure)" on p106 and "5 fathoms" on p112. That is 6.5 m against 8.1 m. The
first is near the modern range at mean springs, and the second would be a high equinoctial spring.

### The soundings off Ushant (p112 to p115, book pages [61] to [64])

There are two pages and more of these, by bearing from the island and distance in leagues. Here are the nearer ones,
which a ship making the land would get:

> South South West, At 7 or 8 leagues you find 55 fathoms, on a bottom of white, red, and yellow sand, intermixed
> with bits of shells which resemble rind of cheese.
> South West, From 8 to 9 leagues, 75 fathoms; sand and decayed stones, with bits of rotten shells.
> West South West, At 8 or 9 leagues, from 65 to 70 fathoms; reddish and grey sand, mixed with little decayed stones,
> and bits of fine shells, and others like parings of cheese.
> West, At 5 or 6 leagues, 70 fathoms; coarse red sand, and some awl-points, with clear and rotten shells.
> West of Ushant, At 6 leagues, 65 fathoms; sand mixed with rotten shells. At 4 and 5 leagues, from 60 to 64 fathoms;
> pebbles, rotten shells, and some awl-points.
> West North, At 5 leagues, from 65 to 68 fathoms; yellow and white sand, with little awl-points, and bits of fine
> shells.
> West North West, At 5 leagues, 65 fathoms; grey sand, with small flat stones, awl-points, and little shells.
> North West, At 9 or 10 leagues, 55 fathoms; grey sand, with flints of divers colours.

("West" and "West North" are as printed. They are the book's "West ¼ South" and "West ¼ North", which have lost
their quarters.) "Awl-points" are the small sharp spiral shells that the lead's tallow brings up.

From p94, book page [49]: "Along the coast of Britanny, from the Seven Isles to the Four, 2 or 3 leagues off land,
the depths are from 40 to 45 fathoms; coarse gravel, and small flints of divers colours."

### Courses and distances (p115, book page [64])

> From Ouessant, or Ushant, to the Caskets, NE by E 40 leagues.
> to the Start Point, NNE a little to the N 35 leagues.
> to the Lizard, N by W ... 27 leagues.
> to the Scilly Islands, N W 38½ leagues.
> to St. Matthew's Point, SE 4½ leagues.
> to the Passage du Raz, NNW 9½ leagues.

The last is as printed. The Raz is south-south-east of Ushant, so "NNW" is the course from the Raz to Ushant. The
Lizard line runs into its neighbour in the text layer and is not read further here.

### The time of the tide, and the rise (p25, book page [xvi], Belidor's table)

> Passage du Four 4 0 ... Brest 3 30

"Along the south coast of Bretagne, from the entrance of the mouth of the River Loire, to the Raz of Fontenay, in the
Iroise, and Passage du Four, the tide rises 18 feet. In the Roads of Douarnenez, and of Bertheaume, it rises 20
feet." Those are French feet: 5.8 m and 6.5 m.

**Belidor and the directions disagree.** Belidor's table has high water at Brest at full and change at 3 h 30. The
directions have it at "half an hour after four" (p106, p112). The directions' moon bearings say the same as their
clocks. Each point of the compass is 45 minutes of the moon's movement past south, so a W S W moon, six points, is
4 h 30 (the Four). A S W ¼ W moon, 4¼ points, is about 3 h 10 (the Raz). The modern establishment of Brest is about
3 h 45 (as recalled, not checked here), so both figures would be within the period's error. The game takes its times from the modern gauge in any case
(part 2, below).

### Places by astronomical observation (p22 and p24, book pages [xiii] and [xv])

These are from Maraldi and Cassini de Thury's table, read from the text layer. The test is that each line's
longitudes from London and from Paris differ by the same 2° 25′ 15″, which all three do. London is taken as 5′ 48″
west of Greenwich, as in `faden-extracts.md`.

- **Brest:** latitude 48° 22′ 55″; 4° 25′ 35″ west of London, so about 4° 31′ 23″ W of Greenwich.
- **St. Mathew** (among the lighthouses): latitude 48° 19′ 52″; 4° 42′ 10″ west of London, about 4° 47′ 58″ W.
- **D'Ouessant** (among the lighthouses): latitude 48° 28′ 30″; 4° 59′ 18″ west of London, about 5° 05′ 06″ W.

The modern places should be checked against these when the coast is built, as Fréhel's and Saint-Brieuc's were. On
the figures as recalled, and not checked here: Saint-Mathieu's light is at about 48° 19′ 50″ N, 4° 46′ 20″ W. Ushant's
old tower, the Stiff, is at about 48° 28′ 30″ N, 5° 03′ 25″ W. (Faden puts his Ushant light at the island's
south-western point, and the Stiff stands at its north-eastern end, so which light Cassini observed is itself a
question.) If those hold, Cassini has both about a mile and a half
too far west, and the same may be true of his Brest.

### Plate 11 (p98): "7th Chart of the Coast of France, from the Isles de Bréhat to Port Louis"

The book's list of plates calls it "Chart from Isles de Bréhat" (number 11). It was read at 330 dots to the inch.

- **The passages are named on it:** "Passage du Four", "Passage du Raz", and "Passage de l'Iroise" in large letters
  across the open water. The Black Rock is marked "les Noires or the Black Rock", with "le Ranuel" south of it.
- **The soundings are sparse.**
  - The Iroise has 56 in its middle, 65 and 70 to the west.
  - Off Ushant there are 60, 65, 50 and 40. Between Ushant and Molène there are 25, 35 and 36.
  - The Four has 20, 14, 11, 7 and 5 near Saint-Mathieu and the Conquet.
  - The Raz has 40, 30, 35, 18 and 15. Douarnenez bay has 10 to 25.
- **The bottoms are written across the sea:**
  - "Whitish Gray Coarse Sand" west of Ushant;
  - "Whitish Sand Coarse & Shining mixt with Yellow bits & Coral" west of the Black Rock;
  - "Coarse Sand and fine Shells" in the Passage de l'Iroise;
  - "Gray Sand mixt with Yellow bits" south of it;
  - "Pebbles" and "Rocky Ground" south of the Saints;
  - "Fine Sand Pecked with Black" off the Penmarch.
- **The marks:** a line of leading marks runs from the Four (the "Pierre de Laber" and "Trezien Mill") across to the
  Platresses. The "Variation" is written along the Pont des Saints, but its figure is not legible.

### Plate 12 (p105): "Chart of the Road of Brest, with the Anchoring Ground for Men of War"

The scan has only the left part of this folding plate. The Goulet's eastern end, the castle and the harbour are cut
off at the fold. What is there:

- **The road outside the Goulet,** from Le Conquet and Saint-Mathieu to Camaret and the Pointe des Pezeaux.
  - The soundings: 20 to 22 in the approach to the Goulet; 12 in Bertheaume road; 15 by the Buzec; 10 to 12 in
    Camaret road; 7 and 8 within the Rospects off Saint-Mathieu.
  - Bertheaume, the Buzec, the Fillettes, the Mingan, Toulbroch Mill, the "Battery de Leon or du Mingan" and
    Camaret's fort are all named.
- **The leading lines.** About twenty straight lines cross the road from steeples, mills and points: Kodelec,
  Plougonvelin, Lochrist (Faden's "Ochriste"), Bilou Mill and Toulbroch Mill. These are the marks of the text above,
  drawn.
- **The inset, "Anchoring Ground of the Men of War, Inlarged."** It shows a lozenge of soundings, 5 to 24 fathoms,
  in Brest road itself. The key says: "Within These Squares the Anchorage is Good. Within These Squares The Anchorage
  is very Good but rather far from the Harbour. The Blank Squares are Rocky Ground and have no Anchorage Within them."
- **The notes on the right edge:**
  > A. Shoal to the Southward of the Harbour dist^t 3 Cables length &c., with only 2½ Fat^s on it at Low water Spring
  > tides. B. Shoal to the S.E. of the Harb^r 3 Cables Length from the West Shoal. C. Channel between the Two Shoals,
  > called formerly The Grand Passage.

This plate is the period chart's model for the Iroise. As at Saint-Brieuc, soundings stand where ships went: the
approach, the roads and the anchoring ground. The rest is blank.

## 2. What the game's coast model needs for the Iroise

These are said against what Saint-Brieuc's pipeline already does (`data/coast/README.md`, `the-coast.md`,
`src/coast/`).

### The grid

- **Its extent.**
  - North to south: from north of Ushant (about 48° 32′ N) to south of the Raz and the Saints (about 47° 58′ N).
  - West to east: from west of the Saints' reef (about 5° 15′ W) to the head of Brest road (about 4° 20′ W).
  - It must take in Douarnenez bay, since Saumarez's squadron rode out the equinoctial gales there (part 3).
  - That is about 69 by 67 km. At the same 50 m cell it is some 1.85 million cells, about 1.6 times Saint-Brieuc's.
    Litto3D's 5 m survey would only be wanted where the ship goes close: the Goulet, Camaret and Bertheaume roads.
- **Depths.** The same sources serve. EMODnet's DTM (CC BY 4.0) and SHOM's HOMONIM DTM of the Atlantic seaboard
  (Licence Ouverte 2.0) both cover the Iroise. Litto3D Bretagne covers the shore. The Iroise is deeper than
  Saint-Brieuc: 40 to 70 m in the open passage, against Faden's "40 to 45 fathoms" (65 to 73 m). So soundings by
  the deep-sea lead matter here, and the hand lead matters only in the roads and the Four.
- **Bottoms.** SHOM's *natures de fond* cover it. Faden's bottoms (above) are the period's words for them, for the
  lead's tallow: "putrid shells and mouldering pieces of old rocks", "coarse sand and fine shells", "awl-points".
- **The rocks smaller than a cell.** Faden names more dangers here than at Saint-Brieuc, each with its least water.
  Each should be checked in the grid, as the Léjon was:
  - the Platresses;
  - La Valbelle and Le Tendéoc, 15 to 18 feet;
  - Les Vinotières;
  - Les Moines;
  - the Cock;
  - the Parquette, "most commonly above water";
  - Le Gouemont and La Vandrée, 12 to 13 feet;
  - the Basses du Lis and the Menjan, 14 to 15 feet;
  - the Buzec;
  - the Fillettes, "never uncovered but at spring tides";
  - the Mingan, "always above water, except at spring tides";
  - Le Bellen;
  - Le Chevreau;
  - La Platte;
  - Le Livenet;
  - the Stevenec;
  - the Pont de Chats, Le Cornet and the Pont de Sains.

  All of Faden's "feet" are French feet, of 0.325 m.

### The tide

- **The reference port is Brest.** Its gauge has the longest record in France. La Hire and Picard measured there in
  1679 and 1692. A self-recording gauge was put in by Chazallon in 1846, and a radar gauge has been there since 2004
  (SONEL, REFMAR).
- **Fit it as Saint-Quay's was.** Take a year of hourly heights from REFMAR, through the same `fitTide`, into
  `data/coast/tide-brest.json`. No hand figures are needed.
- **The period's figures to check it against:**
  - high water at full and change at 3 h 30 by Belidor, or 4 h 30 by the directions;
  - a rise of "4 fathoms (French measure)", 6.5 m;
  - 18 feet (5.8 m) in the Iroise and the Four, 20 feet (6.5 m) in Douarnenez and Bertheaume roads.
- **Saint-Brieuc is the wrong model for the timing.** Its streams follow the bay's rise and fall (`streams.ts`: each
  zone's rate is the tide's rate of rise, with a lag). The Iroise's do not. They are the Atlantic's tidal wave
  running north past the coast, and they turn by HW Brest, not by the bay filling.
  - The model can still carry them, because a zone's lag can place its strongest flood anywhere in the tide.
  - The lags must be read from "HW Brest" times. Brest's fastest rise comes about three hours before its high water,
    so a stream that turns at HW Brest −0030 has its greatest flood at about HW −0330, a lag of about −30 minutes.
  - `lagMinutes` may be negative: `streamAt` reads the tide's rise at `t - lagMinutes * 60`, a plain shift in time.

### The streams, zone by zone

These are the figures found, to be set as zones in a `streams-iroise.json`. Faden's directions come first, then the
modern rates.

- **The Raz.**
  - Faden: the flood "bears to the north", the ebb "to the south"; "very strong".
  - Rate: 7 knots on the flood and 6 on the ebb at springs of coefficient 100 (French Wikipedia). English Wikipedia
    has "up to six".
  - Timing: the stream turns south at about HW Brest −0030 (Yachting Monthly).
  - Rectilinear.
  - Eddies: on the mainland side "the main eddy is in the Baie des Trépassés"; on the island side "the main current
    is weaker" (Yachting Monthly).
  - The sea: "Le courant lève, même par brise modérée, une mer très forte" (French Wikipedia). It is passed at slack
    water.
- **The Four.**
  - Faden: "very strong; the flood sets north, and the ebb south".
  - Rate: up to about 5 knots at springs (Yachting Monthly's passage planner). WarHistory gives "four and a half
    knots".
  - Timing: the stream turns south at about HW Brest −0030. It turns at Saint-Mathieu earlier than at the north end
    of the channel, by a couple of hours according to the passage planner. So the zone wants two parts, or a lag
    that grows going north.
  - Rectilinear.
- **The Fromveur, between Ushant and Molène.**
  - Rate: "often running at 4 m/s (8 kn)" (English Wikipedia). "Jusqu'à neuf nœuds localement, et presque sept nœuds
    à mi-marée de vives eaux dans tout le passage" (French Wikipedia). It is the second strongest in France after
    the Alderney Race.
  - The sea: "extrêmement dangereuse lorsque le vent est contre le courant".
  - Faden does not name it. A master of 1796 would know it as the islanders' channel and keep out of it.
- **The Goulet.**
  - Faden: at its opening "the flood sets N N E, and the ebb S S W". That is in the approach. Inside the narrows the
    stream runs with the channel, east on the flood and west on the ebb.
  - Rate: "4 to 5 knots" (English Wikipedia); "three knots" (WarHistory, of Hawke's day); up to six (a yachting
    magazine).
  - "Sailing ships would thus wait in the cove of Camaret-sur-Mer for a favourable current" (English Wikipedia).
    WarHistory says "squadrons often had to anchor at least one tide in Berthaume or Camaret Bay". This is the
    reason the French fleet anchored between the two bays in December 1796 before sailing.
- **The open Iroise.**
  - Faden: the flood "to the N E, and the ebb to the S W". He does not give a rate.
  - No modern figure was found. 1 to 1½ knots at springs, rotary in part, is an estimate for the user to refine. The
    passage planner says only that it is weaker than the Four or the Raz.
- **Bertheaume, Camaret and Douarnenez roads.** Weak, and an estimate: half a knot. They are anchorages because the
  stream there is slack.

### Leading marks for the master's directions

Faden gives transits here, not only bearings. Each fits the form of `src/coast/directions.ts` (`sailing-directions.md`).
Each needs its two objects placed on the coast, then a test that sails it safe, as Saint-Brieuc's three sets were.

1. **The Platresses** (p100 to p101).
   - St Matthew's Cloister in line with the little valley at the Conquet: tack offshore.
   - The Cloister a little without Point Conquet: tack inshore.
   - The mill bearing SE, north of the rocks; bearing E, south of them.
2. **La Valbelle and Le Tendéoc** (p101). A mill in line with a little tower on the shore, and the same mill in line
   with the southernmost high rock.
3. **Passing wide of the Parquette** (p103). Keep Béniguet open of Saint-Mathieu until Bertheaume bears north, then
   stand east. This is the course in to the Goulet, and the one most worth building.
4. **The Buzec** (p103). The beacon on the islet west of Bertheaume in line with the tower in the cove, and the two
   towers on the cove's east point in line. With both transits on, she is upon the rock.
5. **The Fillettes** (p106). The two steep points east of Camaret in one, with Brest castle hidden by Penaleuch
   point: she is upon them. In the south channel keep the castle in full view, clear of Penaleuch.
6. **The Raz** (p109). Leave the Old Woman two cables to landward, then pass between her and the Chats and the
   Cornet, in 14 or 15 fathoms on sand.

Only the first, third and fifth matter to mission 3 as planned, which watches the Goulet and runs south through the
Raz or the Iroise. The Four is the way in from the Channel.

### Places, lights and batteries

- **Lights.** Faden (1793) has a light-house on Saint-Mathieu and one at Ushant. Whether either was lit in the war
  has not been found. A French port expecting a British fleet off it might well put its lights out. *A question for
  the user, or the next research.*
- **Batteries** named on Plate 12: the "Battery de Leon or du Mingan" on the north shore of the Goulet; Camaret's
  fort. Saumarez (1800) found mortar batteries in Douarnenez bay. Their fire is the danger of looking into the
  Goulet: "in reconnoitring, they are exposed to the fire of the enemy on each side of Brest Water" (part 3).
- **Places for `places.ts`:** Brest, the Goulet, Camaret, Bertheaume, Le Conquet, Saint-Mathieu, Ushant (the Stiff),
  Molène, the Black Rocks, the Parquette, Douarnenez, the Bec de la Chèvre, the Bec du Raz, the Île de Sein.

## 3. How the inshore watch was kept

### Howe's instructions, February 1795

These are printed in full in Saumarez's *Memoirs* (vol. 1). They are the standing orders for the ships that watched
Brest in the year before mission 3:

> Instructions for the conduct of ships appointed to obtain intelligence of the state of the enemy's naval force at
> Brest.
> Two frigates, supported by one or more ships of the line, will be most generally appointed for obtaining
> intelligence of the enemy's naval force, from time to time, when the wind has been favourable to their fleet, or
> detachment thereof, to put to sea. The frigates so appointed are meant to stretch from Ushant inward to the Black
> Rocks, together or in succession, as requisite for their mutual support, and better means of communicating with
> the covering ships; and off St. Matthew's Point, or so as to discover whether the enemy's fleet are still in Brest
> water, and, if easily practicable, the number and situation of the enemy's ships of war there, and in the adjacent
> anchoring bays without the Goulet. The covering ships of the line, it is supposed, will generally answer the
> purpose of their appointment by keeping off, or a little within, the Black Rocks, whilst the frigates are advanced
> to the more eastern situation before mentioned. [...] having made the intended discovery, they are to return for
> reporting observations to me with all convenient despatch. They are to observe, that the capture of single ships
> of the line or frigates, or any action with the enemy not absolutely requisite for the security of their ships, is
> not an object of equal moment to compensate for any delay in conveying the earliest information to me, by signal
> or personal intercourse, of the state or motions of the enemy as aforesaid.
> Given on board the Queen Charlotte, Torbay, 5th February 1795. HOWE.

What this gives the game:
- **The stations.** The frigates stretch in from Ushant to the Black Rocks and on to Saint-Mathieu, from where Brest
  water and the anchoring bays outside the Goulet can be seen. The ships of the line stay off the Black Rocks to
  cover them.
- **The task:** to count the ships, and to see where they lie.
- **The rule:** no fight that is not needed, because the news comes first. This is the dilemma mission 3 is built
  on (`the-brest-fleet-1796.md`, "For the design"), here in the commander-in-chief's own words.
- **When:** "when the wind has been favourable to their fleet ... to put to sea", that is, in an easterly.

### Pellew's frigates, 1796 and 1797 (Osler)

- **December 1796:** "though chased by a seventy-four and five frigates, stationed in Bertheaume Bay, he persisted in
  watching the port as usual. In the afternoon, he saw the French fleet leave the road of Brest [...] The enemy
  anchored between Camaret and Bertheaume Bays, in front of the goulet, or entrance into Brest road."
- **The masthead:** "The wind blew generally from the eastward, at times so strong, that the line-of-battle-ships
  would be under a close-reefed maintop-sail and reefed foresail; and the weather was intensely cold: yet he went
  every morning to the mast-head, where he would remain making his observations for a considerable part of the day
  [...] the captain was there six or seven hours at a time".
- **The main fleet's ground:** the French admiral "hoped to elude the vigilance of the British fleet off Ushant,
  whose usual cruising ground was not more than six or seven leagues to leeward."
- **1797, the guard squadron and a ruse.** While the next armament for Ireland was fitting out, the French commander
  "sent a squadron to ride at single anchor in Bertheaume Bay, to prevent the frigates from reconnoitring the port.
  This squadron chased the Indefatigable and her consorts repeatedly, but without being able to bring them to
  action, or to drive them from their station."
  - The *Cleopatra* "was becalmed close inshore, with the Indefatigable about two miles to seaward". A breeze came
    off the land, the French "slipped", and a frigate cut off her retreat with a seventy-four coming up.
  - Then: "the Indefatigable made the well-known signal for a fleet, by letting fly the sheets, and firing two guns
    in quick succession. Ushant being on her weather-bow, the enemy naturally supposed, as was intended, that the
    British fleet was coming up from behind the island; and putting about immediately, hastened back to their
    anchorage."
- **January 1795, a ruse under false colours.** Sir Sidney Smith's *Diamond* reconnoitred Brest at daylight. On her
  way out, "having disguised his ship with French colours, and a bonnet rouge at her head, he went boldly under the
  enemy's stern, and hailed her in French." She was the *Caton*, 74, from Lorient, back in disabled. A ship of the line
  had been seen at anchor in Bertheaume bay the evening before.

What this gives the game:
- **A guard at single anchor in Bertheaume,** ready to slip and chase. Faden's Bertheaume road is "sheltered from the
  north, N E, and N W winds", so the guard lies there in the easterlies when the watch matters most.
- **A calm close inshore is the frigate's worst danger.** A land breeze reaches the guard first.
- **"The well-known signal for a fleet":** letting fly the sheets and two guns. It works because the fleet off
  Ushant is real and near. It is a ruse the player can use, and the French captains should believe it with Ushant to
  windward. It fits the first command's false colours and the private signal (`the-private-signal.md`).
- **Sidney Smith's ruse:** French colours, a red cap at the bow and a hail in French, close under a 74. That is the
  first command's own ruse, at Brest, in the year before.

### St Vincent's advanced squadron, 1800 (Saumarez)

This is four years after mission 3. It is given because it is the fullest account of the station. Its novelty, ships
of the line anchored in the Iroise and Douarnenez bay as a refuge, did not exist in 1796.

- **The orders,** St Vincent to the senior officer off the Black Rocks, 7 August 1800:
  > the line-of-battle ships (composing the advanced squadron) are to be anchored during an easterly wind in the
  > Iroise Passage, as well to support the look-out frigates, as to intercept a squadron of the enemy which is held
  > in constant readiness to slip out the very first opportunity that shall offer; and during a westerly wind, you
  > are not to fail in making Brest every day, if possible, but at all events to take such precautions as will
  > enable you to resume your former position in the Iroise, on the first appearance of easterly wind.
  - If the enemy came out, he was to give notice to the commander-in-chief "and also the officers commanding the
    detachments off the Passage Du Raz, Isle Grois, and in Quiberon Bay".
  - He was "to hang upon and use your utmost endeavours to harass the enemy's rear until the approach of this
    squadron".
- **The station** (Ross, the biographer): "the Black Rocks, which had deservedly obtained the name of New Siberia".
  > the ships are two-thirds surrounded with rocks and dangers, which afford no shelter; while they are open to the
  > S.W. winds. They have often great difficulty in working out, sometimes against the tide as well as against the
  > wind; and, in reconnoitring, they are exposed to the fire of the enemy on each side of Brest Water.
- **Before 1800:** "The station off the Black Rocks had hitherto been considered tenable only by frigates during the
  winter; on which service three or four were annually employed; but which, like the Channel fleet, occasionally
  took refuge in Torbay." This is the 1796 practice: frigates only, and Torbay in a westerly gale.
- **Fog:** "try the Black Rocks in a thick fog, and no chance of letters from England" (Saumarez to his wife, 18
  September).
- **The westerly:** "as the wind is set in to the westward; and I shall now cruise to prevent vessels going into
  Brest" (the same letter). "Keeping under sail when the wind was westerly" (Ross).
- **Douarnenez,** 23 September. Instead of bearing up for Torbay in a gale, "Sir James steered for Douvarnenez Bay,
  where he anchored with the whole squadron, just out of range of the enemy's mortar batteries [...] Here his
  squadron struck top-masts and lower yards, and rode out all the equinoctial gales". In his own words: "As it is not
  possible for the ships to sail from Brest but with an easterly wind, which blows directly out of this bay, we can
  always be beforehand with them."
- **Back on station** (28 September): "the wind suddenly shifted to N. and N. by E. I immediately got under sail [...]
  From the report of several signal-guns fired in Brest soon after the sudden change of wind, I have no doubt of the
  preparatory movements of the enemy to put to sea [...] I carried a press of sail during the night, in order to be
  off St. Matthew's Point early this morning to watch their motions. I had a full view of the enemy's fleet, and
  counted twenty-two sail with their top-gallant-masts struck, but apparently ready for sea. Having made the signal
  to the Megæra to reconnoitre".

What this gives the game:
- **What can be seen from off Saint-Mathieu:** the whole fleet in Brest road, counted, and whether its topgallant
  masts are struck or up. That is the sign of a fleet about to sail.
- **Signal guns fired in Brest at a shift of wind** are heard from the station.
- **The closer look** is made by another ship sent in: Saumarez made "the signal to the Megæra to reconnoitre" and
  referred St Vincent to her captain for "a more particular report of their state and numbers".

### The wind, as the watch read it

All the sources agree:
- **An easterly** (or a northerly) is the only wind the French can sail on. It is the wind the watch must be close in
  for.
- **A westerly** keeps the French in. The watch stands off and keeps the sea, or, before 1800, runs for Torbay.
- **A south-westerly** is the danger. The Black Rocks are "open to the S.W. winds", and the Breton coast is a lee
  shore. Hawke's own words, via WarHistory: "While the wind is fair for the enemy's coming out, it is also favourable
  for our keeping in."

## For the design (proposals, not decisions)

1. **The Pelican's station by the wind.**
   - In an easterly she is off the Black Rocks by day and stretches in to Saint-Mathieu to count the ships, as Howe's
     frigates did.
   - At night she stands off and on in the Iroise, as Pellew did on the 16th.
   - In a westerly she keeps the sea outside Ushant.
   - The master knows these by heart. The first lieutenant asks when the wind goes into the east.
2. **The guard at single anchor in Bertheaume.** A 74 and frigates slip and chase when the *Pelican* comes within
   the Buzec. The land breeze and the calm are what make it dangerous.
3. **The count from the masthead.** The masthead of a sloop off Saint-Mathieu sees into Brest road over the land.
   What the lookout can tell:
   - ships of the line from frigates;
   - topgallant masts up or struck;
   - yards crossed;
   - ships moved out to Camaret and Bertheaume.
   This is the captain's view's sighting in stages (`src/orders/stages.ts`) at its longest range.
4. **Ruses, the period's own:** the signal for a fleet (sheets let fly and two guns, with Ushant to windward), and
   French colours with a hail in French.
5. **The coast's three channels out** (the Four, the Iroise, the Raz). They are why nobody can watch them all except
   close in at the Goulet. The tide decides which can be used, and when.

## Not confirmed

- Whether the Saint-Mathieu and Ushant lights were lit in December 1796.
- The rate and timing of the open Iroise's stream, and the Goulet's timing relative to HW Brest.
- Neap rates for any channel. Halving the springs rate, as the game's model does through the tide's coefficient,
  will serve until SHOM's figures are reached.
- Where exactly the French guard lay in December 1796. Osler and James say "Bertheaume Bay", without a sounding.
- Faden's Gouemont: "½ a league due south of Point St. Matthew" against "¾ of a league to the W S W of the
  Parquette". One is a misprint.
