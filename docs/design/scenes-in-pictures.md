# Scenes in pictures (T182, T207, T208): the evening after the first command, and the talk at the inn

Two interactive scenes in rooms rendered by code. Blender makes the pictures; the browser brings them to life; the game's own record of the day decides
what is in the cabin, and the letter he wrote decides how the talk at the inn begins. The hand-over the first was built from is
`scenes-in-pictures-handoff.md`; what the user decided about both is `in-your-own-words.md`.

    npm run scene -- --offline       builds the page, serves both scenes, and prints an address for each day and each talk
    npm run scene -- --text          the evening in the terminal, in words (add `clean` for the other day)

`http://localhost:5180/scenes.html` lists them all. **With a key and without `--offline`, what he writes himself is sent to Jev, which is paid;** `--asks 200` sets
a ceiling on it. `tools/scene/keep.sh` keeps a built copy that does not depend on the branch checked out, opened by `evening/open.sh`; that one asks nobody unless it is
given `--jev`.

## The scene

The captain goes below on the evening of the first command. He looks about his cabin, which shows what the day cost and what it won. He writes his letter to the admiral
with Mr Kitto, his clerk, a matter at a time, on the paper before him ("Writing on the sheet"). He folds it, seals it and directs it. Three weeks later, by daylight,
at Plymouth, the answer lies on his table with its seal unbroken, and he breaks it. It turns on the day and on the letter, both. The admiral writes smaller when he has more to say;
one still too long for the paper is turned over.

### The hole

She has no stern windows. The cabin is a closed box, lit by a candle and a lantern. If a ball came in at her stern and
crossed the cabin, its hole is there in the after bulkhead, and it is the only window he has. From his chair he sees only
fog-light on the planking of the bread-room behind. If he gets up and puts his eye to it he sees through the second hole,
in the stern itself, to the sea.

## What the room shows, and from what fact

`dayOf` (`src/exercise/evening.ts`) reads the finished world. Everything shown is something he could see for himself.

- **The hole:** a recorded ball that came in from astern, and whose line crossed the after bulkhead. The game keeps where a
  ball went along her and across her, and does not keep how high; the height is ours. The ball on his table is the weight
  of that ship's long gun.
- **The ensign on the locker, the sword on the table:** only if a boat took possession of an escort. One that struck and
  was never boarded gave him nothing to lay there.
- **The surgeon's list:** the game's own killed and wounded.
- **The stove:** put out when she cleared for action. On a light day it has been lit again; after a heavy loss nobody has
  thought of it.
- **The pumps:** heard, and not seen, if she has shot holes at the waterline.
- **By day:** new unpainted deal nailed over the hole, and the ball kept.

### The days between (T207, 2026-12-22)

`pictureOf` (`tools/scene/src/view.ts`) chooses the pictures from what is in the room. Two things change them: whether there is a hole, and whether an
escort was boarded. The near pictures and the morning's show no ensign and no sword, so only the wide evening view is made for nobody boarded. The stove
is a light of its own, and the page puts it out.

Told in words and not pictured:

- **Both escorts boarded:** one sword and one ensign are seen, and the words tell of the other captain's.
- **Made for port:** the scene is headed "standing in for Plymouth", and the letter "at sea".

**A known fault: a hole to larboard is shown to starboard.** The scene's words never name a side, and a test holds them to it. A player who remembers where the
ball came in may notice.

Four real days are kept beside the scene (`tools/scene/days/`), played by the game's own code in real damage. The other two are **unboarded** (both
escorts struck and no boat was sent, 8 killed and 21 wounded, no hole) and **unboarded-hole** (the same, 16 killed and 49 wounded, and a hole). The first two:

- **costly:** the *Vigilante* struck and boarded, the *Furet* got away in the fog, 15 killed and 38 wounded, and the ball
  that made the hole, the *Vigilante*'s, 0.63 m to starboard of the middle line.
- **clean:** both escorts struck and a merchantman was taken, 7 killed and 10 wounded, nothing in the cabin touched.

## How it is made

1. **The room** is written as Python for Blender 4.5 (`tools/scene/blender/`): `kit.py` the materials, `props.py` the things,
   `room.py` the cabin, `shots/cabin.py` the views and the states. No model or texture is taken from anywhere.
