# Mr Ashby's face, by Unreal and MetaHuman

A trial, 2026-12-23. Unreal Engine 5.9 (Epic's ready-built Linux zip, unpacked in `~/.local/opt/unreal/5.9.0` on the host) is used as a studio
for still pictures. The game does not use Unreal, and nothing of Epic's is in this repository: only our scripts.

- `unreal.sh`: the safe starter; the copy in use is `~/.local/opt/unreal/unreal.sh`. **Start Unreal in no other way.** On its first evening it
  was stalled against a memory cap it could not see, and systemd-oomd killed the whole desktop for it.
- `job.sh <script>`: runs one script with no window and prints what it said. `FRAMES=1` for a script that works a frame at a time. It takes
  about a minute, and 7 to 19 GB of memory: stop dev-1 first.
- `ashby.py`: makes him afresh by mixing three of Epic's ready-made faces; `TRY=0,0.5,1` makes him at several strengths of weather. `studio.py`: pictures faces in the light of the inn at dusk.
- `rig.py`: gives a face its rig and its fine skin from Epic's service. It needs the Epic sign-in, made once by hand.

    FRAMES=1 MAN=ashby BUILD=1 OUT=/some/folder FACES=/Game/Ashby/Ashby ./job.sh studio.py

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

**Still to do:** his coat and neckcloth, which MetaHuman does not have; his expressions; the panels themselves.
