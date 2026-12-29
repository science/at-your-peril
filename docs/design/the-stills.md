# The stills: a talk told in staged pictures

**As it stands now, a talk is told in paintings from beginning to end** (the last two sections, the second of them for the letter). What is said below of opening and closing in the live room was so until 2026-12-24.

**The user's direction, 2026-12-23.** The seated figures of Mr Ashby and Sir Edmund, drawn over the live rooms, looked uncanny. "I'm wondering if we should try a
'photo shoot' approach": the scene opens in the live room, and as the talk goes on it dissolves to staged pictures: "a close up of Ashby; a portrait of his hands
holding his gloves near the dessert wine glass on the worn wood table; a wide shot of him and the bigger room. Same with the admiral scene."

What was settled the same evening, by four questions:

- **The rhythm is room, stills, room.** The talk opens in the live room. Each turn of it after that dissolves to a new still. It ends in the live room again.
- **The look is that of the inn's finished picture:** nearly real, with the feel of oils.
- **In the live rooms the men are seen from behind.** Mr Ashby sits with his back to the captain, as in `&ashby=1`, which the user liked. Sir Edmund stands at his stern
  windows with his back to the captain. The first still comes as he turns round. The opening and closing words of that talk were changed to suit.
- **An image model may finish the stills,** up to $20 for that night, if there is a key in the file the user named. Without one, the free finish is used.

**The user on the first twenty, 2026-12-24:** "less uncanny but they are still definitely in the valley, whereas promo stills from metahuman look basically like people." Also "we should
probably stay away from hands entirely in our shots", and "the aging / filtering is bad, so we should try openai again". So the men were taken again (next section), no still shows
a hand, and the finish is OpenAI's: "now you can use the model regularly."

**And on the second set, the same day:** "they are vastly improved - totally workable solutions ... this is the 'way'". So this is how a person is shown in the game: Epic's figure as built for
film, path traced, light by light, in our own room; then OpenAI's finish over it; no hands.

## What made the first faces false, and what mended them

None of it was the graphics card. Each of these was found by laying pictures side by side (`unreal/portrait.py`, `unreal/beside.py`):

1. **The skin was never loaded.** Unreal fetches fine textures only for what a window shows, and our camera is not a window. His face was a blur with a blush on it.
   `r.Streaming.FullyLoadUsedTextures 1` mends it, and was the greatest single gain.
2. **The skin was asked for at 2k.** Epic's service gives 8k. Pores, scars, crow's feet and the shadow of a beard are in it.
3. **He was the preview, not the figure.** Epic's "UE Cine" build (`unreal/cine.py`) adds the down on his skin, lashes that are hairs, and the wet edge of the eye. Skin colour is still baked at
   2k, as other people report; relief and shine are at 8k.
4. **The light did not go into the skin.** The path tracer follows it in and out again, which is where the glow of an ear and the soft edge of a shadow come from. It works on Linux
   with an 8 GB card. A capture camera must be told to trace rays, or its picture is black.
5. **His neck was 4.7 cm too long.** Given a look, he took the spine of Epic's skeleton and rose out of his coat.
6. **His hair thinned with distance.** Unreal draws fewer hairs the smaller he is in the picture. At two yards Sir Edmund was nearly bald (`r.HairStrands.AutoLOD.Bias 1`).
7. **Our own filter wiped off the rest.** The free finish draws broad strokes over whatever is soft, and skin is soft.

The mottling the user asked for was a rash once it could be seen, and is much fainter now (`redden` in `unreal/people.py`).

**The build for film heeds only `override_animation_data`.** With `play_animation` it says that it is playing, and stands still.

## Why the figures failed and the stills do not

The man was photographed in Unreal and the room in Blender, and the page laid one over the other while the room moved. The two never agreed for long: about the light,
the edge of a sleeve, or a hand on a glass. A still has one camera and one light, and both are settled before anyone sees it. Everything can be mended by hand or by
paint, and nothing has to move.

## How a still is made

One list, `tools/scene/shots.json`, says for each still where the camera stands, what it looks at, which man, how he sits and how he looks. Both programs read it, so
the man and the room are taken from the same place.

1. **The coats** are cut by `unreal/coat/coat.py`, one for each way of sitting. `POSE=standing` is Sir Edmund on his feet with his hands behind him.
2. **The room:** `blender/render.py -- inn <file> --view <still> --state man,lap` (or `listening`). He is in it as a shape the camera cannot see, so
   that he shades his chair. For a still marked `front`, a second small render has him alone, to find what stands before him.
3. **The man:** `unreal/cine.py` once, to build him; then `unreal/sitting.py` with `SHOTS=shots.json TRACE=450`, once for each light: the sky, the sun, the fire, the candle or the lamp.
4. **The harbour in the panes:** `npx tsx tools/scene/panes.ts` has the page's own harbour drawn from each still's place.
5. **Developing:** `unreal/still.py` weighs the lights, lays him in and writes one picture. Because each light was taken apart, the light can be changed without taking
   anything again. The two that made the men look alive are the edge of light from the window and one low warm lamp. A broad light from the front made wax of them.
