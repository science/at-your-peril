# Mr Ashby's face, by Unreal and MetaHuman

A trial, 2026-12-23. Unreal Engine 5.9 (Epic's ready-built Linux zip, unpacked in `~/.local/opt/unreal/5.9.0` on the host) is used as a studio
for still pictures. The game does not use Unreal, and nothing of Epic's is in this repository: only our scripts.

- `unreal.sh`: the safe starter; the copy in use is `~/.local/opt/unreal/unreal.sh`. **Start Unreal in no other way.** On its first evening it
  was stalled against a memory cap it could not see, and systemd-oomd killed the whole desktop for it.
- `job.sh <script>`: runs one script with no window and prints what it said. `FRAMES=1` for a script that works a frame at a time. It takes
  about a minute, and 7 to 19 GB of memory: stop dev-1 first.
- `ashby.py`: makes him afresh, three ways, by mixing Epic's ready-made faces. `studio.py`: pictures faces in the light of the inn at dusk.
- `rig.py`: gives a face its rig and its fine skin from Epic's service. It needs the Epic sign-in, made once by hand.

    FRAMES=1 MAN=ashby BUILD=1 OUT=/some/folder FACES=/Game/Ashby/Ashby_a,/Game/Ashby/Ashby_b,/Game/Ashby/Ashby_c ./job.sh studio.py

**Found:** the first man of a run needs four times the frames, or he is pictured before his hair is loaded. A picture can be the last man's
still, so the studio refuses one the same as the last. The colour of the hair is set on the preview collection and not on the saved one.

**Not settled:** which face; his coat and neckcloth, which MetaHuman does not have; and Epic's licence, which has not been read: whether
the pictures may be published, and whether they may be given to an image model as the rooms' were. No picture of him goes into the repository before that.
