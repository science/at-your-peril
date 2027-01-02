# The Naval View Remade (T183)

**Status:** on main since 2026-12-22 (T194), and what `/deck/` opens since T201 (the user, that day). The user judged it: "It all looks good and can go to main".
The older view is kept, at `/deck/?view=old`. Nothing of the game, or of the frame it sends the page, is changed. Since T195 gun smoke hides
what is behind it. It was built on the host in the night of 2026-12-21 to 22. How it came to main, and what is left to decide, is `the-naval-view-to-main.md`.

The plan was "one view, whole": the *Pelican*'s quarterdeck under way in force 5, an enemy at two cables, running live from a recorded game.
It works in the other levels and classes too.

## To see it

- `npm start`, any level, then the address it prints after "Play:", `http://localhost:5174/deck/`. Add `?quality=medium` or `?quality=low` for a slower card.
- **Which view opens** is decided by `chooseView` (`tools/deck/src/which-view.ts`), before anything is drawn. The older one opens by itself, with a line saying why, in three cases:
  - The card lacks something only this view needs (`EXT_color_buffer_float`, `OES_texture_float_linear`).
  - The browser names the processor as what draws (SwiftShader, llvmpipe). `?view=new` or a `quality` in the address overrules this one. A picture took up to 30 seconds so.
  - This view fails as it starts: an error, a shader the driver refuses, or the card's memory lost within half a minute. The page then loads again with `?view=old&because=...`.
- **Without WebGL 2 neither view can be drawn,** as three.js needs it for both, and the page says so.
- `npx tsx tools/deck/fine/serve.ts [day]` plays a recorded day to the built page: `forenoon` (the *Pelican* in force 5, an enemy at two cables), `dusk`, `night`,
  `moonless`, `fog` or `land`, kept in `tools/deck/fine/days/`. `fight` and `gale` are larger and are not kept: `record-fight.ts` and `record-gale.ts` beside it make them.
- `npx tsx tools/deck/fine/views.ts <folder> [new|now]` takes the fixed views; `--run <view>:<seconds>` films one at ten pictures a second;
  `--perf --free` times the card.
- `npx tsx tools/deck/fine/hear.ts <out.wav> [new|now]` keeps what the page sounds like, and measures it.

## What it is made of

All in `tools/deck/src/fine/`, in the browser, on the card, with three.js and WebGL 2. WebGPU was not needed.

- **Sky and light** (`sky.ts`, `light.ts`, `finish.ts`, `view.ts`). The sky is reckoned from the sun's height and the air (Hillaire's method); clouds
  are marched through as volumes into one wide picture that is renewed a strip at a time. Everything is lit by that sky and by the sun or moon.
  Brightness is kept as it is in nature and brought into range by an eye that gets used to the dark.
- **The sea** (`spectrum.ts`, `ocean.ts`). The sum of some thousands of waves in four sizes of patch, by the frame's height, period and
  direction. Foam is made where a crest folds, lingers, and is drawn out. Ships leave wakes, throw spray, and are mirrored and shadowed on it.
  What floats rides the same surface that is drawn.
- **The ship** (`hull.ts`, `ropes.ts`, `sails.ts`), built by script from `ShipShape`, so that a new class needs no artist.
- **The people** (`folk.ts`, `pose.ts`, `dress.ts`; made by `tools/deck/fine/people/`). Bodies from MakeHuman; clothes cut by script and hung by Blender's cloth
  simulation; posed on the page by bones. The same function moves them as moves today's figures (`stepMan`), so posts, stepping aside and
  crouching out of the captain's line of sight cannot differ.
- **Guns** (`fired.ts`, `smoke.ts`). The frame does not say which gun fired. Two sightings of a ball give its track, and the track the ship.
- **Sound** (`voices.ts`, `sound.ts`). See below.

## What it costs

