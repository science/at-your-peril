[Player guide](README.md) › The god view

# The god view

In the game: `help viz`.

The god view is a page in your browser that shows everything true about the game while you
play in the terminal: the ship, her sails and rudder, the wind, her track, the buoys, the
forces on her, and what each officer sees and plans. It is a testing aid. It shows what the
captain could not know, so it is not how the game is meant to be played. For design detail,
see `docs/design/dev-visualizer.md`.

## Starting it

    npm start                  # or: npm start -- triangle

Then open the address printed after `God view (the truth):`, http://localhost:5174 (the deck,
where the game is played, is printed first, after `Play:`). The game builds the page first if
its code has changed since it was built, and says so; `npm run build` builds both pages by hand.
In the game, `viz` prints the links again. A different port: `npm start -- --viz 5200`; the
terminal alone: `--no-viz`.

The page follows each level you choose from the level menu: when one ends and you choose
another, the page is greeted with the new level and its history starts afresh, so it can stay
open. An order typed in the page while the menu is up is answered with a reminder to choose a
level in the terminal.

## Moving around

- Drag to pan; the mouse wheel zooms.
- Double-click to follow the ship again after panning away.
- **Fit** zooms to show the ship and every buoy and boat. It happens by itself when a trial
  opens.
- Shift-drag measures range and bearing between two points.
- Click the ship to open the inspector: her full state, number by number.

## Bearing marks

Click the water to mark a point. A dashed line from the ship gives its true bearing, compass
point, range, and angle off her head, and follows her as she moves.

- Press `q`, then click, for a fixed bearing and range from the last point to the new one.
  `q` again chains on from there.
- `x` deletes the last leg and lets you lay it again.
- Esc cancels a `q`; `c` clears every mark.

The keys do nothing while you are typing in the order box.

## Layers

The layer controls turn each kind of drawing on and off:

- the latitude and longitude grid;
- the land and shoal water, in a level on a coast such as the landing: the ground standing above the
  tide in brown, and water less than two metres deep in pale blue, both changing as the tide rises
  and falls; under everything else, and drawn by the chart (a picture taken by `play.ts`, or a
  recording opened later, draws it too);
