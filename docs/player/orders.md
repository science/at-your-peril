[Player guide](README.md) › Steering and manoeuvring

# Steering and manoeuvring

In the game: `help orders`.

A sailing ship cannot go wherever she is pointed. The wind decides what she can do, and most
orders are about using it. If the words below are new, [Sea terms](glossary.md) explains them.

## Courses

A course is given by compass point or in degrees. Degrees count clockwise from north: 090 is
east, 180 south, 270 west. A compass point alone ("N", "ssw") is a course,
even with an officer's question open: the question stays open. Answer him "no", not "n", which is
north.

- `steer SW by W`, `steer 225`, `steer NW by N ¼ N`: a heading to hold. The points of the
  compass are 11¼° apart, and quarter and half points are understood. `set course 285`, `set a
  course to 285` and `steer a course of 285` say the same.
  - With a mast's braces cut, its yards stay where they were, and on a course near the wind they
    may lie aback. If she cannot hold your course so, the master steers the nearest one she can and
    says so once: "She'll not hold W by S with the fore braces cut, sir: the best she'll lie is NW
    by N till they're knotted." A point or less off it he steers without a word. When the braces
    are knotted he comes back to your course: "The fore braces are knotted, sir: she'll hold W by S
    now." Meanwhile `status` shows "Orders: steer W by S (held to NW by N till the fore braces are
    knotted)".
- `steer ESE 9.3 cables`, `steer 330 for 2 miles`: a course for a set distance. When she has
  run it, the officer reports, and `next` stops there. A cable is a tenth of a nautical mile.
- `proceed 1.8 miles`, `carry on for ten minutes`, or the distance alone, `1.8 miles`: on as she is,
  for so far or so long. He says what that is, "Aye aye, sir: full and by for a mile", and reports
  when it is done: "We've run our mile, sir. Full and by on the larboard tack." Nothing else is
  changed by it. If the master has work in hand, such as beating to a mark or keeping station, he
  goes on with that, and tells you when you have run your distance. Hove to, a distance means that
  he fills away for it, while a time means that she lies as she is. At anchor she can run no
  distance, and he says so. `belay` gives up the distance and leaves her as she goes.
- `hold this course for 5 cables`, `stay on this tack for half a mile`: the same, but if the master
  is working her to a mark or a ship, he leaves that for so long, and then takes it up again.
- `two points to starboard`, `ten degrees to port`, `a point to larboard`: a turn from the
  heading she has now. "Port" and "larboard" both mean left.
- `port 15`, `steer starboard 10`, `turn 10 degrees to starboard`: in a turn, a bare number is
  degrees. Points are always said as points. "deg" is read as degrees.
- `luff a point`: turn toward the wind. `bear away two points`: turn away from it.
  `fall off the wind 10` and `head up 5 degrees` say the same in degrees.
- `steady`: hold the heading she has now.

Spelled-out forms work too: "north-north-west", "nor'nor'west", "three three zero",
"course 330", "make your course west".

## Sailing close to the wind

Apollo cannot sail closer than about six points (67°) to the wind. Inside that angle her sails
lose their drive.

- `full and by`: sail as close to the wind as she will go while keeping her sails full. Add
  `starboard` or `larboard` for the tack you want; otherwise she keeps the tack she is on.
  "Close-hauled" and "haul your wind" mean the same. Named for the other tack, the master brings
  her round first: he wears her if she is sailing large, or if he judges she will not stay (a
  light air, too little way), and otherwise tacks her, and says which: "Full and by on the
  larboard tack, sir: I'll wear her round." A course you order on the other tack that would take
  her head through the wind is gone about for in the same way ("Aye aye, sir: ready about!").
  - With a mast's braces cut, its yards hold where they were and cannot be braced up. Full and by
    then means as close as she lies with those yards still full: further off the wind, perhaps
    much further if they were squared for a run. The master holds her there and says so once:
    "The fore braces are cut, sir: the fore yards won't brace up, and she'll lie no nearer the wind
    than NW by N full and by till they're knotted." When they are knotted she comes up to full and
    by again, and he says that too.
- `beat to NE 5`: get to a point 5 miles to the north-east, which is upwind, by sailing
  close-hauled and tacking as needed. `beat to NE 5 cables` for a shorter distance. The master
  chooses when to tack, and where he judges she will not stay (a light air, a heavy sea, her
  canvas forward gone) he wears instead: "She'll not stay in this, sir: I'll wear her round."
  Running or on a broad reach, when she must go onto the other tack he wears her rather than luffing
  up to tack: the turn through the stern is the shorter one from there.