6. **The finish:** `tools/scene/paint.ts` with `paintings.json`, OpenAI's image model, given the still and the inn's finished picture. **It costs money**, about 7 cents a picture. It
   keeps a ledger and stops at a limit. It paints what it is given, faults and all: a red nose comes back redder. So the photograph must be right first, and the words tell it to keep
   the skin and add nothing. (Told to "mend" the first stills, it put ships in the window and crowned buttons on the coat, which came in only in 1812.) `unreal/wash.py`, the free
   finish, is kept for trials; it is not good enough to show.

7. **Into the page:** `tools/scene/stills.sh`, which also says if one was painted from an older photograph than there is now.

The raw pictures are in `tools/scene/raw/stills`, which is not in the repository. The ledger of what `paint.ts` has spent is there too, so it paints only from the main
checkout: where there is no ledger it refuses, and spends nothing (T215). The finished ones are `tools/scene/public/stills/*.webp`, which are.

**Sir Edmund's skin** is made less red as he is developed and his hair greyer, both in the stills and in the live
cabin (`unreal/complexion.py`); his gilt is not touched. Mr Ashby's red was asked for.

**Mission 2's stills (T274, 2026-12-29)** are made the same way but for one thing: the man is lit by his own room. The room is first photographed all round from where his face will be, and that picture is the light he is
taken in (`unreal/README.md`). `unreal/shoot.py` does a still from end to end. Two people in one picture are taken apart and laid in, the farther first (`men` in `shots.json`). `flag` darkens the right-hand side, where
the words lie, as the picture is developed.

## Which still, and when

`tools/scene/src/stills.ts`, tested by `test/scene/stills.test.ts`; Sir Edmund's are now told in his book (`the-lightbox.md`). The first of Sir Edmund's is always the one of him turning from the windows, and it is not shown again. After that, what is
told comes first: Mr Ashby's doubt when he turns his glass, or Sir Edmund over his papers when he writes. Then how he
looks. A still that was one of the last two is passed over for the next that suits. None is ever shown twice running.

`src/album.ts` draws them, and `src/pan.ts` has its sums (`test/scene/pan.test.ts`).

## Paintings from beginning to end

**The user, having played both talks, 2026-12-24:** "The admirals cabin has not been "textured" the way the pub has been"; "the hands don't work in either 3d model scenario"; "the stills jump around
by a pixel or two and it's unhelpful". And: "we can have just a painting for the initial scene instead of the 3d model at all. And let the player pan around a little bit in the photo ... But I don't
think the models are wasted, particularly at the inn: it'll be a really nice easter egg to pick up the glass and switch to the models in the window and get a live action scene through the glass".

So a talk is now paintings throughout, and it is the way both open by default. `&ashby=0` has the inn's live room as it was, `&ashby=1` with him in his chair.

- **The rooms** (`ASHBY_ROOMS`, `CARROW_ROOMS`) are photographed from the live room, from the player's own place and wider than a screen (`openings.ts`), and painted at 3840 by 2160 by
  `paint.ts openings.json`, about 13 cents each. The model was told what every surface of the cabin is made of. The inn's endings and its dusk were then made from its own first painting,
  with only the difference asked for, so that one dissolves into the other as one room. The flagship was painted by herself (`panes.json`) from the game's own model of her, and laid in by `lay-pane.sh`: left
  to itself the model gave her four masts.
- **Hands:** OpenAI's model did put them right. Sir Edmund's are seen, clasped behind him, as the words say. Mr Ashby's are out of sight behind his sleeve; there is a good picture with them too
  (`raw/stills/painted/ashby-opening-hands.png`).
- **The moves** (`MOVES` in `src/stills.ts`) are one to a picture, about half a minute long: along it, or in, or back and toward a corner, each beginning or ending on his face. A test holds
  each to more than 6 and less than 30 pixels a second.
- **Why the first moves jerked:** they were pictures of the page, moved by its style sheet, some two pixels a second. Firefox sets such a picture down on whole pixels. They are drawn by the graphics card now.
  `firefoxmove.ts` measures it in Firefox from the picture itself: 0.15 to 0.21 of a pixel from one frame to the next, at 60 a second.
- **The player's hand:** any painting can be drawn along with the pointer, and brought nearer with the wheel. Its own move then stops. Its right edge can be brought out from behind the words. With the
  browser's "reduce motion" set nothing moves of itself, and it can still be drawn.
- **The landlord's glass** lies on the sill. Pointed at, it is named; pressed (or `g`), it goes to his eye, and the harbour in it is alive. The talk waits. It can also be taken up from the two stills
  that show it. Things in the painting of the room can be pointed at as they could in the live one, since it was made from the same place.
- **The end at the inn:** he goes, and the room is without him. If he goes to the flagship or stays, what followed is seen from the live window, where ships move; else the same room at dusk, painted.
- `shootpaintings.ts` tries the hand, the wheel and the glass in a browser.

## The letter

