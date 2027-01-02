# Pictures for the Night: the Wounded, Jersey and the End of Mission 2

Status: a list of work, written 2026-12-30, for the night when the user's machine is idle. No picture of it is made, and nothing of it is built in the game.

The user: "you have a lot of new characters and paintings of the work loading the wounded and getting them off the beach ... the storyboards / shot inventory, to set you up for building them all when this machine is idle tonight".

- **The story** is `the-wounded-first.md`; its first section rules. **The rules for every picture** are the user's, in `tickets.md`, T286. **How a picture is made** is in `the-stills.md` and `tools/scene/unreal/README.md`; the runner and its instructions are another worker's (`how-a-picture-is-made.md`).
- **The cards** are in `tools/scene/cards.json`. The six of part A stand under `pictures`, for the game asks for them now. The twenty-two new ones stand under `planned`, where neither the page nor `cards.py` sees them. Move one to `pictures` in the commit that gives it a scene and its painting. The new people and places are there too.
- **Twenty-eight pictures in all.** The line for one night is drawn after the nineteenth.

## The line for tonight, in the order to work

1. `breakfast-rennie-plain`, `breakfast-rennie-grave`
2. `breakfast-lisle-stubborn`, `-crestfallen`, `-eager`, `-telling`
3. `kergoat-news`
4. `wounded-gunwale`
5. `wounded-sand`, `wounded-back`, `beach-last` (the same beach)
6. `wounded-side`, `kergoat-down`, `wounded-deck` (the same deck)
7. `surgeon-below`
8. `doctor-sisters`
9. `breakfast-kergoat-plain`
10. `gorey-landing`, `gorey-weighing`

**Below the line,** in order: `sister-cup`, `wounded-boat`, `wounded-wood`, `sister-asleep`, `gorey-shoes`, `gorey-captain`, `fetched-four`, `sands-drill`, `castle-stair`.

**If the night is short,** stop after 6. The six cards that the player met are then gone, and the wounded can be told whole in eight pictures. `doctor-sisters` is the first to give up above the line, for it is the hardest.

**What the night costs, by the machine's time** (reckoned from the times in the README and the brief, not measured):

- **Four faces above the line:** Mr Rennie, M. de Kergoat, the doctor, the eldest sister. With three tries at each mix, the rig and the build for film, about 16 minutes each, and 5 more for M. de Kergoat shaved. About 70 minutes.
- **Photographs in Unreal:** ten pictures, twelve figures, two lights each, about 3 minutes a light. About 70 minutes.
- **With starting and stopping, waiting for memory, and one picture in three taken again:** about four hours of Unreal.
- **Blender:** the nine pictures with no film face, 10 minutes each on the processor, beside Unreal. On the card, half a minute each, but only while Unreal is shut.
- **Building the sets** is the session's own work and comes first. Two are new above the line, the beach and the surgeon's place, and one is half new, the landing at Gorey.
- **Money:** nineteen paintings at 12 cents and four portraits at 8 make about $2.60. All twenty-eight, about $3.75. The ledger stands at $24.36, and `paint.ts` stops by itself at $30.

## The story in order

What the player is told with each picture is another worker's to write. These lines say only what each picture is for.

**The landing night, the 28th of November**

1. `wounded-wood`. The boat comes in, and there are many more of them than anybody had said.
2. `wounded-sand`. They come down to the water, and every man who can walk is carrying one who cannot.
3. `wounded-gunwale`. They stand in the sea and put their hurt into our boat. There is room for a sound man to climb in, and not one does.
4. `wounded-back`. The boat shoves off, and they go up the sand for the next.
5. `wounded-boat`. The boat comes back to the ship, and the men at the oars have them lying between their feet.
6. `wounded-side`. It is slow, because each has to be brought up the side.
7. `kergoat-news`. Their officer says how many there are and how it stands with them, and begs the captain's pardon.
8. `kergoat-down`. He goes back, alone, in the empty boat.
9. `doctor-sisters`. The doctor and the three sisters come aboard, and are at work before anybody has told them where.
10. `wounded-deck`. The deck is full.
11. `surgeon-below`. Mr Rennie has a colleague.
12. `sister-cup`. One man, and one cup of something hot.
13. `beach-last`. The last boat leaves some of them. Only for a captain who did leave some.

**The 29th, at Jersey**

14. `sister-asleep`. It is morning, and the coast is out of sight.
15. `gorey-landing`. They are carried ashore under the castle.
16. `gorey-captain`. Captain d'Auvergne has come down to them himself.
17. The talk with him in his room. The castle's own pictures serve, and nothing new is wanted.
18. `gorey-shoes`. M. de Kergoat and those who can still fight are given bread and shoes.
19. `gorey-weighing`. She weighs in the dark, with Bretons at the capstan beside her own people.

**The week.** The council at sea, crowded in the small cabin, is the breakfast as it stands. `breakfast-table` shows four broad backs about a table made for two, which is what the user asks for. It wants the six faces of part A and M. de Kergoat's (`breakfast-kergoat-plain`).

**The end**

20. `fetched-four`. The four are aboard again, tired out.
21. The castle's pictures again, for his room and the false log (`dauvergne-weighing` at the window).
22. `castle-stair`. He says there what he will not say in his room.
23. `sands-drill`. The men on the sands know the ship as she goes by.

## Where they are shown

The pool is played on the deck page, which has no paintings. Two things are wanted, and the first serves twice.

