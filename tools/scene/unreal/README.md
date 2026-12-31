# Mr Ashby and Sir Edmund, by Unreal and MetaHuman

**How a picture is made from first to last, the user's rules for it, and what goes wrong, is in `docs/design/how-a-picture-is-made.md`; `../night/night.py` runs the stages by itself. This page explains the scripts.**

**Before a scene of more than two people is rendered, and again before it is shown (T286):** no two people have the same posture, the same step or the same expression; each has his own task; nobody is cut through by a rail, a rope or a chair; and nobody appears whose body cannot be accounted for.

A trial, 2026-12-23. Unreal Engine 5.9 (Epic's ready-built Linux zip, unpacked in `~/.local/opt/unreal/5.9.0` on the host) is used as a studio
for still pictures. The game does not use Unreal, and nothing of Epic's is in this repository: only our scripts.

- `unreal.sh`: the safe starter; the copy in use is `~/.local/opt/unreal/unreal.sh`. **Start Unreal in no other way.** On its first evening it
  was stalled against a memory cap it could not see, and systemd-oomd killed the whole desktop for it.
- `job.sh <script>`: runs one script with no window and prints what it said. `FRAMES=1` for a script that works a frame at a time. It takes
  about a minute, and 7 to 19 GB of memory: stop dev-1 first.
- `people.py`: the people, Mr Ashby and Sir Edmund; makes one afresh by mixing three of Epic's ready-made faces; `TRY=0,0.5,1` makes him at several strengths of weather. `studio.py`: pictures faces in the light of the inn at dusk.
- `faces.py`: the looks a face can wear, as numbers for each muscle (`LOOKS=plain,glad,...`). They need his rig.
- `shape.py`, `coat/coat.py`, `coat/weave.py`, `wardrobe.py`: his shape out of Unreal, a coat cut to it in Blender, the cloths' surfaces, and the coat put on him (`COAT=Ashby COATS=<folder>`).
- `coat/coat.py` with `POSE=writing` or `listening`: a man sitting at a table, his arms bent, his hands laid on it, and the coat cut to him so. `lap`, `gloves` and `standing` are the others (`glass`, both hands about a glass, never looked as if they held it). (`giving`, a packet
  held out, tears the sleeve and is not used.)
- `sitting.py`: pictures him from the very place the player's eye is in a room of `../blender/shots`, a picture for each light and one of his outline. `sat.py` makes
  arrays of those, and with `--page` the pictures the page shows; `lay.py` tries him in the room, and finds what stands before him.
- `cine.py`: has him built as Epic builds a figure for film, with his skin at 8k (`MAN=Ashby SKIN=8k`). About four minutes and up to 25 GB of memory. `film.py`: that figure in the studio,
  and the path tracer; what must be set for them is told there. `portrait.py` and `beside.py`: one face by several ways, laid side by side.
- `port.py`: one studio picture of a head (`portrait.py`) developed at full size, to be painted from.
- `rig.py`: gives a face its rig and its fine skin from Epic's service. It needs the Epic sign-in, made once by hand.

    FRAMES=1 MAN=Ashby BUILD=1 OUT=/some/folder FACES=/Game/Ashby/Ashby ./job.sh studio.py

**Found:** the first man of a run needs four times the frames, or he is pictured before his hair is loaded. A picture can be the last man's
still, so the studio refuses one the same as the last. The colour of the hair is set on the preview collection and not on the saved one.

**The face is the user's choice** (2026-12-23): the third of three, for the hollow of the cheek beside the nose and the depth under the eyes, which
give him years without making him old; "a bit more red-mottled skin (just a bit) to reflect life at sea" was then put in, in `RED`.

**Epic's licence** (the Unreal Engine EULA, https://www.unrealengine.com/eula/unreal, as last updated 2026-12-10, read whole in the parts that bear on us):
- Pictures made with Unreal may be published, and no royalty is owed on them: a product with none of Epic's code or content in it, that does not
  need Unreal to run, is a "Linear Product" (17a). No paid seat is needed under $10 million a year (19b).
- **That is true of pictures only.** His head, skin and hair as models are Epic's content (1) and keep Epic's terms. None goes into this repository.
- If the game has credits, two notices must be in them (9a). They go into `public/NOTICES.txt` in the same commit as the first picture of him.
- An AI agent may work Unreal for its user (8e). Nothing in this text forbids giving a picture to an image model. Unreal's own log speaks of a
  "Section 6(e)" on training AI, which this text does not have. The user read Epic's summaries for MetaHuman and found AI use of the faces allowed.
- Epic's online services (the rig and the fine skin of `rig.py`) are not under this licence, and have terms of their own (8b), not read here.

The stills of the talks (`docs/design/the-stills.md`; the list is `../shots.json`), from the start. `W` is `~/.local/opt/unreal/work`, `S` is `../raw/stills`, and `ONLY=name,name` takes some of them:

    for p in lap; do WORK=$W POSE=$p blender -b --factory-startup -P coat/coat.py -- Ashby lieutenant; done
    for p in writing listening standing; do WORK=$W POSE=$p blender -b --factory-startup -P coat/coat.py -- Carrow admiral; done
    (cd ../blender; blender -b --factory-startup -P render.py -- inn $S/room/<name>.exr --view <name> --state man,lap --spp 64 --scale 0.75      # each room
                    blender -b --factory-startup -P render.py -- inn $S/him/<name>.exr --view <name> --state man,lap,only --spp 4 --scale 0.75)   # and him, if it says `front`
    TRACE=450 SHOTS=../shots.json ROOM=inn FRAMES=1 SIZE=1080 MAN=Ashby OUT=$S/man COATS=$W ./job.sh sitting.py 3400      # and MAN=Carrow with ROOM=flagship and flagship-turning
    npx tsx ../panes.ts                                                          # the harbour in the windows
    blender -b --factory-startup -P still.py -- $S <name>,<name>                 # developed
    (cd ..; npx tsx paint.ts paintings.json <name>,<name>)                      # the finish: it costs money, about 7 cents a picture

**Mission 2's stills (T274) are lit by their rooms.** Seven people were made for them in `people.py` (their looks in `../cards.json`): `MAN=Count OUT=$W ./job.sh born.py 420` makes one, has him rigged and measures
him for his clothes, and `MAN=Count SKIN=8k ./job.sh cine.py 900` builds him for film (25 GB free, about four minutes). Then his coat (`coat/coat.py`, a `POSE` and `CLOAK=1` if he wants one) and what he wears on his
head (`coat/worn.py`: `cap`, `hood`, `specs-up`, `specs-down`, `ring`). `shoot.py` does the rest, from any checkout, with `RAW` the raw stills of the main one:

    RAW=~/dev/at-your-peril/tools/scene/raw/jersey/stills CPU=0 SCALE=.75 SPP=200 PSPP=400 python3 shoot.py f3 probe,room,him,beyond supper-count     # on the graphics card, half a minute each
    RAW=... SIZE=1080 TRACE=400 python3 shoot.py f3 man supper-count                    # Unreal: two to four minutes each
    RAW=... python3 shoot.py f3 still supper-count

The **probe** is the whole room seen from where his face will be, without him, once for each light; `sitting.py` hangs it about him as the sky, so the light on him is the room's own, from the right side and of the right
softness. A flame or the sun is too small and sharp for that and is a lamp. Unreal heeds only the first sky light in a level: there is one, given each light's picture in turn, at a strength of pi (proved with a grey ball,
`BALL=1`). `HIM` in `still.py` is how much of each light he takes beside his room.