A course inside the closest she will lie (about six points, 67°, from the wind) the master
questions when you give it: "She'll not lie N, sir: the wind's dead ahead. Full and by on the
larboard tack, NE by E, is as near as she'll go. Shall I keep her so?" Yes, and she sails full
and by on that tack. No, or "I know it", and he answers "We'll try her, sir"; the helmsman steers
the course, and she loses way with her sails shaking or pressed back against the masts. A course
that is the nearest she will lie, to the point, he does not question: he takes it as full and by
on that tack and says so, "Full and by, sir: N by W." To work to windward, use `full and by` or
`beat to`.

A course ordered while she already lies in irons, or has sternway, she cannot steer: the master
takes the ship to put her on it, as `get her under way, then steer` would (below), and says so:
"W, aye aye, sir. She'll not answer her helm as she lies: I'll box her off onto the starboard
tack and fill away and steer W."

## Manoeuvres

- `tack` (or `come about`, `go about`, `put her about`): turn the bow through the wind, so the
  wind comes over the other side. It is quick and loses little ground. In light air, in a heavy
  swell, with little way on her or with her canvas forward gone, she may fail to get round
  ("she's missed stays") and lie head to wind, "in irons". A gust or a shift of wind just as her
  head comes up to it can be enough. A ship carrying a large sail far aft, such as a brig's
  boom mainsail, is the more likely to hang in stays. As the helm goes down the hands haul its
  boom amidships, so that it lies edge-on to the wind when she is head to it, as the seamanship
  books direct; once her head is past the wind they ease its sheet, so that it does not hold her
  head up against paying off.
  - **Before the hands are called**, the master judges whether she will stay. If he thinks not,
    he says so instead of "Ready about": "She hasn't the way on her to stay, sir. I think we'll
    end up in irons if we tack now. Shall I wear her instead?" Yes, and she wears. No (or
    "I know it"), and he answers "We'll try her, sir. Ready about!" and tacks. Tell him "don't
    trouble me with such things" and he stops questioning tacks until you say "speak freely".
  - **A tack he cannot promise.** If he thinks she will more likely stay than not, but is not
    sure, the hands are called as ordered and he says so after the order: "I can't promise
    she'll stay, sir, in this swell." He names what tells against her: little way on her, a
    swell that will stop her, or a light air. Nothing waits on your answer; wear her instead if
    you would rather not risk it. He judges allowing for the wind's gusts and shifts, so in a
    steady breeze and an ordinary sea he says nothing.
  - **Out of irons**, the master gets her round himself. He squares the after yards and backs the
    head yards to pay her head off. Lying on her old tack again he fills her and gathers way,
    then tries the tack once more if he judges she will stay this time, and otherwise wears.
    If she will not pay off, nor wear for want of way, he box-hauls her: every yard aback, so
    she goes astern and the helm a-lee turns her stern up to the wind, then he wears her the
    rest of the way round. With her fore topsail and jib split in a light air this takes
    twenty minutes or more. Ten minutes after she missed stays he tells you what he is doing,
    and again every ten to twenty minutes until she is round.
  - **Through the wind, and coming up into it again.** With her jib gone, or hard pressed, she
    may pass the wind, be braced round, and then come up into it again going astern. The master
    boxes her off on the new tack: "Back the head yards! Brail up the spanker! Box her off!" The
    head yards aback throw her bow off, the main topsail keeps drawing to stop her going astern,
    and the after sails lift until she is on her course.
- `wear` (or `wear ship`): turn the other way, the stern through the wind. It takes longer and
  loses ground to leeward, but it always works.
  - With no way on her, lying well inside the closest she will sail (griped up into the wind, or in
    irons), the helm will not pay her off, and going astern it turns her the wrong way. The master
    says so: "She has no way on her, sir: she won't pay off. I'll cast her head with the head yards
    aback, and wear her when she has way." The head yards and headsails go aback and the helm is
    shifted while she goes astern, until her head is off the wind; then he calls "Hands wear ship! Up
    helm!" and she wears as usual.
  - If her head comes through the wind all the same, she is round on the other tack the tacking
    way, and he brings her to there: "She's come round on the other tack, sir: through the wind,
    not before it. I'll bring her to on this tack."
- Taken aback while the master has the work (sailing the course, beating to a mark), he boxes
  her off in the same way. When you are conning her yourself he does not: you are told she has
  sternway, and getting her off the wind is yours to order (`get her under way` or `wear` will do
  it). After a minute so the master offers to get her under way.
- Sternway is slow. Laid aback she goes astern at under half her speed close-hauled, and never
  much over three knots.
