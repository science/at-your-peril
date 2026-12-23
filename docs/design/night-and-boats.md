# Night and the Boats Ashore

Phase 2 of mission 2 (`a-particular-service.md`, "Is it too big", phase 2; "What the game needs", 5 and 6),
ticket T77. This plan is in the milestone format. It was written on the evening of 2026-12-16 while the
user was away: every choice the user has not made is taken as recommended, listed under "Decided here",
and sent to the main session for the interview. The research behind it is
`docs/references/particular-service.md`, section 3 (landing people at night), and the figures marked
ESTIMATE below.

## Target

Night at sea, and a boat put on a beach in the dark:
- the sun and the moon where they truly were on any night of 1796, with the moon's phase;
- how dark it is, and how near a ship must be to be seen by it;
- lights seen far off, and a ship darkened so she shows none;
- the lantern signal from the shore (three flashes) and the ship's answer (one light);
- a boat pulled through the surf, run up on the beach, people landed or taken off, and shoved off again;
- a boat left high and dry by the falling tide, hauled down to the water or waiting for the flood.

The playable end is act 1 of mission 2 alone: the run in and the landing.

### Demo script (the acceptance test, `test/cli/landing-demo.test.ts`)

1. `npm start landing`. The *Pelican* lies hove to on the offshore tack three miles off the cove at four in the evening of the
   night the orders name, the sun about to set. The four passengers are aboard. The wind is light from the
   west (as built: the plan's south-west put the cove inside the wind).
2. The officer of the watch reports the light failing ("The light's going, sir"); by six it is full dark,
   with no moon (it is the dark of the moon, and she rose and set by day).
3. "Darken ship." The first lieutenant: "Ship darkened, sir: no light shows." (The god view shows the lights
   out.)
4. As the light goes, "steer south": she stands in under topsails to a mile off the cove; "come to an anchor" (the
   cables bent beforehand; T178, the user's design: she sails in, anchors, then sends the cutter).
5. At half past five (T206; eight before it) the lookout: "A light on the shore, sir, broad on the larboard bow. Three flashes." The
   passengers' friends are on the beach.
6. "Answer with one light." The signal midshipman shows the lantern once over the side toward the shore.
7. "Hoist out the cutter." Then "Mr Lisle, land the passengers at the cove." The cutter pulls in with muffled
   oars. Near the beach her officer: "Surf's small, sir, a foot or two." She runs up on the sand; the four go
   ashore; she shoves off and pulls back.
8. Recalled alongside and hoisted in, the level ends: "Landed unseen." The god view showed the light falling
   and the moon's place, the shore lantern, the surf line, the water's edge and the boat's track.
9. A second run waits too long on the beach as the tide falls (the level started on the ebb, by `--seed` or
   the level's other night): "She's taking the ground, sir, the tide's left her." The coxswain's crew haul her
   down to the water, slowly.

## What exists today

- **Sight** (`src/orders/clarity.ts`): one rule, the least of the air, the thing's size and the horizon. Every
  watch, lookout, stage of sighting, flag signal and commander reads it. It knows nothing of day or night.
- **The day's date** (T74, CS3): `World.epoch`, the Unix milliseconds by Greenwich at game time 0, which is
  08:00 on the ship's clock (`START_HOUR`). With none the date is 18 March 1796 (`DEFAULT_EPOCH`).
- **The coast** (T74): `depthAt`, `chartedDepth`, `bottomAt`, `tideHeight` (`src/coast/coast.ts`), the
  harmonic tide (`tide.ts`), the test fixture `test/coast/support.ts`, and the real bay of Saint-Brieuc,
  `loadCoast()` (`src/cli/coast-file.ts`), with Saint-Quay's tide and Erquy's beach cleaned of its modern
  jetty and quays.
- **The tide's streams** (T74, CS4): `streamAt(world, pt, t)` (`src/coast/streams.ts`) gives the current where
  a vessel lies. New code reads the stream at the vessel, never `world.current`.
- **Boats** (`src/orders/boats.ts`, `boat-officer.ts`): hoisted out as vessels of their own, sailing or
  pulling under oars (OARS_KN), sent on errands by the boat officer (possession, prize crews, following,
  recall), and hoisted in.
- **A world always starts at game time 0**, 08:00 on the ship's clock.

## The models

### 1. The sun and the moon (`src/core/sky.ts`)

Pure functions of a moment (Unix ms) and a place (latitude, longitude):
- `sunPosition(ms)` and `moonPosition(ms)`: ecliptic longitude and latitude, by the low-precision series
  (Meeus, *Astronomical Algorithms*, chapters 25 and 47 truncated to their main terms: the sun within a
  hundredth of a degree, the moon within a few tenths). Accurate enough to say whether the moon is up and how
  much of her is lit; a tenth of a degree is under a minute of her rising.
- `altitude(body, ms, place)`: the altitude above the horizon (degrees), by sidereal time.
- `moonPhase(ms)`: the illuminated fraction and whether waxing or waning.
- `riseSet(body, day, place)`: the times of rising and setting, found by stepping the altitude.

Tested against Meeus's worked examples, and against the research note's moon phases for late 1796 (new moon 29
November, full moon 14 December).

### 2. The light of the sky (`src/weather/light.ts`)

`skyLight(origin, ms)`: how bright the night is, as illuminance in lux, the sum of
- the sun's: full daylight above 10° of altitude, falling through the twilights to nothing at −18°;
- the moon's: her lit fraction times her altitude's factor, a full moon high in a clear sky about 0.25 lux;
- the stars' and the air's glow: about 0.001 lux.

The figures (ESTIMATE, from standard photometry): sunset about 400 lux; the end of civil twilight (−6°) about
3 lux; nautical twilight's end (−12°) about 0.01 lux; a quarter moon about 0.02 lux.

A level may say the sky is overcast, which cuts the moon's and the stars' light to a fifth. Cloud has no other
model yet.

### 3. Darkness in the rule of sight

Darkness veils a thing as fog does. At night a dark thing (a hull, sails) can be made out only so far off,
its "night range", which grows with the light (ESTIMATE, from the period's accounts of ships seen and lost at
night, and modern night-vision figures):
- a starlit night, no moon (0.001 lux): a ship at about 6 cables, a boat at about 1½ cables;
- a quarter moon up (0.02 lux): a ship at about a mile and a quarter;
- a full moon high (0.25 lux): a ship at about 2½ miles;
- civil twilight (3 lux) and brighter: no limit beyond the day's air.

Between these points the range follows the logarithm of the light. Darkness is a veil of `LOST / nightRange`
for each metre of the line of sight. The thicker of the dark's veil and the air's counts, so the ranges above
hold in the usual weather, and fog decides where it hides more than the dark. (As first planned, the two veils
added up; that cut the full moon's 2½ miles to about 1½ in the usual 4 miles' air.) Every reader of `clarity()`
(watches, stages, flags, the opposing captain's sight, the captain's view) sees less at night without being
changed. Flags cannot be read at night by the same rule: the colours stage needs 20% of the contrast.

**Lights** are seen by a separate rule, as a light: a lit thing is seen while its distance is within its
"luminous range" and the air's veil over that distance leaves its light above the eye's threshold, and only
when the sky is darker than civil twilight. A light shows nothing of the ship behind it: the watch reports "a
light", not a sail, and the stages read nothing by it. Luminous ranges (ESTIMATE):
- a ship's lantern, or a lantern ashore: 2½ miles;
- a lantern flashed toward the shore and screened from elsewhere: 2½ miles, seen only within 45° of its aim;
- a blue light (a firework flare): 6 miles (not used in this phase).

`seeing()` gains a `light` field: how clearly the light is seen, 0 if none. `clarity()` returns the greater of
the thing's own clarity and its light's, so a thing seen only by its light is still in sight to every rule.

**The watch's reports of the light:** the officer of the watch says when the light goes at the end of civil
twilight ("The light's going, sir"), when it comes at its start ("Day's breaking, sir"), and when the moon
rises or sets while it is dark ("Moon's rising, sir, bearing east-south-east"). No report at all by day, so
the levels before this hear nothing new.

### 4. Lights aboard, and the ship darkened

Every vessel has `lights: "shown" | "darkened"`:
- our ship begins with her lights shown (the binnacle, the stern lantern, the lanterns at the hatches), unless
  the level says otherwise;
- the French coastal craft show a light at night unless they are on the watch for us;
- boats show none.

"Darken ship" puts out every light that would show outboard; "show lights" lights them again. Both go through
the parser (model 8).

### 5. The lantern signal

A lantern ashore is a sea object of a new kind, `lantern`, on the land, with a height (a man's arm, or a
cliff top) and a script of flashes: when they begin, how many, and how long apart (three flashes, a few
seconds apart, repeated every ten minutes until answered or the night ends).

- **Seen:** the watch counts the flashes it saw and reports them with the bearing: "A light on the shore, sir,
  broad on the larboard bow. Three flashes." A light seen but not counted (seen from the start of a group
  partly, or too far) is reported as "a light".
- **Answered:** "answer with one light" (or "show a light toward the shore") has a lantern shown once over the
  side, aimed at the bearing of the last light seen. The shore party sees it if the shore lantern's place sees
  our ship's light within its range and arc. Then the party comes down to the beach and waits there.
- **The wrong count** (fewer or more flashes, or a light where none should be) belongs to the pickup, act 3. In
  this phase the script may give any count, and the watch says what it saw.

The shore party (the passengers' friends) is a point ashore that sees as a man on a beach sees (an eye 2 m up,
the same rule of sight). The same point is the "observer" a later phase gives the French posts.

### 6. The beach and the surf (`src/coast/beach.ts`)

Reading only `depthAt`, `bottomAt` and `tideHeight`:
- **The surf:** where the depth falls below the sea's height over 0.78 the sea breaks; the surf's height is the
  sea's height there (`breakerHeight(world, pt, seaHeight)`). It is 0 in deep water.
- **A beach:** a place whose bottom is sand, shell or gravel and which dries at some state of the tide.
- **The water's edge:** `waterEdge(world, from, toward, t)`, where the water ends along a line from seaward to
  the shore at that time.

### 7. A boat on the beach (`src/orders/landing.ts`)

A new errand of the boat officer's, "land" (and its reverse, "take off"), at a place on the shore:
1. **Pulling in:** under oars (OARS_KN, muffled: a tenth slower, ESTIMATE), steering for the place. The tide's
   stream sets her as it sets every vessel: `streamAt` at her own position.
2. **The surf:** at the surf line her officer judges it. Under 0.6 m he runs in; 0.6 to 1.5 m he runs in
   stern-first, on the coxswain's word, with a chance (seeded) of broaching (swamped: the people wet, an oar
   lost, ten minutes lost bailing; ESTIMATE 10% at 1 m); over 1.5 m he lies off and reports "too much surf to
   land, sir" and waits for orders.
3. **Beached:** she runs up until her keel takes the sand, where the depth is less than her draught (0.6 m
   laden for a cutter, ESTIMATE). Her people go over the bows: three minutes for each passenger with his
   baggage (20 s until NB18), 10 s for a seaman (ESTIMATE).
4. **Shoving off:** the crew push her off and pull out through the surf.
5. **Left dry by the tide:** while she lies on the beach the water's edge moves with the tide. Once the water
   at her stern is less than her draught, she is aground. Her crew haul her down toward the water at 5 m a
   minute (ESTIMATE: eight men on a cutter of a ton and a half, on sand), and the officer reports it. If the
   edge moves out faster than they haul her, she waits for the flood, and says so. On a rising tide she floats
   where she lies.

Boats stay out of T74's ship grounding (CS5): a boat run up and shoved off by hand is the errand's state,
agreed with at-your-peril-21.

### 8. Orders, through the parser

Each needs an intent, a lexicon frame, fixture lines in every tier, Jev's verb and the model's kind, and joins
`docs/review/rerecord-queue.md` for the paid re-record:
- **darken ship** / **show lights** (`lights`, with `on: boolean`);
- **answer the signal** / **show a light toward the shore** (`show-light`, with the count, one by default);
- **land the passengers** / **land the party at the cove** (`land`, the boat and the place, the people);
- **take off the party** (`take-off`).

The boat's other orders (hoist out, recall, hoist in) are as built.

### 9. The level (`landing`, `src/cli/scenarios.ts`) and the start of the night

- **A world may begin at any time of its day:** `WorldSetup.t`, the game time it starts at (s after 08:00 on
  the ship's clock). The landing starts at 16:00 (t = 28 800), before sunset, so that the light is seen to go
  (at 17:00 it had gone already). `World.epoch` sets the date.
- **The ship's clock is local time:** a level that sets a real date sets the epoch to the Greenwich instant of
  08:00 local mean time at its place, agreed with at-your-peril-21. Erquy, at 2.47° west, keeps time about ten
  minutes behind Greenwich, so 08:00 there is 08:10 at Greenwich.
- **The night:** the dark of the moon, 29 November 1796 (the research note's new moon). As built, that night
  is kept whatever the tide (Decided here, 13). T170 (2026-12-21, `the-jersey-nights.md`) makes the landing's
  nights the 28th (too rough) and the 29th (feasible), designed, and the pickup's the 6th to the 9th of December;
  the career's choice at Jersey is the hour (on the flood from 16:00, or the middle watch from 23:00).
- **The place:** Erquy's beach (about 48.636 N, 2.47 W) on the real bay, from `loadCoast()`. For the unit
  tests, and for any level that wants a small sea, `fixtureBay()` (`src/coast/fixture-bay.ts`): a cove with a sandy beach between rocky points, land
  behind, and a tide of the Saint-Malo kind (ESTIMATE constants).
- **The people:** the four passengers (from `a-particular-service.md`: the count, his nephew, the priest and
  the young woman), counted in the ship and the boat. Landed ashore, they are gone from the world.
- **Ending:** the boat back aboard with the passengers ashore: "landed unseen". The boat lost or the
  passengers not landed by first light: the level ends unfinished. "Landed and seen" waits for the French posts
  (phase 3 and 4); the shore party is the only observer ashore in this phase.

### 10. The god view and the captain's view

- **The god view:** the light (a band across the top: day, twilight, moonlit, dark), the moon's bearing and
  altitude, each vessel's lights, the shore lantern's flashes, the surf line and the water's edge, the boat's
  errand.
- **The captain's view** (`tools/deck`): its sky darkened by the light, and lights drawn as points. Small: the
  drawing of a night sea is its own work, left for a later ticket if the first pass is poor.

## Work breakdown (test-first, landing after each)

- **NB1. The sun and the moon:** `src/core/sky.ts`. Tests: Meeus's worked examples; the moon's phases of late
  1796; sunrise and sunset at Erquy on a few dates within a few minutes of a standard almanac's figure.
- **NB2. The light, and darkness in the rule of sight:** `src/weather/light.ts`, the darkness veil in
  `clarity()`, the watch's reports of the light. Tests: a ship at 1 mile seen at noon, not at midnight without a moon, seen under a full moon;
  the golden check unchanged (every level before this is by day).
- **NB3. Lights:** `Vessel.lights`, the light's rule in `seeing()`, "a light" in the sighting report, darken
  ship and show lights through the parser. Tests: a lit ship seen at 2 miles in the dark and a darkened one
  not; a light not seen at noon; the report's words.
- **NB4. The lantern signal:** the `lantern` object, the flash script, the watch counting flashes, "answer the
  signal" through the parser, the shore party seeing it. Tests: three flashes counted; the answer seen within
  range and arc and not beyond.
- **NB5. A world begun at any hour, and the fixture bay:** `WorldSetup.t`, `fixtureBay()`. Tests: the ship's
  clock reads 17:00 at the start; the tide at the start is the date's.
- **NB6. The beach and the surf:** `src/coast/beach.ts`. Tests on the fixture: the surf where the sea breaks;
  the water's edge moving out on the ebb.
- **NB7. The landing errand:** `src/orders/landing.ts`, "land" and "take off" through the parser. Tests: the
  cutter lands four and comes off; the surf too heavy and she lies off; left dry and hauled down; floating on
  the flood.
- **NB8. The level and its demo:** `landing` in the menu, the demo script above, `help landing`, the player
  guide page, the god view's layers.

## As built

- **NB1 (2026-12-16):** `src/core/sky.ts`, tested in `test/core/sky.test.ts` against Meeus's examples 12.a, 25.a
  and 47.a, the moons of late 1796, and sunrise (07:39) and sunset (16:17) by Greenwich at Erquy on 29 November.
- **NB2 (2026-12-16):** `src/weather/light.ts` (`skyLight`, `luxAt`, which spares the moon while the sun is above
  civil twilight, `nightRange`, `lightsShow`). In `src/orders/clarity.ts`: `momentOf(world)`, `lightNow(world)`
  (kept for each world in a WeakMap by moment and place), and the dark's veil in `veilTo`. `seeing()` takes
  `dark = false` to see as by day. `src/orders/sky-watch.ts`, `watchTheSky`, run in `stepWorld`: the events
  LightFailing (with the moon's bearing if she is up), DayBreaking, MoonRose and MoonSet, kept in `World.sky`.
  `known.ts` reports a thing lost in the dark (`LostToSight` with `dark: true`). Tests:
  `test/weather/light.test.ts`, `test/orders/night-sight.test.ts`, `test/orders/sky-watch.test.ts`. The golden
  check is unchanged; no level before this one reaches dusk.
- **NB3 (2026-12-16):** `Vessel.lights` ("shown" or "darkened"; left out, a ship shows them and a boat, `cls.boat`,
  does not; `showsLights`). `Target.light` (its range and height) and `Seeing.light` in `clarity.ts`; `LANTERN_RANGE`
  2½ miles. A thing seen only by its light is in sight (`clarity` is the light's), its `air` stays the dark's, so
  stages read nothing by it; the sighting is "A light, sir, ..." (`Sighted` with `light: true`). The order `{ kind:
  "lights", on }` ("darken ship", "show lights"), answered by the first lieutenant (`lightsAnswer`, `src/cli/deck.ts`),
  read by the lexicon (`readLights`), queued for the re-record. `help night` and `docs/player/night.md` are new;
  night moved there from `help sight`. Tests: `test/orders/lights.test.ts`.
- **NB4 (2026-12-16):** `src/orders/lanterns.ts`: `Lantern` (a place ashore, its height, the hour it begins and
  its count of flashes), held in `World.lanterns`. A group is the count of 1½ s flashes 5 s apart, every ten
  minutes, and none begins once the lantern has seen an answer. `watchLanterns` (in `stepWorld`, not in a
  forecast) counts the flashes seen from the deck or the masthead and reports each group when it ends:
  `ShoreLight`, "A light on the shore, sir, broad on the larboard bow. Three flashes.", then "The light again,
  sir: three flashes." `lightClarity` in `clarity.ts` is the one rule for a light seen from any eye; `seeing`
  uses it for ships' lights, and the party ashore (an eye 2 m up) for our answer. The order `{ kind:
  "show-light", count }` ("answer with one light", "show a light toward the shore"), answered by the signal
  midshipman (`showLightAnswer`, `src/cli/deck.ts`), shows the lights toward the bearing the light was last
  seen on; the party sees them within 2½ miles and 45° of that line. Read by the lexicon (`readShowLight`),
  queued for the re-record. Tests: `test/orders/lantern.test.ts`.
- **NB5 (2026-12-17):** `WorldSetup.t` (the game time the world begins at; 32 400 is 17:00) and `WorldSetup.epoch`
  (World.epoch). `src/coast/fixture-bay.ts`: `fixtureBay()`, a coast built in memory, 5 km by 4 km in 25 m cells,
  its origin Erquy's. A cove open to the north, its sandy foreshore rising 1 in 50 from datum at the beach's middle
  (`FIXTURE_BEACH`, 0, 0) to 13 m; the rocky points (`FIXTURE_POINTS`) at x = -900 (15 m, to y = 300) and x = 900
  (25 m, to y = 400), each with a reef drying 2 m for 150 m off its end; the tide Saint-Quay's four largest
  constituents, 1.9 to 11.2 m over a fortnight. `test/coast/support.ts` re-exports it. A battery (T85) adds new
  cells only. Tests: `test/coast/fixture-bay.test.ts`.
- **NB6 (2026-12-17):** `src/coast/beach.ts`: `ShorePlace` (agreed with T85: id, name, x, y, `seaward`), the list
  for `World.shorePlaces` (NB7). `breakerHeight` (the sea breaks where the depth is under its height over 0.78,
  and the surf lessens inside), `isBeach` (sand, shell or gravel that dries), `waterEdge` and `surfLine` along a
  line from seaward to the shore at a time, walked in 5 m steps and halved to 5 cm. On the fixture a 1 m sea
  breaks about 64 m outside the water's edge. Tests: `test/coast/beach.test.ts`.
- **NB7 (2026-12-17):** `src/orders/landing.ts`: `ShoreParty` (a count, names, "passengers" or "armed", and where
  they are: ship, boat or ashore at a place) in `World.shoreParties`; `World.shorePlaces`; `sendToLand(world, "land" |
  "take-off", boat, party, place)` gives the boat on the boat rope the duty "landing", stepped by `stepLanding` from
  `commandBoat`. Its stages: embarking, clearing the side (`pullOff`), pulling under muffled oars (`pull`, `MUFFLED`
  0.9) out along the place's seaward line and in, the surf judged at the surf line, beached where her bow lacks her
  laden draught, the party's work (`PER_HEAD`), hauling down after the ebb at 5 m a minute or waiting for the flood,
  shoving off, then back as a recalled boat under sail. `ground.ts` leaves a boat on the errand alone. Her report,
  `LandingReported`, waits in `World.landingsDue` until she is on the boat rope (`watchLandings`), and the first
  lieutenant passes it. The orders `land` and `take-off` (the party and the place as said, matched by `partyFor` and
  `placeFor`), answered by `landAnswer` in `src/cli/deck.ts`, read by `readLanding`, queued for the re-record. `help
  landing`, `docs/player/landing.md`. On the fixture with a calm sea the cutter pulls 1.6 km in about 28 minutes,
  lands four in a minute and a half and is alongside again an hour after she left. Tests: `test/orders/landing.test.ts`.
- **NB8 (2026-12-17):** the level `landing` (`src/cli/landing-level.ts`, `landingLevel` and `landingEpoch`; in
  `SCENARIOS` as a sailing level, so in the level menu). HMS *Pelican* (Albatross class) hove to under topsails
  three miles north of the fixture bay's cove at 16:00 on 29 November 1796 (or 7 December when a career chose the
  half moon at Jersey, by `serviceNight`), the wind west at 7 knots, the four passengers aboard, their friends'
  lantern at the head of the cove from 20:00. `World.service` (`Service` in `landing.ts`, the party and the place)
  is watched by `watchService` after `watchLandings`: `ServiceEnded` "landed" when the party is ashore and the
  boat back ("The passengers are ashore, sir, and the boat is back: landed unseen."), "not-landed" when day breaks
  with them aboard. Played to the end by `test/cli/landing-demo.test.ts`: the light goes at 16:43, she stands in
  at 19:00 and is hove to a mile off at 19:35, the light is reported at 20:00, the cutter is sent at 20:03, is lost
  to sight in the dark at 20:23 and seen again at 20:55, and is back with the report at 21:09. `help landing`
  and `docs/player/landing.md` describe the level.
- **NB9 (2026-12-17):** the god view's night and beach. The frame (`src/inspect/frame.ts`) gains, only in a level
  on a real date or with a coast, so that every other level's frames are as they were: `sky` (lux, a band: day,
  twilight, moonlit or dark, the sun's and the moon's places, how much of the moon is lit); `lanterns` (each where
  it is, lit while it flashes, answered); `beaches` (at each shore place, the water's edge and the surf line along
  lines up the beach 25 m apart, worked out again once a game minute); `coast: { tide: { height, rising } }` in T74's
  shape (the-coast.md, "Decided here" 10, which extends it at CS10); and on each vessel `lit` (her lights show) and,
  for a boat on the errand, `errand` (what, the party, the place, the stage). The page (`tools/viz`) draws them in
  one layer, "night": a band across the top coloured by the light with the sky and the tide in words, a yellow
  point on a lit vessel, each lantern (filled while it flashes, green once answered), the water's edge in sand and
  the surf in white, and the errand beside the boat. Its words and colours are pure, in `tools/viz/src/night.ts`.
  Tests: `test/inspect/night-frame.test.ts`, `test/viz/night.test.ts`. Not checked by a picture: Playwright is
  not installed in the shared `node_modules`.
- **NB10, the captain's view at night (2026-12-17, the ticket's (c)):** the captain's frame
  (`src/present/captain-frame.ts`) carries `sky` (its lux, the sun's and the moon's places, the moon's lit part)
  and `lights` (each ship's or lantern's light the deck sees by `lightClarity`: kind, offset, height, clarity), both
  only in a level on a real date. The deck page (`tools/deck`) takes the sun's direction from it (`skyVector`),
  darkens the haze, the sky, the sea and the scene's lights by the log of the sky's light (`daylight`, 0 under
  starlight, 1 from 400 lux), dims the clouds, the glitter, the light through the crests and the white water by a
  new uniform `uDay` (`sea.sun(toward, day)`), and draws the lights as yellow points of fixed size. Pure parts in
  `tools/deck/src/night.ts`. Tests: `test/present/captain-night.test.ts`, `test/deck/night.test.ts`; pictures of
  the deck at 16:00, 20:05 and at a lantern's flash a mile off the cove were looked at. Not done: the moon's disc
  and her light on the water, the stars, and the sails, which keep a little of the day's colour.
- **NB11 (2026-12-17, asked by T85 for its raid):** landing and waiting. `sendToLand(world, "land", boat, party,
  place, { wait: true })` (`Landing.wait`): landed, she shoves off and lies off outside the surf (the lying-off
  stage, with no limit) instead of coming back; when the party has gone up from the place and come down to it again
  she runs in (`BoatRunningIn { boat, place }`, significance 0, no words), takes it off and comes back, her report
  "landed, and brought off again". She has no give-up of her own: the raid recalls her if the party is lost. Not an
  order on deck. Tests in `test/orders/landing.test.ts`.
- **NB12 (2026-12-17, T89 item 1, from T87's UAT):** finding the cove (`src/orders/land-watch.ts`). The master
  answers "where is the cove?", "how does the land bear?", "where is the light?" from his reckoning
  (`whereAnswer`: a place by its name, "the beach" for the level's one place, the nearest land by the chart, the
  bearing the light was last seen on), a new ask subject `{ kind: "ask", about: "bearing", of }`, lexicon only
  (queued in the re-record). The watch reports the land (`LandSighted`, `watchTheLand`) when it is first made out
  and again when it is made out after half an hour lost to sight: rays every 5 degrees, on each the first ground
  above the water and the highest within a kilometre behind it, seen by the one rule of sight. By day at the level's
  start, three miles off; on a dark night about a kilometre off, "a dark shore against the sky, close". The guide
  says to ask the master instead of steering south by west; the demo asks.
- **NB13 (2026-12-17, T89 item 1):** the god view draws the land. The server's hello carries the coast's grid
  once (`coastGrid`, `src/inspect/coast-grid.ts`: the coast's depths in decimetres, rows from the south, placed in
  the world's plane; coarsened to 100 m blocks, each its shallowest cell with the dangers folded in, when it has
  more than 100 000 cells, as the real bay has). The page fills the ground standing above the tide in brown and
  water under two metres in pale blue (`tools/viz/src/land.ts`), redrawn when the tide changes by a tenth of a
  metre, under every other layer (the layer "the land and shoal water"). The recording written beside a game
  carries the grid in its first line, so `play.ts`'s pictures and a recording opened later draw it too. Agreed with
  the coast session as a first form of its CS10, which adds the water under the keel, what the master believes,
  the streams and where she is aground.
- **NB14 (2026-12-17, T89 item 6, from T90's UAT):** the way home on a coast. A boat coming back to the ship
  (`comeAlongside`, recalled or her errand done) with ground between her and what she makes for goes round it
  (`wayRound` in `boat-officer.ts`, `BoatOfficer.round`): her way round is laid by the master's search among the
  shoals (`shoalRoute`, CS8, a fathom under her), laid again when the ship has moved 300 m or the water to her next
  point is no longer clear, and she makes for its furthest point she can reach in clear water; the straight line is
  looked at every 15 s, and within 300 m of the ship she comes straight in. The clear-water check the landing used is
  shared (`src/orders/clear-water.ts`). T90's game `raid-cove-aground-1` played again: before, the cutter bilged on
  the rock at 21:04 and was "returning" to the end; now she comes alongside and the raid ends. Test:
  `test/orders/way-home.test.ts`, a cape across the straight way. Golden unchanged (19).
- **NB15 (2026-12-17, T89 item 6, from T90's UAT):** a boat lost on her way back is reported. A boat of ours that
  bilges on the ground is lost (`src/orders/boat-lost.ts`: `wreckBoat` from the world step on the ground's `Bilged`,
  `BoatOfficer.wrecked`; `boatLost(world, id)` for the raid's end): her officer commands her no more. The officer of
  the watch tells it at once (`BoatWrecked`) if the ship sees her, or if she is within half a mile to be heard
  (ESTIMATE); else nothing is told. Sent on a landing, her officer names the time he looks to be back (`dueBack` in
  `landing.ts`: the pull there and back at muffled oars, the party handled, half an hour more, to the next half
  hour; none for a boat told to wait), said in the first lieutenant's answer; not alongside by then she is missed
  once, by the first lieutenant (`BoatOverdue`, `watchOverdue`). The status gives a boat's landing errand while she
  is away (T90: beached, it read "standing on her course"), "and overdue" once missed, "lost on the rocks" once
  told. Found: a boat's height as a mark is her class's truck, so a cutter counts as a ship at night and is seen a
  little over half a mile on the darkest night; the heard-only case is in thick weather. Tests:
  `test/orders/boat-lost.test.ts`, and the status in `landing.test.ts`. Golden unchanged (19).
- **T89 item 2, checked (2026-12-17):** the deck at night is dark (NB10; pictures at 20:30 and 21:24 of a landing
  game at seed 4), and the god view's sky words sit at the top right clear of the panel (NB9b). The agent's games
  ran on 25328e6, before both. Nothing to mend. Found while checking: hove to and left alone for twenty hours she
  drifted ashore with no warning of the land under her lee (passed to the coordinator).
- **NB16 (2026-12-17, T89 item 5):** "land the passengers" (or "take off") given while the boat is being hoisted out
  is kept (`BoatsState.landAfter`, beside possession's `sendTo`) and carried out when she is manned (`stepBoatWork`
  calls `sendToLand`); the first lieutenant's report of her in the water says she is away, on what errand, and when
  she looks to be back. Refused then (the party gone ashore another way), she lies alongside as any boat hoisted out.
- **NB17 (2026-12-17, T89 item 3):** answering the light matters. A party landed where its friends show a light
  (`Lantern.party`) is met on the beach if the light was answered; unanswered, the friends have not come down, and it
  is met one time in three by the boat's dice (`MET_UNANNOUNCED`, ESTIMATE). `ShoreParty.met` keeps it for phase 5;
  her officer's report and the level's end say it ("landed unseen, but no one met them on the beach"). A party with
  no light of its own (the raid) is told nothing of meeting.
- **NB18 (2026-12-17, T89 item 4):** the surf and the stay vary. The landing level's swell is drawn by the seed on a
  stream of its own (`landingSwell`, `seedFor(..., "landing:swell")`, so no other chance in the game moves): the sea
  at four is set so that, going down to the wind's own (`stepSea`, six hours), it is 0.3 to 1.9 m at eight; over
  1.5 m about one night in six (seed 1 is one), stern-first about half, light the rest, and lower still toward
  midnight. The first lieutenant says what surf to expect with the aye aye (`surfWarning` in `deck.ts`). Each
  passenger with his baggage takes three minutes over the bows (`PER_HEAD.passengers` 180 s): on the falling tide of
  the level's night she lies dry four to seven minutes and is hauled down, landing before half past ten. The demo
  plays seed 6, a light night. Golden: the landing changes (its seed 1 is a heavy night).
- **NB19 (2026-12-17, 4b's finding 1):** a place reached still afloat. 4b set a place 1 to 3 m above datum, and near
  high water the boat pulled on at it for hours. Within 10 m of the place she goes on in along its line until her
  keel takes the ground; still afloat 500 m past it (`INLAND_MOST`), she lands the party from where she lies, held on
  her oars (`Landing.afloat`, told in her officer's report). 4b's finding 2 (a cutter stuck on drying rock standing
  out) no longer reproduces and was withdrawn by 4b.
- **NB21 (2026-12-17, from 4b's raid-night anchored at seed 1):** a boat of ours held aground more than half a
  metre short lies where she is until the water rises to her; her officer looks for no way home meanwhile (a way
  round that could not be laid from the ground was searched for again every step, and the game ran about fifty
  times slower). With the ship riding to an anchor or fast aground (`lyingFast`), neither the first lieutenant's
  offer to heave to for a boat coming back (R8) nor the master's way-on-for-boat is raised: she lies where the boat
  can come to her. Tests: `test/orders/way-home.test.ts`.
- **NB20 (2026-12-17, from 4b's raid-night at seed 1):** beating home on a coast. The straight line from the cove to
  the ship was clear, so no way round was laid, but she had to beat, and her tack took her off it onto rock; held 8 cm
  short she bore her whole weight (a light boat's in a few centimetres) and bilged. Now a boat whose way home lies to
  windward, with ground within 400 m along either tack (`oarsHome` in `boat-officer.ts`, `BoatOfficer.homeOars`),
  takes to her oars and pulls along the clear line (or the way round), making sail again within 300 m of the ship or
  once the way is off the wind. A boat of ours touching and held no more than half a metre short (`SHOVE_MOST` in
  `ground.ts`) is shoved off by her people toward the nearest water she floats in (`shoveOff`), and does not bilge
  while they can. 4b's game played again: she pulls home and is alongside at 21:07. Tests: the reef channel in
  `test/orders/way-home.test.ts`.
- **What differs from the plan:** the level is on the fixture bay, not Erquy's beach on the real bay (the
  ticket's "playable on the fixture bay"; Decided here, 7, waits for the coast's lookups on the real chart). The
  wind is west, not south-west. The night is the one named, not the one beside it with a rising tide (Decided
  here, 13). The demo's second run (the boat left dry) is in `test/orders/landing.test.ts`, not in the demo.
- **What differs from the plan (NB3 to NB7):** the thicker veil counts, not the sum (model 3). "Answer the signal" was already
  the flag signal's answer; it is the lantern's only while a light ashore waits for an answer (Decided here, 9).

## Decided here (for the user to overrule)

1. **How far a ship is seen at night:** about 6 cables on a dark night, a mile and a quarter under a quarter
   moon, two and a half miles under a full moon (model 3). These set the whole feel of night play.
2. **Lights:** a lantern seen at two and a half miles; a ship darkened shows nothing; a light shows nothing of
   the ship behind it (model 3).
3. **The signal:** three flashes repeated every ten minutes until answered; the answer one light aimed at the
   shore (model 5, after Biville 1803).
4. **The surf:** a boat runs in under 0.6 m, runs in with a chance of broaching up to 1.5 m, and lies off
   above it (model 7).
5. **The night of the landing:** the dark of the moon, 29 November 1796 (model 9; see 13). The interlude's choice of nights (dark against half moon) is mission 2's, later.
6. **A world may start at any hour** (`WorldSetup.t`), the ship's clock reading from it; game time 0 stays
   08:00 of the level's first day.
7. **Erquy's beach** on the real bay for the level; the fixture bay for the tests.
8. **Act 1's dilemma** (a coast-guard boat sighting the boat) is left to phase 4, with the French patrols: in
   this phase the night holds no enemy.
9. **"Answer the signal"** shows one light toward the shore while a light ashore has been seen and not answered;
   otherwise it answers a flag signal, as it did. "Answer with one light" and "show a light toward the shore"
   always mean the lantern. The answer is aimed at the bearing the light was last seen on, and seen within 45°
   of it (ESTIMATE).
10. **Surf too heavy:** over 1.5 m the boat lies off ten minutes to see if it eases, then brings the party back to
    the ship; she does not wait off the beach for orders that cannot reach her at night.
11. **What the ship knows:** nothing of the boat's work at the beach is told while it happens (dark, and a mile
    off); her officer's report is passed by the first lieutenant when she is alongside.
12. **The party in the world** is `ShoreParty`, not `Party` (the work parties of `parties.ts` hold that name).
13. **The tide on the night (NB8):** the plan asked for the night beside the dark of the moon whose tide rises at
    20:00. On the fixture bay's tide (Saint-Quay's constants) high water falls between 18:00 and 20:00 on every
    night from 25 November to 3 December, so no such night exists near the new moon. The named night is kept;
    high water is about 18:30, and the tide falls while the boat is in, which is the danger the beach is built
    for. The other way, a later landing hour on the flood, would put the boat on the beach after midnight.

14. **T89's defaults (the coordinator, 2026-12-17, from T87's UAT), taken as the ticket gives them:** the master
    answers where the cove lies from his reckoning and the land is reported when made out (NB12); the god view
    draws the land (a first form of the coast's CS10, at the coast session's asking); answering the light matters;
    the surf varies by seed and the boat may stay long enough on the beach to dry out; "land the passengers" given
    while the boat is hoisted out is kept; a boat lost on her way back is reported.
15. **The land at night is seen by the one rule of sight (NB12):** no more readily for its height than a ship, so on
    a dark night it is made out about a kilometre off. A high coast standing against the sky further off is not
    modelled.
16. **A boat lost, and missed (NB15):** a boat that bilges is lost outright; she is not refloated and her people
    are not saved (a later piece may give them a swim ashore or a rescue). She is heard to strike half a mile off,
    by night or day (ESTIMATE). Her officer's time is the pull at the reckoned muffled speed (two and a half knots,
    times 0.9) there and back, the party handled, and half an hour more for the beach and the surf, to the next
    half hour; she is missed once, at that time, by the first lieutenant. A boat told to wait for her party names
    no time and is never missed.
17. **The friends' light answered (NB17):** answered before the party steps ashore, the friends are on the beach;
    they need no time to come down. Unanswered, the party is met one time in three (ESTIMATE). The count of lights
    in the answer is not checked. Whether an unmet party comes to harm is phase 5's.
18. **The swell and the stay (NB18):** the swell is the level's, not the world's: other levels keep their sea. It
    is steady through the night apart from going down with the wind's; no new swell comes in. Three minutes a head
    for passengers with baggage (ESTIMATE); the same at the ship's side.
19. **A boat beating home on a coast (NB20):** oars when ground lies within 400 m along either tack (ESTIMATE);
    shoved off by hand at 0.15 m/s while she lacks half a metre or less (ESTIMATE), and not bilged meanwhile. A boat
    pulling makes sail again within 300 m of the ship, where the final approach is under sail as before.

## The user's decisions on the landing (interview E2, 2026-12-17, 18:00; through the coordinator)

1. **A heavy night, surf over a metre and a half:** the captain chooses. He waits for the next night, at a
   day's cost to the week, or sends the boat into the surf at a seeded risk to the men, the boat and the
   passengers.
2. **Finding the cove is the captain's work at the chart:** dead reckoning, the lead, and the bottom's
   nature matched against the period chart's soundings. The master's answer to "where is the cove?" is an
   estimate from his reckoning, with its drift, and is not good enough to steer straight in. To build, after
   mission 2 is joined into the career (`mission-2-joined.md`): a period chart of the landing's bay with
   soundings and bottoms (21's `ChartSpec.soundings`, denser near the cove); the lead's casts pencilled with
   the arming's bottom; a seeded landfall error of a mile or two in the master's reckoning at the start, with
   the drift on top; and a new order, "take a departure from here", moving his reckoning to the captain's
   fix. A fair test is played from the deck and the chart with the god view closed.
3. **The level opens with written orders** (T93, built): the orders from Captain d'Auvergne, `orders` to
   read them again, the aim of the moment in the status, and the first lieutenant's reminder of the next
   step after twenty quiet minutes (`src/orders/level-orders.ts`, `landing-aims.ts`).

## The landing at the chart, as built (overnight 2026-12-17)

- **The landfall error** (`landfall` in `src/cli/landing-level.ts`): the master's reckoning begins a mile to two
  miles from where she is, at a bearing drawn by the seed apart from every other chance (`landing:landfall`,
  `pickup:landfall`); his departure is that point. The written orders, the first lieutenant's reminders and
  "where is the cove?" all give the cove from his reckoning, and "make for the cove" steers for it by the same.
- **Taking a departure** (`src/orders/departure.ts`, intent `departure`): "take a departure: the cove bears south,
  two miles", two bearings crossed ("the west point bears southwest, the east point southeast"; no fix if the lines
  cross under 30 degrees), or "our position is 48 41.5 N 2 28.3 W". The master sets his reckoning and its departure
  there and says how far that moves her. The two points at the cove's mouth are places in the orders (`COVE_PLACES`),
  marks the captain may take bearings of, and "where is the west point?" is answered for them. Places in the parse
  context carry `place: true`, so "where is the cove?" is a question, not "what is she?". The command fixture's
  departure groups carry their places themselves (`Group.places`): added to the shared context they would have
  changed every recorded Jev question. Waiting for the paid re-record (`rerecord-queue.md`).
- **The night orders** (`src/orders/night-orders.ts`, in every level): while the captain is below or on his way
  down, the officer of the watch sends for him (`CaptainCalled`, significance 3, so the clock stops at any rate)
  for a shore light first seen, a sail or a ship's light sighted, the land made out, a cast at ten fathoms or less
  (again for each two fathoms more), the wind two points round or a force up from what he had on deck as he went
  down, a boat alongside or overdue. Each once for each time he goes below. `night orders` (a typed command) reads
  them. Choosing them by order ("call me if we shoal to fifteen fathoms") is not built: it would be a new intent
  for the re-record (question below).

- **The bay's soundings and bottom** (`src/coast/fixture-bay.ts`): the grid now reaches seven kilometres out and three
  and a half either side, so the landing's start is on it. Seaward of 1800 m the bottom goes on falling, past the
  lead's twenty fathoms at about 2900 m, to 55 m: she comes into soundings about a mile and a half off. The bottom:
  mud in the offing (past about 3000 m), gravel within 450 m of either point's end, shell east of the cove's line
  outside its mouth, sand elsewhere and in the cove. The arming and the depth together tell how far out she is and
  on which side of the cove. The period chart of it waits on 21's `ChartSpec.soundings`.
- **The casts' bottom** in the chart frame (`casts[].bottom`, `BOTTOM_NOTATION` in `src/present/chart-frame.ts`): s,
  m, sh, g, r, or null; `chart` below lists the last eight casts at the terminal.

### Decided here, overnight 2026-12-17 (the coordinator's defaults, for the user to overrule)

1. **The captain's fix** is given three ways: a place's bearing and distance, two bearings crossed, or a latitude
   and longitude. A fix taken by clicking the chart page is 21's, sending the position form.
2. **The night orders' defaults** are those above. Q: should the captain set them by order ("call me if ...")?
   Recommended: yes, later, as one intent with the call-fors and the depth.
3. **The landfall error** is one to two miles at any bearing, the same for the same seed.
4. **The bay's bottom pattern** is as above: invented, not Erquy's real ground, which the Saint-Brieuc coast has.
5. **The captain's chart of the bay** (`COVE_CHART` in `src/cli/landing-level.ts`, 21's `ChartSpec`), for the
   landing and the pickup only: a period survey in blocks of 100 m, laid down 40 m east and 45 m south of true,
   sounded every four cables in the offing and every two within three kilometres of the cove's approaches. The
   anchorage and the raid keep the bay's own soundings, so their routes and tests are unchanged.
6. **The master's doubt of his reckoning** (the coordinator's follow-up, 2026-12-17; `doubtOf` in
   `src/orders/dead-reckoning.ts`): the bound he says aloud, never worked from the truth. He allows two miles at the
   landfall from Jersey (the most it can be out), a cable at a fix or a position off the chart, a cable and a tenth of
   the distance at a bearing and distance; then a twentieth of the distance run by the log and 0.2 knots of an unknown
   set for every hour (both ESTIMATES). Said at the opening, with "what's our position?" and with "where is ...?" on a
   coast, and sent as `PovFrame.reckoned.doubt` (m) for the deck's band round the charted shore.

## Questions for the user (for the interview)

These are the choices above that most change the game:
1. Night ranges (Decided 1): darker, so the sloop can creep close unseen, or lighter, so night is less
   different from day?
2. The surf (Decided 4): should a landing in heavy surf be possible at a risk, or simply refused by the boat's
   officer?
3. Act 1's enemy (Decided 8): is the landing without a patrol enough to be fun as a level on its own, or should
   a coast-guard boat come in this phase?
