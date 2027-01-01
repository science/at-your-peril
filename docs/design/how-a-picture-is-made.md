# How a picture is made

From an idea to a judged painting, for an agent who knows nothing else. The stages that need no judgement run by themselves (`tools/scene/night/night.py`), one after another, as long as the machine is free. The rest is an eye, and is told here.

## The user's rules for every picture

1. **Warm light.** "Warm light is always going to look better." Of two tries, the warmer one. Cold light only where the scene is about it.
2. **People are caught in the middle of life.** They look at each other, talk, work, reach: "each should be posed in life". Of arms held behind the back: "That's going to become too much of a trope if that's all men ever do with their arms".
3. **Hands may be shown,** and are looked at closely: "It seems worth trying." Five fingers, the thumb on its own side, a grip that holds. One that fails is hidden.
4. **The camera is free.** "I think you can take liberties with camera position." It goes back, through a wall if it must, with a longer lens, until near heads and far heads are nearly of a size.
5. **An oil painting, and not a drawing of one.** The supper was sent back because it "reads right now as a comic drawing of an oil scene rather than the oil painting itself".
6. **A mood is a small thing.** "Just a suggestion of gravity and authority", he asked of one face; of another, which had come back angry and then wide-eyed: "normal lids and brow/furrow/eye brows" would be ideal.
7. **1796.** No crowned button, no crown or anchor on an epaulette, no tricolour, the British flag of before 1801 (no red diagonals). The slides of the carronades keep their small wheels: "a remarkable historical detail that is good to retain".
8. **The right-hand third is quiet and dark,** because the words lie over it. Each person looks as in his approved portrait.
9. **Money:** $35 in all (2026-12-30: "Your budget can increase by $5 for the ongoing paint work if you need it"). `paint.ts` counts it, and stops there.
10. **With more than two people,** no two people have the same posture, the same step or the same expression; each has his own task; nobody is cut through by a rail, a rope or a chair; and nobody appears whose body cannot be accounted for. "The big thing is to change the positions of all the different people in the image so they aren't in lockstep." Go through them one by one at full size before you show it. The words that parted seven men who all stepped alike number them and give each his own weight, feet, look and work (`wounded-sand.d` in `jersey-paintings.py`).

## The way of a picture

