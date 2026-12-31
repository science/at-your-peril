# The Jersey scenes: mission 2's opening, in paintings

T219 (the user, 2026-12-25): "This is perfect opportunity (while I play test) to build another scene, create these new characters, and move them through the scene via photo collage, as before with pub and
admiral's cabin ... you'll need to prepare the work necessary for the graphics game, and use "insert cards" that will represent the rich graphics, but we'll generate those when we shut down dev-1 vm
and give the ticket to the host OS agent with lots of ram when I go to sleep tonight!"

**The scenes are built and are played now, with cards where the paintings will be. The second half of this file is the ticket for the host.**

## What is built

Three books for the lightbox (`the-lightbox.md`), in `src/exercise/books/`:

- **`castle.ts`, Mont Orgueil.** Captain d'Auvergne receives him by how the first command went, and gives him the service: four people, the cove, three nights, the light. Then the captain asks what he will.
  **The pilot is his to ask for** (the user): asked for, d'Auvergne thinks the better of him; not asked for, d'Auvergne offers one and thinks the worse; offered and refused, worse again. Asked for and then refused costs him
  what asking had gained.
- **`passengers.ts`, the passengers.** Four strangers come over the side by the light of a lantern on the deck, and nothing is told but what can be seen of them. They say who they are themselves, at supper, if he asks. Next
  morning the nephew asks to stay in the ship and fight. The plain answer comes first: the captain has orders to land the whole party under his uncle's direction, and if his uncle wishes otherwise he must direct it.
  Last, Mr Ashby asks what the gunroom is to be told.
- **`council.ts`, the chart.** The hours of the tide are certain, and are said as certain: high water at six, low at midnight, high again at six. What only a pilot knows is how fast that beach dries, and where the rocks truly are.
  The boat goes in on the evening's high water, or at one in the morning on the first of the new flood.

**The captain may say his own words** in six moments (T219, `the-lightbox.md`, "In his own words"): what he asks at the castle, his answer about the pilot (asked for, or reproached with it), his answer to the nephew, Renouf's money, and the hour.
What the user typed about the nephew, "if his uncle wants him to stay he must tell me so", is read as the first of the written answers. Several questions are answered only if he thinks to ask them: the French on that coast, the secrecy of it, what he is to have by it.

**What each choice costs** (the play-through of 2026-12-25 found several that were no choice, and things learned that never mattered):
- **Sir Edmund's reproach,** where there is one, may be owned to (d'Auvergne thinks the better of him) or excused (the worse).
- **The berths:** the cabin pleases the count, and Mademoiselle Corlay thinks that it makes talk; the gunroom pleases the nephew and puts out Mr Ashby; the cable tier pleases Mademoiselle Corlay and not the count.
- **Mr Ashby:** told everything, he puts a marine at the abbé's door, and the whole ship knows that there is something to guard. Told nothing, he is hurt, and the abbé is grateful.
- **What Mademoiselle Corlay says of the oars** may be passed on to Mr Ashby, if she was asked. He acts on it, and is seen to before they sail.
- **Renouf asks for twenty guineas beforehand.** The King pays him forty already. A captain who asked at the castle what he is paid is not taken in, and Renouf respects him; one who did not may refuse (Renouf thinks the worse of him), promise it (it is in the ledger, and
  paid at Gorey when they are home), or pay it out of his own pocket.
- **The hour** is the master's or the pilot's: the evening pleases Mr Penhallow; one in the morning pleases Renouf, and not him.
- **The tide's stream along that shore** (T224) is in no book. Renouf tells the captain of it at the council, and to come to an anchor while he waits for the boat; without Renouf the master says that he does not know.

**Not built, larger:** the landing level reading how much Mr Ashby was told; the gold as something that has to be got across the sand, and that may be got wrong; the ten people at Lamballe who would not be glad to see the count.

**No word goes to the friends ashore.** They are on the beach from dusk until an hour before daylight on each of the three nights, because it was agreed weeks ago. Their light in the landing level shows from half past five on every
night, whichever hour the captain chose.