2. **Each light is rendered by itself, in white**: the candle, the lantern at three places of its swing, the stove, the
   sky, the hole. The page tints them and adds them, so the candle can flicker, the lantern can swing with its shadows, and the
   daylight can go while he writes, all from still pictures.
3. **Each picture carries its depth.** The page stands it up as a solid by that depth, so that when the head moves, near
   things move across far ones, and so that going from the chair to the paper is a real movement and not only a dissolve.
4. **The wide view is a band of a sphere** taken from his eye, 156 degrees across, in which the page turns his head.
5. **The page draws what lives:** the flames, the lantern on its ring, the sea outside, and the ink. The writing is not a
   font: `pen.ts` moves a pen along single-stroke letters, heavier on the way down, paler until it is dipped again.
6. **A small server holds the evening** (`src/cli/evening.ts`). The page is sent what can be seen, and sends back only lines
   a player could type.

## Decided here, and why

1. **No stern windows.** The Navy Board's own draughts for the class, which name the *Pelican*, show the commander's cabin
   on the lower deck, abaft it a bread-room, and no lights in the stern. (Sources below.)
2. **A skylight over the table.** The draughts show a companion or skylight over the forward half of the cabin. That it was glazed is
   inferred from the four panes in the *Diligence*'s profile. It is the least certain thing in the room. On the morning of the
   answer the sun comes over its forward panes and falls on the after bulkhead, on the new deal if there is any.
3. **Pictures that can be moved in a little, rather than a room drawn live or short films.** See the next section.
4. **The lantern swings; the room does not.** The eye is in the ship and rolls with her. A tilting picture would be wrong,
   and unpleasant.
5. **The letter folds between pictures, through a short dark, at the player's own press.** A film of paper folding itself, with nobody
   there, would look haunted. The captain is never shown.
6. **The brig-sloop's hole is always to starboard,** the side of the recess where there is bare panelling to break (see "The days between").
7. **The fault left out is remembered.** If he leaves it out of the letter, the admiral has heard of it from somebody else, and the
   ledger notes that the first lieutenant, who keeps the log, knows. The page is told none of this.
8. **Effects are small:** an officer named, one step of regard; the first lieutenant recommended, one more; asking for nothing, one
   with the admiral. They are written to a career that the prototype then throws away.
9. **The text is the scene.** The Words button, and the terminal, give all of it with no picture.

## The other ways it could be made

Three ways were weighed. The first was built. **The other two were reasoned out and not tried.**

1. **Pictures with depth, each light apart** (built). A wide view is 5616 by 3456 points, takes about four and a half
   minutes to render, and is about 1.5 MB for the page. The head can turn through 156 degrees and lean a few
   centimetres. It cannot get up and walk, and a thing in the picture cannot be moved without another picture.
2. **The room drawn live, its light baked into its surfaces** (counted, not tried). The room is 1.0 million triangles in 265 things
   with 84 materials, which is no trouble to a graphics card. The trouble is the light. It has 465 square metres of
   surface, counting every side of everything. To look as sharp as the picture does from 1.2 m, that is about 1,370 million texture points for
   each lamp, against 19 million in the picture. Most of the surface is never looked at closely, so a careful bake would come down
   a long way from that; but it would still be coarser than the picture, and glass, wax, brass and polished wood would have to be
   made again by other means. What it buys is walking about, and he is sitting at a table. For a room the player walks through, it is the right way.
3. **Short films** (not tried). A film cannot wait on the player, shows the one day it was made for, and cannot have the
   player's own words written in it.

## Writing on the sheet (T207)

The clerk asks for one matter after another: how it is told, to whom it is owing, what went wrong, the dead, what is asked for. For each the captain takes one of three
wordings as it stands, or changes it on the paper by keyboard and mouse, or writes his own. When the letter is whole he reads it over, and may mend any matter of it.
To mend one he may press the paragraph itself. Then the clerk brings his fair copy, in a hand of his own (DecorousScript), and the captain puts his name to it when he chooses to.