- the coast, in a level on a coast (its own switch, "the coast"): beneath the tide's height at the
  top right, the stream where she is ("stream sets 269°, 0.2 kn", with an arrow from her) and the
  true water under her keel ("28.7 m under her keel", or "she lacks 0.3 m"); every ship or boat on
  the ground ringed in orange with where she touched, on what and how far short of water, or in red
  once she has bilged; the shoals the master has spoken of as dashed violet rings ("master: shoal");
  and, where the captain has an old chart (the raid's bay of Saint-Brieuc), each rock the chart has
  wrong: its true place as a green ring, joined to the red cross where the chart puts a rock moved
  or doubled, and named "chart: moved", "doubled", "doubtful" or "left off";
- the hull, rig (each yard at its brace angle, coloured set, reefed, furled or lost) and rudder;
  every other vessel (the cutter, once she is in the water) is drawn the same way, at your
  ship's scale and never shorter than 14 pixels, with her name beside her; beside the quarter,
  her heel and, in a seaway, her roll;
- the gun ports: once the guns are worked, each gun at its port, a dot when cast loose (filled if
  loaded, hollow if empty), a muzzle beyond the side when run out, a ring while its crew is at work
  or loading it, blue when its port is awash (see [The great guns](gunnery.md));
- the fall of shot: each shot of the last twenty seconds, from its muzzle to where its gun captain
  expects it to graze, red as laid, amber when the heel left it short, violet when it flew over,
  and a thin line from there to where it fell;
- the shot in flight: each ball where it is, a blue ring where one grazed the sea, a white ring
  where one sank, and a cross where one struck, red on a hull, amber through a sail, yellow on a mast;
- the wind, true and apparent;
- her motion: velocity, course over the ground, leeway, current;
- the forces on sails, hull and rudder;
- the sailing geometry: the angle she cannot sail inside, and her close-hauled lines;
- the crew's intent: the helmsman's target heading and the stage of a tack or wear;
- navigation: the mark, the master's route, the lay lines;
- her track, with a tick every game minute, coloured by speed;
- events, flagged on the track, in the officers' words;
- the strain on each spar, green, amber or red;
- the captain's view: what the log and compass say, against the truth;
- the prediction ghost: where she will be in two minutes if nothing changes;
- the master's reckoning: his own forecast of her track, made on guessed gusts, and where he
  expects her to pass close to a buoy;
- her captain's mind, in the sham fight: beside the *Circe* her captain's plan, how it goes, and
  the decision he is thinking over; a ring round your ship at the range his plan keeps; and his
  dead reckoning of your ship, dashed, three minutes ahead;
- the night and the beach, in a level set on a real date such as the landing: a band across the
  top of the page coloured by the light (sky blue by day, violet in twilight, slate under the
  moon, near black in the dark), with the sun's height, the moon's and how much of her is lit,
  and the tide's height and way written beneath; a yellow point on each vessel whose lights show;
  each lantern ashore, filled while it flashes, a ring between, green once answered; at each
  landing place the water's edge in sand and the surf line in white; and beside a boat sent to
  land people, what she is doing and the stage she is at ("landing the passengers at the cove:
  pulling").

**The captain's eye** (in the layer controls) leaves out everything you could not know as her
opponent: her captain's mind on the chart, in its panel and in the inspector, and the prediction
ghost. With it the page is fair to play from; without it, it is for looking back on a fight.

## Panels

- **The HUD** (top left): time, position, heading, speed through the water and over the ground,
  leeway, heel, rudder (as ordered and as it is), the wind true and apparent, the helmsman's
  order, and in a trial the next mark, the time and penalties (par is never shown). An urgent
  alert (a danger raised and standing, a question of danger or strain, or the clock stopped for your
  orders) goes at the top, marked ⚑, before the ship's own state, until it is answered or gone.
- **Officers**: the objectives at the top (each with its state: on track, at risk, failing, and
  the estimated finish against the time allowed), then each officer's findings as they form,
  with their state (watching, asked, declined, silenced) and when he may speak again. Kinds of
  report you have silenced are listed. While the master steers a vessel's course ("match course
  with the hoy") a line says so: what he makes her speed and course, whether the helm is on her
  course yet (or full and by, because she lies closer to the wind than the ship will), and the
  course he last named to you. On the map, with the "station kept" layer on, his reckoning of her
  is a ring and an arrow beside her true place, as it is while he keeps station on her. A line
  beginning "con:" says who has the helm and who has the sails, the captain or the master, with
  the captain's order that stands or what the master means to do ("con: helm the captain (steer
  SW by W); sails the master (hold the hoy's speed)"); see
  [Who has the ship](officers.md#who-has-the-ship). While the master holds a speed with the
  sails (matching a vessel's, a speed of your own, or keeping station), his line ends with the
  sails he has spilled and the step of his table's ladder that is ("the main topsail shivered,
  the spanker spilled (step 3 of 9)", or, when he eases every sail alike, "the yards checked in and
  the sheets eased (step 6 of 10)", in tenths of the way to lifting), the speed and the helm his table gives for that set ("his
  table: 4.5 kn, 3° of helm"), and "his number": how she compares with his table today (1.00 is
  as tabled; he moves it only when she is steady). "Hands going to the braces" means a change
  he has ordered has not reached the yards yet. A line
  beginning "watch:" lists every vessel the watch is following, with or without an order about
  her: the figure it has for her (speed and course), or the seconds it still wants before it has
  one. With the "watch on vessels" layer on, each figure is drawn on the map as a ring and an
  arrow labelled "watch", beside the vessel's true place, and a vessel with no figure yet has
  the wait written beside her ([Keeping station](station-keeping.md)). While he
  lays a vessel aboard, or keeps her alongside, a line gives the side of her he takes and the
  stage he is at (chasing for her quarter, crossing under her stern, ranging up, dropping back,
  abreast and edging in, alongside), how many metres the ship lies astern or ahead of his place
  abreast of her, the gap rail to rail, and how many of his seven steps of spilling sail are in
  force.
- **Trial**: the current leg, time, splits, penalties, and the result once finished.
- **Boats**: shown when a boat is not on the booms: the stage of the hoisting and the time it
  has left, or that she is afloat alongside on her boat rope, away (and which leg of her course
  she is on), returning, hauling alongside on the ship's line, or stove. While the ship follows her, the officers
  panel names who has the helm: the master keeping station, or the officer of the watch
  following her motions and how many seconds late he is. With the "mark, lay lines, lane" layer on, the map shows what
  her officer intends and the captain is not told: the legs of her course still to sail and its
  numbered turning points, and when she is recalled, the gate she makes for and her run in from
  it to her place under your lee. See [The ship's boats](boats.md).
- **Guns**: shown once the guns are worked. For each side, how many guns are
  run out, cast loose and secured; what they are loaded with; how many are being loaded and how many
  are ready to fire; how many are held in because their ports are awash. Then the shot fired in the
  last seconds (how many fell short or flew over) and the powder left: the magazine's 80 rounds a
  gun, or an exercise's allowance. See [The great
  guns](gunnery.md).
- **Signals**: shown when any vessel has a hoist on her halyards. Each line names whose it is,
  where it flies (the cutter's masthead; the ship's main topgallant masthead for a signal, her
  mizzen for the answering pendant), what it says from the signal book, its flags from the top
  down, and how it stands: the hands still bending it on and the seconds left, flying with the
  preparative up, flying and executed, and whether it has been answered. With the "signal flags"
  layer on, the map draws each hoist above its vessel as a column of flags with a tag beneath
  (the number, "ans" for the answering pendant, "recall"); a hoist not yet up is drawn faint,
  and one that has been answered has a tick. For each of the cutter's signals the panel also
  says what your people have made of it: not yet seen aboard, seen (the midshipman's glass is on
  it), read, read late, or not made out. A further line says how her flags show to your glass
  at this moment, whether or not anything is flying: the angle between the line of sight and the
  line her flags stream along, the range, and the range at which they could be read at that
  angle; or that they are edge-on or too far, and for how many seconds the ship has lain blind
  (the midshipman warns the captain at 60). On the map the same thing is a dashed line from your
  ship to the cutter: green where a hoist could be read, red where it could not, labelled with
  the angle and the reason. A hoist he has looked at and cannot read is tagged "unread" in red.
  See [Signals](signals.md).
- **Following the cutter** (the exercise, with the "course" layer on): her wake while she leads
  is a thin line, and the ship's station is a thick band on it, as wide as the station (1¼ cables
  either side) and lying 1½ to 2½ cables behind her by the wake: green when the ship is in it,
  red when she is out. Each point where the cutter turned has a ring of the station's width, and
  is ticked once the ship has passed inside it; until then it shows how far off she has come.
  The Trial panel says whether the clock is running, how long she has been out of station of
  the time the cutter has led, the turns made where she made them, her signals answered, and
  any time the ship ran foul of her. See [Follow the cutter](boat-ahead.md).
- **Her captain** (in the sham fight, hidden under the captain's eye): her captain's temperament
  and what he believes of you, his plan and since when, the decision he is thinking over and when
  it falls due, and the last he took: why, what he chose, whether the coded rules, Jev or Claude
  answered, and the chance each option had.
- **Damage (the umpires)**: for each ship the umpires have ruled on, the men out of action of her
  complement and the quarter-bill groups that lost most, the guns dismounted, the braces cut and
  the one being knotted, the wheel, leaks and wounded masts, and whether she is ruled beaten. In
  the first command (real damage, no umpires) it is the truth of her harm, and below it what her
  captain has been told: the men down and the guns dismounted as reported to him, the findings not
  yet told, and, for a French ship, how many men told down would make him strike.
- **Log**: everything said, as at the terminal. **All** shows it; **Alerts** shows in its place
  what is open and wants you: the question put to you, a danger raised and still standing, or the
  call for orders when the clock has stopped. Each has its time, who raised it and his words, the
  urgent first and marked ⚑, and a button for each answer ("yes", "no", or the choices named).
  A button sends the answer as if typed in the order line, so it is kept in the command log. The
  tab counts what is open: "Alerts (2)". "Nothing open, sir." when nothing is.
- **Strip charts**: speed (by log and over the ground, with the wind for scale); heading,
  with the helmsman's target and the wind direction; rudder, heel and leeway; and the drive and
  side forces with the spars' strain.
- **The timeline** (bottom): step back and forward a frame, play, or scrub through everything
  watched so far; **Live** goes back to the present.

## Orders, saving and replay

- Orders can be typed in the page's order box as well as in the terminal.
- **Save** writes a frame file of what you have watched; **Open** reads one; **PNG** saves the
  map as an image.
- `npm start -- --replay game.jsonl` replays a recorded game into the page. See
  [Recording, replay and the journal](recording.md).
- The page opened with `?recording=<url>&t=<seconds>` shows that frame file at that game time with
  no game running; `&eye=1` sets the captain's eye, and `&bare=1` shows the map alone. The play
  harness (`npx tsx src/cli/play.ts`, for playing a move at a time from the command line) takes its
  picture of each move this way.

Next: [Dev mode](dev-mode.md).
