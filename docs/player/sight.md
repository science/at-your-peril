[Player guide](README.md) › What can be seen

# What can be seen: the horizon and fog

What you know of the sea round you is what your people can see. One rule decides it, for your
ship and for every other: how far off a thing is, how much of it stands above the horizon, and
how thick the air is between. In the game, `help sight` says the same in short.

## The horizon

The sea curves away. A man's horizon lies about 2.08 × √h nautical miles off, with h his height
of eye in metres.

- **From the quarterdeck** of a frigate (an eye about 5½ m above the water) the horizon is a
  little under five miles off.
- **From the masthead** (the lookout at the topmast crosstrees, about 33 m up) it is about
  twelve miles off.
- **A far ship shows her topsails first.** Her truck, the top of her mast, stands some 47 m high
  on a frigate, so she can be seen over the horizon long after her hull has gone below it. As
  she closes, her topsails lift, then her courses, then her hull.

So the masthead sees a sail the deck cannot. Your ship knows what either sees. You, on the
quarterdeck, see what the deck sees.

## The air

The air veils what is far off, more the further it is.

- **The levels so far** have the weather of an ordinary day: anything as big as a ship can be
  seen four miles off and no further.
- **Small things** (buoys, a raft, a cask) are lost beyond two and a half miles in any weather.
- **Thick weather** (`npm start thick-weather`) is a very clear day, twenty-five miles in the
  clear, with fog banks lying on the sea.

## Fog banks

- **A bank drifts with the wind,** at about two fifths of its speed.
- **Inside a bank** you can see a cable or so.
- **A bank between two ships hides each from the other,** though both stand in clear air.
- **A level may say when the fog breaks up** (usually in the forenoon) **or comes in** (towards
  evening).

When fog hides a vessel, the watch loses her course and speed, as it does for any vessel out of
sight. A signal she makes through fog cannot be read: the signal midshipman reports that the
weather is too thick.

## Night

At night less is seen, and lights are seen far off. [Night](night.md) tells how.

## What the ship knows

Your ship keeps a record of everything her people have seen: when each thing was first seen and
by whom, when and where it was last seen, and the watch's last figure for a vessel's course and
speed. The officers speak from it.

- **A new sail is hailed** once the lookout is sure of her: "Lookout: Sail ho! Two points on the
  larboard bow." The masthead takes about a minute to be sure, the deck about two, and a sail at
  the very edge of sight five times as long. The game stops for it.
- **A thing lost in fog is reported:** "Officer of the watch: We have lost No. 1 buoy in the fog,
  sir." So is a thing lost in the dark: "We have lost the brig in the dark, sir." A thing that
  drops astern out of sight is not.
- **Seen again, it is reported again:** "No. 1 buoy again, sir, two points abaft the larboard
  beam."
- **What was in sight when the level began is known from the start,** and is not hailed.
- **`marks`** lists what is in sight from the deck, then what the masthead reports that the
  deck cannot see, then what was lost in the fog, with where it was last seen and how long ago:

      No. 1 buoy (a red can buoy): WSW, two points on the larboard bow, 9 cables
      The strange sail: reported from the masthead, WSW by W, a point on the larboard bow
      No. 2 buoy: lost in the fog 3 minutes ago, last seen W by S, 18 cables

- **A sail whose name nobody aboard knows** is "the strange sail". You may call her that, "the
  sail" or "the stranger"; her own name means nothing to your people until they know it. A name
  nobody aboard knows is answered "I know of no vessel by that name, sir", with the vessels in
  sight to choose from; answering with one of them alone ("Vigilante") gives the order on her.
- **Each strange sail has a letter**, A, B, C and on, in the order she was first sighted: on her
  mark on the deck, on the chart and in the god view. The letters skip E, N, S and W (the compass
  points), I, O and X. Use it in any order: "make for B", "fire at C as they bear", "keep station
  on A's larboard beam", "what do you make of B?". Your officers never say it: they answer with
  what they call her ("Aye aye, sir: the chasse-marée on the lee bow"). Once she is named, her name
  takes the letter's place on the pages; the letter still serves in orders, and is never given to
  another sail in the same game.
