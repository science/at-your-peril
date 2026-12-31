# References

Everything needed to pick this project up on a fresh machine, with no prior context.

## Development methodology sources

`CLAUDE.md`'s methodology was taken from two public repos in the `science` GitHub account
(retrieved 2026-12-03):

| Source | What was adopted |
|---|---|
| https://github.com/science/ai-translator (`CLAUDE.md`) | The full TDD red/green cycle, the "proving test" debugging loop, the example workflow style, keeping test counts current, gating live-API tests behind env vars |
| https://github.com/science/HotTubController (`CLAUDE.md`) | The unified `./scripts/test.sh` rule, DRY guidance (check for an existing centralized service first), no deployment without an explicit request |

Project-specific parts of those files (hardware safety, FTP, OpenAI model notes, cron rules)
were deliberately left out.

## Period and naval references

- `jev.md`: research notes on the Jev typed decision model (API, limits, pricing, weaknesses, sources)
- `sailing-models.md`: sailing-model research (VPPs, square-rig data, Nomoto steering, Beaufort) and calibration targets
- `language-understanding.md`: options for understanding free-text orders (grammar, local models, Jev, Claude), precedents (Bridge Crew, C-BML, SayCan, HTN), sources
- `first-lieutenant-duties.md`: who did what among the captain, first lieutenant, master and
  officer of the watch in a frigate of about 1800, from the 1790 and 1808 Admiralty Regulations,
  Falconer, Glascock and courts martial (researched 2026-12-04)
- `period-language.md`: 174 verbatim excerpts of period shipboard speech (Marryat, Basil Hall,
  Falconer, Dana, Leech, dispatches), grouped by speech act, with patterns and notes on the
  game's lines (researched 2026-12-04)
- `hulk-drift-and-boarding.md`: how a dismasted hulk drifts and lies to the wind (search-and-rescue
  leeway tables, a force balance), laying a ship alongside and grappling from Steel and Falconer,
  contact energy from modern berthing practice, and figures for the hulk (researched 2026-12-05)
- `boarding-under-way.md`: the dockyard hoy (rig, size, speed), slipping a mooring, matching
  another vessel's speed when ranging up alongside (shortening sail, backing the mizzen topsail),
  grapnel limits against a light vessel, and the finding that the Royal Navy did not practise
  boarding against another vessel while working up; for `docs/design/the-hoy.md`.
- `sea-warriors-notes.md`: what Richard Woodman's *The Sea Warriors* (2001) has for this game, in our own words: ten finds, then chases, ruses
  and false signals, Brest watched and news carried, the Breton coast, sloops' fights, striking and prizes, ships in trouble, officers;
  what contradicts what is built; nine ideas for missions. The book itself is in copyright and is not in the repository.
- `boarding-cases.md`: 86 boardings of ships still fighting, 1793 to 1815, one by one with their losses, and
  what they add up to: how it began, how they lay, how long, what decided it (45 of 72 first rushes
  were beaten); for `docs/design/boarding-while-fighting.md`.
- `boarding-in-action.md`: how ships really boarded each other in action, 1756 to 1815 (after
  fouling, by running aboard, by boats cutting out), how often boarding decided an action (no
  tally exists; Falconer: "rarely attempted in the royal navy"), and the drill; for the boarding
  that will come with fighting ships (researched 2026-12-05)
- `particular-service.md`: landing agents on the Breton and Norman coast, 1794 to 1800: d'Auvergne at
  Jersey, Smith's and Strachan's squadrons, the Chouannerie's end, how the French watched their coast,
  batteries and their furnaces, night landings and signals, the raid on Erquy (1796), tides, rocks and
  pilotage, real places in the bay of Saint-Brieuc; for `docs/design/a-particular-service.md`
  (researched 2026-12-16)
- `the-brest-fleet-1796.md`: the French expedition to Ireland, December 1796, from James and Wolfe Tone's
  journal: the armament and its plan, the dusk sailing by two routes, Pellew's watch and his night signals,
  how slowly the news reached Colpoys, Falmouth, London and Cork, the weather day by day, Bantry Bay, and
  what a small ship could have done; for `docs/design/the-fleet-is-out.md` (researched 2026-12-18 to 19)
- `the-iroise.md`: the approaches to Brest for mission 3's coast: Faden's directions from the Four to the Raz
  verbatim (checked against the page images), his plates 11 and 12, the leading marks and dangers, the tide and
  each channel's stream (the Raz, the Four, the Fromveur, the Goulet), what the coast pipeline needs, and how the
  inshore watch was kept, from Howe's instructions of 1795, Pellew's frigates (Osler) and Saumarez's squadron of
  1800; for `docs/design/the-fleet-is-out.md` (researched 2026-12-19)
- `the-coast.md`: the bay of Saint-Brieuc's public data and its licences (EMODnet, SHOM's HOMONIM,
  Litto3D, the Limite terre-mer, IGN's heights, SHOM's natures de fond; OpenStreetMap avoided for its
  share-alike), the tide's range, constituents and streams and the simplest good model, the bottom's
  kinds, the hand and deep-sea leads and their calls (Falconer), grounding and getting off (Luce,
  Brady), the period charts of this coast; for `docs/design/the-coast.md` (researched 2026-12-16)
- `career-and-interest.md`: patronage and interest, flag officers' rivalries, the flag eighth, neutral
  cargoes and captains liable for wrongful captures, droits of Admiralty, prize agents, smugglers,
  contractors, reputation lost and repaired, rewards and fitting out, events 1796 to 1805, and invented
  patrons and enemies built on them; for `docs/design/the-full-game.md` (researched 2026-12-16)