**A face changed on purpose (T283).** Three things in a recipe of `people.py` shape a face beyond its mix. `moves` moves points of the face by name (`FEATURES`: the tip of the nose, its bridge, a lid), in centimetres; use it for a new
face, because Epic numbers the landmarks of each face differently, and `marks`, which goes by number, then moves the wrong point. `body_cm` sets measures of the body (`Height`, `Waist`). `TRIALS=file.json` lays variants of one person on a
quick sheet (`sheet.py`) without writing them into the file. A hair groom cannot be scaled or thinned: what the hair of 1796 wants, the paint must do.

**People in the middle of life, with their hands (T286):** `coat/coat.py`'s poses bend the figure's own arms and fingers and write the hands out with the coat: at a table `eating`, `telling`, `drinking`, `breaking`, `leaning`, `measuring` (with dividers), `stooping`; on his feet `standing-breath`, `standing-sword`, `standing-holds`, `standing-hail`, `standing-rail` (a hand on the rail, his hat in the other), `standing-lays` (bent over a gun, a hand on it, the sword at his side), `standing-kneels` (on his right knee behind a gun, a hand on its breech, the sword held out behind him). For the wounded (T293): at the table `wiping` (a knife on his napkin), `crust`, `cup` (both hands about a tin cup), `points`; bent over a man on a table `tying` (`drop` about -32 and `bend` about 32, as for `stooping`); on his feet `standing-news` (his hat in one hand, the other open) and `standing-rolls`; on one knee without a sword `standing-tends` (always `bend` 45 and `drop` 38). The cut `shirt` is a man at work: linen turned up above the elbow, bare forearms, an apron. The hands come out well; what is held in them is mostly left to the paint. In `shots.json` a man may have `bend`, degrees forward at the hips: he is still taken upright, and it is the room, its light and the camera that are tilted about him. `drop` may be less than nothing, for one who leans over a table on his feet. `tint` is three numbers by which the whole picture is made warmer or colder. To see a composition before Unreal is started, `SHOWN=1` makes the seated and standing figures of `../blender/seated.py` visible (bald, in blue) in a small picture from `render.py`.

On the deck `sunup` is a low warm sun over her starboard side, and `open:x` takes her larboard side away there, for a camera that looks in along a gun. What the hands hold, and small faults, are put right in the painting: `../jersey-again.py` has the words of these pictures, and `../part.py` paints one part again and lays it back.

**Soft candles (T286):** two bright points of light throw a hard dark head on the wall for every head at the table, and the paint then draws round each. In the state, `soft:R` gives candles and lanterns a radius of R metres (0.09 at the supper), and the third number of `candle:x:y:power` is that candle's strength, so that one rules and the other fills. `lights` in a shot multiplies the strength of a named light in that picture. A man whose light has changed wants a new word in `probe`, or the old light at that place is used again.

The project for film is `projects/Portrait` (`AYP_PROJECT`), a copy of the first with ray tracing and path tracing switched on. Never render the rooms on the card while Unreal is open: it has
not the memory for both. On the processor (`CUDA_VISIBLE_DEVICES=`) they can go on together.

Sir Edmund on his feet in the live cabin: `TRACE=260 SITS=standing:plain ROOM=flagship-standing MAN=Carrow SIZE=1620`, then `sat.py`, `lay.py -- --before ... 2.95` over the view
`standing` with `--state ""` and `--state man,standing,only`, and `WHO=Carrow COLLAR=0.23 LIFT=lamp:2.6` with `sat.py -- --page <arrays> ../public/carrow-standing 0,0,1.2 -0.38,3.35,0.96 34 3.35`.

A cloth is made once and kept: after a change to `coat/weave.py` or to `CLOTHS`, or for the other man's hands, run with `CLOTHS=1`, or the old one is worn.
