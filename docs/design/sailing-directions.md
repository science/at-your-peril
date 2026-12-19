# Sailing directions for the captain (T104)

Status: plan, 2026-12-18 (ce). The user's direction is ticket T104 in `tickets.md`; the coordinator handed it to ce, with
21 on Faden's text.

## What the user asked

On reading Faden's *Petit Neptune Français* (1793): the captain should have the sailing directions for the coast he is
on, and the levels should let him use them successfully. Faden's words verbatim where he gives them. Where he is
silent (Erquy roads, for the raid and the pilotage trial), directions written in his manner from our coast model,
shown as from another source and marked in these docs as the game's own. The landing cove has none, by design.

## What Faden gives for our coast

The scan is the English edition (London, W. Faden, 1793), kept outside the repo at
`~/dev/sources/at-your-peril/Faden-Le_Petit_Neptune_Français.pdf`. Its pages are cited below by the book's own page
numbers, with the scan's page in brackets.

- **Cape Frehel, and light-house** (p. 41 [82]): the cape, its rock "but little less than a musquet-shot" off, and the
  Point la Latte "about a league to the E by S".
- **Baye de la Fresnaye** (p. 41 [82]): directions to enter and anchor. "When you come from Cape Frehel, and are bound
  to La Fresnaye bay ... you must range along the coast, leaving it two cables length on your starboard side; and thus
  you pursue your course till you are within the castle of La Latte, and have its bridge quite open; then the castle will
  bear N N W. This is a very good road, where you anchor in 8 or 9 fathoms, coarse gravel." Tides east and west.
- **Isles de Bréhat** (pp. 41–42 [82–83]): "From Cape Frehel to the north end of the Isles of Bréhat the coast lies WNW 8
  leagues; but you must go more to the north, because of the rocks called Les Bouillons and Le Lejon, which lie in the
  fair-way near 4 leagues off Cape Frehel, and above 2 leagues from land; they are for the most part under water." And:
  "Between Cape Frehel and Bréhat are the rivers and harbours of St. Brieuc and Benic." Nothing more on the bay.
- **Erquy:** nothing.
- **Fathoms** (the Advertisement, p. [9] of the scan): "All the soundings in the following Directions are in French
  fathoms, each of five French feet; the proportion of the French foot to the English foot being nearly as 14 to 15."
  That is about 1.62 m. Our lead, our chart and the master use the English fathom of 1.8288 m (`FATHOM` in `lead.ts` and
  `ground-tackle.ts`). Faden's "8 or 9 fathoms" is about 7 or 8 of ours.

## The sets of directions

Each set is one entry in a new module, `src/coast/directions.ts` (rank 1, beside `places.ts`): its title, its source,
its text exactly as the captain reads it, and the route a test sails by it (below). Sets for the bay of
Saint-Brieuc only; the fixture bay (the landing, the pickup, the anchorage) has none.

1. **Cape Frehel and La Fresnaye bay**, Faden verbatim (the two paragraphs above). Not a level today, but on the bay's
   grid, and in reach in the career's week.
2. **From Cape Frehel to Bréhat**, Faden verbatim: the coast's run, Les Bouillons and Le Lejon, and the one line on St.
   Brieuc and Binic. A warning more than directions: its test is that the course it gives clears what our coast has
   there.
3. **Erquy roads**, the game's own: "Remarks on Erquy roads, from the notes of the Jersey pilots" (Decided here 1).
   Written in Faden's manner from our coast model: the cape and its plateau, the marks for passing round its east side
   with the lead going, the depth at half tide, where to anchor in the roads and on what bottom, and that the plateau is
   not to be crossed by a stranger on a falling tide. It describes the normal way of the pilotage trial (par's way), not
   the smart way across the plateau (`ways.ts`), which stays for the player to find.
4. **Saint-Quay and Binic**, the game's own, only if a level or the week goes there; otherwise left out (Decided here 4).

The landing cove: none, by design (the user). The fixture bay is not the real coast.

## How the captain reads them

A game control, not an order (Decided here 2): `directions` lists the sets for this coast, `directions <n>` reads one.
It is the ship's copy of a book, kept in the cabin, so it is read below only (in the cabin, at the chart table); on deck
it answers that the book is below. As a game control it needs no intent, no re-record, and no turn of the parser;
`help chart` and `docs/player/chart.md` gain it, and the help test's list of session commands.

The deck page's chart view (`tools/deck`) gets a Directions panel beside the orders panel: the chart frame
(`chart-frame.ts`) carries the sets' titles and texts when the captain is below.

## Faden's fathoms

Faden's text is shown verbatim, his fathoms as printed, with the translator's note from his own Advertisement at the head
of every set of his (Decided here 3): "The soundings are in French fathoms, each of five French feet: about eight of ours
to nine of his." The master, asked, gives the depth in ours. The Jersey pilots' notes are in English fathoms, and say
so.

## The test that sails each set

Each set carries its route in code beside its text: legs, each "steer for (or by) this mark, until this mark bears so,
or this depth", and the berth, with the tide it is written for. `test/coast/directions.test.ts` sails each route in the
bay's world at its stated tide, by the true bearings of the charted places (the captain's compass is good to the degree),
from where the directions begin, with the helm and the sails as a player would order them through the session. It passes
when she comes to the berth at the depth and bottom the text gives (within a fathom of ours), and is never in less water
than her draught and a fathom on the way. A set whose test fails is a disagreement between Faden and our coast model:
it is put to the coordinator before either is changed (the ticket's point 3).

Two checks only, before any build: Faden's La Fresnaye berth (castle NNW, bridge open, 8 or 9 French fathoms, coarse
gravel) against our depth and bottom there; and his "two cables" off the cliffs from Fréhel against our depths along that
shore. The first look (`depthAt` south of Fort-la-Latte) gives 17 to 5 m in the bay, so 13 to 15 m (8 or 9 French
fathoms) is plausible.

## Division of work with 21

21 is reading the same book for the chart (CB0, the sand colours) and holds the coordinator's page map. Proposed:

- **21:** the verbatim extracts with page references for the bay (Bréhat to Fréhel and La Fresnaye), checked against the
  scan; and the comparison of Faden's facts (depths, bottoms, rocks named) with the coast model and the period chart.
- **ce:** `directions.ts`, the Erquy set in Faden's manner, the control and the chart frame's panel, the test that sails
  each set, the docs and help.

## Steps (test-first, landing after each)

1. The module and its first set (La Fresnaye, verbatim), and the test that sails it; disagreements to the coordinator.
2. The Erquy set and its test, at the pilotage trial's tide and at the raid's.
3. The control below (`directions`), the help and the player's page.
4. The deck page's Directions panel (the chart frame, the page).
5. Bréhat's warning set, and Saint-Quay and Binic if needed.

## Decided here

1. The Erquy set is from "the notes of the Jersey pilots": d'Auvergne's own pilots, who know the coast, and the
   service's orders already say the French chart of the plateau is not to be trusted. The other choice offered by the
   ticket, the French *Neptune*, would be a French survey, which the story says is wrong there.
2. A game control, not an order: reading a book is the captain's own act, like `chart` and `orders`, not a command to
   anyone aboard.
3. Faden's fathoms as printed, with his own note on them: the user asked for his text verbatim.
4. No set is written for a place no level or the week goes.
