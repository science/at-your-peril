# The Coast: Data, Tides, the Sea Floor, Sounding and Grounding in the Bay of Saint-Brieuc

Researched 2026-12-16 for T74 (`docs/design/tickets.md`) and the plan it feeds,
`docs/design/the-coast.md`. Mission 2 (`docs/design/a-particular-service.md`) is set in the bay of
Saint-Brieuc in 1796. The user decided that the true coast and depths come from modern public data,
simplified and cleaned of modern works, and that the captain's chart is drawn from that truth with
deliberate period errors.

This note answers six questions:
1. Which public sources give the bay's coastline, depths, land heights and kind of bottom, at what
   resolution, and under which licences. Above all: may data derived from them be committed to this
   repository, and with what attribution?
2. What the tide does in the bay (its range at springs and at neaps, its streams), and the simplest
   model good enough for the game.
3. Where the data tells the kind of bottom (rock, sand, mud).
4. How the period sounded: the hand lead and the deep-sea lead, their marks, the arming, the calls.
5. How a ship of the period grounded and got off.
6. What charts of this coast a British captain had in 1796, and how wrong they were.

It ends with recommended figures for the game.

**Unverified** marks a claim seen only in a search result's summary or a catalogue record that I did
not open in full. **Estimate** marks a figure I reasoned out because no source gave it; each says
how. **Inference** marks a conclusion drawn from the sources rather than stated by them. Period
quotations come from OCR of scans in `docs/references/sources/`, with the long s modernised.

`particular-service.md`, section 5 ("Pilotage on the north Breton and Cotentin coast") was the
starting point. This note does not repeat its documented groundings (*Diamond*, *Cerberus*, *Hawk*)
or its notes on pilots, except where needed.

## Main sources