- Sternway. A rudder works backwards when she goes astern, and is strained by it. If she gathers
  half a knot of sternway outside a tack or a wear (sails left aback, or pinched up into the
  wind until she stops), the helm is put amidships and you are told: "She has sternway, sir: the
  helm is amidships." It is steered again when she has headway.
- **With nothing to steer by.** A course, a turn or a speed ordered with no way on her is taken, and the master says in the
  same breath why it will not come about yet: "But she's under bare poles, with no way on her to steer by: she wants sail
  first", or "But there's not a breath".
- `heave to`: stop her by bracing some sails to drive and others to push back. The crew spill
  the courses and haul them up, and lay the main and mizzen yards aback while she has way on.
  That takes her way off quickly: she is under two knots in about a minute from the order,
  sooner in a fresh breeze and later in a light air. Then the mizzen topsail is filled and she
  lies to under the main topsail aback, five to six points off the wind with almost no way on,
  drifting about a knot to leeward; the crew trim the head yards to keep her there. Ordered from
  running, he says she is hove to only once she has come up with the wind forward of the beam. A mast is
  weaker against a sail pressing it from ahead, so in a fresh breeze the master takes in the
  topgallants before he backs the yards and says so: "Topgallants in before we back her, sir."
  In a strong wind he braces the main yards only as far aback as the topmast will bear. She
  still runs on while she stops: a cable or a little more from six knots in a moderate breeze. Saying `heave to` again while she heaves to changes nothing. Any course or
  `full and by` gets her going again, and so does making sail: an order that sets sail she
  isn't carrying ("make all plain sail", "plain sail", "make all the sail she can carry") fills
  the main topsail, and she stands on full and by on the tack she lies on. Shortening sail
  does not: "reef topsails" or "close-reefed topsails" is done as she lies, with the courses
  kept hauled up, as a ship heaves to in a rising wind in order to reef.
- `stand out to sea` (or `stand off the land`, `make an offing`, `get clear of the land`, `claw off`, `put to
  sea`): the master takes her clear of the land. He chooses the course himself: one she can lie, over clear water
  by his chart, that takes her furthest from the land. "Aye aye, sir. I'll stand her out to sea: N by E, and 3 miles
  of it will give us an offing." He asks for orders when it is run. "Stand off from the brig" is a different order,
  a distance kept from a vessel. With no land within five miles he asks you for a course.
