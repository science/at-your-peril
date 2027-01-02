[Player guide](README.md) › The captain's view

# The captain's view: the game from the quarterdeck

The captain's view shows the game as you would see it standing on your own quarterdeck. It is a
page in the browser, beside the terminal and the god view. Every order still goes through the
same order line, and the officers answer as they do at the terminal.

## Opening it

1. Start the game: `npm start` for the level menu, or a level by name, for example `npm start -- thick-weather`. If the page's code has changed since
   it was built, the game builds it first and says so (`npm run build` builds both pages by hand).
2. The game prints the deck's address first, after `Play:`: `http://localhost:5174/deck/`. Open it. With no
   level named, the menu lies there on paper: choose a level or your career from it, and the deck comes when the level begins.
   `--no-viz` starts the game in the terminal alone.
3. That one address is enough. When the game comes to a scene in paintings, or to the chart of the bay in the week, the page goes there, and it
   comes back to the deck when she sails. Load the page again at any time and it comes back to where you are. A page with *In words* in its corner
   gives you the same thing in words, on the deck's page.

### If the picture is slow

The deck is drawn by your graphics card, and begins at its finest. If the card cannot keep up, the picture steps down by itself, twice at most. You can also choose:

- **A plainer picture of the same view:** add `?quality=medium` or `?quality=low` to the address, `http://localhost:5174/deck/?quality=low`.
- **The older view:** `http://localhost:5174/deck/?view=old`, the address printed after `The deck in the older view, for a weaker graphics card:`. Its sea, light and
  sound are simpler, and it runs on a much weaker card.
- **The older view opens by itself,** and says so at the top of the page, where the browser finds no graphics card, or the new view cannot start on yours. Without a graphics card the new view takes many
  seconds over each picture. To see it all the same, add `?view=new`.
- **To measure it,** open `/deck/?bench`: the page measures how fast it draws, view by view and part by part, and reports it (`docs/design/the-deck-drawn.md`, "The graphics bench").

You can go from one view to the other in the middle of a game by changing the address. The game is the same in both: the orders, the keys, the glass, the slate and what your
officers say do not differ. Harm done before you opened the page is not drawn on the ships.

### Where the two views differ

- **Gun smoke hides what is behind it** in the new view, through the glass too. In a fresh breeze your own broadside may hide a ship to leeward for ten seconds or so. It is so in the picture only:
  your officers, your gunners and the enemy are not blinded by it.
- **With the glass up,** in the new view, you step a pace aside if your own mast or a posted man stands in the way.
- **The new view's sound** is all made by the page as it goes, and turns about you as you turn your head. F9 silences either.
- **After a hitch** the older view can show a ball strike before the gun that fired it, and in a close fight it can draw the smoke of your guns at the enemy's side. The new view does neither.

### The god view beside it

The god view, at the plain address printed after `God view (the truth):`, shows the truth: every ship where she really is, the fog
banks, and what your ship has seen. Keep it open beside the deck to compare.

## What you see

You see only what you could see from the deck, and nothing more.

- **The curve of the sea.** The horizon is about five miles off from the quarterdeck. A ship
  beyond it shows her upper sails and hides her hull, exactly as the lookout reckons it.
- **The air.** Far things fade. In fog a thing fades out and is gone, and a fog bank you are not
  in stands as a grey wall on the sea.