- `followers-and-luck.md`: who followed a captain to a new ship and by what rule (Pellew's letters with
  Spencer, 1799; Owen's and Seymour's whole crews turned over; the *Ambuscade*'s "Gentlemen Carnatics"),
  how long commanders stayed in one sloop before post rank, and how the service spoke of fortune and
  favour (Wareham's thesis, Marshall, Osler, Hall); for `docs/design/the-pelican-chapter.md` (researched
  2026-12-20)
- `first-command-setting.md`: the first career level's setting: the rank of commander and the
  words of his commission, a real cruising order to a sloop (Cornwallis, 1804), the Brest coasting
  trade and its escorted convoys on the Breton coast with four documented sloop and brig actions,
  the prize proclamations of 1803 and 1808 (shares, the flag eighth, head money, delays), and the
  Gazette letter, Patriotic Fund swords and courts martial (researched 2026-12-09)
- `sail-handling.md`: taking sail in as two jobs (spilling it from the deck, furling it aloft),
  how fast the drive comes off, evolution times from 1756 to 1869, when canvas that is let fly,
  shivering, clewed up or set splits, and backing and filling instead of furling; for
  `docs/design/working-the-sails.md` (researched 2026-12-05)
- `landing-through-surf.md`: how a boat under oars is taken in through breaking seas and off again, what upsets her, bow first,
  stern first and with an anchor outside, and where "bow on to the waves" holds (the RNLI's rules of 1855 and after, Knight's
  *Modern Seamanship*); for the cutter game (researched 2026-12-25)
- `ships-boats.md`: a frigate's boats about 1800 (the establishment, where they were stowed, when
  quarter davits came in), the 25 ft cutter in detail (Steel's dimensions and spar rules, a
  two-masted lug rig, estimated hull and sail figures for the model), her likely speed and
  pointing, hoisting out and in from the booms and from davits with stage times and sea-state
  limits, and boats sent ahead to sound; for C3 and C4 of `docs/design/working-up.md`
  (researched 2026-12-05)
- `boat-guns.md`: the guns of a ship's boats, 1793 to 1805, and of a sloop's launch above all: the order of August 1795
  that gave her a 12-pounder carronade, its weight, reach and slide, swivels and musketoons, real cases (the *Pylades*,
  1799; the launches at Quiberon, 1795), and what it cost in seats (researched 2026-12-30)
- `officers-named.md`: how an officer's post was written after his name in the 1790s (the
  Gazette's lists of killed and wounded, the logs of the great sea fights): "Lieut." and "1st
  Lieut." short, the master, surgeon and boatswain in full; for T49, the officers named in their
  lines (researched 2026-12-14)
- `signals.md`: signalling 1790 to 1815 (Howe's numeral system and the 1796 signal book,
  Popham's code, the preparative and the executive, in succession and together, the answering
  pendant, signals not answered), boats' flags, wefts and recalls, who read signals, legibility
  (flag sizes, ranges for noticing and reading by eye and glass, the edge-on flag, weather), the
  times of each step, and a small signal book for the game in the period's form; for G1 to G5 of
  `docs/design/working-up.md` (researched 2026-12-05)
- `gunnery.md`: how the Royal Navy exercised its guns 1793 to 1815 (dumb show, the 1808
  Regulations' powder allowance, blank cartridge, Broke's cask at a mark), sham fights (Woodes
  Rogers 1709, the Plymouth review of 1789) and when umpires began (the 1880s), the Apollo's and a
  lesser frigate's armament (the Thames, Amazon and Druid 32s), rates of fire, one crew to a pair
  of guns, Adye's range tables with Douglas's corrections, firing on the roll, shot, and
  Falconer's words of command; for `docs/design/gunnery.md` (researched 2026-12-06)
- `first-command-ships.md`: the ships of the first career level, a brig-sloop against a Breton
  coastal convoy, 1805 to 1808: the Cruizer-class brig-sloop (the 1797 plan's dimensions, Steel's
  navy brig spar table scaled to her, estimated sails, draughts, ports), the French Abeille- and
  Palinure-class brigs, the Affronteur-class and privateer luggers, the chasse-marée and how the
  convoys were escorted, the 1805 post ships, and gun figures gunnery.md lacks (the long 6, the
  French 8, French carronades, the French pound, corrected carronade ranges) (researched
  2026-12-09)
- `anchors.md`: anchors and anchoring for a brig-sloop of 1796 (T75): her ground tackle from Steel's
  tables (anchors, hemp cables, buoys, the capstan), each evolution with its steps, hands and the few
  times the sources give (coming to an anchor, riding, mooring, weighing, slipping, springs, kedging,
  getting off a shoal, club-hauling), holding ground, dragging, parting, foul anchors, the lee shore,
  sea anchors, the logs' real cases, and the figures the game takes (researched 2026-12-16)
- `sources/`: full texts of the period sources (Falconer, Steel, Hutchinson, Lever, Hall,
  Glascock, Dana, Luce, the Navy Records Society's logs and others), searchable offline; its
  README says where each came from
- `naval-glossary.md`: terms and conventions the game uses. Numbers there are working figures
  and need checking against sources before they are tuned in the simulation.

Candidate sources to consult while tuning (not yet read for this project):

- Brian Lavery, *Nelson's Navy: The Ships, Men and Organisation, 1793–1815*
- N. A. M. Rodger, *The Command of the Ocean: A Naval History of Britain, 1649–1815*
- Dean King, *A Sea of Words* (a lexicon written as a companion to O'Brian's novels)
- *The Wooden World* (Rodger), on shipboard society

## Inspiration (theme only; nothing to be copied)

- Patrick O'Brian, the Aubrey–Maturin series (20 complete novels, starting with *Master and
  Commander*, 1969).