- **The period's words for one of several**, as the sea officers used them: "the headmost" and
  "the sternmost" (along their course, once the watch has it), "the weathermost" and "the
  leewardmost" (by the wind), "the largest" and "the smallest", each alone or with her kind ("make
  for the headmost chasse-marée", "close the leewardmost of them"); and "the chase", the sail you
  are chasing or intercepting ("fire at the chase as they bear"). Each is worked out from what
  your people see when you give the order; if two lie too close to tell, the officer asks. Your
  officers speak of two sails alike in the same words ("the headmost chasse-marée is hauling her
  wind, sir"), and by where they lie when neither word tells them apart.
- **A sail named by her kind** ("make for the chasse-marée", "close the brig") means any sail of
  that kind in sight, known by name or not. If one fits, she is meant. If several do, the officer
  asks which, by where each lies: "Would that be the Marie-Jeanne, three cables to the north-west,
  or the chasse-marée, eight cables to the south-east, sir?" Answer with her name, her letter, or
  the way he gave ("the one to the south-east"), and the order is given on her.
- **An order about a vessel out of sight** ("make for the strange sail", "keep station on her")
  is answered by the master with what he has: "The strange sail was last seen WSW, three miles
  off, twelve minutes ago, sir. I cannot work on her till she is in sight again." A buoy lost in
  the fog is still on the master's chart, and he will make for it.

## Making out a strange sail

A strange sail is made out by stages as she closes. Each stage is reported once, and from then on
your people call her by what they know.

1. **A sail.** Something is there, on a bearing: the hail.
2. **Her rig:** "Officer of the watch: The strange sail is a brig, sir." From then on she is "the
   brig", and you may call her that. Her rig cannot be read while she is end-on to you, within
   about two points of bow or stern on.
3. **What she looks to be:** after about five minutes of study, hull down or nearer, within twelve
   miles: "Officer of the watch: The brig looks like a man-of-war, sir, by her royals and the square
   spread of her yards: a brig-sloop, I should think. It's guess-work yet." This is a supposition,
   and he may be wrong (below). She is still "the brig". It is not said once her ports have been
   counted first: they say what she is.
4. **Her colours,** if she shows any: "The brig is showing French colours, sir." If she changes
   them, or hauls them down, you are told. Colours decide nothing until she fires under them.
5. **Her force:** "The brig is a brig-sloop of 18 guns, sir." Her ports must be above the horizon
   and in view, so not when she is end-on. From then on she is "the brig-sloop", and still answers
   to "the brig". If he had supposed her something else, he says so: "She's no gun-brig after all,
   sir: the brig is a brig-sloop of 18 guns."
6. **Her name:** read on her stern, painted there with her port, when she shows it you: within 60
   degrees of stern-on, her quarter or her stern, not her beam or her bow. The officer of the watch
   reads it with his glass within 3 cables, a man-of-war's larger letters within 5, and less far in
   haze, fog or failing light: "Officer of the watch: She's showing us her stern, sir: Jeune
   Adèle." Your own glass reads it at once when you study her in range with her stern to you:
   "You read her name on her stern: the Jeune Adèle." (on the deck page, her name then shows in
   the glass), and no officer says it after. Close aboard, within a cable, it is read from any
   side: "The chasse-marée is the Jeune Adèle, sir: I can read her name on her stern." A prize
   taken is known by her papers: "First lieutenant: The chasse-marée is ours, sir: her papers name
   her the Jeune Adèle." From then on she is called by her name, and answers to it in your orders.

Ships your orders name, as in the first command, are strangers all the same when first seen. An
escort judged a man-of-war of her rig is given her briefed name as a supposition ("the Vigilante,
I should think"), and it is known once her ports are counted or she fires on you under her
colours. Two strangers called alike are told apart by where they lie ("the chasse-marée on the
starboard bow", "the nearer lugger ahead"), and "the nearest sail" or "the nearest chasse-marée"
names one in an order. "The enemy" is the nearest man-of-war of theirs that has not struck. "Where are
they?" or "where did they go?" gives you those in sight, and for each of the others where she was last
seen, how far that is from you now, and how long ago. How an order naming a ship not yet made out is taken is in
[The first command](first-command.md).

### How sure he is

What she looks to be is drawn against how often officers of the time were right, by her range.
The figures are estimates from the logs and accounts (`docs/references/identifying-a-ship.md`):

- **Beyond 6 miles:** man-of-war or merchantman, right two times in three; her class three in
  five.
- **4 to 6 miles:** four times in five; her class three in four.
- **2 to 4 miles:** nine times in ten, her class too. A man-of-war's pendant, seen in fair air,
  is strong evidence that she is one, though a privateer may wear one falsely. Here he also gives an opinion
  of where she was built: "A Frenchman by the cut of her sails, though she shows British colours."
  He is right four times in five, and no better than one in two where her colours are not her
  build's (a prize keeps her build; a ruse hides it).
- **1 to 2 miles:** nineteen times in twenty; within a mile, in daylight, he is sure.

Haze, dusk and an end-on aspect make him wrong more often, and when he is wrong about her class
he errs toward the larger: a gun-brig called a brig-sloop, a frigate a two-decker. End-on, her
class is no better than a guess. He gives his reason in a few words: her royals and the spread of
her yards far off, the way she handles her canvas, her pendant, the crowd on her deck. Paint is
never a reason: in 1796 it told nothing of a man-of-war.

He looks at her again as she comes within four miles, two miles and one, and speaks when he
changes his mind: "The brig is no brig-sloop, sir, I think: a gun-brig, rather, by her pendant."

Ask "what flag is she flying?" and he tells you what colours she shows, if they can be seen.
Ask the master "what do you make of her?" and, until her ports are counted, he gives the same
supposition. Study her through your own glass on the deck (`study the brig`, or hold the glass on
her in the captain's view) and your own look is added under her course and sails: "a man-of-war,
a gun-brig, by her look; French-built".

### Going aloft yourself

"Go aloft", "I'll go aloft myself" or "climb the mast" takes you up the weather shrouds to the crosstrees of the mainmast, with a glass at your back. (A King's ship has no crow's nest. You may
say it, and you will be told once what we call it.) "Come down" brings you back to the deck. F7 does both in the captain's view.

- **What you gain** is the height of your eye and nothing else: 24 metres in the sloop, and under three on her quarterdeck. The horizon is at nine or ten miles and not at three. A ship whose masts
  alone show from the deck is seen to her hull. You look over low land, an islet or a mole to the water behind it. What was the lookout's word until then is in front of you, and you can study it with your glass.
- **What it costs** is time. In smooth water the climb is two minutes each way in the sloop, and twice that in a sea of two metres. The first lieutenant has the deck meanwhile. An order that you hail down is heard and obeyed;
  the chart is below, and you have none up there.
- **It is for when there is no fight.** At quarters, or with an enemy or a battery within a mile and a half, the first lieutenant tells you that your place is on deck. If an enemy comes within that while you are up there, he hails you once to come down;
  you may stay. When the people go to quarters you come down.

#### Looking into a harbour

`npm start look-in` lays the sloop off Bréhat on a clear forenoon, out of the reach of the guns; `look-in-saint-quay`, `look-in-binic`, `look-in-le-legue`, `look-in-erquy`, `look-in-dahouet` and `look-in-saint-cast` lay her off the others. In your career the same look comes from the week ([the week](the-week.md)).

- **From the deck** you see what the land lets you. Off Bréhat the island hides the road, and a vessel there is two masts over the land.
- **Go aloft.** The lookout tells you where the place lies. What is there is for your own glass.
- **What the land hides, you are not told.** With only her masts showing, the glass gives you her masts and how she may be rigged, and nothing of her hull or her guns. She may open from behind the land as the ship drifts, and the lookout says so; hold the glass on her again. Off Bréhat the rising tide is the time to look.
- **Hold the glass upon a thing** until it is made out: a bank of earth, houses, masts. Nothing ashore has a name on the page before that; from then on it has one, and it is in your notes. If you play by words alone, `study the shore` runs the glass along it and tells you the shapes of things, and `study masts` or `study the bank of earth` holds it on one of them. Asked for a second time, or with Alt+B on the page, its bearing is measured.
- **Come down** when you have seen enough. The first lieutenant asks whether he shall make sail. At your yes the look is over, and its last page is what you made out. What you did not put the glass to is not in it.
- **The tide sets her along** while you are up there. The pilot hails you if it is setting her on a shoal; "fill and stand off", or yes to him. A thing may open from behind the land as she goes, and another be shut in.

### An officer aloft with a glass

"Take a glass to the masthead" (or "Mr Lisle, take a glass to the masthead", "send an officer
aloft with a glass") sends Mr Lisle up, or the next officer if he is away in a boat. After a
minute's climb the masthead reads a strange sail with a glass, as the deck does, and sees her
beyond the deck's horizon: "Mr Lisle, at the masthead: Deck there! The strange sail is a brig,
sir." He is away from the deck while he is up there: he comes down to his guns when you beat to
quarters ("Mr Lisle has come down from the masthead to his guns, sir"), and to take his boat when
she is sent away; he is not sent at quarters. "Come down from the masthead" calls him down.

Every officer calls her by the same words at each stage: the officer of the watch, the first
lieutenant and the master's list alike. Nothing is said of a vessel nobody aboard has sighted,
and her striking is told once.

The officer of the watch reads her with his glass, so the deck makes her out at about eight
times the range the eye alone would allow; the masthead lookout sees by eye, unless an officer is
up there with a glass. The air limits both
alike: in haze or near fog, her rig is read only well inside the distance she is seen at, and her
colours and ports nearer still. Each stage takes a while to read with the glass on her: her rig
about a minute, what she looks to be five minutes, her colours twenty seconds, her ports two minutes.

A vessel known by name from the start of a level is not made out in stages: you know her already.

## Ranges by eye

Every range you are told is judged by eye, with the officer of the watch's glass, and is given as
a seaman would give it, the coarser the further off:

- inside five cables, to the half cable ("4.5 cables", "half a cable");
- inside two miles, to the cable ("12 cables");
- inside five miles, to the half mile ("2.5 miles");
- beyond, to the mile ("8 miles").

A range is judged while some of her hull shows above the horizon. Once only her sails show she is
**hull down**: her bearing is known, her range is not. A frigate's hull goes down from your
quarterdeck at about ten miles.

**Study her through the glass.** `study the brig` gives what you make out of her yourself, through
the glass: her course to the point, her speed to the half knot and the sail she carries (within two
miles), closer than the watch's figure and kept until she alters or about ten minutes pass.
`study the brig harm` adds her harm as it can be seen: within six cables by the glass, shot holes in
her side ("we've hulled her"), or, where every ball glanced off, "her side scored where shot glanced
off", and her canvas and a mast struck as well (by the carpenter's grades, never for a graze or
grape). The captain's view draws a hole in her side, or a pale scrape where a ball glanced off, only
within the same six cables, so what is drawn and what the study says agree. In the captain's view (`deck.md`) holding
her in the glass does this for you.

**Ask the master.** `what do you make of number one?` (or of the brig, or of the hoy) is answered
with the best bearing and range he has:

- In sight: "No. 1 buoy bears WSW, two points on the larboard bow, 6 cables off, sir." For a
  vessel he adds her course and speed, or how long until he has them; for one hull down, "hull
  down, sir: too far off to judge her distance."
- A buoy out of sight: "No. 1 buoy is out of sight, sir. By my reckoning it bears WSW, a point on
  the larboard bow, 4 cables off." A buoy does not move, so he reckons it from your own run.
- A vessel out of sight: where she was last seen and how long ago, and, if the watch had her course
  and speed, where she would be now if she held them.

For a vessel in sight he then says what he can make of her force, and it grows as she closes:

- Hull down, or her rig not yet made out: nothing of it.
- Her rig made out: "She's brig-rigged." (or ship-rigged, a lugger, cutter-rigged).
- Within about two miles, with her side toward you: her ports a side, and what she looks to be,
  a man-of-war, a privateer or a merchantman. "She's brig-rigged, with six ports a side: a
  man-of-war, by her ports and the crowd on her deck."
- Within about a mile: a guess at the weight of her long guns, given as her true size and the
  next heavier ("I'd guess sixes or eights, long guns"), so the guess is never lighter than the
  truth. If she carries carronades he says there are short guns among them, and inside about four
  cables he names their weight ("carronades, thirty-twos by the look of them").

In haze, fog or the dusk he needs to be nearer for each: the air must be as plain at her range as
it is at two miles (or one) on an ordinary day.

The god view draws what your ship knows and her deck cannot see over the truth: a thing lost in
the fog as a dashed ring where it was last seen, with how long ago, and a thing the masthead
reports with a faint line of bearing from the ship (the "fog banks and horizons" layer).

## The thick-weather level

`npm start thick-weather`: HMS Apollo under topsails on a clear day, with No. 1 buoy on the
larboard bow and No. 2 beyond it. A fog bank drifts down across the way to No. 1, and a brig is
coming up from the west-south-west, far beyond the deck's horizon. It is a level to look about
in: there is no judging. The god view draws the fog banks and your ship's two horizons (the
"fog banks and horizons" layer).