- **The night.** In a level set on a real date (the landing) the sun stands where it stands at
  that hour, and as it sets the sky, the sea and her deck darken with the light: deep dusk by the
  time the sun is six degrees down, nearly dark by nine. At night no clouds are drawn, only the dark
  sky, and her sails are faint pale shapes against it. The moon is drawn where she stands, her
  phase lit from the side the sun is on; she brightens the whole scene as she rises. In the
  dark a ship's lights and a lantern ashore are yellow points, drawn only while the deck can see
  them: a darkened ship shows none, and the shore's lantern only while it flashes. Between its
  flashes, once the watch has reported it, the shore's light is marked on the horizon where it was
  reported, with its flashes and how long ago ("The light on the shore, three flashes, 4 min ago"),
  for half an hour or until it shows again. A boat shows no light: close
  to, she is a dim shape on the black water, with the water broken at her oars, and she thins away to
  nothing at the distance where the watch lose sight of her. Each light is named as your ship knows it:
  a ship known by name by hers, the friends' lantern once the watch has counted its signal, and
  any other "a light", with its distance when the deck can judge it. Lanterns that the watch has told you of have one
  name between them ("Three lanterns on the cliff"), and the glass shows them apart; when they are gone from sight, where they were
  last seen and how they went is marked for a quarter of an hour. Click a light's marker at the edge of the picture to look its way.
  A patrol's lights are drawn as she carries them, one over the other, and a signal by lantern, gun or rocket is seen when it is told, and named for a few seconds. A stranger seen only by her
  light is "a light", not "a strange sail", until her hull can be made out. On a coast at night
  the shore **as your chart has it** is drawn as a thin pale line on the sea (the drying edge
  dashed), labelled "The shore, as charted" (in the pilot's channel it is not drawn: you go by the marks there): it is laid off from where the master reckons she is,
  so if his reckoning is out, so is the line. The real land may stay black. Where the master
  has an idea of how far out he may be (a cable or so after a good fix, more after a departure,
  growing with every mile run since), the line is hatched over with slanting pencil strokes, the
  taller the more he doubts, and the label says it: "The shore, as charted by the reckoning (± two
  miles)". The tighter the fix, the sharper the line. It is drawn, because this is what you know,
  not what you see: the swell and the dark land do not hide it, but your own hull, rigging and
  sails do, and so does any vessel in sight. The label, like all the names, is over everything.
  With the charted shore out of the picture (astern, say) a marker at the edge points to it, with
  how far off the chart and the reckoning put it; click it to look that way.
- **The land.** On a coast (the landing, the raid) the land stands where it is: the foreshore
  sand-coloured, the land above it green and darker on the heights, its edge where the tide
  stands now, so the shore moves out as the tide falls. A far headland sinks below the horizon as
  a ship's hull does, and fades in haze or fog like everything else. A rock near the surface
  shows above the water, or the sea breaks white over it when it is less than a metre down. The
  land is drawn coarsely, in blocks of 200 metres: a first pass, with no church towers or mills
  yet for leading marks.
- **A strange sail.** A sail nobody aboard has made out is a plain grey shape: no rig, no name,
  no flags. Once her rig is made out she is drawn as she is, masts, yards and sails, still with
  no name; once her colours are read, her ensign flies at her stern.
