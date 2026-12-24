# The Deck Drawn: the Sea, the Ship and Her People in the Captain's View

Status: **go-ahead from the user, 2026-12-10** ("move the captain's view as far forward as
possible ... visual acuity and fidelity ... overnight"), to be built in the `captains-view`
worktree while the user is away. Questions are kept in `docs/review/captains-view-questions.md`,
"Overnight, 2026-12-10".

## Why

The captain's view (`the-captains-view.md`, CV0 to CV12) is built and judged for what it shows:
what is in sight, by the rule of sight, and nothing more. How it looks was left plain on purpose.
The sea is a smooth dark plate, the deck a tan floor, the ship has masts, yards and sails and no
rigging, guns, wheel or people. The user asked for the look next: a sea worth looking at, wakes,
the deck's fittings, the rigging, people on deck who step out of the captain's way, and the
other ships and marks drawn as well as our own.

## What the user asked for (2026-12-10)

1. A fine sea: "a nice 'green screen' type ocean". Read as a convincing, cinematic sea of the
   kind film puts behind actors: waves that move, the sky in them, the sun's glitter, white water
   on the crests, and the grey-green of the Channel and the Atlantic rather than a blue plate.
   (Asked back in the questions, in case a period or retro look was meant.)
2. Wakes from the ship.
3. A better "set": the deck, rails, guns, sails, rigging and wheel.
4. People on the deck. Bonus: when the captain looks one way and pauses, they move out of his
   line of sight to the sea.
5. The other ships, the cutter and the buoys drawn as finely as can be done.

## Positions the build rests on

- **Presentation only.** Nothing here changes the simulation, the frames' contents that the game
  depends on, or what is in sight. Every motion (waves, wake, people) is a pure function of the
  frame and the wall clock and never draws from the world's random-number generator. The golden
  hashes do not move.
- **No hand-made art.** As `first-person-view.md` says: every mesh and texture is made by code
  from the class data (the ship's shape, `src/ship/shape.ts`) and drawn with canvas textures and
  shaders. Nothing is downloaded or bundled as an image or a model.
- **The shape carries what the picture needs.** A ship's guns (from `armament`), her boats and
  her fittings are added to `ShipShape`, worked out from the class. The physics reads none of it.
- **The sea's height has one formula,** written once in TypeScript (`tools/deck/src/waves.ts`)
  and once in the water's shader, and a test holds the two to the same constants: things that
  float (buoys, boats, the wake) ride on the same waves the eye sees.
- **The sea, the wake and the people stay fair to the rule of sight.** The fog in the shader is
  the scene's fog; nothing drawn hides a thing the frame says is in sight, except our own ship's
  masts, sails and people, which the captain can move to see past (stations, and the people stepping
  aside).
- **It must run on an ordinary laptop at 60 frames a second.** Each ship is a handful of draw
  calls: her fixed parts merged by material, guns and people instanced, the rigging one set of
  lines. Far ships drop their rigging lines and people.

## The models

### 1. The sea

- **Waves:** a sum of Gerstner waves (the crests sharpened, the troughs flattened, as real waves
  are), their lengths and speeds from the frame's period by the deep-water relation, their height
  from the frame's wave height, running from the frame's direction with a spread of a few degrees.
  Moved on the graphics card; `heightAt` reads the same sum for what floats.
- **Colour:** the sky's colour reflected by Fresnel's law (little looking down, nearly all at the
  horizon); below that a grey-green deep water, lighter and greener where a wave's face is thin
  and the light comes through it; the sun's glitter; white water on the steepest crests, more as
  the wind rises (force 4 a few white horses, force 7 white everywhere).
- **Far off:** the waves fade into a ripple texture and then the plain colour toward the horizon,
  and the sea fades into the haze or fog by the scene's own fog.

### 2. The sky

A gradient from the haze at the horizon to a clear zenith, a sun, and a few layers of soft
cloud made by noise in the shader, drifting with the wind. In fog the sky is the fog.

### 3. Wakes

- Each ship leaves a track through the water: where she was, by her own run (ours) or by her
  place against ours (others), kept as points in the water's frame.
- The wake is a ribbon of foam along the track, as wide as her beam at the stern and widening
  behind, fading over a minute or two, brighter the faster she goes. A bow wave of white water
  stands at her stem when she has way on; the quarter wave at her counter.
- A ship hove to or in irons leaves almost none.

### 4. The hull and her fittings

- **The hull:** the black side with a yellow band along the line of her ports, the ports in black
  in the band (the "chequer" of the period), the wales, the red inside of the bulwarks; a planked
  deck; a cap rail along the bulwark; hammock nettings on the quarterdeck and forecastle rails.
- **Guns:** each gun of the armament on its carriage at its port, on the deck it stands on (the
  quarterdeck's carronades and the waist's long guns), run in or run out as the frame says if it
  says; otherwise run out at quarters.
- **On deck:** the double wheel forward of the mizzen with the binnacle before it, the capstan,
  the hatches and gratings, the ship's boats on the booms in the waist, the stern lanterns and the
  taffrail, the belfry at the break of the forecastle.
- **Spars:** the tops and crosstrees, caps, the yards with their footropes.

### 5. Rigging

The standing rigging: shrouds with their ratlines and deadeyes to the channels, the stays from
each masthead forward, backstays; and the running rigging that shows most: the braces and sheets.
Drawn as lines, thinned with distance, and left off a far ship.

### 6. Light

The sun and sky light, with shadows cast by our own sails, masts and rigging on her deck, in a
small box round the captain; a tone mapping that keeps the sails white and the sea dark.

### 7. Flags

Our ensign at the peak or the staff, and the masthead pennant at the main truck, streaming to
leeward with the wind over the deck and flapping: the period's own wind instrument, which the
captain reads by looking up. The other ships' ensigns as now, and their pennants.

### 8. People

- **Who stands where:** two men at the wheel, the master by the binnacle, the officer of the watch
  on the weather side of the quarterdeck, a midshipman, marines along the quarterdeck's
  nettings, a lookout at the fore and main crosstrees, the watch on deck in the waist and on the
  forecastle; at quarters, each gun's crew about it.
- **How they look:** simple figures made from a few shapes, in the colours of the period: the
  officers in blue coats and white breeches, the marines in red, the hands in checked shirts and
  white or striped trousers. They sway with the ship and shift their weight.
- **Stepping aside** (the user's bonus): when the captain's eye rests on one bearing for a second
  and a half, anyone standing in the cone of his gaze, between him and the sea, steps clear to
  the nearer side, and drifts back once he looks elsewhere. The helmsmen do not leave the wheel.

### 9. Other ships and marks

Every ship is drawn by the same code, so the other ships gain everything above: hull, guns at
their ports, rigging, flags, wake and bow wave. The buoys and mark boats are drawn with more care
(a can buoy's hoops, a cask buoy's staff and flag, a mark boat with her crew), and float on the
waves.

## Work breakdown (test-first where there is something to test)

The page's pure parts (the waves' sums, the wake's track, who stands where, who steps aside) are
unit tested in `test/deck`. The look is judged by pictures (`npx tsx src/cli/play.ts`, and the
browser test `./scripts/test.sh deck`, which must stay green and error-free).

- **DD0.** This plan, and its questions.
- **DD1.** The sea: Gerstner waves on the graphics card and in `heightAt`, Fresnel, glitter, crest
  foam, the green; the sky with sun and cloud.
- **DD2.** Wakes and bow waves, ours and the other ships'.
- **DD3.** The hull and her fittings, guns at their ports (`ShipShape.guns`), the wheel and the rest.
- **DD4.** Rigging and tops.
- **DD5.** Light and shadow; cloth and wood.
- **DD6.** Flags: our ensign and the masthead pennant.
- **DD7.** People, and stepping aside.
- **DD8.** The other ships' level of detail, the buoys and the boats.

## Out of scope

- A seakeeping model: the deck's motion stays the frame's heel and roll.
- Night, lanterns lit, the moon.
- Smoke that hides anything (R8); the muzzle's puff stays decoration.
- Damage drawn on the hull (shot holes, splintered bulwarks).

## As built (2026-12-10, overnight)

DD0 to DD8 are built, with two pieces of the first-person view's own plan taken in on the way
(`first-person-view.md`): sound (P10) and naming a thing by clicking it (P9). What differs from
the plan above:

- **DD2, wakes:** the ribbon of foam is built (`tools/deck/src/wake.ts`: `Track` keeps her stern's
  points in the water, `foamAt` the foam's breadth and whiteness by its age, her beam and speed;
  `WakeMesh` draws it on the waves, lowered by the curve of the sea far off). Foam lasts 150 s.
  A far ship (over 9 km) draws none. The bow wave (`bowWave`, `BowMesh`) is a strip of white water
  each side from her stem, standing off her side as it runs aft at the Kelvin angle, longer and
  whiter the faster she goes, none under half a metre a second; it is drawn in her own axes, so it
  heels with her. **No quarter wave** (built 2026-12-12, below).
- **DD3, hammock nettings:** left off the after part of the quarterdeck and the fore part of the
  forecastle, where the captain stands. Drawn there, with her
  sheer lifting the rail aft, they stood at the captain's eye and hid the sea abeam. His place on
  the quarterdeck's side is now held at least 1.8 m inboard of her side (three fifths of her
  half-breadth in a narrow vessel): `stationAt` in `tools/deck/src/stations.ts`, tested on every class.
- **DD7, people** (`tools/deck/src/crew.ts`, pure and tested; `figures.ts` draws them): two men
  at each gun at quarters, not the full crew, to keep the deck readable and the page quick. A man
  in the way steps square across the gaze just far enough to clear it, his body's breadth and a
  little more, to the nearer side if the bulwark leaves room, else the other; he keeps where he
  went while the captain's eye stays on that bearing, and walks back at a man's pace when it moves
  on. The browser test finds a man in the way and sees him step clear.
- **DD8, marks** (`tools/deck/src/marks3d.ts`): the can buoy with staves, hoops, staff and ball; the
  nun buoy banded; the cask, swelled, hooped, with staff and flag; the target raft with its screen
  and black bull; the mark boat with two men and a red flag; the hoy with a gaff sail. Within
  1400 m each rides the waves and tilts with their slope (`floatOn`).
- **Sound** (`tools/deck/src/sound.ts`): made in the browser from noise and tones; `windLevel`,
  `seaLevel`, `bellsAt` and `soundDelay` are pure and tested. Wind (roar and, above about 9 m/s
  over the deck, the rigging's whistle), the sea along her side, canvas flogging, the timbers
  working as she rolls, guns heard after the sound has crossed the water (at the clock's rate, so
  at ×20 a far gun comes twenty times sooner), and the bell each half hour of game time. It starts
  at the first key or click and F9 silences it.
- **Other ships' people:** a ship within 450 m (or brought so near by the glass) has her people
  drawn on deck by the same `crewPosts`, on her own weather side. Not her guns' crews: the frame
  does not say whether another ship's guns are run out (a field for the captain's frame later).
- **The guns' smoke** (`tools/deck/src/puffs.ts`; `puffAt` and `muzzleOf` tested): where a ball is
  first seen, a flash and a puff at the side of the ship within 80 m that fired it (else where the
  ball was seen), billowing, rising a little and drifting downwind for 14 s of game time, never
  more than half opaque. Decoration only, as "Out of scope" requires: it hides nothing.
- **A split sail** hangs from its yard in rags, half its height, torn into strips and holes and
  flogging (`sailLook` in `geometry.ts`, tested; the `rags` alpha texture). Before, it vanished.
  A sail lost and a spar lost are still simply gone.
- **The quick-order wheel** (`tools/deck/src/wheel.ts`, P9's second half): the right button held
  on the picture opens a ring of eight common orders; let go over one to send its words through the
  order line. Every one is in words the lexicon reads offline (`test/deck/wheel.test.ts`), so the
  wheel adds no order to the parser.
- **Naming by clicking:** a click (a press that does not drag) within 36 pixels of a thing the
  deck sees puts its name into the order line at the caret; "a strange sail" goes in as "the
  strange sail".

## The graphics bench (2026-12-11, the user's request)

The user asked for a way to measure the page's frame rate in a real browser, over many views and
activities, without trying each by hand. The page measures itself:

1. `npm run deck:build`, then start the game on the bench's scene:
   `npm start -- --replay tools/deck/bench/sham-close.jsonl --viz`. It replays twelve orders of the
   sham fight at seed 1 and stops with the *Circe* 4½ cables off the larboard bow and our larboard
   guns run out, the game paused. `test/cli/deck-bench-scene.test.ts` fails if the game changes
   so it no longer does; record it again then (its orders are in the file). Any other game can be
   benched too, but only runs on the same scene compare.
2. Open `http://localhost:5174/deck/?bench`, in the browser and window size to be measured. The
   page waits until the deck has been drawn, then runs every case: 45, 4 s each, so about 3
   minutes. `?bench=quick` halves each case; `&only=glass,layers` runs some groups. Esc stops it,
   with a report of the cases measured so far.
3. The report shows over the picture (Copy, Download JSON) and is sent to the game, which keeps it
   as `bench/deck-bench-<time>.json` in the folder the game was started from (gitignored).
   `npx tsx scripts/deck-bench.ts` prints the newest; with two files, or `--last 2`, it compares
   them case by case.

The cases (`benchCases` in `tools/deck/src/bench.ts`):

- **Views:** the eight points of the compass round her at the horizon, toward the nearest ship, up
  into the sails ahead, abeam and astern, and down at the deck.
- **Stations:** each of the captain's four places on deck, looking ahead and toward the nearest ship.
- **Glass:** on the nearest ship, ahead, abeam, astern.
- **Motion:** the eye turning at 30° and 120° a second, and the glass sweeping at 10° a second.
- **Load:** 20 and 60 puffs of smoke by the nearest ship.
- **Layers:** looking toward the nearest ship, a baseline, then each part of the picture hidden
  alone (the sea, the sky, the fog wall, our ship, our people, the other ships, the wakes and bow
  waves, the marks, the smoke), the shadows off, pixel ratio 1 and 0.5, and everything hidden. The
  report gives each one's saving against the baseline. Everything hidden is the ceiling: about the
  display's refresh when the page is not the limit.

For each case: frames a second, the median, 95th-percentile and worst frame interval, the share of
frames under 30 fps, the page's own work a frame (the scene brought up to the game's frame) and the
render call's CPU time, the GPU's time where the browser offers WebGL's timer query
(`EXT_disjoint_timer_query_webgl2`: Chrome on most desktops; Firefox only with
`webgl.enable-privileged-extensions`), and the draw calls and triangles. The render call's CPU time
is small because WebGL works asynchronously: a slow GPU shows in the frame interval and the GPU time.

How it is done (`tools/deck/src/bench-run.ts`): each case settles 1 s (the first 3 s more, while
shaders compile) and is measured 3 s. The eye is set every frame, so a glass on the nearest ship
follows her if the game runs. A hidden layer is hidden only for the render call and put back after,
so nothing the page keeps is changed. The eye, the glass, the shadows and the resolution are put back
when the bench ends. The page draws from no RNG; the smoke's puffs are placed the same each run.

**Found:** a frame rate held at the display's refresh cannot show what a layer costs (every case
reads 16.7 ms). The report says so when the baseline is within 10% of the ceiling; Chrome started
with `--disable-gpu-vsync --disable-frame-rate-limit` runs uncapped. In headless SwiftShader (no GPU,
so its figures say nothing of a real machine's) the sea's shader was by far the dearest part of the
picture, then the resolution, as a fill-bound page would be.

## Overnight, 2026-12-12 (T17 in `tickets.md`)

The page only: `golden check` unchanged after each step. What was built, and how it differs from the
ticket:

- **The pitch steadied (T4):** F8 goes round her pitch as the game has it, eased to a third, and
  steadied (`pitchShown`, `nextPitchSetting` in `geometry.ts`), kept in the browser. The roll is not
  touched.
- **The chase guns on deck:** each gun her class may shift to a chase port is drawn on its own: at
  its broadside port, in or out as the side's guns are, or at its chase port with its barrel fore and
  aft, run out through it when it is (`ShipShape.chase` from `chaseOf` in `src/ship/shape.ts`; the
  port's place, `chasePortBody`, now in `src/ship/guns.ts` and shared with `chasers.ts`). Which guns
  stand there comes from the captain's frame, `own.chase`, what he sees of his own deck; a gun still
  being hauled forward is drawn at its broadside port until it is there. Another ship's chase guns
  are not drawn: what the captain sees of them is their smoke. **The smoke** of every ship now comes
  from her outline taken as an ellipse along her heading (`muzzleOf` in `puffs.ts`), so a ball first
  seen ahead of her smokes at her bow and one astern at her stern; abeam it is as before. In the
  brig-sloop the boat on the booms and the foremast hide the stem from the quarterdeck, so the bow
  chasers are seen from the forecastle (the hook `__deck.chaseDrawn()` reports where each is drawn).
- **The quarter wave:** `quarterWave` in `wake.ts`, drawn in the same mesh as the bow wave (four
  strips, one draw call). It begins a quarter of her length forward of her stern, lies against her
  run, and runs a third of her length past the stern, spreading at the Kelvin angle into her wake.
  Its whiteness goes with the Froude number (her speed for her length), so a long ship at a few knots
  raises little; it is never whiter than her bow wave. From her own deck the rail hides it, as it
  would: it is seen on other ships, and astern of our own only where the eye clears the taffrail.
- **Shot holes in a hull:** the captain's frame now gives a strike it shows (`falls`) with what it
  struck and the ball's height (`ShotEffect.z`, kept by `shot.ts`; the god view's frame does not copy
  it). The page keeps each strike on a hull, seen within 1.5 s of it, as a hole in that ship's own
  axes (`HoleBook` in `holes.ts`, pure and tested), and draws it on her side, outside and in, as a
  ragged black hole in a ring of splintered wood (`holes()` on the ship model: one instanced mesh, one
  draw call a damaged ship). Our own holes from strikes in our side; another ship's only within
  1,800 m (`HOLE_SEEN`, an ESTIMATE of what the glass would show). Holes are kept while the page is
  open: a page loaded later has not seen them, and the frame carries no record of old strikes.
  Through the glass at 500 m it is the pale splinters that show against a black side.

- **The page's speed:** measured with the bench's quick run (`__deck.bench({ quick: true })`) on the
  sham fight's close scene (`bench/sham-close.jsonl`), headless Chromium on SwiftShader. Its frame
  times are the processor drawing the pixels and mean nothing; the counts are the same in any
  browser. What was found, and what was done:
  - **Our people were one mesh a man,** 111 of them at quarters in a frigate, and as many again in
    the shadow pass. They are now one batched mesh (three's `BatchedMesh`, `buildCrew` in
    `figures.ts`): each his own figure and place, one draw call, and one in the shadow pass.
    Another ship near enough to show her people is drawn the same way.
  - **A ship that may shift guns to a chase port drew each side in three pieces** (the broadside
    and each chase gun on its own) even with no gun shifted. Each side is now drawn whole until a
    gun stands at a chase port, and in pieces only then (`ship3d.ts`).
  - **The sea's fine rings ran out to 2 km,** past where the waves lift its surface (480 m). They
    now stop at 600 m, and the first ring lies 3 m out, under any hull: about 25,000 triangles
    fewer, and no change in the picture (compared pixel by pixel from the taffrail: only the fine
    ripples near the horizon fall a little differently).
  - **The sea's shader worked out the waves, the ripples and the white water's noise for every
    pixel,** also where the result is multiplied by nothing: the far sea past where the waves light
    it, ripples faded out at that distance, foam where there can be none. It now skips them there.
    The bench does not measure work per pixel; in a real browser it shows as a shorter render time
    looking out over open sea.
  - **The page's own JavaScript** was profiled for 6 s looking at the *Circe* (Chrome's profiler
    through Playwright): about 2 to 3 ms a frame in all, spread thin (placing the people, the
    sails' points, the flags), with nothing worth a change. The rest of each frame was SwiftShader.
  - Draw calls and triangles, before and after:
    - looking toward the nearest ship (the bench's baseline): 339 calls and 297,149 triangles, now
      202 and 273,840;
    - ahead: 360 and 288,885, now 137 and 264,965;
    - the shadow pass: about 186 calls, now about 69;
    - our people: about 121 calls, now 2;
    - the other ships: about 95 calls, now about 87;
    - the sea: about 148,000 triangles, now about 123,000.
  The user's bench in a real browser (`/deck/?bench`) gives the frame times; the report is kept in
  `bench/` for comparison with the next.

## The playtest's pictures mended (2026-12-12, T29 in `tickets.md`)

From `docs/review/first-command-playtest.md`, "Pictures wrong". The page only, but for the picture
harness waiting for the people, and `START_HOUR` moved to `src/core/clock.ts`:

- **No one at the captain's shoulder.** In the brig-sloop the captain's place on the quarterdeck
  lies among the after guns, and at quarters their crews stood a metre from his eye, filling a
  third of the picture. No man now stands within 2.5 m of him, wherever he is (the weather side of
  the quarterdeck was the captain's own). The officer of the watch and the midshipman stand forward
  of him and inboard, by his place, not on the line ahead of him.
- **The pictures wait for the people to step aside,** up to six seconds, as a captain looking
  would.
- **No sea on the deck.** The brig's deck is a metre above her waterline: the waves rose through it
  in the waist. The sea leaves out its water inside each hull near the eye, ours and up to three
  others.
- **The clock** is the ship's time.
- **The names** are only of what is in the picture, kept whole inside it, and set one above another
  where they would overlap, the nearest keeping its place. The god view does the same with each
  vessel's words (name, colours, what she takes us for, what she is doing) and the watch's figures,
  and draws a faint line back to a ship whose words were moved.
- **A prize of ours** flying British colours is no longer said to fly them falsely.

## The user's UAT of the first command (2026-12-17)

- **A sound held back:** the canvas flogging (`sound.ts`, a beat of band-passed noise switched fully
  on and off four and a half times a second) sounded to the user like a periodic chugging. It is off
  by default and comes back with `/deck/?sounds=all` (`soundsWanted`) until it is made better: a
  flogging sail is an irregular crack and rattle with the gusts, not a steady beat. The creak of the
  wood working (a sawtooth groan every few seconds) is crude too, but was not the complaint and is
  left on.
- **The wind dial, the ribbon with the glass, her head and course on the ribbon, the edge markers:**
  see `docs/player/deck.md` and the handoff log's entry for the deck drawn.

## The flags blown in earnest (2026-12-23)

The user: the flags "are really bad. They are perfectly square and just wiggle a bit." They were one sine wave drawn through a flat sheet. Now the
cloth is worked out beforehand and played back (`tools/deck/bunting/`, `tools/deck/src/bunting.ts`), in both views.

- **How it is made.** `blow.py` is a small cloth simulator: a net of threads with wool bunting's weight, pressed by the wind on each patch of it, in a
  wind with eddies that travel down the flag. Ten loops: the ensign and the pennant each in a calm, a light air, gusts, a breeze and a strong wind
  (0.5 to 15 m/s). The wind repeats after 10 to 20 seconds, and so does the cloth, so most of the loops have no join to hide. `pack.py` keeps each as its mean
  shape and the few dozen shapes it is made of: 954 KB for all ten. Both run in Blender's own Python, in under a minute.
- **How it is played.** Each flag shows the loop nearest to the wind it stands in (the apparent wind for our own ship), keeps it until another is plainly nearer,
  and gives way to the next over a second and a half. So a gusting wind lifts it and lets it fall. No two ships' flags keep time.
- **Where the ensign is.** A ship with a gaff now hoists it at the gaff's end, and her staff is taken down: at the staff it blew through the boom. This is the practice as
  I know it and is not sourced. Luggers, and a ship that has lost that mast, keep it at the stern. From the weather side of our own deck the sail may hide it.
- **Unreal was not used for this.** The page needs small files that loop, at wind speeds of our choosing, which a simulator of our own gives directly.
- To see them in any wind: `npx tsx tools/deck/bunting/shoot.ts <folder> new 0.4 3 7 15`, after `npm run deck:build`.

