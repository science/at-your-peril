# The stills: a talk told in staged pictures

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

The raw pictures are in `tools/scene/raw/stills`, which is not in the repository. The finished ones are `tools/scene/public/stills/*.webp`, which are.

**Sir Edmund's skin** is made less red as he is developed and his hair greyer, both in the stills and in the live
cabin (`unreal/complexion.py`); his gilt is not touched. Mr Ashby's red was asked for.

## Which still, and when

`tools/scene/src/stills.ts`, tested by `test/scene/stills.test.ts`. The first of Sir Edmund's is always the one of him turning from the windows, and it is not shown again. After that, what is
told comes first: Mr Ashby's doubt when he turns his glass, or Sir Edmund over his papers when he writes. Then how he
looks. A still that was one of the last two is passed over for the next that suits. None is ever shown twice running.

`Album` in the same file does the dissolve, over a second and a half. Each still then draws slowly nearer, by about a twentieth in half a minute. With the browser's
"reduce motion" set, it stands quite still.
