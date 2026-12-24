# Mr Ashby and Sir Edmund, by Unreal and MetaHuman

A trial, 2026-12-23. Unreal Engine 5.9 (Epic's ready-built Linux zip, unpacked in `~/.local/opt/unreal/5.9.0` on the host) is used as a studio
for still pictures. The game does not use Unreal, and nothing of Epic's is in this repository: only our scripts.

- `unreal.sh`: the safe starter; the copy in use is `~/.local/opt/unreal/unreal.sh`. **Start Unreal in no other way.** On its first evening it
  was stalled against a memory cap it could not see, and systemd-oomd killed the whole desktop for it.
- `job.sh <script>`: runs one script with no window and prints what it said. `FRAMES=1` for a script that works a frame at a time. It takes
  about a minute, and 7 to 19 GB of memory: stop dev-1 first.
- `people.py`: the people, Mr Ashby and Sir Edmund; makes one afresh by mixing three of Epic's ready-made faces; `TRY=0,0.5,1` makes him at several strengths of weather. `studio.py`: pictures faces in the light of the inn at dusk.
- `faces.py`: the looks a face can wear, as numbers for each muscle (`LOOKS=plain,glad,...`). They need his rig.
- `shape.py`, `coat/coat.py`, `coat/weave.py`, `wardrobe.py`: his shape out of Unreal, a coat cut to it in Blender, the cloths' surfaces, and the coat put on him (`COAT=Ashby COATS=<folder>`).
- `coat/coat.py` with `POSE=writing` or `listening`: a man sitting at a table, his arms bent, his hands laid on it, and the coat cut to him so. (`giving`, a packet
  held out, tears the sleeve and is not used.)
- `sitting.py`: pictures him from the very place the player's eye is in a room of `../blender/shots`, a picture for each light and one of his outline. `sat.py` makes
  arrays of those, and with `--page` the pictures the page shows; `lay.py` tries him in the room, and finds what stands before him.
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

Sir Edmund, as he is on the page (`../flagship.html`), from the start:

    for p in writing listening; do WORK=~/.local/opt/unreal/work POSE=$p blender -b --factory-startup -P coat/coat.py -- Carrow admiral; done
    FRAMES=1 SIZE=2160 MAN=Carrow OUT=<exr> COATS=~/.local/opt/unreal/work SITS=writing:bent,writing:up,listening:plain,listening:dry,listening:no,listening:weighing ./job.sh sitting.py 200
    blender -b --factory-startup -P sat.py -- <exr> <arrays>      # then lay.py once for each way he sits
    blender -b --factory-startup -P sat.py -- --page <arrays> ../public/carrow 0,0,1.2 0.06,2.03,1.03 37 2.03

Mr Ashby at the inn (`../index.html?talk=named&ashby=2`), who sits at another table (`ROOM=inn`) in the same way:

    WORK=~/.local/opt/unreal/work POSE=glass blender -b --factory-startup -P coat/coat.py -- Ashby lieutenant
    (cd ../blender; blender -b --factory-startup -P render.py -- inn <room.exr> --view him --state "" --spp 2 --scale 1
                    blender -b --factory-startup -P render.py -- inn <him.exr> --view him --state man,only --spp 8 --scale 1)
    ROOM=inn FRAMES=1 SIZE=2160 MAN=Ashby OUT=<exr> COATS=~/.local/opt/unreal/work SITS=glass:plain,glass:glad,... ./job.sh sitting.py 260
    blender -b --factory-startup -P sat.py -- <exr> <arrays>
    blender -b --factory-startup -P lay.py -- --before <arrays> glass <room.exr> <him.exr> 1.45      # what stands before him
    blender -b --factory-startup -P sat.py -- --page <arrays> ../public/ashby 0,0,1.2 0.24,1.42,1.00 51 1.45

A cloth is made once and kept: after a change to `coat/weave.py` or to `CLOTHS`, or for the other man's hands, run with `CLOTHS=1`, or the old one is worn.
Sir Edmund's own masks: `--state ""` for the room and `--state man,writing,only` (or `listening`) for him, and `lay.py -- --before ... 1.95`.

**Still to do:** the panels of Mr Ashby's face, if they are wanted.