- **If the clerk will not write it,** the words stay on the sheet to be mended. The same words given again are insisted on, and are written.
- **With nobody to read his words** he may only take the wordings, and the page says why.
- **Nothing he wrote is lost.** Looking at the clerk's wordings again leaves his words on the sheet, and one of theirs put over his can be undone. Undoing goes back a word at a time (`src/undo.ts`).
- **A letter is read from its head** when it is read over, brought back fair, or comes from the admiral; the wheel or the arrows bring up the rest.
- **A text field nobody sees holds the words,** so typing, selecting, copying, pasting and accents are the browser's own (`src/edit.ts`). The page draws
  the ink, the caret and the selection on the paper, and takes the arrows up and down by the lines on the sheet.
- **A word keeps the shape it was written in** (`src/draft.ts`). The pen used to take all its small chances from one run of them, so a letter changed would
  have written every later word anew. Each word now has its own.
- **What is taken out is gone, not struck through,** and the lines close up. The paragraphs below move to make room.
- **The sheet has an end.** With the rest of the letter as it stands there, one matter has room for some 1,400 to 1,700 letters at the start, and less as the letter fills; room is kept for the close and his name. He is told when there is little left. Past the end the pen writes no more, and says so.
- **Enter lets it stand.** One matter is one paragraph.

`npx tsx tools/scene/tryletter.ts <folder>` writes on it with real keys and a real mouse, checks what comes of it, and keeps the pictures (it uses the stand-in words of `?trial=letter`).
`npx tsx tools/scene/shoot.ts <folder> costly --own` plays the true letter, with a made-up reader: his own words, stopped by the clerk, and mended.

## The inn (T208)

The talk with Mr Ashby the winter after (`in-your-own-words.md`), in the upper back room of the Fountain at Plymouth Dock. `?talk=named`, or
`praised`, `leftout`, `blamed`, `unprinted`, for what the letter had said of him.

- **Nobody is drawn.** His best hat, his gloves, his glass and his chair, side-on to the window at the end of the table, stand for him. How they
  stand as he goes tells how it went, and each of the four ends has its own table: his hat and gloves gone or left, his glass empty or full to the brim, the letter in the
  candlestick.
- **The harbour in the window is alive** (`tools/scene/src/harbour/`): the Hamoaze drawn as the page is looked at, by the sky, sea and ships of the new
  naval view. The *Ramillies* lies at her moorings with boats going to and fro; if he goes to her she casts off, falls off on the ebb and runs down the harbour while the last
  lines are read. `timetable.ts` says where every vessel is at every second, and is tested without a picture.
- **One render serves every hour.** The room has four lights apart, the sky, the low sun, the fire and the candle, and the harbour says how
  strong the first two are. The talk begins at half past three and ends at dusk, and night comes on behind the last words, which tell of the days after. The sun goes down a little with each thing said, so that he who is quick sees it too; the candle
  is lit from the third.
- **The glass is old:** the page bends what is seen through each pane by that pane's own waves, lays dust on it, and gives the candle back in it after dark.
- **"Stand at the window"** takes him there and back at any time. What was said can be read again.
- **His own words** are sent as he wrote them, and read by the letter's reader. With nobody to read them there is no field to write in.

`npx tsx tools/scene/shootinn.ts <folder> --play named:1213 --thorough` plays it with real keys and keeps a picture of each step.

## Finished pictures over the rendered room

**This is the game's look** (the user, 2026-12-23, having seen both side by side: "Right hand side looks good. I think it's fine to put AI images into the public GH repo - this is the right direction for the game"). It is what the
page shows; `?look=plain` shows the rooms as rendered (`src/look.ts`). A new scene is rendered first and finished after. An oil-paint filter was tried on the plain cabin in its place: it gave grain, and
the walls still looked new.

An image model was given clean renders of these rooms, and asked for the same view as a photograph. Its pictures are better to look at than the renders. By
themselves they are stills: one hour, one candle, nothing moving. The page puts the two together:

1. **The finished picture is shown from just where the render was taken,** as if thrown on the room by a projector.
2. **It is lit by the render's lights.** For each point the page works out how bright the rendered room is there now, against how bright it was when the picture was
   made, and multiplies the picture by that. The candle's flicker, the swinging lantern's shadows and the going of the daylight are the render's; the surfaces are the picture's. Both
   are taken from small, soft copies, so the two need not agree at their edges. They do not: they differ by 5 to 30 points in 1600.
