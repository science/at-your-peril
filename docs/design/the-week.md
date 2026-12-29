# The Week: Days on the Chart, the French Attention, Patrols and Temptations

Phase 4 of mission 2 (`a-particular-service.md`, act 2; ticket T88). Between the landing (act 1, built in
`night-and-boats.md`) and the pickup (act 3, phase 5), the *Pelican* has six days to draw the French authorities'
eyes away from the cove below the cape at Erquy. This plan makes those six days a game: a day at a time on the
chart, each morning a choice, a few episodes played in full and the rest done by the officers and reported, the
French attention moving district by district, an alarm the player can see spreading along the headlands and race,
patrols afloat, a warship that may come out, and the temptations the orders forbid.

Status: plan, written 2026-12-17 on the user's direction through the coordinating session (protocol item 11), the
user away for the evening. The choices below marked "Decided here" are the recommended answers, taken so that
the work could go on; each is sent to the coordinating session for the interview, and any may be overruled.

## Target

At the end of this phase, `npm start the-week` (and the career's mission 2 after the landing) plays the six days:
- each morning at eight the first lieutenant and the master lay the day before the captain: the weather, what is
  known of the coast, and the choices; the captain chooses where she goes and what she does, and whether he
  takes her in himself or leaves it to his officers;
- a day left to the officers is resolved by the dice, weighted by the ship, her people, the weather and the
  French attention, and reported in their words that evening;
- a day taken in hand is an episode played in full in the simulation, from the week's state (the date, the
  hour, the weather, the alarm, the patrols), and what came of it is read back into the week;
- the French attention, kept by district and never shown as a number, rises with every raid and every
  sighting and drifts back on quiet days; the player learns of it only as a captain would;
- an alarm, once given, spreads from post to post along the coast by smoke and flags by day, by fire and bells
  by night, slower in thick weather, and a battery it reaches is alarmed; in an episode the smoke stands on the
  headlands, and a ship that is quick reaches the next battery before the word does;
- patrols in the classes already built (the lugger, the chasse-marée, the gun-brig) keep each district, more of
  them where the attention is high; a corvette may come out of Saint-Malo when the coast is roused, and a frigate
  later;
- temptations, drawn for each week: a coaster convoy under a corvette's guard, a privateer at anchor, a gun-boat
  at her moorings;
- on the morning of the seventh day the week ends, and what it leaves (the attention at the cove above all) is
  what the pickup (phase 5) will meet.

### Demo script (the acceptance test, `test/cli/week-demo.test.ts`)

1. `npm start the-week`. The morning of 30 November 1796, the *Pelican* in the offing out of sight of the land,
   the passengers landed the night before. The first lieutenant's morning report: the weather (a moderate breeze
   from the west-south-west), the ship (all well), what is known ("Nothing yet from the shore, sir"). The choices:
   lie in the offing; show herself off a district; look into a harbour; raid a battery; and, once known, the
   temptations.
2. Day 1: "Show her off Bréhat" (far to the west of the cove), left to the officers. The evening report: she
   stood in off the island at noon, was seen, and the smoke went up on the Bréhat post and along the coast.
3. Day 2: "Look into Saint-Quay roads", left to the officers. The report: two coasters and a privateer lugger at
   anchor under the battery; a fisherman says soldiers marched through Paimpol the day before, westward. (The
   attention went west.)
4. Day 3: "Raid the battery on the Pointe du Roselier", taken in hand: an episode in the simulation, the ship
   standing in at dawn under the point, the battery alarmed by the smoke already passed along from Saint-Quay
   (the race lost), firing; the captain hauls off. Read back: the battery stands, two men wounded.
5. Day 4: the weather turns north-north-west, a lee shore. "Lie in the offing", the master's choice: she claws
   off and keeps the sea.
6. Day 5: "Cut out the privateer in Saint-Quay roads", left to the officers: the boats take her; the noise is in
   the west.
7. Day 6: "Lie in the offing", out of sight, closing the cove by evening.
8. The morning of the seventh day: the week's report: what was done, what it cost, and the word on the coast (in
   the officers' words, never the numbers). The attention at Erquy low: the pickup will find the cove quiet.

## What exists today

- **The career and its scenes** (`src/exercise/career.ts`, `scenes.ts`, `interlude.ts`, `jersey.ts`): a scene is a
  script of paragraphs and numbered choices, played by `career-flow.ts` and `play-career.ts`. Mission 2's
  opening scenes (Jersey, the passengers, the council) are built; mission 2 itself has no level in
  `MISSIONS`.