- `get her under way` (or `get us out of irons`, `get way on her`, `fill away`, `get us
  moving`): the master takes the ship, helm and sails, until she is under command, and then
  gives it back. Use it when she is in irons, taken aback, hove to, or lying still, and you want
  her sailing without ordering every yard. He says what he will do: "Get her under way, aye aye,
  sir. I'll box her off onto the larboard tack and sail her full and by." Under command means
  sailing on her course at a knot and a half or more with the helm not hard over, for half a
  minute; then the game stops and he says "She's under command, sir, on the larboard tack: NE by
  E, three knots. You have the ship, sir."
  - **What he does**, by what he finds: with no topsails or courses set he sets the topsails
    first; in irons he boxes her off (head yards aback to throw her bow off the wind) and, if
    that makes no progress in two minutes, box-hauls her; on the wrong tack he wears her round;
    otherwise he fills every sail and steers. With her jib gone she gripes up into the wind, so
    he brails up the spanker, and the mizzen too if he must, and sets them again once she
    carries an easy helm.
  - **Which tack.** Name one ("get her under way on the starboard tack"), or give a course
    ("get her under way, then steer W", which he puts her on). Otherwise he takes the tack her
    head is falling toward.
  - **When he will not:** with less than a knot of wind ("There's not a breath to fill her,
    sir"), fast alongside a vessel, already at it, or already under command ("She's under
    command now, sir").
  - If she is not under command after ten minutes he gives her back and says so: "She'll not
    come round under the canvas she has, sir."
  - Any other order about the helm or the sails takes the ship back from him.
- `belay` (or `belay that`, `cancel that`, `as you were`, `avast`): stop what is in hand. It also
  answers any open question from an officer.
  - **Your last order:** `belay` or `belay that` stops the last order you gave, while it is still
    in hand, whatever else is: order the cutter hoisted out with a course set, and "belay that" is
    the hoisting out. He names what he stops.
  - **One thing in hand:** it is stopped, and he names it: "Belay the course, aye aye, sir.
    Steady as she goes." A course or manoeuvre belayed, she holds the heading she has.
  - **Several things in hand, your last order not among them** (a course and sail being made, and
    then the drum beat to quarters, say): the game pauses and he asks, the last given first:
    "Belay which, sir: the sail, or the course?" Answer with the name (`the sail`), `the last`, or
    `all`. Any other order closes the question and belays nothing.
  - **A line that begins "belay" and names nothing he knows** is still a belay: he asks which of
    the things in hand you mean, or says there is nothing to belay.
  - **Named outright, with no question:** `belay the course`, `belay the sail`, `belay the last
    order`, `belay everything`, `belay grappling` (or `avast heaving`), `belay the firing`,
    `belay the rest` (what was to follow in "wear, then steer south"), `belay hoisting out the
    cutter` (or `belay the cutter`, `belay readying the cutter`, `avast lowering the boat`).
  - **What can be belayed:** the course or manoeuvre, with the master's work under it (a route, a
    station he keeps, laying a vessel aboard, steering her course); the sail order, a standing
    order to carry sail or to match a vessel's speed; the rest of a sequence; the grapnels while
    none holds; the guns' firing; a boat being cleared away or hoisted out, and one waiting her
    turn (the first lieutenant answers for the boats, the guns and the grapnels).
  - **Belaying the sail** stops the work in hand and leaves each sail as it is. A sail already
    spilled to be clewed up is sheeted home again; one already in its gear stays there (`sails`
    lists canvas in its gear).
  - **Belaying a boat** stops the hands where they are (see [Boats](boats.md), "Belaying the
    boat").
  - A grapnel that holds is let go only by `cast off`.

## Going home

One order ends the day's business, in every level that has an end to be asked for: `head to port`. Say it as you like: `head out
to sea`, `make for home`, `return to harbour`, `let's go home`, `make for Plymouth`, `end the mission`, `that will do for today`.

It cannot be taken back, so the first lieutenant asks once, and tells you what is left undone: "The Furet has struck, sir, and nobody of ours is in
her. Shall we make for the rendezvous all the same?" Yes ends the day, and so does the order given again. No, and you go on. Where you may not
go yet, he says what stands in the way.

- **[The first command](first-command.md#the-end-of-the-day):** once both escorts have struck, or once nothing of the convoy is left in sight.
- **A night on the French coast** ([landing people](landing.md)): the master takes her out to sea. The night is over when its work is done and the boats are back.
  Until then the first lieutenant says who is still to be landed or brought off, and the night goes on.
- **[A raid](batteries.md):** he asks whether you leave the battery for tonight. Yes gives it up.
- **[The anchorage](anchoring.md):** when the gale has blown itself out. Before that you are to lie there, and he says so.
- **[Working up](working-up.md):** at any time. An exercise in hand goes down as not accomplished, and he tells you so. `that will do for today` ends the day there with no question.
- **The corvette at daybreak:** when she and the frigate are dealt with. The road home is then laid off on the chart.
- **A trial, the sham fight or a lesson** has no such end. `quit` leaves it.

"Port" is also a side of the ship, the older word being larboard. `head to port` is always for home. `ten degrees to port`, `turn to port` and `hard to port`
are for the helm.

## Two orders in one

Join orders with "then": `tack, then make for No. 1` or `wear, then steer south`. The second
starts when the first is done. "And" joins them the same way when each part is a whole order:
`wear and steer SE` is `wear, then steer SE`.

A sail order is the exception. Sail is always handled alongside whatever the helm is doing, so a
sail order and the order after it are given together: `make sail topsails, then steer 330` sets
the topsails and puts the helm over at once. The
officer reads it back as one: "All hands to shorten sail, and steer NW by N." Anything after that
pair waits for the helm order in the usual way. A new sail order on its own later does not cancel
the course.

## Orders of three parts and more

An order may have as many parts as you like, and they need not all be for the helm: `weigh, then pull her ahead a hundred yards,
then let go the anchor`, or `heave to, then hoist out the cutter, then steer north`. Each part is begun when the one before it is
done: the boat is hoisted out once the ship lies hove to, and the ship is under way again once the boat is in the water. The
officer says over what is to follow ("When that's done, sir: hoist out the cutter, then steer north."), and `orders` shows it as
"To follow".

If the part in hand cannot be done, or you belay it, or you give the helm another order meanwhile, the rest is not gone on to.
The officer of the watch says so, and what it was, so that you can give it again.

A wait may be one of the parts: `heave to, wait till the way is off her, then hoist out the cutter`.

## Orders the master carries out

In the sea trials there are orders that hand the conning to the sailing master: `round`,
`make for`, `bring to by` and `sail the course`. See [Sea trials](sea-trials.md).

## When an order is not understood

If part of an order is missing, the officer asks ("Steer what course, sir?"). If nothing in it
can be placed, he says "I don't understand, sir." See
[How your orders are understood](understanding.md).

Next: [Sails](sails.md).