3. **What lives is drawn over or behind it:** the flames, the lantern, the ink, the sea and the harbour. For the inn the model was asked to keep the panes flat green, and
   `tools/scene/blender/key.py` cuts them out. The same script cuts the sea out of the shot-hole.
4. **A place many times brighter than it was in the picture** (a bar in the sun, made at dusk) takes the colour of the light on it, for the picture had hardly any to give.
5. **Where the picture ends the render goes on,** its colours brought to the picture's, so he turns his head less far in this look.

Tried and dropped: dividing the picture by the render's own surfaces to get at the bare paint, and bending the picture to fit the render by 58 matched points. Both need the
edges to agree.

**The pictures are in the repository** (`tools/scene/public/mix/`), with the plates they are laid on (`tools/scene/public/plates/`), since the user's yes. Without them the page shows the rendered rooms, which are whole
by themselves.

**A small change to a finished plate** need not be a whole render. `render.py --crop` renders a part of it and `tools/scene/blender/patch.py` lays that part into the plate. The admiral's letter, shut, was put
on the morning table so: 4 minutes on the processor alone, for each day.

## The sound

Made in the browser, and **never heard by whoever made it, who has no means of hearing.** `npx tsx tools/scene/listen.ts <folder>` records it and measures
it: nothing clips, and the mute is silent. Measuring did find one fault, a click at the head of every knock,
which was mended. Measured by pitch against the room's own murmur, the hail, the capstan and the canvas of the flagship getting under way could not have been heard at all; they were raised until each just stands clear
(2026-12-23). The user has since heard it: the hail, a shout across the water with no words in it, sounded like a horn, and was taken out. Whether the rest sounds like a cabin is for a person to say.

## Sources

For the cabin, all public domain, looked at and not copied into the repository:

- The *Albatross* class draughts of 1795, National Maritime Museum J4530, J4531 and J4534, on Wikimedia Commons as
  "Albatross (1795)" files, https://commons.wikimedia.org/. J4531 is the deck plan the cabin's measurements were taken off.
- The *Diligence* (1795), J4420, and the *Cruizer* class, J4564, for the skylight and for comparison, from the same place.

For the things in it:

- French shot: the *Encyclopédie*, BOULET, https://fr.wikisource.org/wiki/L%E2%80%99Encyclop%C3%A9die/1re_%C3%A9dition/BOULET.
- The French ensign of 1794: https://www.crwflags.com/fotw/flags/fr~ens.html and .../fr_revol.html. Equal upright thirds, blue at the staff.
- The form of a letter and of a return of killed and wounded: the *London Gazette*, issues 13788 (p. 627), 13912 (pp. 681-2), 15040
  (p. 651) and 16184 (p. 1285), https://www.thegazette.co.uk/. The letters here are written for the game in that manner and copy none of them.
- Hats, coats and swords: Royal Museums Greenwich, https://www.rmg.co.uk/collections/objects/rmgc-object-36097, 64836 and 84366, and its
  research guide U1.

Guesses, marked as such: that a surrendered sword was kept and not handed back; that he sealed with his own seal and
not the ship's; that the skylight was glazed; what stood on the shelves.

## What was downloaded, and its licence

- **Blender 4.5.9**, GNU GPL. A tool, not in the repository.
- **IM Fell English**, roman and italic, by Igino Marini, from https://github.com/google/fonts/tree/main/ofl/imfellenglish. SIL Open Font
  License 1.1 (`tools/scene/public/fonts/OFL.txt`).
- **The single-stroke fonts the pen writes with:** `tools/scene/fonts/LICENCES.txt`. The captain's hand is Hershey Script, the
  admiral's is EMS Society, the surgeon's is EMS Invite.
- The sounds are made in the browser from noise and tones. Nothing is recorded.

- **Code:** the hash in `film.ts` and `living.ts` is David Hoskins's (MIT); the film curve is Krzysztof Narkowicz's (CC0 or MIT); the pen's generator is Tommy
  Ettinger's mulberry32 (CC0). The noise in the sea was first a hash believed to come from a tutorial, its licence not known, and was replaced.