1. **The card.** What is seen, who is there and where, in `tools/scene/cards.json`: under `pictures` if a scene asks for it, under `planned` if none does yet. By an agent.
2. **The people.** A new one is a recipe in `unreal/people.py` (a mix of Epic's ready-made faces, his body, skin and hair) and a line in `night/cast.json` (the cut of his clothes, another cut for one posture if he needs it (`cuts`), his portrait). By an agent. The runner makes a quick sheet of him, and after your word makes him, builds him for film and cuts his clothes.
3. **The shot.** In `shots.json`: the room, the camera (`eye`, `at`, `fov`), its `state` (the light and what stands there), and each person with his place, his `pose` (`POSES` in `unreal/coat/coat.py`), his `look` (`unreal/faces.py`), how he turns and bends. By an agent. `unreal/README.md` explains every word.
4. **The small try.** The room with everybody as a plain blue figure, half a minute. Here the composition is settled, while it costs nothing.
5. **The photograph.** The room in Blender; the light at each face taken from the room itself (the probe); each person in Unreal, once for each light; all laid together and developed.
6. **The painting.** The photograph, an approved painting of the same place to hang beside, and the portraits go to OpenAI's image model with words made by `night/words.py`. About 11 cents, 20 for a wide one.
7. **The eye,** then what must be put right by hand (below), then the user's.

A picture in which no face is seen needs no Unreal. It is a scene of plain figures, and the paint makes them people. `blender/shots/week.py` is one such set, with small blocked figures. `blender/shots/hurt.py` is another, with real bodies: `blender/folk.py` takes the figures that Unreal has already made, puts them in a posture (`POSES`: walking, lifting, sitting on the ground, carried, lying, on another's back) and cuts plain clothes on them (`wear`: jacket, gown, broad hat, bandage). It needs the bodies in `~/.local/opt/unreal/work`, so it runs only on this machine. Such figures may also stand behind film figures: the state words `lift` and `tended` in `deck.py`, `sleeves` in `council.py`.

## A night

Write a list, `tools/scene/night/lists/<name>.json`: names in the order they matter, or a table with what is to be told of each:

    {"pictures": {"supper-count": {}, "face-rennie": {"how": "head", "man": "Rennie"}, "cutting-back": {"how": "scene", "set": "week", "light": "...", "words": "..."}}}

- `how`: `people` (the common way, needs no word), `head` (a portrait), `scene` (plain figures, from `set` in `blender/shots`), `blocks` (a shot of `shots.json` with plain figures).
- `light`, `words`: told to the paint; `beside`: another approved painting to hang beside; `seen`, `place`: for a picture that has no card.
- A new person who has no portrait should be in the list as `face-<who>`. The scenes with him wait until you have found it good, and are painted beside that one.

Then, from a worktree that will stay until morning (the runner reads its `shots.json` and scripts):

    python3 tools/scene/night/night.py plan  n1 --list <list> --money 4 --until 07:00 --at 21:00     # the night on paper, with its times, and what will not fit
    python3 tools/scene/night/night.py start n1 --list <list> --money 4 --until 07:00                 # begins; later, `start n1` alone goes on where it was
    python3 tools/scene/night/night.py start n1 --list <list> --processor                             # by day, beside the user's game: only what Blender makes without the card; nothing is painted
    python3 tools/scene/night/night.py wait  n1        # run in the background: it ends when a sheet wants your eye, or the night is over
    python3 tools/scene/night/night.py go    n1 tries --rest --again supper-count "his cup hides his mouth"
    python3 tools/scene/night/night.py status n1
    python3 tools/scene/night/night.py stop  n1        # after the stage it is in; --now closes that too, and Unreal

- **It stops four times for you:** `faces`, `tries`, `stills`, `paintings`. Each time there is one picture of them all (`look-<stop>-<n>.jpg`), each alone in `img/`, and a page to be judged in a browser. What does not hang upon your answer goes on meanwhile. Nothing is painted until you have passed its photograph.
- **Before you say `again`, mend the cause:** the recipe, or the shot. The next try reads them anew. For a painting, your reason is told to the paint. `--only two Count` photographs only the Count again.
- **What failed twice is set aside** with its log, and the rest goes on. A log begins with its command, which can be run by hand. `retry` tries it again.
- **It waits by itself** while the user's game is open, dev-1 runs, somebody else has Unreal or the card, memory or disk is short, another paint job runs, or the backup is due at 03:15 (for the two stages that take over 20 GB). If the user opens the game, it closes Unreal within seconds and begins that stage again later.
- **Nothing is written over.** A second photograph goes to `stills/<night>.2`, a second painting is `<name>.b`. A picture that was cut short is noticed and made again.
- **Everything is in** `tools/scene/raw/jersey` of the main checkout, which git ignores. It is the only copy. Nothing of Epic's goes into git.

**Unreal is started only by `unreal.sh`,** which `job.sh` uses, and never under a memory cap: one killed the whole desktop. Film figures want 25 GB free, so ask that the browser be closed for them.

**What it costs in time** (measured, 2026-12-30): a quick sheet of faces 2 minutes; a face made 2.5 to 4; built for film 4 to 5; a head 1.5 to 5; a coat 1.5; a small try half; a room 2 to 4; a person in Unreal 1.6 with one light, 3 with five, less for each more in the same room; developed 0.7; painted 1.

## What to look for

**Faces, on the quick sheet:** is it the person of the card, and like nobody already made? They stand below on the same sheet. Landmark numbers differ from face to face: use `moves`, not `marks`. A hair groom cannot be scaled or thinned, and none is of 1796: the paint does the hair.

**Small tries:** is it told at a glance who does what? Are heads of one size? Does a gun or a hat cut somebody? Is the right-hand third free? Is the floor level? A kneeling man bent by the room looked as if he were on a listing ship.

**Photographs, at three times the size:** every finger, both eyes, the edge where a sleeve meets a table. The paint keeps every fault: a hole in a neckcloth became a drop of blood, a sack with a stiff neck became a jar. If a light was changed, give a new word in `probe`, or the old light is used again; the runner refuses otherwise. Two bright points of light throw a hard black head on the wall for every head at the table: make candles soft (`soft:0.09`) and let one rule.

**Paintings,** beside the photograph and the portraits:

- **Eyes.** Count them. Asked to move spectacles, the paint painted a second pair of eyes behind them. Ask it only to take them away, and draw them on afterwards (`mends/specs.py`).
- **Looks overshoot.** "Angry" words gave a scowl, and "calm" ones wide eyes. Say the state of mind, not the muscles. For a face that must keep its look, paint it from the photograph's own crop, made lighter, and blend the photograph's eye and brow back in (`mends/abbe.py`).
- **Age and skin.** In the dark everybody grows ten years older and redder in the nose. The words say the age; look all the same.
- **What is held:** a spoon by its wrong end, a ladle grown into the decanter, a hat hanging beside the hand. Name what is held and how.
- **Lamps grow,** and lamp-posts appear on a quay. Asked to take one away, the paint may leave it: cover it with the wall beside it.
- **Skies** by day come out too dark, or all orange. Say what is brightest in the picture and how it goes from there. In night pictures a grey veil lies over the darks: let the blacks down (`week-mend.sh`).
- **Flags** get the red diagonals of 1801. They are taken out by `mend.py`.
- **Hammock cloths** hang in festoons. They are tight and level.
- **Charts.** The paint makes up figures. Lay the game's own back with `chart-back.py`, which wants the painting to lie exactly over the photograph; `chart-fit.py` and `chart-lay.py` if it does not.
- **The comic look.** Dark outlines, hatching, everything equally sharp. Never ask for edges "as sharp" as the photograph's.

**One thing wrong in a good painting** is painted alone and laid back by `part.py` (5 to 8 cents), so that everybody else stays the same. The mask must cover all of what was there: a chin was left behind once. The part must be three by two, as the paint gives it back (`part.py` refuses another): a tall one is stretched to be painted, and the man in it comes back thin. Another man in the same picture is best put in so. Cut the part at its own size where you can (1536x1024 of a picture 3840 wide): one that is enlarged to be painted comes back with finer brushwork than what is round it (the user, of a face: "clear while the rest of the image is oil-paint dappled"). `even.py` brings its colours back to the picture's before it is laid.

**What the first night taught (n1, 2026-12-30: 24 pictures, 37 paintings, $4.22, from 20:21 to 00:01):**

- **Write the card again from the photograph, before you pass it.** The words must say what is there now, and what each hand does. The card was written before the pose was, and where the two disagree the paint invents.
- **Plain Blender people may be as rough as they are,** if the words say what they stand for: whole jackets, hair and caps of 1796, fingers closed upon a thing. `words.py` says part of it for every such picture (`DUMMIES`).
- **A reason for `again` begins with what stays.** "The light, the coat, his likeness stay exactly so. Only this was wrong: ..." Thirteen pictures were painted a second time; ten needed nothing more, and three a small mend by hand or a part of the first laid in (the flag at Gorey, a plume, a shoe and a gun carriage).
- **Hands on a bar, an oar or a rope** hang beside it in the photograph. Say "the palms flat upon the wood, the fingers over its far side".
- **Small faults cost nothing by hand:** a flag, a hat's plume, hair painted too white. Save them as a new file beside the painting (`<name>.b.flag.png`), and give the page that one.
- **Ask the gate for few cores.** Unreal and Blender on the card use one or two; asking for six, they waited behind the whole suite.

## A ship

A ship needs neither the card nor Blender: the game's own deck page draws her, and that is the first picture (2027-01-01, level 3's three; the user has yet to judge them).

- **The photograph:** `npm run deck:build`, then `npx tsx tools/deck/fine/model.ts <out.png> --ship brig-corvette --heading 150 --wind 40 --from 196 --off 44 ...`. Hull, masts, yards and the set of every sail come out right, and the paint keeps them.
- **The wind decides where a flag blows.** Work it out first: what she feels is the true wind less her own way. Choose her heading and the camera's side so that her flags stream across the picture. Signal flags were drawn onto the photograph by a few lines of Python, and the paint kept their colours and order.
- **A ship far off** is the same photograph with the sea pasted higher, over her hull.
- **Painted whole, then in two or three parts** (`part.py`): her hull and people, her sails, her flags. Whole, the paint always makes three faults. Her people are giants: say that a head is no larger than a gun's muzzle, and that they stand behind the rail. Her canvas is cracked like bark: ask for straight narrow seams hardly darker than the cloth. Her flags are boards, or get swallow tails: ask for four corners and a straight hem.
- **For the hull of a second picture of her, give the finished hull of the first** beside the part. Without it she became a toy.

## What is not automatic

The card, the recipe, the shot, a new set or pose; every judgement; charts, flags, spectacles and parts painted again; putting an approved painting into the game (`week-names.test.ts` and `the-jersey-scenes.md` say how). For the user's own judgement, give him the page of the last stop: one large picture each, Good or Again, and one button that copies his answers.