On an RTX 3070 Ti at 2560 by 1440, against an allowance of 12 ms of the card's time for each picture: **4.3 to 5.6 ms**, of which the sky takes 1, the sea and
its foam 0.3, and the scene 3. The whole company at quarters is half a millisecond to one of that. In the fight's closest broadsides and in the gale it is 4.3 to 5.6 ms, at 60 pictures a second, no picture later than 17 ms in seven seconds at each of four moments. The deck's own bench holds 60 pictures a second in all
47 cases, in today's view and in this one; both are held at 60 by the screen, so the bench cannot say which has more in hand. There are two lesser settings
(`grade.ts`), which the view steps down to by itself, and which can be asked for: `&quality=medium` and `&quality=low`. Low draws at three fifths of the size each way, with smaller shadows and no
shading in corners. Timed flat out, so that the card's clock is the same for both, it costs 2.8 ms against 5.4 in the fight. **It has been timed on this one card only.**

**The processor's time** was missed until the last morning, for the card's clock does not show it: in the fight the page took 14.7 ms of the 16.7 there are for each picture, half of it to work the cloth of every
sail afresh. The cloth is now worked some ten times faster, in the same shape. Measured as the time not idle: 8.0 ms in the fight (today's view 3.8), 4.9 at the first command's opening with five vessels (3.2), 4.0 in the
gale (2.3). A slower processor than this one (an i7-12700K) has not been tried.

The page fetches 1.3 MB for the people and nothing else: no pictures, models or recordings.

## The sound

Nobody has heard it. It was made by an agent that cannot hear, and checked by its pitch, level and order. **A person must judge it.**

- Every voice is worked out from what makes the noise; none is a recording. Wind in the ropes sings at the pitch its speed and the rope's thickness give
  (Strouhal's rule), seven ropes each for itself; the sea along her sides swells with the wave's period; the bow's plunge follows her pitch,
  and her timbers her roll; crests break about her by the wind's force; blocks knock; slack canvas claps with no beat to it, as the
  user found the old one "chugged"; the bell.
- Each comes from its own place, and turns about the captain as he turns his head. Below, all of it is dulled.
- A gun is a crack and a thump close to and a roll far off, late by the time sound takes. A ball that passes within 25 m is heard to pass, before its gun.
- **Measured:** steady sailing in force 5 is at -29 LUFS (a measure of loudness; broadcast speech is about -23), a broadside at -20 with its peak at -2 dB, so nothing
  is clipped. With his head turned about, the louder ear changes over, by 2.5 dB each way.
- **Compared with one real gun,** the salute cannon at the head of the US Army's "Salute Cannon Reveille" (public domain, Wikimedia Commons): my gun at 60 m is within 4 dB of it
  in every octave from 63 Hz to 4 kHz, each taken as a share of the whole. How far off the real one stood is not known. The real one rolls on longer, off land. No free recording of the sea or the wind was found, so those are not compared.
- F9 silences it, as before.

## Choices made

- **Night** is tied to the game's own light: by a full moon he sees his deck, and with no moon hardly his own hands, but for the lamp in the
  binnacle. The enemy is as plain as the game's rule makes her, and no plainer.
- **Fairness.** Fog, night and distance follow the game. In clear weather a far ship is a grey shape against the sky, never fainter than a set floor (`clear.ts`), for pale sails before bright cloud were lost.
  A sail not made out is one soft patch, the same whatever she is and to either side (`far.ts`). Smoke and spray hide what is behind them (T195): they were at first
  thinned round a ship in sight, which the user found gave the captain an advantage he would not have. The game's rules are not changed: his officers and the enemy see through it.
- **In the glass,** things of our own within 14 m are out of focus or not drawn.
- **The capstan** is moved clear of the binnacle, with which it shares a place in a brig in today's view. Hands posted where the boat stands are put beside it.
- **Other ships' ports** are half closed about the gun, or the sky showed through her.
- **A strike is shown when the picture comes to its moment.** The page's picture may run behind the game after a hitch, and stays behind; today's
  view shows strikes early by as much. That is left as it is, and worth a look.
- Nobody is seen aloft or hauling: the frame does not say who is, and the view does not invent it.

## A whole fight, watched through

The first command's demo plan, seed 1, real damage: 53 minutes from the approach to the *Vigilante* until she has struck
(`record-fight.ts`; `serve.ts fight --at <seconds>`). Filmed at each broadside, at her fire, and at the striking.

**What broke, and is mended:**

- After two minutes under way the view had halved in speed, from the ribbon of our wake. The bench, which looks at moments, did not show it.
- A broadside at two thirds of a cable had no flash, smoke or sound: a ball had to be seen in two frames, and at that range it lands within one. Our own fire
  is now told by which guns go back to loading, and hers by what strikes us.
- Her balls were upon us before her smoke was seen, and hung in the air for half a second. A ball now leaves its gun with the flash (`flights.ts`).
- After a hitch the picture stayed behind the game for good. It now catches up (`feed.ts`, in the new view only).
- Our own mast, a posted lookout, or a gun's crew at work stood in the glass at the worst moments. With the glass up he now steps up to 1.2 m aside (`aside.ts`).
- Our hammocks, and the wheel, hid her hull for part of every roll within two cables. With the glass up he now gets up 0.4 m, as onto a carronade's slide.
- Her sail went from all set to none between two pictures as she struck. It now hangs in its gear and is furled sail by sail (`handing.ts`); a jib runs down its stay to the bowsprit.
- **The dusk** was only ever looked at with the sun still up. Filmed through an evening it had three faults: the land shone white, for it was hazed twice, once by three.js in the
  colour of day; the ship went green, for the light coming up out of the sea did not fail with the sky's; and with the sun seven degrees down the picture leapt from dusk to a dim
  noon. The night's sky now takes over at twelve degrees (nine and a half under a moon), and the old sky melts into it in about four seconds,
  with the eye held so that the picture neither dips nor leaps (`nightfall.ts`; `melt` in `sky.ts`). Under a moon it swells a little as her light comes in.
- No gaff sail had a gaff or a boom, in today's view or the new one, and no lug a yard. The new view draws them (`spars.ts`), from the corners of the sail as it
  swings. Our own are not drawn in the captain's glass, as our ensign is not: he would stoop under the boom.
- The dockyard hoy was today's rough model with a flat sheet for a sail. The game sends no shape for her, so the new view keeps one, to the game's own length,
  breadth and height (`hoy.ts`), and draws her as it does any vessel. How her sails are trimmed is reckoned from the wind, for the frame does not say.
- The heads are modelled with their shoulders, and skin showed in patches through shirts and jackets there. Under the cloth it now takes the cloth's colour.
- The boats had nobody in them and lay awash. They now have a crew, at the oars in time with the stroke, a midshipman and a coxswain (`boatmen.ts`), and float a little higher. The lugger, the chasse-marée and the hoy have a plain stem.
- In the glass, other ships' ropes showed through our own sail, drawn after it. They are now drawn before it, and a sail with a clear circle in it hides what is beyond it all round the circle.
- The plain grade draws its sky at half the size, so that the view can be used, and tested, without a graphics card.
- Stepping back from the glass, the captain went through a man of the after gun faster than the man could clear him, and the brim of his hat was drawn across the picture. Nobody is now drawn within 0.9 m of his eye
  (`roundAbout` in `folk.ts`). It was found by playing the first command for ten minutes, not by filming.
- The clothes of men hauling on the guns' tackles flew out after their arms by up to 0.6 m, for cloth at the hip had been bound to the hand that hung beside it. It is now bound to
  his trunk and legs (`binding.ts`), and the shirts are cut by what is truly a sleeve.

**What may still mislead, or hide what he must see:**

- A man walking out of the way can cross the glass, close to, for about a second.
- A splash or strike close by may be seen up to a tenth of a second before the flash that sent it.
- A ball whose ship cannot be told is not drawn; its splash is.
- Someone who opens the page in the middle of a fight sees no harm done before then: the frame tells of strikes only as they happen.

**In today's view,** filmed at the same moment (1,983 s): the smoke of our own close broadside stands at the enemy's side, and none at ours, for the page gives
a new ball's smoke to the ship nearest it (`muzzleOf`). It is not mended there: ticket T190 waited for the user's judgement of this view. So does T188, the picture staying behind after a hitch.

## Harm, smoke and weather

- **Harm** (`harm.ts`, `holes.ts`, `wreck.ts`), all from what the frame tells: shot holes no two alike, small where the ball went in and burst along the grain within; holes and rents in the sail that was struck, splinters about a shot hole, planks burst inboard with chips on the deck, wounds in a
  mast, parted ropes flying for ten minutes. A section of our own masts that is lost takes with it its rigging, its crosstrees and the lookout on them, and its wreck hangs
  to leeward for a quarter of an hour. **No mast was lost in this fight:** that was tried by marking the fore topmast lost in a copy of the recording. The frame says nothing of other ships' spars.
- **Smoke** has folds, is dirty beneath and white in the sun, is lit from within by the flash, and goes down the wind. It hides a ship behind it. In force 5, with the guns fired to
  leeward, our own broadside still hides an enemy's hull at two cables six seconds after it, veils her at ten, and is off her by fifteen.
- **A gale by day** (`record-gale.ts`): the foam is drawn into streaks from force 6, spindrift is blown off the crests, a sea bursts over the weather bow every few seconds and goes down the wind in streaks, and the deck forward is wet. The heavier sky is the view's own choice, by the wind's force.
- **Rain** is not drawn: the frame knows nothing of it.

## Could Unreal and MetaHuman make her people?

Asked by the user on 2026-12-23, and looked into that night. **Not directly:**

- **The licence.** Epic lets us publish pictures made with Unreal. The heads, skins and hair themselves are Epic's content, and this repository is public, so no such model, nor
  a skin painted off one, can go into the page.
- **The kind of view.** At the inn and in the admiral's cabin the captain sits still, so a man can be a set of finished pictures. On deck the captain walks, the sun moves and
  the men haul: a man there has to be a shape that is lit afresh sixty times a second.

What it did give was a man to measure ours against. Side by side with Mr Ashby, the faults in our own people were plain, and six were mended (`fine/folk.ts`, `fine/light.ts`,
`fine/pose.ts`, `fine/fall.ts`):

- Bare feet, and some fingers, had taken the colour of the man's shirt: checked, red or cream.
- Scraps of a jacket or shirt were lit as its lining, a pale diamond at the hip of every jacket.
- A bald wedge ran behind each ear.
- Hair shone like varnish.
- Faces had no age: they now have hollows about the eye, lines at the brow, eye and mouth, and a weathered red, more on some men than on others.
- The guns' crews hauled on nothing, with open hands. Each man now has the fall of his side tackle in both fists, from its block on the gun's carriage, and its end on the
  deck behind him.

It costs nothing that could be measured: 4.1 ms of the card for a whole picture before and after, on the RTX 3070 Ti at 1920 by 1080. **What would help most next** is work at
the gun that follows what the frame says is being done to it (sponging, loading, running out), and a mouth and eyes that move when a man speaks.

## What does not work, or not yet

- Elbows and shoulders flatten when folded. The gunners' work is one motion, hauling, whatever the frame says is being done to the gun.
- Clouds are still a little soft in the glass.
- The land is the game's blocks of 200 m, with cliffs and gullies of the view's own between them.
- Nobody is seen to fall, or to be carried below. The frame's count of the killed and wounded has not been drawn.
- One fight has been watched, in one ship, against one enemy at a time.

## Asked of the frame

None of these is needed for what is built.

- Which gun fired, and when: its ship, its port and the moment. Today it is guessed, and a ball that no two frames show is missed.
- Who is aloft or hauling, and where: the mast, the yard or rope, how many men, and how far the work has gone.
- Finer ground close to the shore, or its slope.
- The whole state of each ship's harm that can be seen, and not only each strike as it lands; other ships' lost spars; and when a wreck has been cleared away.
- The hoy's shape, and how her sails are trimmed.
- How far another ship's sail has come in or gone up, not only whether it is set.
- Rain.
- What a ship's colours are, and separately whether they can be made out.

## Sources and licences

- **MakeHuman's** base body and its targets: released CC0 in September 2020 by Data Collection AB, Joel Palmius and Jonas Hauquier
  (github.com/makehumancommunity/makehuman, `LICENSE.ASSETS.md`). `tools/deck/public/people/people.bin` (1.3 MB: bodies and clothes
  as triangles and bone weights) is made from them by our own Blender scripts, `tools/deck/fine/people/run.sh`. The sources are kept out of git: the scripts look for them in `tools/deck/fine/raw/mh/`.
- **The recorded days** (`tools/deck/fine/days/`, 0.6 MB) are frames of our own game, made by `record.ts` and `record-land.ts` beside them at 194e9fb0. Made again they
  differ in small figures, as the game's engine has changed since.
- **The noise functions** `h11`, `h21`, `h22` and `h33` (`glsl.ts`) are David Hoskins's "Hash without Sine", MIT licence, copyright 2014; his notice is in `NOTICES.txt`.
- **The notices themselves** are in `tools/deck/public/NOTICES.txt`, in full: three.js, Hillaire's sample code and Hoskins's hashes, all MIT. The build strips comments, so the file goes out beside
  the built page. A new borrowed piece has its notice put there.
- **This list may not be whole.** The shaders were written from knowledge of published work, with no text pasted from a page or a file. Some pieces came out nearly as published. Those that were
  recognised, in two readings, are named here.
- **Close to somebody's code, both under the MIT licence:**
  - `roughened` (`light.ts`), which makes a surface uneven: Mikkelsen, "Bump Mapping Unparametrized Surfaces on the GPU" (2010). It is in substance three.js's `perturbNormalArb`, shortened
    (copyright three.js authors).
  - The air (`glsl.ts`, `sky.ts`): Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique" (2020). The figures for the air, haze and ozone are his, and so is the step
    that adds up each slice of air. His sample code is github.com/sebh/UnrealEngineSkyAtmosphere (copyright 2020 Epic Games, Inc.).
- **Methods, from papers and talks:**
  - The sea: Tessendorf's ocean notes (2004); Cox and Munk on its slopes (1954); Monahan on whitecaps; Bruneton and others on the far sea (2010); the usual Stockham transform by fours, which adds up the waves.
  - The inverse of the normal curve (`ocean.ts`): Abramowitz and Stegun, formula 26.2.23, after Hastings.
  - The clouds: Schneider (2015), his mixture of noises and his weights; Wrenninge on light in clouds.
  - The shine of a rough surface (`ggx` and `vis`, `light.ts`): Walter and others (2007), and Schlick's form of Smith's shadowing as Karis gave it (2013).
  - The glare (`DOWN` and `UP`, `finish.ts`): Jimenez (2014), his thirteen looks and their weights. His interleaved gradient noise is there too, one line with its three constants.
  - The cubic smoothing of a picture by four looks: GPU Gems 2, chapter 20.
- **Small formulas in common use, taken with their constants.** Each is a few lines at most:
  - The seeded generator known as mulberry32, which today's page also uses.
  - `n2` and `f2` (`glsl.ts`), value noise and its turned layers, best known from Inigo Quilez's articles.
- **Our own, in place of two with no licence stated** (2027-01-01, when the repository came under the GPL):
  - Chance by place, `chance` and `chance_` (`tools/deck/src/chance.ts`): whole numbers of 32 bits stirred by shifts and two multiplications. It took the place of the sine hash, whose author is not
    known, in the deck, the cutter and the scenes' harbour. `tools/scene/night-glass/glass.frag` has the same steps written out. A test keeps the sine hash from coming back (`test/deck/chance.test.ts`).
    The one still to be found in a built page is three.js's own, and comes with three.js under MIT.
  - The filter for pink noise, `pinkened` (`voices.ts`): six filters two octaves apart, each with twice the gain of the one before. It took the place of Paul Kellet's. How it follows from the
    definition is written beside it, and its slope is tested.
- **Called from three.js and not copied:** `interleavedGradientNoise` and `vogelDiskSample`, for the shadows (`light.ts`).
- **AgX,** the curve that brings brightness into range, is three.js's own code (`tonemapping_pars_fragment`, MIT licence, copyright three.js authors), used from the installed
  package and not copied. The small change of depth and colour after it is this view's.
- The salute cannon above was used to compare with, and is not in the repository.

## Questions for the user

1. Should gun smoke hide ships from both sides, in the game's own rules?
2. How real should it look: like a photograph, or like the period's marine paintings brought to life? This is the first, with the second's light.
3. Answered by the view's going to main (2026-12-22): what our own scripts make, 1.3 MB, is kept in the repository.
4. Which browser and screen should be the target? Chromium and Firefox have both been tried.
