# The Naval View Remade: Sea, Sky, Ships, Guns and Sound at a Modern Standard

Status: **a plan for prototypes, written 2026-12-21 by the coordinator; nothing built.** Ticket T183. The user sees the
prototype before any of it replaces the view the game has now.

## The user's direction (2026-12-21)

> examining how the graphics of the naval action, playable game can be greatly improved, along with sounds. Right now
> it's prototype, but the examples from Ethan Mollick's demo make me think we can do much better even in javascript
> today... you can probably figure out how to build ship and sea, and sky, and light projections, and sails, etc that are
> much higher fidelity than what we have now... It's OK if this game requires modest GPU hardware to play (targeting a
> 3070ti even). I like right now that it's javascript, but if we need to port to a real graphics/game engine, that could
> be on the table also.

And of the game as a whole, the same day: "keep the physics and tactics as realistic as possible."

## Is it feasible?

Yes, in the browser, for nearly all of it. I looked at the deck's pictures and its code (`tools/deck`, about 8,800
lines) with this question. The picture is crude for reasons that have little to do with JavaScript:

- **Every surface is the simplest kind of paint** (`MeshLambertMaterial`): no gloss, no roughness, no wetness. Wood,
  iron, canvas and wool all answer the light alike.
- **The light is two lamps:** one sun, and one even glow from above. Nothing takes its light from the sky and sea about
  it, and where things meet there is no soft darkness. That is why people and guns look cut out and laid on.
- **The sea is a short sum of waves,** so it repeats and looks like cloth. Its colour is turquoise where the Channel is
  grey-green, its foam is noise, and nothing trails behind a broken crest.
- **The models are boxes and tubes.** The proportions are right, since they come from the class's real figures
  (`src/ship/shape.ts`). Only the surface detail is missing.
- **The people are a few prisms each,** and they stand nearest the eye.

What is already good must be kept: true proportions, true sail plans, braces and reefs that follow the game, one rule
of what can be seen, and a page that only draws what it is told.

**The engine question.** The page is a client: the game runs in its own process and sends frames. So a viewer in Godot
or Unreal could be written later without touching the game, and it need not be decided now. My advice is to stay in the
browser unless a measured trial fails, because:

- the faults above are in light, material and models, and those cost the same work in any engine;
- one page serves the deck, the chart, the letters and the rendered rooms of T182;
- text files and scripts suit how this project is built. Unreal keeps much of its work in binary files made by hand in
  its editor. Godot suits us better, and would be the one to try first.

What would change my mind: the target below missed by a wide margin after honest work, or a wish for things browsers do
badly, such as very large crowds or ray-traced light throughout.

## The first risk: which graphics interface

Two exist in browsers. **WebGL 2** runs everywhere. **WebGPU** is newer and faster, and lets the card do general sums
(compute), which large seas and smoke like.

What I found (web search only, sources at the end; to be checked on the host): on Linux with an NVIDIA card, Chrome has
WebGPU on by default only since version 147, and only under Wayland with a recent driver. Firefox on Linux has it only
in its Nightly build. **The user plays in a Linux desktop browser, and uses Firefox.** A view that needs WebGPU might
not open on their own machine.

So the first step tests it there. Unless WebGPU works without special flags in the browsers the user has, build for
WebGL 2. The sea's large sum (below) can be done in WebGL 2 by drawing into textures. Three.js's newer renderer can
fall back from WebGPU to WebGL 2, which is worth a trial, but not at the price of a week.

## Rules it is built under

1. **It draws the captain's frame and nothing else** (`src/present/captain-frame.ts`). No change to the game or to the
   frame tonight. If the picture wants something the frame lacks, write it down as a request.