**The user, 2026-12-24,** of the desk in the live cabin: "The thing I don't like about the 3d model in the cabin is that the writing goes word by word, plus the sound effect for the writing is nails on
chalkboard for me". And of what might be there instead: "as the letter is written, rather than have text on paper, if the captain praises ashby and the master, we get two oil paintings of them ... If the
captain praises the men, we see a vignette of sailors pulling on rope to run out the gun ... If the captain praises himself, we see him on the quarterdeck looking proud like Napoleon. So each choice the
captain makes pulls in portrait-painting-memories of that direction of the story."

So the letter has a page of its own, `letter.html` (`src/letter/page.ts`), and `/?day=` goes to it. The engine, its words and its choices are what they were (`src/exercise/evening.ts`). Nothing is written a word at a
time and the pen makes no sound: a paragraph stands whole beside the painting that it calls up. **The letter** (or `l`) shows all that is written so far. The live desk is kept at `&room=live`.

- **Which painting:** `src/letter/memories.ts`, tested by `test/scene/memories.test.ts`. The clerk's wordings each have theirs, up to three in turn: "I owe the day to Mr Ashby ..." shows him at the gun,
  and Mr Lisle in the boat, or at the after guns if nobody was boarded. Each officer who may be named has his own. The captain's own words are read by a list of plain words, and nobody is asked. If nothing in
  them is known, the painting is that of the clerk's first wording.
- **The captain is shown in one painting only,** as the user asked, and it is his own idea of himself. He comes only when he takes the day to himself, by the clerk's fourth wording or in his own words; not when he takes the
  blame. (Until the afternoon of 2026-12-24 he came with "fully, every move of it" as well, which the user found wrong, and too like Napoleon: he was painted again, plainer.)
- **How they were made:** the recorded first command was opened in the game's naval view and photographed at chosen moments, from the deck and from outside the sloop (`moments.ts`, `moments-list.ts`), so that her guns,
  rig and colours are hers. The photographs went to OpenAI's model with a description of the scene (`memories.json`), and the finished paintings back again for their faults (`memories-mended.json`).
- **What it gets wrong,** to look for in any new one: the British flag as it was after 1801, with red in the diagonals (the union in `mem-captain` is right, and is given as the pattern); a white ensign for the red; a deck
  above water let into the lower deck; a third arm; an envelope with a pointed flap, sixty years early.
- **The cabin** is painted from the live room, by what the day left in it: the shot-hole, the French ensign, the stove lit or cold, and the morning three weeks after (`cabins.json`, `stoves.json`). The things in it
  can be pointed at, or gone round with the arrows; one that lies behind the words is brought out from under them.
- `shootletter.ts` plays a letter through and photographs each painting as it comes. `OWN="..."` has him write the second paragraph himself.
- **What it cost:** 24 memories, ten cabins and four of the folded letter, with their mending, about $6. 80 cents of that went on a slip: `paint.ts` was given no names and painted four again, twice. It
  now does nothing unless it is given names, or `all`.

### The letter on its paper, and who is named in it

**The user, the same afternoon:** "the envelopes are covered with brush strokes which is unsightly/wrong ... I think they used to be better"; "you can show the letter in caligraphy on the left for review, and
allow it to be a letter editor if the player wants to edit the text, as it was before"; "a checkbox interface that permits naming 2 officers and gives the list and says what each one contributed to the fight".

- **The paper** is the live desk's own finished pictures again (`public/mix/evening-*-costly.webp`), which are smooth; `stills.sh` copies them. The letters on the cabin's table by morning were painted smooth too.
- **The whole letter** is shown on that paper in the captain's hand when it is to be read over, all of it at once: no pen, and no sound of one. Point to a paragraph and press it, and it is changed where it lies, with the editor of
  the old desk (`src/edit.ts`); or take another of the clerk's wordings. Enter lets it stand. A long letter is written smaller, to go on the sheet. Then come the clerk's fair copy in the clerk's hand, and the admiral's answer in his.
  **Plain type** (or `p`) has the same beside it in print.
- **How it lies on the paper:** the ink is drawn into the painting itself (`src/album.ts`), by the four corners of the sheet as they were measured on the painting (`src/letter/sheet.ts`, `test/scene/sheet.test.ts`). So it is drawn along
  and dissolves with it. `src/letter/paper.ts` writes it.
- **With no key for Jev** he may still write his own words. They are read by rule: an officer named in the paragraph of the credit has the credit of it, and anything else is taken as the nearest of the clerk's wordings. The page says so.
- **Whom the day is owing to:** one officer or two, from a list of what each did that day (`officersOf` in `src/exercise/letter-words.ts`; in the terminal, `1 penhallow rennie`). Sir Edmund speaks of "officers" whoever they are. Each man named thinks the
  better of the captain, and if the letter is printed it is remembered of him (`Person.noted`, shown only by `career.ts show`).
- **The fourth wording is the captain's own claim.** The admiral does not mind it, and says he expects more of him; the two lieutenants, the master and the people do.
- **What it cost:** nine paintings, one of them mended again, 73 cents.