**A storyboard of each** is drawn from its book: `npx tsx tools/scene/storyboard.ts castle passengers council` (`the-lightbox.md`). As they were on 2026-12-25: `docs/review/storyboards/`.

**The pictures** are listed once, in `tools/scene/cards.json`: what is seen, who is in it, where, and what each person looks like. `python3 tools/scene/cards.py` draws a plain card for each that is not painted. `cards.py --left` says
which those are. A painting put in a card's place under the same name is all the page needs.

## For the host: paint them

**Who:** a session on the host, with dev-1 shut down (Unreal needs the memory; see `tools/scene/unreal/README.md`). **Where:** the main checkout, `~/dev/at-your-peril`, because the raw pictures and the ledger of money spent are
only there, and `paint.ts` refuses to run anywhere else. **Money:** `paint.ts` stops by itself at $30 in all; the ledger in the main checkout says what is spent. This job is 28 pictures, about $3 to $4 with some done again. Within the user's budget, no
need to ask.

**Steps 1 to 4 were done in the night of 2026-12-28 (T274)** for the castle, the gangway, the supper, the deck, the council, and the breakfast of those who are made (Mr Ashby, Mr Penhallow, Renouf); nothing is painted. The list of the stills is in `tools/scene/shots.json`, the raw photographs in
`tools/scene/raw/jersey/stills` of the main checkout. Mr Lisle and Mr Rennie are not made, and the cards of the week have no photographs. Steps 5 to 7 wait for the user to look at the faces.

**In the night of 2026-12-29 (T283)** the four changed faces were built (d'Auvergne, the abbé, Renouf, the master), every picture with one of them was taken again (`raw/jersey/stills/g1`), and a first set was painted for the user to judge
(`raw/jersey/painted`; the page is `.claude/night-2026-12-29/pictures/look.html`). The job for the paint is written by `tools/scene/jersey-paintings.py`. The rest wait for the user's word.

**On 2026-12-30 (T286, part A)** what the user asked of those paintings by the paint alone was done, for the user to judge (`.claude/day-2026-12-30/pictures/look.html`): `jersey-paintings.py <job> change <names>` writes the job for a painting in which one thing is changed;
`mend.py` lays a part of one try into another; `chart-fit.py`, `chart-back.py` and `rose.ts` give a painted chart its real figures and the engraved rose. The sheet to photograph from now on is `raw/jersey/chart/bay-rose.png` of the main checkout.

**The same day (T286, part C, first half)** twenty-two more cards were painted from the photographs there were, for the user to judge (`look-rest.html` beside `look.html`): `jersey-paintings.py <job> rest <names>`; `pilotsheet.ts` draws the pilot's bay with his four marks in pencil for `council-chart` (never a line, a ring, the entry or the pool: the captain works those out himself), and `chart-lay.py` lays the real chart in `breakfast-after`. `gangway-count` and `gangway-armand` were photographed again with those of part B (`look-again.html`; `jersey-again.py`, `part.py`), in which hands are seen.

**The week's nineteen pictures (T286, part C, 2026-12-30)** had no photograph out of Unreal. Each was photographed in Blender, on the processor alone (`blender/shots/week.py`, run by `blender/week.sh`), and then painted (`week-paintings.py` writes the job; `week-mend.sh` does what
the paint would not). They wait for the user's judgement: `.claude/day-2026-12-30/pictures/look-week.html`, with `NOTES-week.md` beside it. The photographs are in `raw/jersey/stills/w1` of the main checkout.

**The method is the approved one and no other** (`the-stills.md`, "How a still is made"): the room rendered, the man taken in Unreal by the path tracer with each light apart, laid in and developed, then painted by `paint.ts`. The user
of it: "this is the way". No free filter. Hands are seen since 2026-12-30 (T286), where they are well made.

**The user, 2026-12-28: steps 1 to 4 now, and stop there** (T274). Nothing is painted until the user has seen the faces and played the mission.