2. **It stays fair.** Fog, night, and the distance at which a thing is made out follow the game's own rule. Smoke and
   spray hide nothing the frame says is in sight, as now. (A question for the user: should smoke hide things, in the
   game's own rules and for both sides? It did in 1796. That is a change to the game, not to the picture.)
3. **The game's sea is the sea.** Wave height, period and direction come from the frame. The ship's roll and pitch are
   the game's. Things that float ride the same surface that is drawn.
4. **Sizes and shapes come from the class** (`ShipShape`), so that a new class needs no artist. Models may be built by
   script in Blender and kept as files, with the script beside them. This relaxes the deck's older rule of nothing bundled as a
   model or image (`the-deck-drawn.md`), for prototypes, and is the user's to confirm.
5. **Today's view stays, and stays the default,** until the user says otherwise. The new one is reached by an address of
   its own (`/deck/?view=new`). The browser tests run on a machine with no graphics card, so the plain view must remain
   for them.
6. **Free sources only,** each with its licence written down. Code copied from open projects only under a licence that
   allows it, with its notice. Nothing large on `main` before the user has seen it: the repository is public.

**The target:** 60 frames a second at 2560 by 1440 on an RTX 3070 Ti, with the whole picture under 12 ms of the card's
time, and a medium setting for lesser cards. The deck has its own bench (`/deck/?bench`; `the-deck-drawn.md`, "The
graphics bench"). Measure before and after each piece.

## The pieces, in the order of what they give for the work

### N0. Where we start

Eight fixed views from recorded frames (`tools/deck/bench/sham-close.jsonl`, and a first-command game recorded for the
purpose): from the quarterdeck ahead, abeam to windward, abeam to leeward, astern on the wake, up into the sails, an enemy at
two cables, an enemy through the glass, and dusk. Pictures of each, and the bench, in the user's browser. Every later
piece is shown as before and after on the same eight.

Beside them, a folder of what it ought to look like, kept out of git: photographs and film from the decks of sailing
replicas in a breeze, and period marine paintings for the light. Compare with those, not with the last version.

### N1. Light, sky and surfaces

The largest gain, with no new models.

- **A sky reckoned from the sun's height and the haze** (Hillaire's or Bruneton's method), with clouds lit by the same
  sun. `@takram/three-atmosphere` is an open example of the second. Clouds as real volumes are costly: a painted dome of
  them that drifts is enough at first.
- **Light from that sky on everything,** by an environment map made from it, and a warm bounce from the deck.
- **Physical materials:** tarred rope, painted and scrubbed wood, iron, brass, canvas that lets the sun through, wet
  planks when she ships water.
- **Shadows** sharp near the eye and soft far off, in several ranges, and the dark where surfaces meet (ambient
  occlusion).
- **Clean edges.** Rigging is hundreds of thin lines, the hardest case there is for shimmer. Draw ropes as thin
  ribbons that never go below a pixel and fade instead, with anti-aliasing over time or by multisampling. Judge it
  moving.
- **Exposure as an eye has it:** looking up at bright sails, and down to a shaded deck.

### N2. The sea

- **Waves by a spectrum** (Tessendorf's method, a Fourier sum of thousands of waves), in three or four sizes of patch so
  that no repeat is seen. The spectrum is JONSWAP's, set by the frame's height, period and direction, with a separate
  swell when there is one. Several open versions for three.js exist to learn from.
- **Foam that is made and then lingers:** born where a crest folds over, drawn out in streaks down the wind, fading over
  seconds. By Beaufort's own words: a few white horses in force 4, streaks in force 7, the sea white in force 10.
- **Colour from what the water holds:** green-grey in the Channel, bluer offshore, paler over sand. The light through a
  crest is seen only toward the sun.
- **Her own mark on it:** the bow wave, the wash down her side, the smooth slick under the lee of a ship hove to, the wake
  as real disturbed water, spray over the bow in a head sea.
- **Distance:** the far sea is where most of the picture lies. Its brightness must come from how rough the water is,
  and not from noise.

### N3. The ships

- **Built by script from `ShipShape`,** in Blender or in the page, for the Pelican first: a hull of true frames and
  planking, wales, ports with lids and tackles, channels and deadeyes, the head and stern works, hammocks, hatches,
  pumps, the wheel, the binnacle, coils of rope, shot in their garlands. Fine work baked into textures; wear where feet
  and hands and tar go.
- Moving parts stay apart: yards, sails, guns, wheel, rudder, boats, flags.
- **Several levels of detail,** since an enemy may be at half a cable or eight miles. Far off, the *silhouette* must
  stay true: that is how a captain knows a brig from a lugger.
- **Harm that shows:** holes, splintered rail, shot-torn sails, spars gone, as the frame tells them.

### N4. Sails and rigging

- Sails with the belly the wind gives them, creases from the clews, seams, reef bands and points, darker where doubled,
  glowing with the sun behind. A sail shaking when she is too near the wind must look like it, because it is how the
  captain sees it.
- Shadows of rope on canvas and of canvas on canvas.
- Running rigging that goes somewhere: braces that lead to the right pins, and move when the yards swing.

### N5. The guns

- The flash that lights the smoke and the ship's side; smoke in volume, lit by the sun, rolling to leeward and lying on
  the water; the ball's splash as a true column, heavier shot a taller one; splinters; the gun's recoil.
- Smoke may be simulated in Blender and kept as small films with their light in several directions, a method games use
  widely. It is far cheaper than true volumes.

### N6. The people

The hardest, and the place where computed pictures fail first. At the scale of a deck they are backs, hats and moving
arms, so build those well: real bodies and period clothes, a few dozen motions from the free Carnegie Mellon recordings,
no two alike in step. Faces in shade under hats, or turned away. Take from the rendered rooms of T182 whatever it has
made of coats and hats.

### N7. The sound

Today's is all made from noise and tones, and the user found one of them wrong (the flogging sail, which "chugged").

- **Layers that follow the frame:** wind by its strength and by where she lies to it, a different note in the rigging as
  it rises; water at the bow by her speed; each roll working the timbers; blocks, canvas, the pump, feet, the bell.
- **A place for each,** to the ears, by the browser's own spatial sound, turning as the captain turns his head.
- **Guns by distance:** a crack and a thump close to, a dull roll at a mile, late by the time sound takes, and the
  ball's own passing.
- **Recordings or made:** free recordings (public domain or CC0) for what synthesis does badly, which is most natural
  sounds; synthesis where the sound must follow the game closely. Test by ear against a real recording. An agent
  cannot hear, so it must look at the sound's spectrum, compare it with a real one's, and say plainly that a person has
  not judged it.

## The first night's work

One view, whole, rather than eight pieces begun: **the Pelican's quarterdeck under way in force 5, an enemy at two
cables,** running live from a recorded game.

1. N0, with the answer on WebGPU, in half an hour or so.
2. N1 and N2 together, since each is judged by the other.
3. The Pelican's near deck and rail from N3, as far as the eye rests on it.
4. N4's sails, if there is time, then one broadside from N5.
5. A sound trial from N7 only if the picture has stopped improving.

Leave the people as they are and say so, or hide them in a second set of pictures, so that they do not spoil the
judgement of the rest.

**Look at every picture, and at moving ones.** Take a run of pictures a tenth of a second apart, and look for shimmer,
swimming foam, popping and repeats. Say what gives it away, and mend that first.

**In the morning:** the address to open, the eight views before and after, the bench before and after, what each piece
cost to build and to draw, what does not work, and a recommendation: go on in the browser, or try an engine, and why.

## Questions for the user, none needed tonight

1. Should gun smoke hide ships from both sides in the game's own rules?
2. How real should it look: like a photograph, or like the period's marine paintings brought to life? The plan assumes
   the first, with the second's light.
3. May models and textures made by our own scripts be kept in the repository, and how large?
4. Which browser and screen size should be the target?

## Sources

Read only as search results, not in full: check before relying on them.

- WebGPU on Linux: [threejsresources.com](https://threejsresources.com/webgpu/browser-support),
  [kishan.design](https://www.kishan.design/read/webgpu-browser-support-2026), [Wikipedia](https://en.wikipedia.org/wiki/WebGPU).
- Three.js's newer renderer and its effects: [the manual](https://threejs.org/manual/en/webgpu-postprocessing.html).
- Spectral seas for three.js: [iodiot/webgpu-ocean](https://github.com/iodiot/webgpu-ocean),
  [owenyuwono/poseidon](https://github.com/owenyuwono/poseidon),
  [threejs-water-free](https://github.com/baditaflorin/threejs-water-free) (reported as MIT). Check each licence.
- Seas in general: [Tessendorf's course notes, 2004](https://jtessen.people.clemson.edu/reports/papers_files/coursenotes2004.pdf),
  [a survey](https://arxiv.org/pdf/1109.6494), [R. Ryan, "Ocean Rendering, Part 1"](https://rtryan98.github.io/2025/10/04/ocean-rendering-part-1.html).
- Atmosphere: [@takram/three-atmosphere](https://www.npmjs.com/package/@takram/three-atmosphere).