- **The notices themselves** are in `tools/scene/public/NOTICES.txt`, which goes into every build.

## Mended in the last look

Found by playing it through with the finished pictures, and mended the same night:

- **The hole was remade.** The torn wood had looked like cut paper, with its grain running the wrong way. It is now made of some hundreds of
  splinters through the board's thickness, with a margin of raw deal where the paint came away. The eye stands where it sees water and not only
  sky, and the last light lies low under the cloud.
- **The coals** were dark on the clean day: they are hundreds of times brighter than the light they throw, and one picture could not hold both.
  They have a picture of their own.
- **The letter's direction** was missing some of its letters; the folded letter showed writing on its folded edge; the admiral's hand was too pale.

## The near roofs at the inn's window

Every player named the nearest roofs as the one thing at the window that looked drawn. A finished picture stands there instead (`tools/scene/src/harbour/near.ts`): a card at the front ridges, projected from the eye it was drawn from.

1. `npx tsx tools/scene/harbour/shoot.mts <folder> near-roofs=near:62:0.854:0.155 --size 2560x1440` draws my own roofs within 62 m, evenly lit, on green. That is what was painted over.
2. `tools/scene/blender/card.py` takes out the green, and has the lamplight of six windows (`card-lamps.json`) from the painted picture itself: bars dark, curtains warm.
3. The page lights it by the harbour's own hour, puts the smoke behind the ridges, and lights the windows one after another as it darkens. Through the telescope my own roofs stand, the picture being too coarse for it.

It costs the graphics card nothing that could be measured. Without the picture, and in the plain look, my own roofs are drawn as before.

## Mended after three test players

Agents who had not seen the code played both scenes as strangers would, the first two one by the written answers and one in their own words. They marked the pictures 5 and 7 out of ten, the words 8 and 8, and the ease of
reading and doing 5 and 4. What they found, and was mended:

- **Words lost.** "Write it yourself" wiped what was on the sheet; undoing went back one letter; a full sheet swallowed letters without a word.
- **Things covered or out of sight.** Pale words lay over paper and window. Letters opened with their heads off the screen. The clerk's hairlines were too fine to read.
- **Things out of step.** The captain's name was on the fair copy before he put it there, the admiral's letter lay open before the boat had brought it, and Mr Ashby's was on the table before he had brought it out.
- **Torn edges** where near things stood before far ones and the head moved. The view now follows the mouse less, and an edge is carried out a little way instead of being cut.
- **Colours, hat and glasses that answered nothing** when pressed. They have words now. His watch hangs where he cannot see it.

The third was impatient, used the keys, and changed the size of the window. They marked the pictures 7 and the ease of reading and doing 5, and found:

- **Keys that did what was not meant.** A figure pressed while he stood at the window answered Mr Ashby unseen. Enter struck twice passed by words not yet shown, and signed the letter. Now a thing must have been before him for a
  moment before Enter does it, and Escape goes one step back from anywhere, losing nothing.
- **Nothing in the room could be looked at by the keys.** The arrows go round the things in it now, and down the choices.
- **At 3440 by 1440** the admiral's letter lay below the window's edge; **at 1280 by 720** the talk's heading ran under the buttons.
- **The letter "put away" still lay on the table.** `tools/scene/blender/bare.py` makes that table bare out of the picture itself, sliding its own boards along it. It makes the finished look of the evenings with nobody boarded in the same way.

`npx tsx tools/scene/trykeys.ts <folder> [--look mix]` plays all of these again with real keys.

Every step of both days is shown in [scenes-in-pictures/](scenes-in-pictures/README.md).

## The last of the night (2026-12-23): the ships, the glass, the list, and a man in the chair

- **The ships answer.** The *Ramillies*, the *Pelican* and the sheer hulk are pointed at from the window, and the first two from the table (`harbour/ships.ts` says where each
  lies from the eye; the hulk is behind the words there). "Take up the glass" (G), at the window only, is a round field about six times nearer, that goes where he points, or from
  ship to ship by the arrows. The panes answer as "the window".