- **Data catalogues:**
  - The EMODnet Bathymetry pages and catalogue records:
    [DTM 2022](https://emodnet.ec.europa.eu/en/emodnet-releases-upgraded-bathymetry-digital-terrain-model-dtm-2022),
    [DTM 2024](https://emodnet.ec.europa.eu/en/emodnet-bathymetry-dtm-2024-release),
    [the EMD wiki's summary](https://help.emd.dk/mediawiki/index.php/EMODnet_Bathymetry).
  - SHOM's catalogue records:
    [the HOMONIM Atlantic DTM](https://services.data.shom.fr/geonetwork/1/api/records/MNT_ATL100m_HOMONIM_WGS84.xml)
    and [on data.gouv.fr](https://data.gouv.fr/en/datasets/mnt-bathymetrique-de-facade-atlantique-projet-homonim-1);
    [Litto3D Bretagne 2018–2021](https://services.data.shom.fr/geonetwork/1/api/records/BATHYMETRIE_LITTO3D_BZH_2018_2021.xml);
    [the Limite terre-mer](https://services.data.shom.fr/geonetwork/1/api/records/BDML_LIMITE_LIM.xml);
    [Histolitt](https://services.data.shom.fr/geonetwork/1/api/records/BDML_TCH.xml);
    [natures de fond at 1:50 000](https://services.data.shom.fr/geonetwork/1/api/records/HOM_GEOL_NATURES_FOND_50.xml)
    and [at 1:150 000](https://services.data.shom.fr/geonetwork/1/api/records/HOM_GEOL_NATURES_FOND_150.xml);
    [the REFMAR tide gauges (RONIM)](https://services.data.shom.fr/geonetwork/1/api/records/OBSERVATION_NIVEAU_MER_REFMAR_RONIM.xml).
  - [GEBCO's terms of use](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use).
  - IGN's [RGE ALTI](https://geoservices.ign.fr/rgealti) and the
    [BD ALTI on data.gouv.fr](https://www.data.gouv.fr/datasets/bd-alti-r-1).
  - The OpenStreetMap Foundation's [licence FAQ](https://osmfoundation.org/wiki/Licence_and_Legal_FAQ)
    and its [produced-work guideline](https://wiki.openstreetmap.org/wiki/Open_Data_License/Produced_Work_-_Guideline).
  - Ifremer's [EMODnet Geology substrate map of the French EEZ](https://sextant.ifremer.fr/geonetwork/srv/api/records/060bcbcc-f89f-4abd-b548-b9fd78cfed0a).
  - AVISO's [FES tide model page](https://www.aviso.altimetry.fr/en/data/products/auxiliary-products/global-tide-fes.html).
- **Tides:**
  - The JRC's sea-level database entry for the [Saint-Malo gauge](https://webcritech.jrc.ec.europa.eu/SeaLevelsDb/Device/1475).
  - Forecast tide tables for Saint-Quay-Portrieux at [maree.info](https://maree.info/59/coefficients) and
    [Météo Consult](https://marine.meteoconsult.fr/meteo-marine/horaires-des-marees/saint-quay-portrieux-956/aout-2026).
  - The Mines Paris Géofestival panel on the bay
    ([no. 19](https://geofestival.minesparis.psl.eu/bzh/lib/exe/fetch.php/11panneaux_mines_tech_19.pdf)),
    by way of `particular-service.md`.
  - The Fédération Voile-Aviron's [guide to Bréhat](https://voileaviron.org/wp/wp-content/uploads/2017/01/TOPFVA20-IleDeBrehat.pdf).
  - [bateaux.com on reading SHOM's tidal-stream atlases](https://www.bateaux.com/article/34870/decouvrir-la-carte-des-courants-de-maree).
- **Period seamanship (local copies in `docs/references/sources/`):**
  - William Falconer, *An Universal Dictionary of the Marine* (1780): SOUNDING, AGROUND, To STRIKE.
  - Stephen B. Luce, *Seamanship* (1868), chapter XXXVI, "Getting on shore — leaking".
  - William Brady, *The Kedge-Anchor* (1848), article 402, "Getting aground".
  - W. H. Smyth, *The Sailor's Word-Book* (1867): ARMING, KEDGE (by way of `particular-service.md`).
- **Period charts:**
  - The Royal Museums Greenwich record of
    ["Carte particulière des costes de Bretagne depuis le Cap de Fréhal jusques à Perres & l'Isle Tome"](https://rmg.co.uk/collections/objects/rmgc-object-545128).
  - Princeton's record of a [Bellin chart of 1764](https://maps.princeton.edu/catalog/princeton-tt44pp29n)
    from the *Petit Atlas Maritime*.
  - A [Clive Burden catalogue note](https://www.caburdenraremaps.com/?p=55435) on the *Neptune François*.

## 1. The data and its licences

### What the game needs from the data

Four layers, over the bay from the isles of Bréhat in the west to Cap Fréhel in the east, and out
about ten miles to sea:
- **Depth** below a fixed datum, so the tide can be added to it.
- **The shoreline,** to draw the land and to mark where the depth grid passes from sea to land.
- **The height of the land:** cliffs (Cap Fréhel stands about 70 m), headlands and beaches, so the
  land can be seen from the sea and drawn in the captain's view.
- **The kind of bottom.**

### Depth

- **EMODnet Digital Bathymetry (DTM 2022, and DTM 2024 released March 2025).**
  - **Coverage and resolution:** a grid over all European seas, 1/16 by 1/16 arc minute, which is about
    115 m by 115 m. One abstract says about 125 m.
  - **Datum:** depth below Lowest Astronomical Tide (LAT), the datum of French and British charts. The
    2024 release also comes referred to mean sea level.
  - **Licence:** Creative Commons Attribution 4.0 (CC BY 4.0), by the EMD wiki and EMODnet's
    high-resolution record. I did not read it in the main DTM's own record (**Unverified** there).
    The citation asked for is "EMODnet Bathymetry Consortium (2022). EMODnet Digital Bathymetry (DTM 2022)".
  - **Download:** by tiles from the map viewer (GeoTIFF, NetCDF, ASCII) or as a subset from EMODnet's
    ERDDAP server.
  - **Limitations:** "Do not use for navigation". The intertidal zone is coarse at this resolution.
- **SHOM's bathymetric DTM of the Atlantic seaboard (HOMONIM project, 2015).**
  - **Coverage and resolution:** a grid of 0.001° (about 111 m) over part of the North Sea, the Channel
    and the Bay of Biscay.
  - **Datum:** LAT or mean sea level, both offered.
  - **Licence:** the Licence Ouverte 2.0 (Etalab), by both data.gouv.fr and SHOM's own catalogue. The
    citation asked for is "Shom, 2015" with DOI 10.17183/MNT_ATL100m_HOMONIM_WGS84.
  - **A caveat in the record:** it says the GEBCO grid used in building the DTM may be used for any
    non-commercial purpose without prior agreement. GEBCO's own current terms put GEBCO in the
    public domain (below), so the caveat looks out of date. It matters only offshore, where the
    GEBCO part lies, and not in the bay. (Inference.)
- **Litto3D Bretagne 2018–2021 (SHOM and IGN).**
  - **What it is:** a seamless model of land and sea near the shore, by lidar, at 1 m and 5 m.
  - **Why it matters:** it is the only source fine enough for the intertidal zone, the beaches and the
    rocks awash that the tide uncovers.
  - **Licence:** the Licence Ouverte 2.0. The citation asked for is "Shom, 2022" with its DOI.
  - **Status:** SHOM said in April 2023 that the marine part was finished and would be joined to IGN's
    land part around 2024.
  - **Unverified:** whether the bay of Saint-Brieuc is covered in full, and how far out the marine part
    reaches.
- **GEBCO (2025 grid).**
  - **Resolution:** 15 arc seconds, which is about 460 m north–south and 300 m east–west at this
    latitude. Too coarse inshore.
  - **Licence:** "placed in the public domain", free to copy, adapt and use commercially. Attribution is
    required ("GEBCO Compilation Group (2025) GEBCO 2025 Grid", with its DOI), and it must not
    imply GEBCO's endorsement. An older BODC page speaks of copyright and database rights, which
    conflicts. The current terms page is the one to follow.
  - **Use:** a fallback only.

### The shoreline

- **SHOM-IGN Limite terre-mer.**
  - **What it is:** the line between land and sea at the highest astronomical tide, for metropolitan
    France. It replaces Histolitt, which SHOM and IGN now call obsolete there.
  - **Licence:** the Licence Ouverte 2.0, citing "© Shom-IGN, 2021" with DOI 10.17183/LIMTM.
  - **Formats:** shapefile or GML, by download or WFS.
- **OpenStreetMap's coastline.**
  - **Licence:** the Open Database Licence (ODbL).
  - **The risk:** a game that draws OSM data is a "produced work", which owes attribution only. But a
    processed coastline committed as a data file is close to a "derivative database". If that file is
    made public, it must itself be offered under the ODbL (share-alike). The OSM wiki calls the line
    between the two "fuzzy". A community thread on buffered coastlines judged a data file "sounds like
    a Derived Database".
  - **Recommendation:** do not use OSM's coastline, since the SHOM-IGN line serves and carries no
    share-alike.

### The height of the land

- **IGN BD ALTI (25 m) and RGE ALTI (1 m).**
  - **Licence:** both under the Licence Ouverte 2.0 since IGN opened its data on 1 January 2021.
  - **Download:** by département from geoservices.ign.fr. Saint-Brieuc is in the Côtes-d'Armor (22).
  - **Use:** the 25 m grid is enough for land seen from the sea. Litto3D covers the shore itself.

### The kind of bottom

- **SHOM, natures de fond at 1:50 000.**
  - **What it is:** a series from 45 sedimentary charts (cartes G), published 1990 to 2023 and revised
    June 2025.
  - **Licence:** the Licence Ouverte 2.0, citing "Shom, 2025" with its DOI.
  - **Coverage:** part of the French coast. Whether the bay of Saint-Brieuc is among the 45 is
    **Unverified**.
- **SHOM, natures de fond at 1:150 000 (2016).**
  - **What it is:** a synthesis over the whole coast, with WMS and WFS services.
  - **Licence:** the Licence Ouverte 2.0.
  - **Use:** the fallback where the 1:50 000 is missing.
- **To avoid:**
  - **Ifremer's EMODnet Geology substrate map at 1:250 000:** under CC BY-NC-SA. That is non-commercial
    and share-alike, so it should not be committed.
  - **EUSeaMap's broad-scale substrate:** under CC BY 4.0, but modelled at a coarse scale. A last resort.

### Whether derived data may be committed, and with what attribution

- **The Licence Ouverte 2.0, in short:** it is the French state's open licence. Its terms are on
  etalab.gouv.fr and are not quoted from the page here. It allows copying, adapting, redistributing
  and commercial use. It asks that the source and the date of its last update be named. It is
  declared compatible with CC BY.
- **Which sources may be committed:**
  - **May be committed, with attribution:** grids and lines derived from SHOM, IGN and SHOM-IGN data
    (Licence Ouverte 2.0), from EMODnet (CC BY 4.0) and from GEBCO (public domain with attribution).
  - **Not to be committed:** OSM data (share-alike) and Ifremer's 1:250 000 substrate map
    (non-commercial).
- **Attribution:** a file beside the processed data, and a line in the game's credits, naming each
  source, its year, its DOI and its licence. Every source says "do not use for navigation", which
  the game's credits can repeat.

## 2. The tide in the bay

### Range

- **Mean range in the bay:** about 7 m, and "can exceed 10 m" at springs (Mines Paris panel, by way of
  `particular-service.md`).
- **Saint-Quay-Portrieux, forecasts for August 2026:**
  - **At springs (coefficient 102):** low water 1.15 m and high water 11.55 m above chart datum, a range
    of about 10.4 m.
  - **At neaps (coefficient 42):** 3.79 m and 9.02 m, a range of about 5.2 m.
  - These are forecast tables, not SHOM's own. Saint-Quay is a secondary port of Saint-Malo, about 5 to
    25 minutes earlier and 0.05 to 0.85 m lower by the published differences (maree.info; the column
    headings were garbled in what I read, so which difference goes with which state of the tide is
    **Unverified**).
- **Saint-Malo:** a spring range of about 12–13 m. Above 14 m in the bay of Mont-Saint-Michel at the
  greatest springs (`particular-service.md`).
- **The French tide coefficient:** SHOM's measure of the tide's size, from 20 to 120, where 100 is a mean
  spring tide at Brest. It holds from Dunkirk to Saint-Jean-de-Luz, so it serves this coast. A
  coefficient of 45 is about a mean neap and 95 about a mean spring (bateaux.com).

### Its harmonic constituents

A tide is the sum of a few regular waves, each called a constituent. Each has a fixed period, set by
the moon and the sun, and an amplitude and phase that differ from port to port.
- **M2:** the moon's twice-daily wave, period 12.42 hours. At Saint-Malo, about 3.69 m. (Estimate: my
  sum of the cosine and sine terms the JRC database lists for the Saint-Malo gauge. It names the
  terms by their period only.)
- **S2:** the sun's twice-daily wave, period 12.00 hours. At Saint-Malo, about 1.43 m, by the same
  working.
- **Spring and neap:** M2 and S2 together make springs every 14.77 days, when the two waves add (a
  range of about 2 × (3.69 + 1.43) = 10.2 m), and neaps between, when they cancel in part (about
  2 × (3.69 − 1.43) = 4.5 m).
- **The smaller constituents:** a lesser lunar wave for the moon's varying distance (N2) and the daily
  waves (K1, O1) carry the greatest springs above that, toward 12–13 m.
- **Shallow-water waves (M4, MS4):** these make the rise and fall unequal in time, as on this coast.
  **Unverified** for Saint-Malo: I did not find them.

### Streams

- **Rates:**
  - **In the bay:** up to about 1 m/s (2 knots), by Ifremer.
  - **In the Bréhat passages:** stronger. The Ferlas channel runs about 4 knots at springs, east on the
    flood and west on the ebb. The Kerpont channel and the approach by the Paon run about 3 knots
    (Voile-Aviron guide).
  - **At Saint-Malo:** for scale, the stream runs about 3.5 knots in a mean spring (coefficient 95) and
    1.8 in a mean neap (coefficient 45) (bateaux.com). So a stream's rate goes roughly as the
    coefficient. (Inference.)
- **The SHOM atlas:** its tidal-stream atlas covers the bay (sheet 562). It gives each stream hour by
  hour from high water at its reference port, for a mean spring and a mean neap, with a diagram to
  scale between.
  - **Not open:** SHOM's atlases, its tidal predictions and its harmonic constants for ports are sold,
    not published under the open licence (Inference: they are on its price list and not in the open
    catalogue).
- **The FES global tide model (AVISO):** heights are free for all uses under its licence agreement, and
  its tidal currents are given only on request for science. I did not read the licence on
  redistributing constants derived from it. It is too coarse for the bay's passages in any case.
  (Inference.)

### The stream off an open shore looking north (T224, 2026-12-25)

For the landing's cove (`src/coast/fixture-bay.ts`), an open Breton shore facing north, laid at Erquy's
latitude and longitude. The shore between the Cap d'Erquy and Cape Frehel is the nearest real one to it.
- **The best figures found:** SHOM's own atlas for this bay, two sheets of it, printed as figures 3 and 4
  of a paper on the green tides (Perrot, Menesguen and Dumas, *La Houille Blanche* 5-2007, p. 51,
  <https://doi.org/10.1051/lhb:2007059>). They are for three hours before and three hours after high water at
  Saint-Malo. Each arrow has four figures: the rate at mean springs and at mean neaps, in tenths of a
  knot. Read by eye from the picture enlarged; the small ones may be a tenth out.
  - **Off that shore, two to three miles out:** 1.6 to 1.9 knots at springs and 0.7 to 0.8 at neaps before
    high water, setting east or a little south of it; 1.2 to 1.4 and 0.5 to 0.6 after it, setting west.
  - **The row nearest the shore:** 1.3 to 1.8 and 0.8 to 0.9 before; 1.2 to 1.5 and 0.6 to 0.7 after. So the
    stream is only a little weaker a mile off than three miles off.
  - **In the bay of Erquy, behind its cape:** 0.1 to 0.4 knots, before and after. Shelter behind a point
    stops the stream almost wholly.
- **When it turns:** the *North Coast of France Pilot* (United States Hydrographic Office, H.O. 132, second
  edition, 1917; <https://archive.org/details/northcoastfranc00offigoog>, "Heaux Lighthouse to Cape Frehel"):
  "Among the dangers surrounding the bay, the flood stream makes about 1/2 hour after low water at St. Malo,
  and the ebb stream 1/2 hour after high water at that port; in the offing each stream is about 1 hour later."
  (The fractions are half lost in the scan: **read as halves**.) The game's tide is Saint-Quay's, whose high
  water is within some ten minutes of Saint-Malo's.
- **Which way:** the same book, of the Erqui Channel close under that shore: "The flood stream sets about
  eastward and the ebb westward ... at springs both streams run at a velocity of 4 knots. Round Cape Frehel it
  runs with great strength, at least 5 knots". The American *Sailing Directions* of 2010 (Pub. 191, 3.29)
  give 3.7 knots a mile and a half north of the cape. Those are races, between ledges and round a head: not
  figures for an open shore.
- **Neaps:** half the springs' rate by the atlas, and by the Pilot off Minar Point (4 knots and 2).
- **Eddies:** the Pilot has an eddy the other way behind each point from half flood. Not modelled.

**What the game uses** (`FIXTURE_STREAMS`): greatest rates at mean springs, east on the flood and west on the ebb.
- **The offing, 1.8 knots, an hour after the tide's rise.** The mean of the atlas's flood and ebb (1.65),
  raised for its being read a little off the stream's greatest (ESTIMATE). An hour, between the Pilot's half
  hour inshore and hour and a half in the offing, because the level lies within three miles (ESTIMATE).
- **Along the shore, 1.5 knots, half an hour after,** blending into the offing's by two miles off (the reach an
  ESTIMATE).
- **In the cove, 0.2 knots:** between the points and to about 500 m out, giving way to the shore's stream by
  900 m (the distances an ESTIMATE).
- **Flood and ebb run alike.** The atlas has the flood about a quarter the stronger: not modelled.
- **In less than five metres of water** it slackens in proportion, as on the rest of the coast.

**The nights, by the game's own tide** (`src/coast/tide.ts`, ship's clock). A coefficient of 95 is a mean
spring tide and 45 a mean neap:
- **The landing, 28 to 30 November 1796: springs, moderate ones** (coefficient 81, 82, 81; the new moon is the
  29th). High water at 17:28, 18:03 and 18:36; low water about six hours later, at 23:37, 00:12 and 00:44. The
  stream off the cove runs up to a knot and a half: east until about seven in the evening, then west until
  about one.
- **The pickup, 6 to 9 December: neaps, the deadest of them on the 8th** (coefficient 49, 45, 44, 49). High water at
  22:24, 23:30, 00:45 and 01:57. The stream runs up to about eight tenths of a knot.

### Open observations to fit our own constants

- **What is open:** SHOM's tide gauges (REFMAR, the RONIM network) publish their observed heights under
  the Licence Ouverte 2.0, with a validated hourly series, on data.shom.fr.
- **What we could do with it:** a year of hourly heights at Saint-Malo is enough to fit the eight
  constituents named above by least squares (a standard fit; no outside library is needed).
  Constants we fit from open observations are ours to commit, with attribution of the observations.
- **Unverified:** whether a gauge in the bay itself, at Saint-Quay or Le Légué, publishes its series.
  If none does, the bay's tide is Saint-Malo's with the published time and height differences.

### The simplest model good enough

Three candidates, from the simplest:
1. **A twice-daily cosine with a spring–neap cycle.** The range goes from neaps to springs with the
   moon's age (14.77 days), and a smaller quarter-daily term (M4) makes the fall slower than the rise.
   About five numbers. It gets every tide's height within perhaps half a metre in the bay, and loses
   the springs that are greater at the equinoxes or with the moon near the earth. (Estimate, from the
   constituents' sizes.)
2. **Eight fitted constituents at one port**, with the bay's offsets in height and time. About twenty
   numbers. It gets the real tide of any day within a decimetre or two, if the fit is good. Its days
   can be set to real dates in 1796.
3. **A field over the bay:** each point with its own constants, from FES or a model run. The tide's
   time and height vary across the bay by tens of minutes and tens of centimetres, smaller than the
   lead's accuracy. Not needed. (Inference.)

Recommendation: candidate 2, fitted from open REFMAR observations at Saint-Malo, with Saint-Quay's
differences applied over the whole bay. It is hardly harder than candidate 1, and it gives real
dates. Candidate 1 is the fallback if the fit cannot be had.

### How the period reckoned the tide

- The period reckoned high water by "the establishment of the port": the hour of high water on the
  day of new or full moon. To that it added about 48 minutes a day for the moon's age.
- Springs fall a day or two after new and full moon. So a master with the establishment and the
  moon's age had the hour of high water within half an hour or so, and its height only as springs
  or neaps. (Inference from the method. I did not read a period table for this coast.)
- The master's reckoning of the tide in the game can be just that, with its error.

## 3. The kind of bottom

- **SHOM's sedimentary charts:** their classes, by the catalogue's names, are mud (vase), muddy sand
  (sable vaseux), sand (sable), shelly sand (sable coquillier), gravel (gravier), pebbles
  (cailloutis) and rock (roche). The exact class list of the 1:50 000 product is in its description
  (`Descriptif_Contenu_NaturesDeFond50K.pdf`), which I did not open (**Unverified**).
- **The bay's own rocks:** the bay is fringed and dotted with rock: the Roches de Saint-Quay, the
  plateau des Jaunes, the Grand Léjon and the Grand Pourier (Ifremer, by way of
  `particular-service.md`). Its inner part dries over wide sands at low water. (Inference from the
  range and the beaches.)
- **The kinds the game will use,** agreed with T75 for holding ground, which reads them: mud, sand,
  shell, gravel, rock, and unknown where the data is silent.
  - **How they map:** muddy sand goes to sand, and pebbles to gravel.
  - **Why these:** the period's chart letters and the lead's arming name nearly the same kinds. Falconer
    lists "shells, ooze, gravel" brought up by the tallow, ooze being soft mud.
- **Faden's *Le Petit Neptune Français*** (London: W. Faden, 1793; Google Books 6C8BAAAAQAAJ, the scan downloaded by
  the user and kept outside the repo, 289 PDF pages with a text layer). Read 2026-12-18 (session 21), by PDF page. The
  passages on this coast, verbatim and checked against the page images, with Faden set against the game, are in
  `faden-extracts.md`:
  - **p10, the Advertisement:** "All the soundings in the following Directions are in French fathoms, each of five
    French feet; the proportion of the French foot to the English foot being nearly as 14 to 15." A French fathom is
    so about 1.62 m (five pieds du roi of 0.325 m), against the English 1.83 m the game uses (`FATHOM`).
  - **p63, plate 7, "Chart from Neville to the Isles Bréhat", the "6th Chart",** published by Faden at Charing Cross,
    1 September 1793, from the French original. Its bay of Saint-Brieuc, read at full size: **almost no soundings
    inside the bay.** They stand where ships went: about ten round Bréhat and the Barbottes (9 to 12), a handful off
    Saint-Quay and Rocudon (3 to 22), and fifteen or so between the Bouillons, the Léjon, Erquy and Cap Fréhel (3 to
    17). The middle of the bay, from Binic to Erquy and out to the Léjon, is blank but for the rocks and their names.
  - **The bottom on plate 7:** no letter beside any sounding in or near the bay. The bottom is written once, in words
    across the open Channel to the north: "Sandy Ground". Anchors are drawn off Erquy.
  - **p82, the directions from Cape Fréhel to Bréhat:** of the bay itself one sentence, "Between Cape Frehel and
    Bréhat are the rivers and harbours of St. Brieuc and Benic"; the nearest bottom in words is the Baye de la
    Fresnaye's, "anchor in 8 or 9 fathoms, coarse gravel"; the Bouillons and Le Léjon "for the most part under
    water". Elsewhere the book gives bottoms in words with colours ("coarse brown sand"), **but none for this bay**,
    so the game prints no colours.
  - What this means for the game (T103): the period's own chart of the bay knew little of its middle and wrote its
    bottom almost nowhere. The game's chart keeps a sounding about every mile (the board's decision, CB), but takes its
    bottoms from far fewer casts (`ChartSpec.armed`, `the-coast.md`, "T103").

## 4. How the period sounded

### The hand lead

Falconer, SOUNDING:
- **The lead and its line:** "the hand-lead, weighing about 8 or 9 pounds", and "the hand-lead-line,
  which is usually 20 fathoms in length, is marked at every 2 or 3 fathoms; so that the depth of the
  water may be ascertained either in the day or night".
- **The marks:** "At the depth of 2 and 3 fathoms, there are marks of black leather; at 5 fathom,
  there is a white rag; at 7, a red rag; at 10, black leather; at 13, black leather; at 15, a white
  rag; and at 17, a red ditto." The marks were told apart by feel in the dark.
- **Heaving it:** it "is generally performed by a man who stands in the main-chains to windward. ... he
  swings it round his head, and thence, as far forward as is necessary; so that, by the lead's
  sinking whilst the ship advances, the line may be almost perpendicular when it reaches the bottom."
- **The calls:**
  - At a mark: "By the mark five!".
  - Between marks: "as there is no mark at 4, 6, 8, &c. he estimates those numbers, and calls, 'By the
    dip four'".
  - Quarters: "If he judges it to be a quarter, or an half more than any particular number, he calls,
    'And a quarter five! and a half four,' &c. If he conceives the depth to be 3 quarters more than a
    particular number, he calls it a quarter less than the next: thus, at four fathom and ¾ he calls
    'A quarter less five!'".
- **What the calls mean for the game:** the leadsman gives the depth to a quarter fathom (about 0.46 m)
  at best. Between the marks he estimates. Deeper than 20 fathoms, the hand lead finds no bottom.

### The deep-sea lead

- **The lead and its line:** "the deep-sea-lead, which weighs from 25 to 30 pounds", its line "marked
  with two knots at 20 fathom, 3 at 30, 4 at 40, and so on to the end", with a single knot at each
  intermediate 5.
- **Using it:** "it is usual previously to bring to the ship, in order to retard her course". The lead
  "is then thrown as far as possible from the ship on the line of her drift". The ship must slow or
  stop for each cast. It is used offshore, on approaching land.

### The arming

- "The bottom of the lead being also well rubbed over with tallow, retains the distinguishing marks
  of the bottom, as shells, ooze, gravel, &c. which naturally adhere to it" (Falconer). Smyth calls
  the tallow the arming.
- A bare lead after a cast means rock: nothing sticks. (Inference.)
- "The depth of the water, and the nature of the ground, which is called the soundings, are carefully
  marked in the log-book, as well to determine the distance of the place from the shore, as to correct
  the observations of former pilots."

### How fast, and how often

- **Not found:** no source read gives how often a leadsman could heave, or the speed above which the
  hand lead fails. The line must be "almost perpendicular" at the bottom, so the ship's speed limits
  it.
- **Estimate:** a cast every 30 to 60 seconds in a channel, with two leadsmen (one in each chains)
  doubling it. The hand lead true to about 6 knots, and doubtful above. This reasons from a 9 lb lead
  sinking about 1 to 2 m/s, against a ship going 3 m/s at 6 knots, in water of 5 to 15 fathoms.

## 5. How a ship grounded and got off

### The words

- **Aground:** "the situation of a ship whose bottom, or any part of it, hangs or rests upon the ground,
  so as to render her immoveable till a greater quantity of water shall float her off; or till she
  shall be drawn out into the stream, by the application of mechanical powers" (Falconer, AGROUND).
- **To strike:** "to run ashore, or to beat upon the ground in passing over a bank or shallow"
  (Falconer, To STRIKE). So touching and passing on is striking; being held is aground.
- **To bilge:** to have the bottom broken in. "If a ship bilges, all further efforts to get her afloat
  are of course abandoned" (Luce, chapter XXXVI).

### The drill, in the order the books give it

Luce (1868), "Getting on shore — leaking":
1. "When a vessel strikes, the first step is to brace aback the sails, if on a wind; to clew up and
   furl everything if before the wind."
2. "It may be possible, if she has struck on a sand-spit or knoll, to force her over into deep water,
   otherwise she should be hove off as she went on."
3. "The navigator should be at once despatched to sound around the ship, and the boom-boats be
   hoisted out."
4. "Carry out the stream-anchor and bring the cable to the capstan. Have careful hands in the chains
   by the lead to watch if she moves. Heave round and try to get her off."
5. "If she does not start, move the guns and men as necessary to change her trim. If this fails, send
   out a bower anchor and chain."
6. "While the boats are carrying out the anchor, send down the upper yards and top-gallant masts, and
   prepare to start the water and provisions." To start water is to empty the casks.
7. "If still impossible to move her, start water, heave overboard guns and shot (supposing there is
   no hope from higher tides), and all heavy weights. The guns should be carried clear of the ship and
   buoyed", to be weighed again later.
8. "While lightening the ship a good strain must be kept on the cables by which the ship is to be hove
   off ... In case the anchor comes home, back it with the stream."
9. "Ships sometimes get hard and fast after grounding, from neglecting to lay anchors out before
   lightening": lightened with no strain on her, she can drive further on.
10. When she first strikes, the officer of the deck may "send men in the lower rigging to shake the
    ship, sally from side to side, or move the guns aft quickly. These means often suffice to get the
    ship off." To sally is to run the crew from side to side together to rock her.

### The falling tide

- **Luce:** "If the tide commences to fall while the vessel is still aground, she must be shored up to
  prevent falling on her broadside. The spare fore and main topmasts may be used for this purpose",
  their heels weighted, their heads under the chains. "At the next high tide try her again. ... If a
  ship is at hand to assist, she may anchor near, and, taking a hawser from you, heave at the same
  time."
- **Brady (1848), the same drill for a merchant ship:**
  - "get over the spare topmasts on one side, and the jib-boom on the other, as shores abreast of the
    mainmast, or a little before it; secure some weight to the heel of each ... and if the ground is
    soft, nail on a piece of plank as a shoe."
  - "Furl sails, out all boats, down topgallant yards, and send topgallant masts on deck; start water,
    and pump it out; lay out a bower anchor; be sure that it is so laid that the ship does not ground
    on it."
  - "Before heaving off, an examination ought to be made ... of the injury which the vessel has
    received since aground, if the shore be rocky ... if the vessel has run on with much way, it is
    possible that she may not float, even if she were got off."

### What this means for the game

These are inferences from the drill and the documented cases in `particular-service.md`.
- **Getting off at once:** it is quickest when she touched lightly. Backing the sails, sallying and
  shifting the guns aft take minutes.
- **Getting off by the anchors:** the stream anchor and then a bower, carried out by boat and hove on
  at the capstan, take an hour or more each. That is T75's kedging.
- **Getting off by the tide:**
  - **On a rising tide:** she floats as the water rises the depth she lacks. With the tide rising about
    1 to 1.5 m an hour at mid-tide in the bay, a ship 0.5 m short is off within half an hour.
  - **On a falling tide:** she is stuck until the tide comes back to the same height, about 12 hours
    later at the next tide. She lies on her bilge in between unless shored up.
- **Lightening:** the last resort, and costly: water, guns overboard (buoyed), stores.
- **Damage:**
  - **By the bottom:** on sand or mud, a ship that grounds quietly takes little harm. On rock, in a
    sea, she pounds and may bilge.
  - **By her way:** "run on with much way" is worse than touched.
  - **Under fire:** the *Diamond* was six hours getting off at Saint-Marcouf with a frigate's help. The
    *Hawk* lay an hour and a half under fire while she lightened.

## 6. The charts a British captain had in 1796

- **The Admiralty:** it had no hydrographic office until Dalrymple's appointment in August 1795, and
  issued no chart of this coast by 1796. Its holdings were "accumulated from disparate authorities"
  (`particular-service.md`).
- **The French:**
  - *Le Neptune François* (1693), by Jaillot and Cassini on Mercator's projection, re-issued by
    Bellin in 1753 with lines of latitude and longitude added.
  - Its sheet for this coast is the *Carte particulière des costes de Bretagne depuis le Cap de Fréhel
    jusques à Perros & l'Isle Tome*. Royal Museums Greenwich holds a copy of about 1700, probably
    derived from it (RMG record).
  - Bellin's *Petit Atlas Maritime* (1764, five volumes, 581 charts) has a chart of the coast from the
    Sept-Îles to Lannion "with soundings" (Princeton record), and probably the bay. **Unverified**: I
    did not see the bay's sheet.
  - British publishers (Sayer, Jefferys, Faden) sold English copies of the French charts. (Inference:
    the common practice of the trade; not read for this sheet.)
- **The first modern survey:** Beautemps-Beaupré's engineers made it between 1829 and 1838, and printed
  it in 1844 (`particular-service.md`, **Unverified** in detail).
- **How wrong:** I found no figure for the errors of the *Neptune François* on this coast.
  - **Their kind is plain from how the charts were made** (Inference):
    - Positions fixed by bearings from a few points ashore, with longitude uncertain by minutes of arc.
    - Soundings few, mostly along the usual tracks.
    - Rocks offshore placed from fishermen's reports, some doubled, some missing, some a cable or two out.
    - A coastline smoothed between the points surveyed.
  - **Estimate:** a whole sheet off by half a mile to a mile in position, a rock out by one or two
    cables, and the soundings a fathom or two in error. That comes from the scale of these charts
    (about 1:150 000 and smaller) and the instruments of the 1690s survey. It is a starting point for
    the game's period errors, not a measured figure.

## 7. Recommended figures for the game

Each is an Estimate unless a source is given.

1. **The depth and land grid:**
   - **Cell size:** 50 m over the bay, about 45 by 35 km, so 900 by 700 cells.
   - **Storage:** depth below LAT in decimetres, as 16-bit integers, about 1.3 MB raw. Land is negative
     depth, its height above datum.
   - **Built from:** Litto3D at 5 m (inshore and intertidal), resampled to 50 m by the shallowest point
     in each cell for rocks and the mean for sand; HOMONIM or EMODnet at 111–115 m offshore; BD ALTI at
     25 m on land.
2. **The bottom:** one byte a cell on the same grid, rasterised from SHOM's natures de fond.
3. **Committed size:** under 2 MB compressed, with an attribution file. The raw downloads are
   gitignored, with a script to fetch and rebuild them.
4. **The tide:**
   - **The model:** eight constituents fitted at Saint-Malo, with Saint-Quay's differences over the
     bay. Spring range about 10.4 m and neap about 5.2 m at Saint-Quay (forecast tables).
   - **The streams:** a rotary stream by hour of tide.
     - **In the open bay:** about 1 knot at mean springs.
     - **Off Fréhel and in the passages:** about 2 to 3 knots.
     - **In the Ferlas:** about 4 knots.
     - **Scaling:** by the coefficient (Voile-Aviron; bateaux.com).
5. **The hand lead:**
   - **Calls:** to the quarter fathom, by the period's words (Falconer).
   - **Rate:** a cast every 45 seconds from one leadsman (Estimate). Doubtful above 6 knots (Estimate).
   - **Reach:** no bottom past 20 fathoms (Falconer).
   - **The arming:** brings up the bottom's kind; nothing from rock.
6. **Grounding:**
   - **Touching (striking):** under about 1 knot of way into the ground, or less than 0.3 m of depth
     lacking.
   - **Aground:** held when her weight on the ground exceeds what wind and way can drag over it.
   - **Damage:** by the bottom's kind and her speed. On rock in a sea, pounding each wave; bilged past
     a limit.
7. **Getting off:**
   - **At once:** backing the sails and sallying, within minutes, if she touched lightly.
   - **By the anchors:** kedging (T75), an hour or more for each anchor laid out.
   - **By the tide:** the rising tide, at its rate of about 1 to 1.5 m an hour at mid-tide.
   - **By lightening:** water at the pumps' rate; guns overboard at a few minutes each (Estimate).
8. **The period chart:**
   - **Offset:** the whole drawn about half a mile off.
   - **Rocks:** some missing and some a cable or two out.
   - **Soundings:** about one per square mile, in whole fathoms at low water springs.
   - **The coast:** smoothed (Estimate).

## Found while building (2026-12-16, CS2 and CS3)

Each by a live request; the pipeline is `scripts/coast/`, its guide `data/coast/README.md`.
- **No account is needed for any source.** SHOM's shop site (diffusion.shom.fr) asks for one even for
  free products, but its public services serve the same data: the WFS at
  `services.data.shom.fr/INSPIRE/wfs`, direct archives under `.../INSPIRE/telechargement/`, and the
  tide-gauge service `services.data.shom.fr/maregraphie/observation/json/<station>` (31 days a
  request). EMODnet's DTM is cut to a box by its ERDDAP server; IGN serves heights as raw 32-bit grids
  from its Géoplateforme map service (`data.geopf.fr/wms-r`, format `image/x-bil;bits=32`).
- **Tide gauges:** Saint-Quay-Portrieux (REFMAR 506, in the bay, records from 1987, chart datum 5.908 m
  below IGN69) publishes, as does Saint-Malo (410, datum 6.289 m below IGN69). Both under the Licence
  Ouverte 2.0.
- **The tide's fit:** eight constituents left 0.33 m of error over 2023 at Saint-Quay; 25 (with the
  long-period, lesser and shallow-water waves) leave 0.19 m. On March and September 2024, which the
  fit never saw, high waters come within a median 0.15 m and 4 minutes, low waters 0.19 m and 7
  minutes. The worst tenth, 0.3 to 0.5 m, are storm surges.
- **SHOM's natures de fond at 1:50 000** covers only chart 7152G, the Bréhat side, not Erquy or the
  inner bay. **At 1:150 000** data.gouv.fr says Licence Ouverte 2.0 but SHOM's own record says CC BY-SA
  4.0 for non-commercial use: not used.
- **Ifremer's map of Paimpol to Saint-Malo** (Augris et al. 2006, 1:50 000) is CC BY 4.0 by its record in
  Sextant (DOI 10.12770/945bf8c0-7175-11dc-b1e4-000086f6a62e). EMODnet Geology's substrate layer at
  1:250 000 carries its polygons with the original French descriptions. The layer's other maps here
  (REBENT 2013, CNEXO 1973) and its 1:1 000 000 map (Larsonneur 1979) have originators' licences not
  read, so they are not used.
- **The Limite terre-mer** gives the highest astronomical tide at Erquy as 12.7 m above chart datum and
  6.8 m above IGN69, and marks every shoreline structure (S-57's SLCONS, with its kind and SHOM
  number). Erquy's jetty (022-1088) is 680 m.
- **Litto3D Bretagne** covers the bay's shore, but only as 7z archives of 5 km blocks holding all its
  products: 91 blocks, 68 GB over the bay. Heights are on IGN69.

## Not verified

- The licence statement in the main EMODnet DTM 2022 record itself (the wiki and the high-resolution
  record say CC BY 4.0).
- The licence on redistributing constants derived from FES.
- That SHOM's tidal-stream atlases, harmonic constants and predictions are not under the open licence.
- The bay's sheet in Bellin's *Petit Atlas Maritime*, and any measured figure for the errors of the
  period charts of this coast.
- How often a leadsman heaved, and the speed above which the hand lead failed.