- **The working-up board** (`src/exercise/board.ts`): several stations on one sea, days that end, the wind of each
  day drawn by its seed (`dayWind`). The nearest thing to a day-turn, but on one small sea and one game.
- **The landing** (`night-and-boats.md`, NB1 to NB10): night, lights, lanterns, the landing errand, the `landing`
  level on the fixture bay.
- **The batteries** (`batteries.md`, T85, being built in the batteries worktree): a battery as a gun platform,
  its commander, the furnace and heated shot, fire aboard, the raid as beats, the `raid` level on Erquy. Its
  commander is "alarmed ... when the alarm reaches him from along the coast (phase 4)": this plan supplies that.
- **The coast** (`the-coast.md`, T74, being built): land, depth, tide, grounding, the lead, the master's warning
  of shoal water (CS7), and the real bay's grid (`loadCoast("saint-brieuc")` in `src/cli/coast-file.ts`, 58 by 49 km
  at 50 m, origin 48.7 N 2.65 W); only the period chart's distortions (CS9) are to come.
- **Ships and commanders:** the lugger, chasse-marée and gun-brig with coded commanders from the first command
  (`src/orders/convoy.ts`, the escorts), the Albatross (a French corvette of sixteen guns in this plan), the
  Thames frigate, the opposing captain's coded rules (`the-opposing-captain.md`).
- **The chart table** (`the-chart-table.md`): going below, the master's reckoning, the chart as paper with pencil
  marks, drawn in the deck page.

## The models

### 1. The week's state (`src/exercise/week.ts`)