- **The green sky at sunset** was the white balance: it took the last red of the sun for white and turned all else green. It is faded out as the sun goes down.
- **The surgeon's list can be taken up and read,** in the surgeon's own hand, and put back. It lies where the captain's own paper will.
- **A figure, on trial** (`?ashby=1`, off unless asked for; `src/sitter.ts`). Mr Ashby from behind, sideways in his chair and turned to the glass. A jointed figure
  rendered here (`blender/sitter.py`) gave the outline and the green ground; the finished picture was made from that by an image generator, cut out (`key.py`), and his wine glass
  opened before his coat (`hold.py`, drawn by hand over that one picture). He is one flat card at 1.45 m, lit by the page from the hour: the window at his edge, the fire at his back, the
  candle on his near arm. Three things found: he explains the words, which the empty chair did not (all four test players had named it); his head hides the *Ramillies* until he goes, and
  then she stands over the empty chair; and he never moves, though the words say he drinks and turns his glass. What he says at the last is told with him there; then it is dark for a moment, and his going is told beside the empty chair
  (`src/going.ts` finds the paragraph it begins with, and a test holds it for every path through the talk). What he hides cannot be pointed at. The
  picture is in the repository with the rest; whether he is to be seen by default is still the user's to say.
- **The rooms or the slideshow.** Four agent players, two for each order, each preferred the one played second, so nothing is settled by it. What they said of each leans to the slideshow for
  the letter and to the rooms for the talk.
- **The two joined.** The slideshow's letter leads on to the talk in the room. With `&from=letter` in the address the title says only "The winter after", "At the Fountain" and "Go up", and not the
  notice of what he has read once; the press is still needed, for the sound.

## What works, what does not, and what another would cost

Works, tried in Chromium and in the Firefox on the user's desktop (60 pictures a second at 1600 by 900 while another job had the card):

- the evening from the ladder to the answer, on all four days, by mouse or by keys; looking about; the eye at the hole; the letter, by the clerk's wordings and in his own words;
  the mute; the whole thing in words;
- the talk at the inn from its beginning to each of its four ends, at the table and at the window. The harbour is about two thirds of its cost: with the finished pictures it
  holds 60 pictures a second at 2560 by 1440 on an RTX 3070 Ti. A machine that cannot keep up draws the harbour smaller first, and then the whole. With no graphics
  card at all it draws one or two a second, and still keeps true time.

Does not, or is weak:

- **The room follows any day the game can play, but for the side the hole is on** ("The days between").
- **The hole's height is ours,** as the game keeps none, and so is the hole in her stern being the larger.
- **The lantern's glass is drawn as lit and not as clear:** the hat behind it does not show through.
- **He cannot get up and walk about,** or pick a thing up and turn it over, but for the surgeon's list, and the landlord's glass at the inn.
- **The sound has been measured and not heard.**
- **The admiral's hand takes some reading,** though less since his small b, which read as a t, was redrawn (2026-12-22), and his lines set a little
  further apart. The Words button gives it in print.
- **On a telephone, or any screen held upright,** it is not tried.

Later, from the coordinator's reading of the album:

- the costly day should open a little to starboard, on the hole and the ball, and not on the stove;
- the torn panel, from close to, still looks modelled in steps;
- "Mr Ashby said nothing, and has had the gig painted" needs a second line for the day he gets his step.

- **His greatcoat is gone when he goes** (mended 2026-12-23): the finished pictures for his going hurt, to the flagship, and a step up showed it still on its peg. One picture of the bare corner was made and laid into
  all three; the renders have the bare rail of pegs too.

Another scene, by what this one took:

- **In this same cabin** (another evening, another letter): the words and the choices, and perhaps half an hour of the card for new pictures.
  Little new work: most of it is writing.
- **In a new room:** the room and its things are the work. This cabin and what is in it are about 1,600 lines of Python (the materials another 800), and some forty kept tries of
  drawing, looking and mending. The materials, the lights, the page, the pen and the sound are made and serve again.
- **With people seen in it:** one man, from behind and still, was an outline rendered here and one generated picture. A man who moves, or whose face is seen, has not been tried.

The inn's plates, on the RTX 3070 Ti: 2 to 3 minutes for a wide one, half a minute for the window. On the processor alone a wide one is some forty times slower.

On the disk: about 750 KB for each near picture and 1.9 MB for each wide one, so 15 to 20 MB for both days.