**Do it in this order, and stop to look after each step:**

1. **The faces.** Six people to make: `dauvergne`, `count`, `armand`, `abbe`, `corlay`, `renouf`. Their looks are in `cards.json` under `people`. Make each with `people.py` by mixing three of Epic's faces, as Mr Ashby and Sir Edmund
   were made, then `rig.py` and `cine.py`. Count and nephew should look like uncle and nephew: give them one face in common in the mix. Mr Ashby is made already. Mr Penhallow is the man of the painting `mem-master`: make him to match it.
2. **The clothes.** `coat/coat.py` cuts coats. D'Auvergne's is the officer's coat with lapels and two epaulettes. The count's, the nephew's, the abbé's and Renouf's are plain civil coats: the same block without lapels or lace.
   Mademoiselle Corlay and Mr Ashby in the evening want a cloak, which has not been cut before. If a cloak will not hang well in an evening's work, frame her from the shoulders up and have the image model paint the cloak's collar and hood.
3. **The places,** under `places` in `cards.json`. The cabin is made (`cabin-whole-none-lit`, `tools/scene/blender`). The deck is photographed from the game's own model of the ship. The castle room is new and simple: whitewashed walls, a deep window, a
   hearth, a table with a chart.
4. **The photographs, before any money is spent.** Put them side by side. Each person must be the same person in every picture of them. The image model paints faults as faithfully as the rest.
5. **One painting of each person,** then look. Then the others, each given that first painting beside its photograph, so that the hand and the face stay the same.
6. **The wide pictures** (`3840x2160` in the list): the room, the gangway, the supper table, the deck, the chart table, the anchorage, the ship sailing. About 13 cents each.
7. **Into the game,** only what the user has judged: the paintings of `raw/jersey/painted`, by the same `ffmpeg` line as `tools/scene/stills.sh` has for `raw/stills/painted`, into `public/stills/<name>.webp`. The name of the try that was chosen is in `.claude/day-2026-12-30/pictures/NOTES-*.md`. In the game since 2026-12-30: `gangway-lantern`, `gangway-count`, `gangway-corlay`, `supper-count`, `deck-morning`, `council-table`, `breakfast-penhallow-plain`, `dauvergne-chart`, `supper-table`, `gangway-armand`, `breakfast-table`, and `supper-table-lisle` and `gangway-lantern-lisle` for a career in which Mr Lisle has Mr Ashby's place. Then `python3 tools/scene/cards.py --left` should say none.

**If a person cannot be made in the time,** make one good portrait photograph of them by the first step, and give it to the image model as the likeness for all their pictures, with a render of the place for the light. That is second best, and say so in the
handoff for each picture made that way.

**Hold every picture to these:**

- The right-hand third is quiet and dark, for the words lie over it.
- No hands. They are below the frame, behind a table's edge, under a cloak, or behind the back.
- 1796: no crowned buttons (1812), no crown or anchor on an epaulette, the union flag without Saint Patrick's cross (1801), and no tricolour anywhere.
- The night at the gangway is lit by one lantern standing on the deck, from below. That is the scene, and it must not become an even glow.
- D'Auvergne was a real man. An engraving of him may be looked at for his likeness; none is to be copied.
- The chart and the coast in it come from the game's own chart, and the ship from the game's own model. Left to itself the image model gave a sloop four masts.

**The next pictures** (the wounded, Jersey on the 29th, the end of the mission; and Mr Rennie and Mr Lisle at breakfast) are planned in `night-pictures.md`. Their cards are in `cards.json`, the new ones under `planned`.

**Try it:** `npm run scene`, then `scene.html?book=castle`, `?book=passengers` and `?book=council`; `tools/scene/shootscene.ts` plays a book with real keys and photographs each step. Then
`./scripts/test.sh check test/scene test/exercise/books.test.ts`, commit the `.webp` files by path from a coord worktree, and `coord land`.

**Tell the user in the morning:** which pictures are painted, which are still cards, what was spent, and which faces they should look at first.