Kept in the career save while mission 2 is under way (`Career.week`), so that a week may be left and taken up
again a day at a time, and plain data (no world inside it):
- `day` (1 to 6; day 1 is 30 November 1796, the day after the landing), and the hour of the day's choice (08:00);
- `ship`: where she is (a station, below), her people (fit, wounded, killed), her boats, her powder and shot, her
  damage as the week has it (a few words and numbers, not the simulation's state);
- `weather`: the week's winds drawn at its start by its seed (model 6), each day's wind and sea;
- `attention`: a number for each district, hidden (model 3);
- `alarm`: the posts, and for each the time it was alarmed this day, if it was (model 4);
- `targets`: each battery, post, harbour and vessel the week knows of, with its state (standing, alarmed, spiked
  until, destroyed; at anchor, taken, sailed) and whether the ship knows of it;
- `patrols` and `warship` (model 5); `temptations` (model 7);
- `known`: what the captain has learned, as items with the day and how (model 8);
- `log`: each day's choice, how it was done (in hand or reported) and what came of it, for the report at the end.

### 2. The bay as the week sees it: districts and stations (`src/exercise/week-bay.ts`)

Six districts along the bay, west to east, each a stretch of coast with its posts, batteries and harbours, at
their real places (T74's `PLACES` ids; latitude and longitude, placed on the real bay's grid):
- **Bréhat:** the island and its passages; batteries on the island; a lookout post.
- **Saint-Quay:** Paimpol to Saint-Quay; the roads among the rocks; a battery over the roads; a post on the
  Pointe de Plouézec.
- **Saint-Brieuc:** the head of the bay; the battery on the Pointe du Roselier; the harbour of Le Légué full of
  coasters; the district's commandant and its troops.
- **Erquy:** the cove (the landing place), the cape and its batteries (T85's raid level).
- **Fréhel:** Cap Fréhel's post, Fort-la-Latte.
- **Saint-Cast:** the bay and its guard.

And **stations**, where the ship may be at the end of a day: the offing (out of sight of the land, north of the
bay) and, off each district, close in or standing off. A day's passage between stations takes the hours the
master reckons from the distance and the day's wind (model 6); a station too far to reach by the evening is not
offered.

Decided here (1): **six districts,** the bay's real towns. The cuts the mission plan allows (two districts) are
kept in hand.

### 3. The French attention (hidden)

For each district a number from 0 (no one looking) to 1 (troops on every beach): `attention`.
- **What raises it:** the ship seen close in by day (0.05), seen off a district at night (0.03), a raid on a
  battery or a post (0.3, 0.4 if it was destroyed), a vessel taken or burned in a harbour (0.2), a fight afloat
  (0.2), a man taken prisoner (0.3), a boat or men seen on a beach (0.4). ESTIMATES, the plan's to tune.
- **Where it goes:** the district itself takes it whole, its neighbours a third, the districts beyond a ninth: a
  raid draws troops toward it, and the commandant at Saint-Brieuc moves his men to where the noise was.
- **The cove's own measure:** the attention at Erquy is the one the mission is about. Raids near the cove raise
  it most; raids far off draw troops away from it, so a raid in Bréhat lowers Erquy's attention by a tenth of what
  it adds at Bréhat (the troops have gone west). Decided here (2).
- **Days of quiet** let it drift back toward its resting level (0.2, the coast's ordinary watch since Smith's
  raid in March) by half each day with nothing done there.
- **What it does:** it sets the patrols' numbers and vigilance in that district (model 5), how soon a battery
  there is manned when alarmed, the chance a landing there is seen, the troops' march to a beach, and at the end
  the danger at the cove for the pickup.
- **Never shown:** no report, letter, status or god view says the number (the user's rule for par, 2026-12-11,
  applied here). The god view shows it as a shade on the chart, for UAT only (model 10).

### 4. The alarm along the coast (`src/orders/alarm.ts`)

The posts (vigies) on the headlands, each with its place, its height, and its neighbours along the coast:
Bréhat, the Pointe de Plouézec, Saint-Quay, the Pointe du Roselier, the Cap d'Erquy, Cap Fréhel and Saint-Cast.
- **Given:** a post or a battery that sees a British ship of war close in by day, or a raid, or a vessel taken,
  gives the alarm at that moment (a battery alarmed by T85's commander gives it too).
- **Passed:** each post that has it passes it to its neighbours after a delay: by day by smoke and flags, 10 to
  25 minutes a hop (drawn on the week's dice for each hop); by night by fire, 20 to 45 minutes; in thick weather
  (`world.visibility` under a mile) by bells and a mounted messenger, an hour for each 10 km. Decided here (3).
- **What it does:** a post alarmed alarms the batteries of its district (their commanders, T85's `BatteryAlarmed`
  "from along the coast"); in the week it raises the district's attention (model 3) by a little (0.05) and sends
  the district's patrols out.
- **Seen:** in an episode, an alarmed post shows smoke by day (a column on the headland, seen by the rule of
  sight like any mark) or a fire by night (a light, NB3's rule); the officer of the watch reports it ("Smoke on
  the Cap d'Erquy, sir. They've seen us."). In a reported day the officers' report says what they saw of it.
- **Raced:** a ship that raids two batteries in a day finds the second alarmed or not by whether the word has
  come there first. That is the race.
- **In the world:** `World.alarm` (posts, each `alarmedAt?`), stepped in `stepWorld`; a level that has no posts
  has none, and changes nothing.

### 5. Patrols and the warship

- **The patrols:** in each district, by its attention, from none to three craft: the customs boat (a cutter-rigged
  boat: the jolly boat's class under sail is too small; the chasse-marée, unarmed), an armed lugger, a gun-brig.
  Each keeps her district's coast by day and lies in harbour by night unless the attention is high. Decided here
  (4): the classes already built; no new class.
- **Their commanders** (coded, after the escorts of the first command): on sighting a British ship of war, a
  patrol craft runs for the nearest battery's guns and gives the alarm; she fights only a boat, or a ship she can
  plainly beat (none she will meet). On sighting the ship's boats at night (the landing, the pickup, a cutting
  out) she closes and fires, and gives the alarm.
- **In the week:** each patrol is a line of state (where she is, out or in harbour), stepped each day. A reported
  day meets them by the dice; an episode places them in the world as vessels.
- **The warship:** when the attention summed over the districts passes 1.5 (ESTIMATE), a corvette of sixteen guns
  (the Albatross class under French colours, after the *Étourdie* that lay at Erquy in March 1796) sails from
  Saint-Malo the next morning, and searches the districts where the noise was most recent. Past 2.5, a frigate
  (the Thames class) is ordered round from Brest and arrives two days later. The orders: avoid her unless clearly
  inferior; a corvette of sixteen is an even fight, so forbidden, and the first lieutenant says so when she is
  sighted. Meeting her is an episode, played in full or avoided by the officers (who keep away if they can).
  Decided here (5).

### 6. The weather of the week

The week's winds drawn at its start by its seed, a day at a time with persistence: the wind of each day near the
last (a shift of up to two points most days, a change of quarter one day in four), its force from 2 to 6, the
season's mean from the west-south-west (late November in the Channel's mouth). One day in the week (by the dice)
may bring a blow from the north-west to the north-east: a lee shore on this coast. That day the master advises
the offing, and a choice to stand in is questioned ("With the wind where it is, sir, I'd keep her off the land
today"). A westerly of force 6 blows her off station: a station east of the head of the bay cannot be reached
from the west that day. Decided here (6). In about half the weeks with a blow it is a westerly gale along the coast instead,
when the cove under the land is shelter and the morning offers riding it out at anchor there
(`mission-2-joined.md`, J4). **A week of three choices has neither blow** (the user, 2026-12-29; T278): the ordinary wind of its seed blows on that day (`the-week-in-three.md`, "No gale").

### 7. Temptations

Drawn for each week by its seed, from:
- a convoy of coasters in a bay under a corvette's guard (Le Légué or Erquy);
- a privateer lugger at anchor (Saint-Quay roads or the lee of Bréhat);
- a gun-boat (the gun-brig) at her moorings under a battery.
Each is learned of by looking into its harbour, by a fisherman or by a prize's papers. Taking one is noise in its
district (model 3), prize money in the career's ledger, and a risk to men and boats. The orders allow a gun-boat
or an armed lugger (clearly inferior) and forbid the corvette; the first lieutenant says so if the captain chooses
the convoy guarded by her.

### 8. What the captain learns

Never the numbers. Items, each with the day and the way it came:
- a fisherman questioned (a district's attention, in words: "soldiers through Paimpol yesterday, going west");
- a coaster's master taken (the patrols, the warship's sailing);
- papers in a prize (a battery's guns, a convoy's sailing);
- troops seen on the roads from the masthead (a district's attention, when close in by day);
- smoke on the headlands (the alarm, seen);
- the agents' own news: none in this phase (they have no way to send it until the pickup).
The morning report gives the new items, and the choices that rest on them (a temptation once known).

### 9. The day: the morning's choice, and how it is done (`src/exercise/week.ts`, `src/cli/week-flow.ts`)

(Since T260 a choice is two days' work: "Three choices", below.)

Each morning at eight is a scene (`scenes.ts`): the first lieutenant's report of the ship, the master's of the
weather and the passages, the news; then the choices (by place on the chart of the bay since T227, and no longer one
numbered list: `the-council.md`, C1; `week-chart.ts`):
- lie in the offing (rest: wounded mend, repairs, the attention drifts);
- show herself off a district (a feint: seen, noise without a fight);
- look into a harbour (learn what lies there; be seen);
- raid a battery or a post, by the ship's guns or by a landing party (T85's beats);
- take a temptation once known;
- and, when she is sighted, avoid the warship or (against orders) engage.
Each choice then asks how: "I'll take her in myself" (an episode played in full) or "Carry on, Mr Ashby" (reported).
Only choices that have a level to play them in full offer the first; the others are reported. Decided here (7):
a choice in the scene, as the council is, not an order through the parser: the day's choice is the game's
control, like the working-up board's stations; the orders inside an episode go through the parser as ever.

- **Reported:** resolved by the week's dice (its own `Rng`, from the week's seed and the day), weighted by the
  ship's people and boats, the weather, the target's state, the district's attention and the patrols. Each kind
  of choice has a small table of outcomes with their chances and costs (ESTIMATES, the plan's to tune), and the
  officers' report in their words that evening.
- **In full:** an episode level built from the week: the date (the epoch of day n), the hour, the weather, the
  ship's state, the alarm and the posts, the patrols in her district, the target. Played in the same session; when
  it ends (the officers' "the day's work is done", the target taken or abandoned, or the captain's "carry on"),
  what came of it is read back into the week (`EpisodeResult`: men, boats, damage, targets' states, what was
  seen, the alarm given). Episodes built in this phase: showing her off a district, looking into a harbour, and
  meeting the warship; the raid on Erquy's battery comes from T85's `raid` level; the others are reported until
  their levels exist.

### 10. The god view and the chart

- **The day-turn on the chart:** the captain's chart (`the-chart-table.md`) shows the bay with the week's track,
  each day's station, and what he knows (targets, temptations, the smoke seen), in pencil. The god view adds, for
  UAT only, the attention as a shade on each district and the alarm's posts, lit when alarmed.
- In an episode the god view draws the posts and the alarm's spread as it goes.

### 11. The level and the career

- **`the-week`** (`src/cli/scenarios.ts`, kind "career"): the six days from the morning after the landing, on
  default choices for the landing (landed unseen); for UAT and the demo.
- **In the career:** mission 2's level plays the landing, then the week, then (phase 5) the pickup; until phase 5,
  the week ends the mission with a report and no outcome for the ledger beyond its costs. Decided here (8).

## Work breakdown (test-first, landing after each)

- **WK1. The week's state and its dice:** `src/exercise/week.ts` (`Week`, `createWeek(seed, from)`,
  `dayOf`), the weather of the week (model 6). Tests: a week drawn the same by the same seed; one lee-shore day
  at most; the date of each day.
- **WK2. The bay's districts and stations:** `src/exercise/week-bay.ts` (model 2), passages by distance and wind.
  Tests: the offing to Bréhat takes a forenoon with an easterly and most of the day beating to it in a westerly; a
  station out of reach not offered.
- **WK3. The attention:** model 3, raised, spread and drifting. Tests: a raid at Bréhat raises Bréhat most and
  lowers Erquy a little; three quiet days bring it back to rest.
- **WK4. The alarm in the world:** `src/orders/alarm.ts`, `World.alarm`, posts passing it by day, night and fog;
  smoke and fire seen; the battery alarmed from along the coast (agreed with T85). Tests: the hop's time by day,
  by night, in fog; a battery two posts away alarmed in under an hour by day.
- **WK5. The morning and the reported day:** the scene, the choices, the outcomes' tables, the evening report.
  Tests: each choice reported; the words; the log.
- **WK6. Patrols and the warship:** model 5, in the week and placed in an episode. Tests: more patrols where the
  attention is high; the corvette sails past 1.5; a patrol craft runs for a battery and gives the alarm.
- **WK7. Episodes in full:** the level built from the week (showing her off, looking into a harbour, the warship),
  read back. Tests: an episode's result changes the week as its report would.
- **WK8. Temptations and what the captain learns:** models 7 and 8.
- **WK9. The level, the demo script and the career:** `the-week`, `test/cli/week-demo.test.ts`, mission 2's
  level; help and the player guide (`docs/player/the-week.md`).
- **WK10. The god view and the chart:** model 10.

## What this asks of the other sessions

- **T85 (batteries, at-your-peril-4b), agreed 2026-12-17:**
  - `src/orders/alarm.ts` and `World.alarm?: { posts: Post[] }`, a Post `{ id, name, x, y, height, district,
    neighbours, alarmedAt?, by?: "smoke" | "fire" | "bells" }`, as above.
  - `Battery.district?: string`, added by T85. Once alarm.ts is on main, T85's commander reads
    `alarmReached(world, battery)` and raises its own `BatteryAlarmed` with `why: "coast"`; the words differ by `why`.
  - The other way: the week's step watches `BatteryAlarmed` events and gives the alarm to the battery's district post,
    skipping those with `why === "coast"` (no echo). T85's code is unchanged for it.
  - The raid read back: `raidResult(world): RaidResult | null` from `src/orders/raid-ashore.ts` (T85's BA9):
    `{ battery, state: "standing" | "spiked" | "destroyed", spikedUntil?, killed, wounded, missing, boatsLost }`;
    until then `World.raid`.
  - The batteries' ids, kept by T85 if it puts them in data: "erquy", "roselier", "saint-quay", "brehat", "la-latte".
- **T74 (the coast, at-your-peril-21), agreed 2026-12-17:** T74 owns the named places, `src/coast/places.ts`
  (`Place { id, name, lat, lon }`, `PLACES`, `placeAt(world, id)`), with the ids brehat, plouezec, saint-quay,
  roselier, saint-brieuc, le-legue, binic, dahouet, erquy, cap-erquy, frehel, fort-la-latte, saint-cast; until it
  lands, `week-bay.ts` keeps the same ids and figures. A post's height above the sea is `-chartedDepth(world, pt)`
  less 6.49 m (mean sea level above chart datum at Saint-Quay). Episodes are played on the real bay.

## As built

- **WK1 (2026-12-17):** `src/exercise/week.ts`: `Week { seed, day, weather }`, `createWeek(seed)`, `dayEpoch(day)`
  (day 1 is 30 November 1796 at Erquy's 08:00, 08:10 Greenwich), `WEEK_DAYS` 6, `isLeeShore(from)` (north-west to
  north-east), and the week's weather drawn by its own `Rng`: the first day within two points of west-south-west at
  force 3 or 4; each day after within two points of the last, a quarter round one day in four, its force a step at
  most, 2 to 6; in about half the weeks a blow of force 6 from the north-west to the north-east on one of days 2 to
  5, and no other day onshore (a wind that would be is turned about). Tests: `test/exercise/week.test.ts`.
- **WK2 (2026-12-17):** `src/exercise/week-bay.ts`: `DISTRICTS` (six, west to east, each with its post, batteries,
  harbours by T74's place ids, and its station off it), `OFFING` (over fifteen miles from every post), `Station`,
  `stationAt`, `passageLine`, and the master's reckoning `passageHours(from, to, weather)`: free at her speed for the
  force (ESTIMATE, a brig-sloop under working sail, 2 to 7 knots), and within six points of the wind making good 0.4
  of it by tacking; `DAY_HOURS` 8.5 (eight in the morning to the light going) and `reachable(from, weather)`. The plan
  said the offing to Bréhat takes a forenoon in a westerly; Bréhat lies west-south-west of the offing, so that is a
  beat of about seven and a half hours at force 4, and the forenoon is with an easterly (about three). Tests:
  `test/exercise/week-bay.test.ts`.
- **WK3 (2026-12-17):** `src/exercise/week-attention.ts`: `Attention` (a number for each district), `REST` 0.2,
  `NOISE` (the plan's figures by kind, and 0.05 for the alarm given at a district's post), `raise(att, where, noise)`
  (whole where it is made, a third beside it, a ninth two districts off; made two or more districts from Erquy's, the
  cove's district loses a tenth of it, so a noise exactly two off raises Erquy by a ninth and lowers it by a tenth, a
  little net), `quietDay(att, busy)` (half way back to rest where nothing was done) and `roused(att)` (the sum, for the
  warship, model 5). Nothing reads it yet. Tests: `test/exercise/week-attention.test.ts`.
- **WK4, the alarm passed (2026-12-17):** `src/orders/alarm.ts`: `World.alarm` (`AlarmState`: the posts and the hops
  on their way), `createAlarm(world)` (the seven posts west to east from T74's places, each with its district,
  `POST_DISTRICT`, and its neighbours; its height from the chart less mean sea level, 0 with no coast),
  `giveAlarm(world, post)` (once only; it draws the hops to its neighbours: by day 10 to 25 minutes, by night 20 to
  45, in thick weather under a mile an hour for each 10 km, each from a stream of its own by `seedFor`, so the world's
  dice are untouched), `alarmReached(world, battery)` for T85's commander, and `stepAlarm` in `stepWorld`, which
  also gives the alarm at a battery's district post when its commander is alarmed by anything but the coast's word
  (Saint-Quay's district, with two posts, gives it at Saint-Quay). `PostAlarmed` is a log event; nothing places posts
  in a level yet. Tests: `test/orders/alarm.test.ts`.
- **WK4, the alarm seen (2026-12-17):** `watchPosts` in `alarm.ts`, after `stepAlarm`: an alarmed post's smoke by
  day (a column 40 m above it, by `seeing` from the deck or the masthead) or its fire by night (a light seen 8 miles
  on a clear dark night, by `lightClarity`; ESTIMATES) is reported once, `AlarmSeen`, by the officer of the watch:
  "Smoke on the Cap d'Erquy, sir. They've seen us." or "A fire on the Cap d'Erquy, sir: their signal post. They've
  seen us." A post alarmed by bells in thick weather shows nothing. No help or guide yet: no level has posts (WK9).
- **WK5, the morning and the reported day (2026-12-17):** `Week` gains `station`, `attention`, `targets` (each
  battery standing or destroyed), `wounded`, `killed` and `log` (`DayLog`: the day, the `Choice`, how, the
  `Outcome`, the words). `src/exercise/week-day.ts`: `morningReport(week)` (the master on the wind, warning when it
  blows onto the land; the first lieutenant on the surgeon's list and the news), `morningChoices(week)` (the offing
  always; for each district reachable by the evening, showing her off, looking into each harbour, raiding each
  battery standing) and `reportDay(week, choice)`, resolved by the day's own dice (from the week's seed and the day):
  - the offing: each wounded man mends one time in two, and every district settles;
  - showing her off and looking into a harbour: seen by day in the district, and the alarm along the coast (0.05 in
    every district); a harbour holds only fishing boats and coasters until the temptations (WK8);
  - a raid: carries the battery 0.6 of the time at the ordinary watch, falling by three quarters of how roused the
    district is above it; four chances of a man wounded and two of a man killed, each likelier where it is roused
    (ESTIMATES); the battery destroyed or beaten off, and the noise of it.
  The first lieutenant's evening report in words. The scene and its numbered choices are WK9's (`week-flow.ts`).
  Tests: `test/exercise/week-day.test.ts`.
- **WK6, the patrols and the warship in the week (2026-12-17):** `src/exercise/week-patrols.ts`: `patrolsFor(attention)`
  (a chasse-marée from 0.3, a lugger from 0.5, a gun-brig from 0.7; ESTIMATES), set for every district each morning
  (`Week.patrols`); `rousedAbove(attention)`, the attention above the ordinary watch summed over the districts, which
  the thresholds are read against (the raw sum is 1.2 at rest, so 1.5 would send the corvette out at the first
  sighting); `stepWarship` at each day's end: the corvette (`Week.corvette`) sails the next morning past 1.5 and
  searches where the noise was last, the frigate (`Week.frigate`) comes two days after 2.5. On a day left to the
  officers: each armed craft under a battery takes a quarter off a raid's chance and is named in the report; craft
  come out to look at her when she shows herself; the corvette, if she is searching that district, is kept away
  from as the orders say (`avoided`) and nothing is done there. Placing the patrols as vessels in an episode, and
  their commanders, are WK7's. Tests: `test/exercise/week-patrols.test.ts`.
- **WK8, temptations and what the captain learns (2026-12-17):** `Week.temptations` drawn after the weather from the
  week's dice: each kind there seven weeks in ten (ESTIMATE), in a harbour of its own (the convoy at Le Légué or
  Erquy, the privateer at Saint-Quay or Bréhat, the gun-boat under a battery). Looking into her harbour finds her
  (`known`, the day), and from the next morning the morning report names what is known and "take" is offered. A
  privateer or gun-boat is cut out by a plan that the captain settles, since 2026-12-26 (`the-council.md`, "The cutting-out"); before that, left to the officers (0.55 and 0.45 of the time at the ordinary watch, less where
  roused and under armed patrols; a man more at risk than a raid; a raid on any battery but Erquy's has a plan of its own in the same way, "The raid left to chance") and kept in `Week.prizes`, or not; the convoy under
  the corvette's guard the officers will not try, and the first lieutenant says the orders forbid it (taken in hand,
  against orders, with WK7). A fisherman is questioned on half the days she looks into a harbour: where the soldiers
  have gone, by the most roused district ("soldiers marched out of Saint-Brieuc yesterday, going west toward
  Bréhat"), or none seen; kept in `Week.known`. Prize papers and the coaster's master taken come with the episodes.
  Tests: `test/exercise/week-temptations.test.ts`.
- **WK9, the level at the terminal (2026-12-17), every day reported:** `src/cli/week-flow.ts` (`openWeek`,
  `weekLine`, `WEEK_LEVEL`), opened by `npm start the-week` in `main.ts` beside the career flow: the opening line, each
  morning's date and day, the master's and the first lieutenant's report and the numbered choices; on a day blowing
  onto the land the master's question (1 stand in, 2 keep the sea); the evening's report; the seventh morning's
  report (`weekReport` in `week-day.ts`: each day in a line, the cost, the prizes and the word on the coast about
  Erquy) and back to the menu. Not in the level menu: the menu's rules keep "Your career" last and no level's
  number moving, so its place there is the user's to choose (Decided here, 9). Not yet: taking a day in hand (WK7),
  the career's mission 2 going on from the landing to the week, the god view and the chart (WK10). The help topic
  `week` and `docs/player/the-week.md`. Demo: `test/cli/week-demo.test.ts` at seed 132 (the privateer cut out on day
  3, where she lies off Saint-Quay, as the offing on day 5 has Saint-Quay to windward out of reach).

## Three choices (T260, as built 2026-12-28)

The user chose it by interview (2026-12-28): the design is `the-week-in-three.md`, and the mission that it serves `mission-2-finished.md`. It overrules section 9's choice each morning. A new week goes by it, in the level and in the career.
**A week in an older save, which does not say so (`Week.three` absent), has a choice each morning, as before.**

- **The rule is `src/exercise/week-three.ts`.** `whenDone` says when a thing may be done: today; tomorrow, and why (`far`, `lee-shore`, `no-landing`); or by neither. `nextStep` says what comes next of itself: he chooses, a raid is to be settled, what was ordered is done,
  it is kept off, or the day passes. `Week.three.hand` is what was ordered and is not done. The chart, the council, the flow and the measure (`giveChoice`) all go by these two, so that nothing can be offered on one that is not so on another.
- **The mornings of a choice** are the first, third and fifth. A week of seven days gives the last choice a third day, and a week of five gives it one. A day lost to the rock on the landing night moves them to the second, fourth and sixth.
- **A day that nobody ordered** is a line in the log with `between: true`, and the words of `src/exercise/week-between.ts`: what is done with it, the wounded, the soldiers. No sentence is told twice in a week. The French attention, the patrols, the warships and the wounded go by the day, as they did.
- **The second day's question** is the one that a raid or a vessel always had (`asking`), with "Call it off" in the place of the chart. In the career the raid at Erquy is played from it as it is from the chart. A vessel found by looking is asked about in one question and not two: settle it, leave it to them, or "Let her be";
  "yes" and "no" are understood. If she was looked for on the second day, there is no day left, and she is there for the next choice.
- **A raid at Erquy that must wait until tomorrow** has the first lieutenant's warning at once, as a question by itself, for the next day is late to be told of it.
- **The master's question on a day with the wind on the land** is gone from these weeks: the thing waits for the next day. If the wind is on the land then too, the choice is spent (`kept-off`), and the first lieutenant says why.
- **The council** can be called on a morning with a choice, if there is anything to choose but the offing. The plans are made of what may be done on either day, and count choices. Nothing that is sent to Jev was changed.
- **On the page** the reasons stand beside the things ("Off it at daylight tomorrow"), and the days since he was last at the chart are told one under another. `npx tsx tools/scene/shootweek.ts <folder>` keeps a picture of each step; it had stopped working when the page server went, and serves the page itself now.

**Measured** (`scripts/royalist-weeks.ts`, 1,500 weeks each; `--every-morning` plays the old rule). Nothing was tuned.

- **A captain who takes the first plan put to him** fights 2.2 raids a week and not 2.0, and on a quiet coast all else is within a tenth of what it was (on a warned one, within a seventh): with 20 soldiers 1.17 batteries destroyed (1.14 before), 3.3 of ours killed (3.6) and 4.5 of theirs dead or missing (4.5).
- **On a warned coast, a captain who raids whenever he can** has at most three raids, where he had three to five. With 20 soldiers: 2.9 raids (3.9), 0.77 batteries (0.84), 12.4 of ours killed (18.0), 9.6 of theirs dead or missing (10.9). With 100: 3.0 raids (4.9), 1.13 batteries (1.32), 3.0 of ours killed (9.3), 25.7 of theirs (33.7).

**For the user.** Is two days for each right, or three single days of his own choosing? Should a raid at Erquy make the pickup harder? The week's report may still say, three days after such a raid, that nobody was seen on the cliffs, because the attention there has settled by then.

## Decided here (for the user to overrule)

1. Six districts, the bay's real towns, and the offing as a station.
2. A raid far from the cove lowers the attention at the cove a little (the troops go to the noise).
3. The alarm passes 10 to 25 minutes a hop by day, 20 to 45 by night, an hour for each 10 km in thick weather.
4. Patrols in the classes already built.
5. The corvette sails past a summed attention of 1.5; a frigate is ordered round past 2.5 and comes two days later.
6. The week's weather drawn at its start, with one lee-shore day at most.
7. The day's choice is a scene's numbered choice, not an order through the parser.
8. Until the pickup is built, the week ends the mission with its report.
9. The week is not in the level menu yet, but started by name (`npm start the-week`): a place in the menu would move
   "Your career" from last or move a level's number. For the user: where it belongs (under the career, or only
   through mission 2).

## The user's decisions (interview, 2026-12-17, 17:55 and 18:05; through the coordinator)

These answer the questions this plan asked, and overrule "Decided here" where they differ.

1. **Six days, with random events.** Quiet stretches pass by themselves, each with a line of how long is
   left before the return to the pickup. The events are what the captain plays. The user named two:
   - a sail on the horizon: chasing her may take a merchant, but leaving the station brings trouble;
   - a gale: she must beat off the lee shore, then come back.
   More to propose, in period: a fisherman with news, a British cruiser wanting her business, a deserter's
   boat, a calm with a strong tide, fog.
2. **A day left to the officers** is told in a paragraph: the first lieutenant's report, in his own voice.
3. **The French attention is shown by signs only.** It is never a gauge, and never summed in words ("Erquy
   is uneasy" goes from the week's report).
4. **The corvette:** on a day left to the officers, they may avoid her and report it. The cost is the day's
   aim, and she now knows of the sloop. She is played only if the captain takes the day.
5. **Mission 2 joined into the career now** (item F), before the random events: Jersey's scenes, the day
   by day frame, the landing night, the raid by day or night as the captain's choice of a day, the
   anchorage when a blow comes, and the return to the pickup. The levels stay in the menu for practice.
   The plan is `mission-2-joined.md`. The random events then grow inside the joined mission.