- **Names and ranges.** What the ship knows is labelled with its name and its range as the deck
  judges it, in words as the officers say it ("a cable and a half", "seven cables", "two and a
  half miles"), rounded the coarser the further off (sight.md, "Ranges by eye"). A ship whose hull
  is below the horizon is labelled "hull down": her range cannot be judged. Only what is in the
  picture is named; names that would lie over each other are set one above the other, the
  nearest keeping its place, and none runs off the edge or lies over a marker at the edge or a
  panel (the slate, the officers' words, the clock, the binnacle and the wind dial).
- **Ships and marks out of the picture.** A vessel or a buoy the ship knows that is out of the picture (astern of
  where you look, beside you, or below the picture while you look aloft) has a marker pinned to
  the edge of the picture nearest her: an arrow pointing toward her, her name as known, and her
  range as an officer would say it, "◀ Marie-Jeanne fifteen cables". Vessels behind you go to the left or
  right edge, whichever side is nearer by bearing, and one crossing astern changes edge once she is
  well past it. Several on one edge are stacked from the height of the horizon in the order they
  came, a new one at the end, so a strange sail does not push the others about; every few seconds a
  stack is put in order, nearest the picture first, if any are well out of it. None lies over the
  slate, the officers' words, the binnacle or the order line. A marker comes a second after she
  leaves the picture, and stays a few seconds after she is lost to sight, then fades. A ship lost in
  fog keeps her marker in its place, fainter, "last seen 4 min ago". With the
  glass up, the markers are for what is outside the glass's round field, so nothing the ship
  knows drops out of sight because you raised it. **Click a marker** and
  her name goes into the order line, as a click on her would put it, and your eye turns to her.
  F3 hides the markers with the names.
- **Which way the land lies.** On a coast by day, when you look where there is none of it (forward, say, with the shore
  astern), a quiet marker at the edge says so: "◀ The land, south-southeast". It gives a direction and no distance. Click it to look that way.
  There is none with the glass up, nor in the pilot's channel once you have found one of the marks, whose own markers say as much.
- **Things lost.** A buoy or a ship lost in fog is a faint outline where she was last seen,
  labelled with how long ago, and the water she may be on by now is shaded green. The longer she
  is lost, the wider the shading.
- **The masthead's reports.** A sail the lookout has and the deck has not is marked on the ribbon
  of bearings at the top, at her bearing.

## The ship and the sea

The deck is drawn as a King's ship's was: her black side with the yellow band along her ports,
the planked deck, the guns on their carriages (run out when the quarters line says so), the
wheel turning as the helm goes over, the boats on the booms, the shrouds and ratlines, the yards
with their braces. Nothing of it is decoration you must read past: it is where the officers and
the hands stand and work.

- **Damage aloft shows:** a sail split by shot or blown out hangs from its yard in rags, flogging;
  a spar or sail carried away is gone.
- **The masthead pennant** at the main truck streams to leeward with the wind over the deck, and
  droops in a light air. It is the period's own wind instrument: look up at it to read the wind.
  Your ensign flies from the staff at the taffrail when your colours are hoisted.
- **The sea** runs in waves from the wind's quarter, as high as the slate's sea state, with white
  water on the crests as the wind rises. A ship under way throws white water at her bow and
  leaves a **wake** of foam where she has been, whiter the faster she went, which stays in the
  water where she made it.
- **A boat** shows how she goes. Pulled, her oars are out and sweep slowly with the stroke: eight
  for a cutter, four for the jolly boat, ten for a launch. Lying on her oars, they are out and
  still. Under sail her mast is stepped and her sails set, and her oars are in. Her mast is up only
  while she sails. On her boat rope alongside her oars are boated. The god view writes the same
  under her name: under sail, under oars, or lying on her oars.
- **Her people** stand at their posts: two men at the wheel, the master by the binnacle, the
  officer of the watch on the weather side, a little forward of you and inboard, marines along the
  quarterdeck, the watch in the waist, a lookout at each crosstrees; at quarters, a crew at every
  gun. Wherever you stand, no one stands within a few paces of you. **Rest your eye on one bearing
  for a moment and anyone in your way steps aside**, so you can see the sea past them; they drift
  back to their posts when you look elsewhere. The helmsmen never leave the wheel. At quarters the
  guns' crews stay at their guns, but those in your way crouch by them, and stand again to cast
  loose, load, run out and lay the gun.
- **The sounds**: the wind in the rigging, rising and whistling as it freshens; the sea along her
  side; the ship working as she rolls; guns, heard as late as sound takes to cross the water (a gun
  two miles off is heard eleven seconds after its flash); and the bell at each turn of the
  half-hour glass. They begin when you first press a key or click (browsers allow nothing before),
  and **F9** silences them. Canvas flogging when a sail shakes is held back until it is made
  better, because it sounded like a periodic chugging. Open the page as `/deck/?sounds=all` to
  hear it.

## The keys

- **Drag the picture**, or use the **arrow keys** while the order line is empty: look round, up
  and down.
- **Home**: look ahead again.
- **Alt+W, Alt+A, Alt+S, Alt+D**: cross the deck. W takes you forward to the forecastle, A to the
  larboard side of the quarterdeck, D to the starboard side, and S aft to the taffrail. They work
  even with an order half typed, since the plain letters begin orders ("wear", "steer").
- **The number pad's 8, 4, 6 and 5** do the same (8 forward, 4 larboard, 6 starboard, 5 the
  taffrail), while the order line is empty; once something is typed they are digits.
- **Alt+E**, or the number pad's **9** while the order line is empty: up into the weather shrouds,
  a few ratlines up the weather main shrouds (the mizzen in a ship with one), outboard of her side,
  your eye about four and a half metres above her deck: "(You go up into the weather shrouds.)"
  From there you see along her side and under the topsails, where a captain went to look past his
  own canvas. When she tacks or wears you come down to the weather side of the quarterdeck, and
  are told so ("(You come down to the starboard side of the quarterdeck.)"); a raised glass is
  lowered.
- **Page Up** and **Page Down**: go round the five places in turn, the shrouds after the forecastle.
- Crossing the deck with the glass up lowers it first, as Tab would, so you look where you looked
  before you raised it; it stays down at the new place until you raise it again.
- You come on deck on the weather side of the quarterdeck, the side the wind is on, as a captain
  does. From either side of the quarterdeck you see the horizon ahead and on the beam over her
  rail and the hammocks in their nettings: where they would stand at your eye, you stand up a
  little (on the step by the rail, at most half a metre). Her sails may still hide the sea ahead;
  the names, the markers and the charted shore's label are drawn over them. Rest your eye about a second
  on sea that your own sails hide and they fade to about 40% where you look, as a captain moves
  his head to see past them; look away and they come back over half a second. Only the picture
  changes. The keys do nothing while you are below.
- **Tab**: raise or lower the glass. It comes up level on the horizon, on the bearing you were
  looking, magnifies eight times and sways with the ship. Lowered, your eye looks where it did.
  Your own ship's ensign and pennant are left out of the glass, as you would step round them, and
  her sails inside its round field are drawn about 35% opaque, so a ship behind them shows.
  With the glass down, a thin cross marks where it will centre when raised: on the horizon, on the
  bearing you are looking along. It is pale with a dark edge, to show on any sky or sail. It goes
  with the ribbon (F2), and is not drawn below.
- **Hold the left button** with the glass up to steady it. It settles over a couple of seconds and
  stays steady until about ten seconds after you pressed; then your arms tire and it sways again,
  though you still hold it. Let go and rest about half as long as you held it before it will
  steady fully again. You can still drag to look round while you hold it.
- **Study a ship through the glass.** Keep any part of a vessel, her hull or her masts, within the
  middle half of the raised glass for two seconds and you make out her course (to the point), her
  speed (to the half knot) and the sail she carries; they come up under her name and range on her
  label. Keep her there five seconds in all and you see her harm too. That is a mile off. Closer it
  is quicker: within two cables half a second for her course and a second for her harm. Further off
  it is slower: three seconds and eight at two miles, four and ten from four miles. Close aboard,
  when her masthead is above the glass, her name and what you made out stand on her in the glass.
  Her harm: sails shot away or split, masts gone, her fire slackening, low in
  the water, and within six cables shot in her side, or "no harm to be seen". A ball through her side
  or lodged in it is drawn as a hole, one that glanced off as a pale scrape, and only within those six
  cables, as the glass would show it. The figures are good but not exact: worse the further off she
  is and the dimmer the air, and a little worse if the glass was not steadied with the left button.
  Beyond two miles her sails are too far off to make out. The lines stay about 30 seconds and are
  gone sooner if she alters course, changes her speed or her sail; keep the glass on her and she is
  studied again as long again later (two seconds a mile off), as often as she alters. Once the lines have faded, hold the
  glass on her again to see them again, the clock stopped or not. She may sway out of the middle
  for a moment without the hold beginning again. The same can be typed: `study the brig` (`harm`
  for her harm).
  The glass cannot study a ship through your own: if your hull, a mast, a yard or the bowsprit stands
  between you and every part of her, nothing is made out, and a line says what is in the way ("(The
  mizzenmast is in the way.)"). Move along the deck. Your own sails do not block a study.
- **The study's plot**, to the right of the binnacle, comes up with a study and fades with its
  lines: a small dial, bow up like the wind dial, of how she and you stand. You are the white dot
  at the centre and she the amber one where she bears, each with an arrow along her course, the
  longer the faster (she lying still, a dot). A red line joins where each of you will be when you
  are nearest on your present courses, and a dashed blue line runs on the course that would meet
  her at your present speed. Under it: her name, "nearest 4 cables in 12 min" (or "opening, 5
  cables now"), and "meet her steering N by E in 25 min" (or "not to be met at 3 kn" when she is
  too fast; or, under a knot and a half of your own way, no blue line and "(we have no way on to
  meet her)"). It is drawn from what you know: her course and speed as the glass made them out, her
  range as the deck judges it, yours by the compass and the log; so it is as good as those, and
  no better. Not drawn for a ship hull down.
- **Click** a ship, a boat or a buoy: its name goes into the order line where the caret is, so
  typing "steer for " and clicking the buoy puts the buoy's name after it.
- **F4**: the next filter on the officers' words (or click the bar above them).
- **F6**: go below to the chart, or come up on deck again: the same as typing `go below` or `go on
  deck`, and kept in the game's log. A couple of seconds when no gun is being worked; with the guns
  cast loose, loading or firing, your ship's full time on the ladder ([the chart](chart.md)). While
  you are on the ladder the view shows the way with the game seconds left.
- **F7**: go aloft to the crosstrees, or come down again: the same as typing `go aloft` or `come down from aloft` ([going aloft](sight.md#going-aloft-yourself)).
  You see the climb up the weather shrouds, and from the top you look down on her deck. Her own sails are drawn thin there, since a man leans out past them. **Alt+A** and **Alt+D** take
  you to the other side of the mast, when it stands in front of what you want to see.
- **Alt+R**: your written orders, on paper over the deck or the chart. In a level that has them they are laid there for you as it begins, with the
  clock stopped, and are put away when the clock first runs.
- **Page Up**, **Page Down** and **Esc**, with a paper lying there: read on, back, and put it away.
- **Alt+O**: fold the officers' words to the newest lines, or open them again (or click the ▾ at
  the left of their bar). It works with an order half typed.
- **F8**: her pitch as the game has it, eased to a third, or steadied (the deck level fore and aft).
  Only the picture changes; the page remembers the setting.
- **F9**: the deck's sounds off and on.
- **F2**: the ribbon of bearings, and the glass's aim mark, on or off. **F3**: names on what the ship knows, and the markers of ships and marks out of the picture, on or off. Both
  start on, because orders are typed with bearings.
- **F1**: the keys.

## The instruments

- **The order line**, at the foot: every order and every command of the game, typed as at the
  terminal ("make for number one", "x20", "next", "marks"). It goes into the same queue as the
  terminal's, so everything typed there works here too: **quit** in a level ends it and brings
  back the level menu (or, in a career, what comes next in it), a level's number
  at the menu starts it, the career's prompts take their answers here, and **quit** at the menu
  ends the game ("The game is ended").
- **The paper**: whatever is to be read and is not said aboard is laid over the deck on a sheet of paper: your written orders, `help` and its topics, the
  sailing directions, letters, how a level ended, and between levels the menu, your papers and the pages and questions of your career. A
  choice on it (a level, a topic of the help, a morning's answer) is a button that sends what you would have typed; you may type it instead. Close it with **Esc**, the
  cross or **Close**; an order typed with it lying there puts it away too, unless it is waiting for an answer. A question of
  your career's stays there until you have answered it. What came of your last choice is told at the top, above the next heading. Its title, or what it asks, stays among the
  officers' words, marked ▤: click it to read the paper again. One that has been answered can only be read. When a night or a day is over, click its line there to come back to **Leave the level** (in your career, **Go on**). The paper stops no clock. If the clock is running, the foot of the paper says so, with a button
  to stop it.
- **The officers' words**, on the right: everything the terminal says, from the level's opening
  on: what you typed, and every answer and report. A page opened late, or reloaded, is told it all.
  The bar above them filters what is shown: **All**; **Orders**, in place of
  the words, your written orders: what is asked of you just now, how each part stands, and the orders
  in full, with a button to lay them on paper; **Captain**, what you have ordered and the answers to it; **Officers and crew**, everything said by anyone aboard;
  **Ship**, the rest (the ship's state, the clock, the briefing); **Alerts** (⚑ when narrow), in
  place of the words, what is open and wants you: the question put to you, a danger raised and still
  standing, what an officer has just told you may be done (a button for each order he gave in brackets, and a "no" where the first lieutenant asks you of one order alone),
  or the call for orders when the clock has stopped, each with its time, who raised it,
  the urgent first and marked ⚑, and a button for each answer, sent as if typed. The plan of a raid has a button for each thing in it that you may change, and the box grows to show them all. Its tab counts
  them: "Alerts (2)". Its ground is thin, so the sea
  shows through it. **Size it** by dragging its left edge (narrower or wider), its foot (shorter or
  taller) or the brass corner between them, down to a narrow strip a few lines high; when narrow,
  the filter bar's words are shortened. **Fold it** with **Alt+O** or the ▾ at the left of its bar:
  it then shows only the newest three lines the filter shows, and any question put to you since you
  last gave an order or answer, whatever the filter, until you answer it. Alt+O or ▸ opens it again.
  The page remembers its size and whether it is folded.
- **Names** stand above the things they name, each with a thin line down to it, so that nothing is hidden by its own name.
- **The slate**, on the left: what you are told. Her head by the compass and the speed by the log. On a coast come the soundings: the last cast of
  the lead, with the ground it brought up and how long ago, and the depth the chart gives where the master
  has her. Where the two disagree by more than the tide, she is probably not where he thinks. With little under her, the feet of water
  under her keel stand beside the cast, and what she draws below it. Then the wind, her point of sailing and
  heel, the sail she carries, how her sweeps stand when they are out, what your written orders
  ask of you just now ("Aim: ..."), and the orders in force. At the foot come
  urgent alerts, marked ⚑ (a danger raised and standing, a question of danger or strain, the call for orders), until answered or gone. Our boat in tow of another vessel is told
  in the words when it happens, and not kept on the slate.
- **The binnacle**, above the order line: the compass card round her head, as the compass gives it.
- **The wind dial**, just left of the binnacle: her outline seen from above, bow always up, with
  the true wind as an arrow flying in from where it comes, so you read it against her as for
  trimming sail. A soft red zone about the wind's eye is the points she cannot sail: each side as
  far off the wind as she lies close-hauled under the sail she carries, as the master reckons it
  (none in a calm). Close-hauled, her bow is at its edge. Two pale lines from the centre to the
  rim, with a short arc between them, are where you are looking, as wide as the picture (narrow
  with the glass up), and a gold tick on the rim is north. Under it are the wind's knots
  and force ("14 kn, force 4") and where it is from her ("two points abaft the beam"), the slate's
  figures and words. It stays up with the glass. The arrow follows the wind as it is felt on deck,
  gusts and all; the slate's words are the officer of the watch's last report of it.
- **The ribbon of bearings**, across the top: the points of the compass where you look. With the
  glass up it stays, scaled to the glass's narrow field, with a tick for every degree, the figure
  every five degrees ("275°") and the points named where they fall. Two marks stand along its
  foot: her **head** now, a solid gold bow, and the **course** she is steered for, a hollow caret.
  Your own compass course is coral. Where the master steers for a heading of his own, the caret is
  pale blue with his word beside it: full and by (the wind less the angle she lies at, moving with
  the wind), by the wind, station, chase, intercept, alongside, make for, under way, or held off
  when cut braces keep her from your course. None is shown hove to, at anchor or in irons. The
  caret glides to a new aim over two or three seconds rather than jumping as he works her; a new
  order of yours moves it at once. A mark out of the ribbon's span is pinned to the nearer end with
  an arrow ("◀ head", "course 200° ▶", "◀ master: full and by").
- **The clock**, at the top right: the ship's time (the game opens at 08:00), and the rate, or
  "stopped".
- **Time running fast.** At ×2 and above, the waves and her roll and pitch do not speed up with
  the clock: they run at most half as fast again as real time, and her roll and pitch become a
  steady sway of the size she is rolling, so the deck does not shake. What matters still moves
  at the clock's rate: her heading and run through the water, the other ships, the sun and the
  wakes. The edges of the picture darken a little, more the faster the clock runs, as a steady
  sign that time is running fast. Back at ×1, all of it returns to normal within a second.

## Thick weather

`npm start -- thick-weather` is the level made for the deck. A fog bank drifts across a
short buoy course, and a strange brig comes out of the fog to the westward. Steer for No. 1 and
watch it fade into the bank; the lookout hails a sail from the masthead long before the deck can
see her.

See also: [What can be seen](sight.md), [Getting started](getting-started.md).
