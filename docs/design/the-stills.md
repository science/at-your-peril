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

## Why the figures failed and the stills do not

The man was photographed in Unreal and the room in Blender, and the page laid one over the other while the room moved. The two never agreed for long: about the light,
the edge of a sleeve, or a hand on a glass. A still has one camera and one light, and both are settled before anyone sees it. Everything can be mended by hand or by
paint, and nothing has to move.

## How a still is made

One list, `tools/scene/shots.json`, says for each still where the camera stands, what it looks at, which man, how he sits and how he looks. Both programs read it, so
the man and the room are taken from the same place.

1. **The coats** are cut by `unreal/coat/coat.py`, one for each way of sitting. `POSE=standing` is Sir Edmund on his feet with his hands behind him.
2. **The room:** `blender/render.py -- inn <file> --view <still> --state man,lap` (or `gloves`, `listening`, `writing`). He is in it as a shape the camera cannot see, so
   that he shades his chair. For a still marked `front`, a second small render has him alone, to find what stands before him.
3. **The man:** `unreal/sitting.py` with `SHOTS=shots.json`, once for each light: the sky, the sun, the fire, the candle or the lamp.
4. **The harbour in the panes:** `npx tsx tools/scene/panes.ts` has the page's own harbour drawn from each still's place.
5. **Developing:** `unreal/still.py` weighs the lights, lays him in and writes one picture. Because each light was taken apart, the light can be changed without taking
   anything again. The two that made the men look alive are the edge of light from the window and one low warm lamp. A broad light from the front made wax of them.
6. **The finish,** one of two:
   - `unreal/wash.py`, free. Blender's Kuwahara filter draws the light and shade together into strokes that follow the forms, broad where the picture is soft and fine
     where there is something to see. Then a warm varnish.
   - `tools/scene/paint.ts` with `paintings.json`: OpenAI's image model, given the still and the inn's finished picture. **It costs money.** It keeps a ledger and stops
     at the user's limit.

The raw pictures are in `tools/scene/raw/stills`, which is not in the repository. The finished ones are `tools/scene/public/stills/*.webp`, which are.

**His hands on his gloves** are a close-up, so what the frame does not show was moved to suit it: he is set square behind the table, his hat is put by, and his glass stands
at his elbow (`CLOSE` in `blender/shots/inn.py`). The first try had both hands about the glass as it stands in the live room, and they never looked as if they held it.

**Sir Edmund's skin** is made less red as he is developed and his hair greyer, both in the stills and in the live
cabin (`unreal/complexion.py`); his gilt is not touched. Mr Ashby's red was asked for.

## Which still, and when

`tools/scene/src/stills.ts`, tested by `test/scene/stills.test.ts`. The first of Sir Edmund's is always the one of him turning from the windows, and it is not shown again. After that, what is
told comes first: Mr Ashby's hands when he turns his glass, or Sir Edmund's when he writes. Then how he
looks. A still that was one of the last two is passed over for the next that suits. None is ever shown twice running.

`Album` in the same file does the dissolve, over a second and a half. Each still then draws slowly nearer, by about a twentieth in half a minute. With the browser's
"reduce motion" set, it stands quite still.