**1. One picture at the head of a paper.** *Built 2026-12-30 (`shows` in `Reading`): the three pages at the end of the mission have theirs, `fetched-four` (or `castle-window`, if the nephew was killed), `dauvergne-weighing`, and `castle-stair` where twenty or more were brought off. `sands-drill` is shown nowhere, for no page tells of her sailing. M. de Kergoat's news lies on a paper too, under `kergoat-news` (`onEvent` in `src/cli/session.ts`); the clock is stopped for it as for anything that matters, and he starts it again himself.* The deck page already lays a sheet of paper over the game when there is something to read (`tools/deck/src/paper.ts`, `Reading` in `src/present/reading.ts`). Give `Reading` one more field, `shows`, the name of a painting. The page draws it above the words from `/scene/stills/<name>.webp`, which the same server hands out. Then:

- **M. de Kergoat's news.** When the first boat is alongside and he has spoken (`toldOfThem`, `src/orders/hurt-first.ts`, in the other worker's tree), the clock stops, and his words lie on the paper under `kergoat-news`. One page. He asks nothing, and the captain has no choice, because the men are not his. When the paper is put away the clock runs.
- **The end of the mission.** `serviceClose` and what follows it are told on the same paper. Each of its pages takes one picture: `fetched-four` or `castle-window` at Gorey roads, `dauvergne-weighing` with the log, `castle-stair`, `sands-drill`. No new scene is written for them.
- **Tests:** a reading keeps its picture through `withoutPapers`; a picture that a reading names is in the stills; the clock stands while M. de Kergoat's paper lies there.

**2. One short scene in paintings, between the level and the week.** *Built 2026-12-30 (`the-wounded-first.md`, "The passage there"), shorter than this: it shows `wounded-boat`, `-deck`, `-wood`, `-gunwale`, `-sand`, `-back`, `beach-last`, `surgeon-below`, `sister-cup` and `sister-asleep`, and Gorey shows `gorey-landing`. `doctor-sisters` has had its place on her deck since 2026-12-31 (T298), by night when the hurt lie between the guns. `kergoat-down` (on her deck by night, where more than one boat went in for them) and `gorey-weighing` (as she sails, with sound men aboard) have had theirs since the same day. `wounded-side` has had its place on her deck by night since the evening of that day. `wounded-boat`, `sister-cup` and `sister-asleep` were cards until 1 January 2027, and are painted. `wounded-wood` is a card still, and a card is never put up (`album.ts`). `gorey-captain` and `gorey-shoes` are shown nowhere yet.* A book, `src/exercise/books/hurt.ts`, called "From the beach to Jersey". The career opens it as it opens the passengers' (`jersey.ts`: a beat with `book: "hurt"`). Five moments:

- **"What Mr Lisle saw"** (`wounded-wood`, `-sand`, `-gunwale`, `-back`, and `beach-last` if any were left). The captain was in his ship and saw none of the beach. That night, when the land is out of sight, the officer who had the cutter tells him of it, in plain words. So the pictures are what he saw. The book takes the name from the game, for it may be another officer.
- **"The deck"** (`wounded-boat`, `-side`, `-deck`, `doctor-sisters`). The captain goes forward along his own deck, and it takes him some time.
- **"Below"** (`surgeon-below`, `sister-cup`). Mr Rennie gives his number. If there is one choice here, it is whether the captain gives up his cabin to them.
- **"Gorey"** (`sister-asleep`, `gorey-landing`, `gorey-captain`, then `castle-room` and the captain's faces). Captain d'Auvergne has heard. The captain may say that he was told wrongly, or let it be.
- **"Before light"** (`gorey-shoes`, `gorey-weighing`). To sail tonight or to lie at Jersey, which is the choice that `the-wounded-first.md` has already.

**Its facts** are three: how many were left on the beach (none, some, many), whether any sound men came off (none, few, many), and which officer had the cutter. With no sound men, `gorey-shoes` is not shown.

**It works before all its pictures are there.** Each moment has one picture above the line. A name in the gallery of a mood is passed over by leaving it out of the book until it is painted.

**A day's work:** the field on the paper in the morning, the book in the afternoon. What the book says of Jersey must be the words of the worker who has Jersey's pages, and not a second telling. If those pages are kept as papers, give them pictures by the first way and leave out the last two moments.

**Not proposed:** a page for each boat, a picture that comes up while the ship is being worked, or any picture of the pool from above.

## The people

The full words are in `cards.json`. A mix is a proposal from Epic's faces, to be looked at on the quick sheet (`sheet.py`) beside everybody made already. All ages, looks and names here are ESTIMATES, for the game gives none.

**M. de Kergoat, 46.** Film face. What the game says of him:

- He was an officer in the King's regiment of Brittany before the war, and he has waited three years to walk into a battery of theirs.
- He has kept his men together since the summer, "upon chestnuts for the most part". He carries a list of their names, and writes to their mothers.
- He says the prayers over his dead in Latin, without the book. His grandfather dined at Fort-la-Latte.
- He calls the captain "Captain", thanks him with a bow across the bread, and has shaved when nobody else has had time.
- He asks for a place in the first boat, and goes last out of the ship, when he has shaken hands with every man in the waist.

*Mix:* Dominic 0.42, Kelvin 0.30, Bruce 0.28; body Dominic, 184 cm, waist small; skin Bruce, tone about (0.34, 0.50); hair `Hair_S_BrushCut`, Melanin 0.85, Whiteness 0.35; brows `Eyebrows_M_Full`; the bridge of the nose moved 2 mm to his left. Dominic and Kelvin are in nobody yet. *Two of him:* with the beard grown for the night, and with none for the breakfast. Only the grooms differ. *Must not be:* the Chevalier, who is lean, young and dark, or Mr Ashby. *Coat:* the cut `riding`, brown, with the sash put in by the paint.

**The doctor, 46** (he was to be 36, and looked thirty and well fed: he has lived in the woods with a beaten band). Film face, once. *Mix:* as built, chosen among trials (`tools/scene/unreal/people.py`); lined, weathered and thin in the cheeks, broad in the body, red hair and beard. *Clothes:* the shirt is new. Cut the coat's body in linen, with the sleeves ended above the elbow, and let the paint roll them.

**The eldest sister, 61.** Film face. *Mix:* as built, chosen among trials (`tools/scene/unreal/people.py`); no hair to be seen, the linen cap of `worn.py` (`cap`). Mademoiselle Corlay has a fifth of Grace: look at the two together. *Clothes:* the cut `gown` in grey wool; apron, kerchief and shawl by the paint.

**The second sister, 43.** No face. In Blender she is Mademoiselle Corlay's body in the gown and the cap, made 12 cm taller, seen from behind or in the dark.

**The youngest sister, 24.** Film face, below the line. *Mix:* Celeste 0.46, Aera 0.28, Jelena 0.26; body Celeste, 158 cm; skin Celeste, tone about (0.20, 0.42); hair `Hair_S_PulledBack`, light brown, under the cap. In her one picture her eyes are shut, which is the easiest look of all.

**Mr Rennie, 28.** Film face, a new one (the user, 2026-12-31, T298: "young ... not long established in the Navy as a surgeon"; the first, at 45, was a good painting of the wrong man). Two years a surgeon in the Navy, and good at it. *Mix:* three for the quick sheet, `RennieTwo`, `RennieThree`, `RennieFour` (`tools/scene/unreal/people.py`); the one chosen is named `RennieTwo`. Thick sandy hair to the collar, no grey, no spectacles. *Must not be:* Mr Lisle, who is as thin and fair, or Mr Ashby. *Coat:* the cut `civil`. The waistcoat buttoned wrong by one is for the paint, in words. The painting `mem-surgeon` shows the old one, and is mended after his portrait is approved (`jersey-paintings.py words mem-surgeon.young`).

**Mr Lisle, 22.** Made, built for film, his portrait painted (`face-lisle`). Nothing is wanted but poses.

**Mr Sayle.** Not tonight. His looks are copied into `cards.json` from `mission-3-sketch.md`. At the council he is shown by the whole table, as now.

**The men from the wood.** Plain Blender figures. Take the bodies that `week.py` uses (`man`), with a new hat, the broad low Breton one, a sheepskin edge to some jackets, short wide breeches, and three things new: a man lying down, a man carried, and a man with another on his back.

### What is known of their dress in 1796

- **Known at second hand:** the Bretons wore brown or grey waistcoats and jackets, often lined with goat or sheepskin, short wide breeches, rough gaiters, wooden or iron-shod shoes, and broad hats or wool caps. In the field they had a white cockade, the Sacred Heart in cloth, and a rosary at the belt. Their officers hardly differed from them, but for a few white feathers, and sometimes a blue or green coat with a white sash. (Found by a search over several French pages, among them [histoire-en-questions.fr](https://histoire-en-questions.fr/1789-chouans-guerre-vie/), which could not itself be opened.)
- **Red coats** were given out for Quiberon in 1795, and Cadoudal's men soon threw them off. So there are none here. A company of the *Loyal-Émigrant* kept its broad Breton hat with its uniform ([Émigré Armies](http://emigrearmies.blogspot.com/2015/02/expedition-to-quiberon-junejuly-1795.html)).
- **The King's regiment of Brittany** was in white. The colour of its facings is given two ways, so M. de Kergoat's old waistcoat is plain white and shows none.
- **ESTIMATES:** that he has a brown coat and not a green one (the Chevalier's is green); the white sash; everything about the doctor, for no dress of a royalist surgeon was found.
- **The sisters:** nursing sisters elsewhere in France were let go on with their work in those years, but were forbidden their religious dress. Nothing was found of any house in Brittany. The caps and gowns are ESTIMATES from what country women wore.
- **A chair on a tackle:** an injured captain wrote in 1709 that he was hoisted out of one ship and into another in a chair ([SNR forum](https://snr.org.uk/snr-forum/topic/boatswains-chair-or-bosuns-chair-oldest-known-evidence/)). Nothing nearer to 1796 was found. For the men carried: hurdles, doors, a sail with poles, a blanket. No stretcher of a later pattern, no cross of any colour upon anything.
- **Gorey:** a description of 1685 calls the pier old and decayed, and the harbour of today was begun about 1816. So: a short, broken, rough jetty.

## The groups: one set-up, several pictures

- **G1. The cabin by day** (`council`, state `day,breakfast`; made). Seven heads: the six of part A and `breakfast-kergoat-plain`. One light, one `tint` (1.12, 0.99, 0.88). Only the man, his pose, his look and the camera change. The cards speak of stern windows, but she has none: the daylight comes from the skylight and the lamp helps it, as in those that the user has accepted.
- **G2. The beach by lantern** (new, all Blender). Five pictures: `wounded-gunwale`, `-sand`, `-back`, `beach-last`, `-wood`. One strip of wet sand, one black wood, the cutter from `week.py`, some twenty men of whom each picture shows another part. Make it once with the lanterns and the men given by the picture's name.
- **G3. The gangway by lantern** (made for `cutting-back` and `gangway-lantern`). Eight pictures: `wounded-side`, `kergoat-down`, `kergoat-news`, `doctor-sisters`, `wounded-deck`, `sister-cup`, `wounded-boat`, `fetched-four`. Use `ship(gangway=True)`, all her boats out, and the lantern of `sidelamp`.
- **G4. The surgeon's place** (new, small). One picture. Beams, a post, planks, four chests and a sail, a lantern, hammocks. The cabin's beams and lantern can be used again.
- **G5. Gorey in the first sun** (half made: the castle, the hoys and the ship are in `roads.py` and `deck.py`). Four pictures: `gorey-landing`, `-captain`, `-shoes`, `sands-drill`. New: the jetty, the foot of the wall, the shingle.
- **G6. The deck before light.** `gorey-weighing`. Made, but for the men at the bars.
- **G7. The deck in the morning.** `sister-asleep`. Made (`sunup`, as in `deck-morning`).
- **G8. The stair** (new, small). `castle-stair`.

**Dressed figures used more than once:** M. de Kergoat with his beard (`kergoat-news`) and from behind (`kergoat-down`, `gorey-shoes`); the doctor in his shirt (`surgeon-below`, `doctor-sisters`); the eldest sister (`doctor-sisters`, `sister-cup`, and from behind in `surgeon-below`).

**The order that spares the machine:** all of Blender's small tries first. Then the faces on one quick sheet, all new ones together beside those that are made. Then build for film, one at a time. Then all of G1 in one run, then G3's figures, then G4's. The Blender pictures go beside them on the processor.

## The inventory

Lengths of lens are given as `shots.json` has them, by the width of the view in degrees: 21 is a long lens for a head, 45 is about what an eye takes in. Where a set is made, a first place for the camera is given in its own metres. **Everywhere the right-hand third is quiet and dark,** for the words lie there.

### A. Cards that the player met

**`breakfast-rennie-plain`.** *Story:* he waits for the sailors to finish, and then says one dry thing.
- *Camera:* across the table at the height of his eyes, 34 degrees, from about (0.35, 0.45, 1.30). His own place, (0.74, 1.93): the far side, at the end nearest the door, with only the boards behind him. The stove is M. de Kergoat's (T298: each man at the table has one place, and one thing behind him).
- *Light:* the skylight, soft and warm-white, on his forehead and the length of his nose; a weak lamp on the other cheek.
- *Hands and eyes:* he is wiping a small knife clean on his napkin, slowly, as he would an instrument, and looks up from it at us under one raised brow. So he is caught at something and does not sit to be painted.
- *Right for 1796:* a surgeon has no uniform of his own yet: a plain blue coat, with no lapels in white, no anchor and no epaulette.
- *Made:* room, light, chair, the cut of the coat. *New:* his face; the pose, from `breaking`. *Hard?* Middling, for the face.
- *Cut to:* the pose `lap`, with no hands.

**`breakfast-rennie-grave`.** *Story:* he gives a number.
- *Camera:* the same, a little lower and nearer, 20 degrees.
- *Hands and eyes:* his cup is pushed away and one hand lies flat on a folded paper, his list. His eyes are on us and do not move. He has been up all night and looks it; there are a few old brown stains on his cuffs, neckcloth and coat, and a trace of them about his nails (T298: "be careful not to overdo it").
- *Made and new:* as before; the hand from `leaning`. *Hard?* Easy, once he is made.

**`breakfast-lisle-stubborn`.** *Story:* he does not agree, and is too polite to say how much.
- *Camera:* 21 degrees, a little above his eyes, because he has sat back. Mr Ashby's place again; the two are never at the table in one picture.
- *Hands and eyes:* he turns a crust over and over with the fingers of one hand, and looks at us from under his brows.
- *Look:* new, from `stiff` and `doubtful`: chin down, the lower lip out. *Pose:* `drinking` with the cup hand laid down, or `breaking`. *Hard?* Easy.

**`breakfast-lisle-crestfallen`.** *Story:* he was wrong, and says so first.
- *Camera:* closer, 18 degrees, from the side of the lit cheek.
- *Hands and eyes:* both hands about the cup, which he does not drink from; he looks into it. The ear and the cheek are red, which the paint does.
- *Look:* `abashed`. *Pose:* `drinking`, lowered. *Hard?* Easy.

**`breakfast-lisle-eager`.** *Story:* he wants to go, and is about to say so.
- *Camera:* 23 degrees and lower, so that he comes over the table toward us.
- *Hands and eyes:* one hand flat on the chart among the plates, the other just lifted from it; eyes wide on us, lips parted.
- *Pose:* `leaning`, with `bend` 12. *Look:* `asking`, brighter. *Hard?* Easy. The hand is large and near: look at it closely.

**`breakfast-lisle-telling`.** *Story:* he repeats exactly what a Frenchman told him.
- *Camera:* 21 degrees, from the other side, so that he looks past us to the left.
- *Hands and eyes:* two fingers of one hand mark a place on the chart while he remembers; his eyes are aside.
- *Pose:* `measuring`, without the dividers. *Look:* `heeds` or `patient`. *Hard?* Easy.

**`breakfast-kergoat-plain`** (in the game since 2026-12-31: his face at the council, whenever he speaks there). *Story:* he asks again, for his men, when they may go ashore.
- *Camera:* 23 degrees, so that there is a blue sleeve at each edge: the cabin is full.
- *Hands and eyes:* both hands about a tin cup, for the warmth; a list of names under his wrist; he looks up.
- *Right for 1796:* a cockade is worn on a hat, so there is none at the table. No cross of Saint-Louis: nothing has said that he has one.
- *New:* his face, shaved; his coat; the sleeves of the other two, plain Blender. *Hard?* Middling.
- *Where it is asked for:* the council gives him the whole table today (`FACES` in `council-words.ts`). One line there, with its painting, puts him in.

**`breakfast-doctor-plain`** (in the game since 2027-01-01, by the user's judgement). *Story:* M. de Kergoat was left in France, and the Bretons' doctor sits in his seat and says what the men have asked him to say. It is shown whenever he speaks at the council.

### B. The wounded

**`kergoat-news`.** *Story:* he has come out of turn, to say that they were told wrongly, that there are more of them and most are hurt, and that he is sorry for it.
- *Camera:* on the deck, a man's height, 24 degrees, from about (-0.9, 1.6, 2.6) toward (0.0, 4.0, 2.5).
- *Light:* one horn lantern on the planks at his left, warm, from below, as in the four at the gangway. The dark above his hair is the night.
- *Hands and eyes:* his wet hat in one hand; the other open and a little out. He looks straight at us.
- *Behind him, not sharp:* two seamen lifting a man in. Blender figures.
- *Right for 1796:* the white cockade; no epaulette; wet to the ribs, because he stood in the sea to load.
- *Made:* deck, light, the pose (`standing-rail`, its rail hand opened as in `standing-hail`). *New:* his face, his coat. *Hard?* Middling. The danger is a beggar or a hero: he is a tired gentleman with something disagreeable to say.
- *Cut to:* the men behind him, if they come out badly.

**`wounded-gunwale`.** *Story:* the one that carries all the rest. They put the hurt in ahead of themselves. Composed anew (T298): in the first he lay flat upon nothing.
- *Camera:* from the water before the boat's side, 1.3 m up, 32 degrees.
- *What is seen:* he is got in backwards, his face to us, his upper back over the gunwale and his arms flung wide, his legs in the sea; two in the water have him by the hip and the armpit, two in the boat by the arms. He is in agony, and makes no sound.
- *Light:* a lantern held high at the left, and what comes out of the boat.

**`wounded-sand`.** *Story:* everybody who can walk is carrying somebody.
- *Camera:* on the sand, 1.2 m up, from the side, 40 degrees, some fifteen metres off, so that they are a line of dark shapes a third of the picture high.
- *Light:* one lantern, low, in the hand of a man who walks backwards before the hurdle. It gives legs, wet sand and the undersides of faces, and long shadows.
- *Hands and eyes:* they look at their feet. Two have their hands locked under a third. A boy's arms hang over a man's shoulders.
- *New:* carried men, the hurdle, the broad hats, the wood. *Hard?* Middling: they are small and do not touch each other much.
- *Cut to:* the hurdle and the pair alone.

**`wounded-back`.** *Story:* they go for the next, and nobody has told them to.
- *Camera:* from the stern of the boat, 1.4 m up, 36 degrees.
- *Light:* the lantern swings beyond them, so they are dark with a warm edge, and their shadows come to us over the wet sand.
- *Hands and eyes:* the hurdle on a shoulder; one man wrings out his sleeve as he walks; one has half turned to see that the boat floats.
- *Made:* all of it with `wounded-sand`. *Hard?* Easy, for they are backs. The best picture for its cost.

**`beach-last`.** *Story:* there was no more time.
- *Camera:* from the stern of the last boat, low, 30 degrees, the men no more than a twentieth of the picture high.
- *Light:* one lantern set down on the sand, and its line on the water. Nothing else.
- *Hands and eyes:* too small for either. One hat taken off. Nobody waves or calls.
- *Hard?* Easy. *Used only* when some were left.

**`wounded-side`.** *Story:* it is slow, and why it is slow.
- *Camera:* the one of `cutting-back`, nearer: from (-0.9, 2.2, 2.7) to (-0.2, 4.9, 1.6), 38 degrees.
- *Light:* the lantern on the planks. Wet wood shines.
- *Hands and eyes:* he holds the rope hard with one hand. One seaman has his knees bent and both hands under the seat, and lifts; one can do nothing, and holds out an open hand; the third has his foot (T298).
- *Right for 1796:* a plain wooden chair in rope slings on a tackle; a leg bound to a stick of the hedge.
- *Made:* the deck, the opening in her side, the ropes. *New:* the chair, the man in it, two seamen bent. *Hard?* Middling.

**`kergoat-down`.** *Story:* he goes back in the empty boat, and need not have said so.
- *Camera:* over the rail, looking down, from about (-1.6, 3.9, 3.4) to (-0.3, 5.9, 0.2), 40 degrees.
- *Light:* the lantern in the boat's stern, so that the empty thwarts are the brightest thing there is.
- *Hands and eyes:* a hand on each rope; his face is not seen. An oarsman holds up an arm.
- *Hard?* Easy: Blender alone, one back, six small men. *Cut to:* the empty boat and his hat.

**`wounded-deck`.** *Story:* what a hundred and twenty hurt men are in a small ship.
- *Camera:* from the quarterdeck forward, a head higher than a man, 44 degrees, from about (-7.5, 0.4, 3.4) to (3.0, 0.2, 1.9).
- *Light:* one lantern that is carried, warm, with ten faces in it and the rest dim. A little starlight on the sails' edges.
- *Hands and eyes:* the second sister stoops with the lantern; a seaman steps over somebody with a kettle; two men share a blanket and talk.
- *New:* sixty lying and sitting men, from six bodies turned about and mostly under cloth. *Hard?* Middling, by the number; no face is near. Her launch is away, so the middle of the deck is free.

**`doctor-sisters`.** *Story:* they are at work before anybody has shown them where.
- *Camera:* that of `gangway-lantern`, a little lower, 30 degrees. It should look like the same place on another night, and it is: the four stood there in a row, and these have no time to stand.
- *Light:* the lantern on the deck, warm, from below.
- *Hands and eyes:* the doctor's fingers on a wrist, and his ear to the man; the eldest points with her chin while her hands roll her sleeve; the second has the bucket; the youngest looks about for a dry plank.
- *Film figures:* the doctor (`standing-kneels`, without the sword) and the eldest sister (a new pose, rolling a sleeve; or `standing-holds` with the bag taken out). The two others are plain figures, one from behind, one with her face in the dark above the lantern's light.
- *Hard?* The hardest of all: two new faces, two new sets of clothes. *Cut to:* the doctor, the man and the eldest sister.

**`surgeon-below`.** *Story:* two surgeons with no language between them, who understand each other very well.
- *Camera:* at the table's end, 1.3 m up, 32 degrees, the beam across the top of the picture.
- *Light:* a lantern over the table, warm, on two heads, two pairs of forearms and a white back; a candle nearer us in the eldest sister's hand.
- *Hands and eyes:* Mr Rennie ties, the end of the bandage in his teeth; the doctor holds the arm still and speaks to the man. Both look at the arm.
- *Right for 1796:* shirts and aprons; a tin basin, lint, a roll of linen, a bottle. No saw, no blood to speak of, no mask.
- *Film figures:* two, bent (`stooping` for both, one turned). *New:* the place, their shirts. *Hard?* Hard. *Cut to:* put both faces three-quarters away.

**`wounded-boat`.** *Story:* what the seamen row over.
- *Camera:* from the rail, looking down, 34 degrees: `cutting-away` turned round.
- *Light:* the lantern in the bottom of her; the oars go out of it into the dark.
- *Hands and eyes:* each of her people is at another thing with his oar as she comes alongside (the user's rule of 2026-12-31, T286: nobody in lockstep); one rows in his shirt, and his jacket is over a man.
- *Made:* the boat and her crew. *New:* men lying. *Hard?* Easy.

**`wounded-wood`.** *Story:* there are far more of them than they were told. By the words it is shown over they stand back to let the four go through, and one of them is in the water and holds the boat. Painted, and in the game since 1 January 2027: it was the last of the cards with words. The young Chevalier carries his box before him against his breast.
- *Camera:* in the boat's bow, 0.9 m over the water, 34 degrees.
- *Light:* one lantern sixty metres off, and its long light on the wet sand.
- *Hard?* Easy, for they are legs and hems. *Watch:* no white rock, no hill with a mill, nothing by which the place could be laid off.

**`sister-cup`.** *Story:* one man out of all of them.
- *Where:* below, and not on deck as it was first written: the line it is shown over (`hurt.ts`, `below`) has her going round between decks with a boatswain's mate behind her, in his stockings, to carry the can. He is in the picture.
- *Camera:* on the planks before them, 0.8 m up, 38 degrees.
- *Light:* the lantern on a sea chest beyond them, on her face and round his edge; the steam.
- *Hands and eyes:* her arm behind his shoulders; she watches the cup. His hand has closed on her wrist.
- *Film figure:* the eldest sister, one. He is a plain figure from behind. *New pose. Hard?* Middling: four hands, two of them touching. Cheap once she is made, so it comes first below the line.

**`sister-asleep`.** *Story:* the night is over.
- *As it came out, and as it is told* (the user, 2027-01-01): she is not asleep. She is tired out, and winds clean cloth that the cook has boiled. The picture keeps its name; no words say that she sleeps.
- *Camera:* at her height, 0.8 m over the deck, 24 degrees.
- *Light:* the low sun of `deck-morning`, gold on one cheek.
- *Hands and eyes:* eyes shut; one hand on the roll of bandage, open.
- *Right for 1796:* a carronade on its slide, with its small wheels.
- *New:* her face, a sitting pose (`lap`, on the deck). *Hard?* Middling. The danger is that she is made pretty: chapped lips, a smear on the forehead, the mouth open.

### C. Jersey on the 29th

**`gorey-landing`.** *Story:* they are safe, and people have come down to help.
- *Camera:* from a boat off the jetty, 2 m up, 46 degrees, wide.
- *Light:* the sun just up over the sea behind us. The castle looks to the east, so that all of it is gold, and the shingle too. The quiet third is water and shadow on the right.
- *Hands and eyes:* small figures at their work: two at each hurdle, a woman putting a blanket over somebody, a fisherman holding a boat in.
- *Right for 1796:* the broken jetty; the garrison's red coats; the union flag of before 1801, small.
- *Made:* the castle, the ship, the boats. *New:* the jetty, the bearers. *Hard?* Middling, for the set.

**`gorey-weighing`.** *Story:* the captain is in a hurry, and the Bretons lend a hand.
- *Camera:* on the deck, 38 degrees, a man's height, looking past the capstan to the castle.
- *Light:* one lantern on the deck by the capstan; one window high in the castle.
- *Hands and eyes:* hands on the bars, heads down. The boy on top holds on.
- *Check first* whether the capstan is in the `pelican.obj` that is photographed. Where she has it is told by `capstanPlace` (`tools/deck/src/ship3d.ts`), and `fittings.ts` draws it.
- *Hard?* Middling: ten backs from one pose, leaning. *Cut to:* `council-sails`, which is waiting for judgement and shows her standing out of Gorey, though by first light.

**`gorey-captain`.** *Story:* he has come down himself, without his cloak.
- *Camera:* two metres behind him, a man's height, 28 degrees.
- *Light:* the same low sun, from the right behind him.
- *Hands and eyes:* one hand on the edge of the hurdle; his head is bent to the man. We see a cheek and no more.
- *Made:* his body and coat, standing. *New:* the pose. *Hard?* Easy as a plain figure. It says more of him than another face would.

**`gorey-shoes`.** *Story:* those who can still fight are sixty tired men trying on shoes.
- *Camera:* along the wall, 1.5 m up, 36 degrees.
- *Light:* the morning sun flat on the wall.
- *Hands and eyes:* everybody has bread or a shoe in his hand. M. de Kergoat's thumb is on the toe of a boy's shoe.
- *New:* a dozen sitting men near enough to be looked at. *Hard?* Hard by daylight, which hides nothing. Not to be done in haste.

### D. The end of the mission

**`fetched-four`.** *Story:* they were a week in those clothes.
- *Camera:* that of `gangway-lantern`, nearer, 27 degrees.
- *Light:* one lantern on the planks.
- *Hands and eyes:* the count asleep and smiling; Mademoiselle Corlay asleep on his shoulder; the abbé with empty hands; the Chevalier breaking a biscuit.
- *Made:* all four, for film, with their clothes, and `lap` and `breaking`. *New:* no face at all. *Hard?* Middling: four figures, about half an hour of Unreal. *Only* when all four are fetched; if the nephew was killed it is not shown.

**`castle-stair`.** *Story:* what he thinks of the men brought off, told where no sentry can hear.
- *Camera:* two steps below him, 24 degrees, looking up a little.
- *Light:* the narrow window, warm winter sun, on one side of him.
- *Hands and eyes:* one hand on the rope; he looks down at us.
- *Made:* he and his coat, standing. *New:* the stair, the pose, a kind look. *Hard?* Middling. *Cut to:* `dauvergne-pleased`, though the narrator says that he is on the stair. *Not* for a captain who brought off few.

**`sands-drill`.** *Story:* the last sight of them.
- *Camera:* from her rail, 30 degrees, a glass's elbow in the corner.
- *Light:* the first gold, low, from behind us.
- *Hard?* Easy: forty figures as small as grains, and the castle that is made. *Only* when some of them came home.

**Wanted no more:** Mademoiselle Corlay going down into the boat without waiting for a hand. It was thought of, and the page does without it.

## Cards that wait for the user's judgement, not planned again

Fifty-six names are still drawn as cards in the game. Fifty of them have a painting in `raw/jersey/painted` of the main checkout, and only the six of part A have none.

- **Jersey and the passengers, 17:** `castle-room`, `castle-window`, `dauvergne-plain`, `-weighing`, `-pleased`, `-cool`, `gangway-abbe`, `supper-abbe`, `-armand`, `-corlay`, `deck-armand`, `deck-count`, `deck-evening`, `ashby-evening`, `council-master`, `council-renouf`, `council-both`.
- **The council at the chart, 2:** `council-chart`, `council-sails`.
- **The breakfast, 12:** `breakfast-chart`, `-after`, the four of Mr Ashby, three of the master (`-dividers`, `-doubtful`, `-weather`), the three of Renouf.
- **The boats by night, 19:** the nine `cutting-` and the ten `battery-`.

**Where a picture is asked for and there is none:** Mr Sayle at the council, and a stranger in Mr Ashby's place at the supper. Each is shown by the whole table or by the count alone, which is no fault. The letters, the dockyard, the week's evenings and the end of the mission are words on paper and ask for no picture.

## What to look for before a picture is kept

- **Restraint.** What was seen, and no more: no open wound, no dead man, no face turned up to heaven, nobody posed as a saint or a soldier.
- **Warm light.** Of two tries, the warmer.
- **People at something.** If a man could be told to hold that pose for a painter, it is wrong.
- **Hands:** five fingers, the thumb on its own side, a grip that holds. Count the arms wherever men are carried.
- **Age.** The paint makes people ten years older in the dark. Say the age in the words, and look.
- **The place kept secret.** No picture of the beach shows the white rock, the mill, the spire, the lone tree or the shape of the sands.
- **Flags and coats:** the union flag of before 1801; no tricolour; no crowned button; no crown or anchor on an epaulette.
- **Each new person beside all who are made,** on one sheet, before any is built for film.

## Level 3's road home

Five, asked for on 1 January 2027, for the scenes of `level-3-the-news.md`, which were all words, and three of the French ships in the fight, painted from the game's own model. The user judged them the same day. Each page names its own (`shows`), and only where the painting agrees with what the words say happened. Mr Hext and Lord Spencer are new faces, and both portraits are good; Lord Spencer lived, and is made by his age and his dress alone, and is a copy of no portrait.

**Good, and in the game:**

1. `m3-hext-slate`, over Mr Hext's slate, between the fight and the chart. A captain who lies wounded below does not see it.
2. `m3-gorey`, over the page on which he comes to Captain d'Auvergne, by night alone (from ten to seven). By day there is no picture.
3. `m3-cutter-away`, over the page on which a letter goes, if it goes in a cutter (the packet or the *Brave*) between eight and four.
4. `m3-spencer`, over Lord Spencer's own letter. Where his secretary writes there is none.
5. `m3-signal`, over the day's paper at the end of the fight, where she has got by and he had seen her signal.
6. `m3-prize`, over the same paper, where she is ours, has water in her, and has all her masts. `m3-prize-mast` is the same painting with her fore topgallant mast gone, and is shown only where it is. With any other mast gone there is no picture.
7. `m3-dock`, over the page on which he gives the news in at Plymouth, if Sir Edmund has it from him first and so rings for his secretary, and if the sky is as it is painted: from half past four to six, or from seven to a quarter to eight in the morning.
8. `m3-frigate-far` and `m3-frigate`, the *Cocarde* through the glass: a dark notch on the horizon, and then a ship with three masts and her hull below it. They are not on paper. The round of the glass stands over the middle of the deck while the clock stands still, at the lookout's words when she is a sail that may be a three-master, and at the master's when she has risen (`tools/deck/src/glimpse.ts`). A click, Escape or the next order puts it away, and it is gone when the clock runs. Nobody sees it who is below, or after ten o'clock, or where she is nearer than she is painted (8 miles for the first, 4½ for the second). She is painted thirteen miles off and the level's air allows ten: the user leaves that as it is.

## A ship in the glass, at her true size

The user on the first painting of the frigate in the spyglass (`m3-frigate`, 1 January 2027): a ship hull down should be "more indistinct, hazy, and small relative to the glass"; that one was as large as a glass of nearly three hundred times would make her. So the size is worked out and not drawn by eye:

- **The glass** of the deck page magnifies eight times and shows seven and a half degrees from rim to rim. The circle in the picture is that field.
- **When she is first seen** she is ten miles off, for the air of that morning lets nobody see farther. The eye on the *Pelican*'s deck is 2.7 m above the water. The sea hides the lowest 10 m of her, which is her hull and the lower half of her courses; 33 m of her 43 stand above it. That is a seventy-fourth part of the field: 28 pixels of a circle of 2,040.
- **At 8.6 miles,** some ten to thirty minutes later, the sea hides 6 m and she is 36 pixels high. Her hull lifts at 8.3 miles.
- **No flag is painted.** With that glass a ship's flags are read within three miles and a third.
- **How it is made:** `shipshape.ts` writes the game's own frigate out, `blender/hulldown.py` photographs the sea and the ship through that glass with the sea bent as the game bends it, the sea alone is painted, and `hulldown-lay.py` sets the ship on its horizon. The paint is never asked for the ship, since it would choose her size itself. She is painted plainer than the air would leave her, or nobody would find her.
- **Farther off, and through a real glass** (the user, the same day, of the picture at ten miles: pushed "further", so that the lookout would say "I think she's a three master but I can't swear to it"; and "some of the failure/aberrations as with the night glass"). At thirteen miles the sea hides 21 m of her: the heads of the fore and main topsails stand 3 and 6 pixels above it, and the mizzen's 1 or 2. `hulldown-farther.py` works that out from the picture already taken. The level's air lets nobody see past ten miles, so thirteen is the picture's and not the level's. `day-glass.py` lays the faults of the glass on, the same on every picture by day. It has no scratch, which looked like something in the sky, and no dust on the horizon, where it looked like a sail.

## Questions for the user

1. **Mr Rennie's spectacles** (answered by what the user called good, 2026-12-31: he has none). What was asked: his card has steel ones pushed up on his forehead. Since then they were made Renouf's own mark, and taken from the abbé for that reason. Mr Rennie sits at the same table.
2. **M. de Kergoat** (answered, 2026-12-30: "sounds good. He should look tired and demoralized." So it is in his lids, his mouth and his shoulders, on the photograph and not only in the words; no lifted chin, no tears.) What was asked: 46, big-boned and gone thin, a wide face, a nose once broken, bearded on the landing night and shaved at the table, in a brown country coat with a white sash. The faces can be looked at before they are built.
3. **Is it right that the beach is told by the officer who had the cutter,** that same night? The captain himself never sees it. *Taken unless told otherwise:* yes.
4. **May one of them die in the night?** Answered, 2026-12-30: one of the hurt dies on the passage to Jersey. No picture shows it, and nothing in the morning's pictures is cheerful (`sister-asleep`, `gorey-landing`).
5. **Where the pictures are shown:** one page when M. de Kergoat comes aboard, and one short scene after the level. Is that enough, or already too much?
