[Player guide](README.md) › Boarding the hoy

# Boarding the hoy

In the game: `help boarding` (or `help hoy`).

    npm start hoy

A dockyard hoy, a small single-masted vessel of about 19 metres that carried stores, water and
powder about Plymouth Sound, lies moored to her buoy. Apollo starts under topsails three cables
to windward of a start line, running down toward it; the hoy's buoy is four cables beyond it.

As you cross the line the hoy slips her mooring. Her people take about a minute to make sail;
then she bears away onto a reach and gathers way over two or three minutes, to four knots. She
stands away somewhere between 80 and 150 degrees off the wind, on either tack, and you do not
know which until she goes. She keeps that angle to the wind as it shifts, so the chase can always
be won (she stands in for a larger ship). In the single trial her angle is always 120 degrees;
in working up it is drawn afresh each day.

In working up the hoy is the first exercise of the second part, which begins the day after the
exercises under sail are all performed. See [Working up](working-up.md).

Your task is the one Steel's *Seamanship* (1794) describes for laying a ship aboard under way:
come up in her wake, range up on her quarter, and close her side to side. Then grapple and board
her.

## Quarters

- `beat to quarters` (or `clear for action`): the drum beats and every man goes to his station
  at once. Clearing the ship for action takes six minutes for this well-drilled company, and the
  first lieutenant says so: "She'll be cleared for action in six minutes." He reports "Cleared for action, sir" when it is done.
- `beat to quarters, quietly` (or `clear for action quietly`, `beat to quarters without the drum`):
  the same, without the drum and fife. The boatswain's mates pass the word along the decks instead,
  and clearing for action takes the same time. No other ship hears the drum either way.
  `status` says how long is left.
- `are we at quarters?` (or `are we cleared for action?`): the first lieutenant says whether the
  people are at their watch stations, at quarters and clearing (with the time left), or cleared.
- The boarders are armed and mustered as she clears, so `boarders away` waits for it. Before the
  drum: "We're not at quarters, sir: the boarders aren't called." While clearing: "We're not
  cleared for action yet, sir: four minutes more." Grappling needs no quarters.
- `prepare boarders` (or `stand by to board`, `muster the boarders`, `boarders stand by`) asks
  after them. It is not an order to board, nor to lay her aboard. Cleared for action: "The
  boarders are mustered, sir." While clearing: "The boarders will be mustered as she clears for
  action, sir: four minutes more." Before the drum the first lieutenant offers it: "We're not at
  quarters, sir, and the boarders are mustered when the drum beats. Shall I beat to quarters?"
  `yes` beats to quarters.
- Beat to quarters early: the run in to the start line takes about four minutes, and the chase
  longer. The master's own run (par) beats to quarters at the start.
- `beat the retreat` (or `secure from quarters`) stands her down. It is refused while the
  boarders are across.

## Matching her speed

Under topsails in force 4, Apollo makes five to six knots on a reach: enough to catch the hoy,
too much to lie alongside her. The grapnels hold only when the two are within a knot of the same
speed, and best within half a knot. Slow her without taking sail in:

- `shiver the main topsail` (and the fore and mizzen topsails, and the spanker) spills a sail's
  wind. Each sail shivered takes off about half a knot to a knot. See [Sails](sails.md).
- `back the mizzen topsail` braces it aback, so the wind presses on its forward side and holds
  her back. This was the period way for a faster ship to keep station on a slower one. The main
  and fore topsails are backed the same way, and the mast's course is hauled up first. A mast is
  stayed to bear a load from astern, and is weaker against a sail pressing it from ahead. So when
  it blows fresh the master takes in the topgallant above the yard before he backs it, and asks:
  "The main topgallant mast will not stand it aback in this, sir. Shall I take in the main
  topgallant first?" Say yes, or nothing, and the yard is backed when the sail is in ("The main
  topsail is aback, sir."). Say no and it is backed at once, at the mast's risk. In a strong
  wind, where the topmast would not stand even its topsail aback, he shivers the yard and asks
  "Shall I shiver it instead?"
- `fill the main topsail`, or `fill the sails`, draws again.

Steering a few degrees off her course also closes or opens the gap between the two hulls.

### By your own helm, with the master on the sails

You can keep the helm and leave only the speed to the master. This is the sequence the game's own
demonstration plays (`test/cli/alongside-demo.test.ts`), and it takes the hoy inside par:

1. `match course and speed with the hoy`. He steers her course and holds her speed. Wait for
   "Steering the hoy's course, sir".
2. `give us half a knot on her`. He holds her speed and half a knot over, so you gain on her
   steadily. At the same time edge toward her with a helm order: `starboard 6` if she is on your
   starboard hand. A helm order ends his steering of her course and leaves his work on the sails.
3. When she is abreast, `match her speed`. He goes on from the sails as he has them, so she does
   not surge.
4. Six degrees of convergence at four knots brings the hulls together at under half a knot: a
   gentle touch. `grapple her` when she is within reach, and ask again if the men say she is not.
5. `boarders away` when she is fast.

Gain and close together. If you close first and gain afterwards you cross her wake, and if you
gain first and close afterwards you run out of time: at four knots, five degrees closes a
hundred yards in about eight and a half minutes. The master may warn that you are coming up on her too fast while you are still half a
knot over her speed. The warning is his forecast from that moment; `match her speed` is the remedy.

## Laying her aboard: the master's way

Or leave it to the master: `lay her aboard` (or `lay her alongside`, `range up alongside her`).
He does as Steel describes:

- He chases her with every sail drawing, steering for a point on her quarter as it is at that
  moment: astern of her and out to the side he means to lie on. He does not steer ahead of her
  to cut her off. His course comes round into her wake as he closes, and he comes up from astern:
  a stern chase, the simple and sure way. He never crosses close under her stern.
- He chooses his sail for her course, the one he will range up on, whatever he steers for the
  moment to reach her.
- You may steer the shorter way yourself and give the order when you are close. Steering for
  where her quarter will be brings the ship up with her a minute or two sooner than his chase
  (measured in the hoy's trial, where she starts four cables off). Give the order from astern of
  her beam and on the side he will lay her: from abeam or ahead of her he first falls back into
  her wake, and the gain is lost.
- Near her he steers her course, and edges in only a few degrees at a time, so the hulls close
  slowly. To windward of her the wind is already setting the frigate down, so from 20 metres off
  he closes at no more than half a knot.
- If he is on the wrong side of her, he crosses her wake. He steers two points (22½ degrees) off
  her course toward it, at the speed that brings him to her wake 60 metres astern of her: the
  further ahead of that he lies, the slower he goes. If no speed would do it, because he is too
  far ahead or too near her side, he holds her course and drops back first. He never crosses her
  bows. He leaves the sail plan alone until he is across.
- He matches her speed by shivering topsails, one or more at a time, and filling them again.
  With the topsails and spanker all shivering he lets fly the staysails' and jib's sheets, which
  on a reach would otherwise drive her on at the hoy's speed. The last resort is the mizzen
  topsail backed.
- When she lies close alongside at her speed he reports "Alongside, sir, starboard side to". He
  does not report it while the hands are still making or taking in sail, because her speed is
  not yet settled. He keeps her there until she is lashed alongside, or until you give another
  helm order or sail order. Either fills every sail he had spilled.

The sail is the master's while he lays her aboard, as it is when he matches a vessel's speed. He
does not ask leave, and his reports of it do not stop the game:

- **Far off, he carries sail to gain on her.** If the sail you have gives less than her speed and
  a knot and a half over, he makes the smallest sail his table says will do it: "Making sail to
  come up with the hoy, sir: plain sail." He never sets more than he judges she can carry.
- **Nearly up with her, he chooses the sail for holding her speed.** About four minutes before he
  would range up, he looks at the sail again. If it gives much more than her speed (more than he
  could lose by spilling three sails), he shortens then, so that the canvas is in before he comes
  alongside and not while he does: "Shortening sail not to overrun the hoy, sir: topsails."
  From there he ranges up under that sail, at whatever it gives over her speed.
- **If she cannot do it,** he says so once: "The hoy has the heels of us, sir, under all the sail
  she'll bear." or "We'll overrun the hoy, sir, even with every sail spilled." When more sail would
  not draw on this course (studding sails close-hauled), "on this course, under all the sail that
  will draw": bear away, and he may make more. When she is slower than you but you cannot close her
  as fast as the order wants, he says so with her speed and yours, as the watch reckons them: "I can't
  close the hoy as fast as you'd like, sir: she makes two knots to our three."
- **After "Alongside, sir" he leaves the sail plan alone** and holds her by spilling and filling
  only, so that nothing changes under the men at the grapnels.
- **A sail order from you takes the sail back, and ends his work.** That includes a plan ("make
  sail topsails"), a step ("shorten sail"), a sail worked by name ("clew up the courses"), and a
  sail worked by hand ("shiver the main topsail", "fill the sails"). The answer says so: "Aye
  aye, sir: plain sail. All hands to make sail. I leave off laying the hoy aboard." Beating to
  quarters, the grapnels and the boarders are not sail orders and leave him at it.
- **A standing order to carry sail ends when you give "lay her aboard",** since two cannot have
  the sail. Sail work already in hand goes on until he orders otherwise.

The trial's orders do not keep you to topsails. They say what the Admiralty says of most
services: "You are to use all possible dispatch in this service, having at the same time a due
regard for the safety of His Majesty's ship, her masts, her sails and her people, for all which
you will answer." The sail is yours to judge, and you answer for it whether you carried too
little or too much. The master's own run begins under topsails and changes sail by the rules
above.

What he tells you as he goes:

- **His answer names the side and the way there.** "Lay the hoy aboard, aye aye, sir. Her lee
  side: I'll pass under her stern and range up on her starboard quarter." The way depends on
  where you lie from her: far off he comes up astern of her; on her other side he passes under
  her stern; astern of her he ranges up; ahead of her he drops back until she is abreast; abreast
  of her he edges in.
- **A word at each stage, as he comes to it:** "Ranging up on her starboard quarter, sir.",
  "Under her stern, sir, and ranging up on her starboard quarter.", "Abreast of her, sir: edging
  in.", and then "Alongside, sir". These are routine reports: with normal auto-pause the game
  runs on. Each stage is said once, and never the one his answer already named. Once he has said
  she is abreast, a few yards gained or lost are not reported.
- **`status` names the stage,** where the frigate lies and the sails he has spilled: "Orders: lay
  the hoy aboard (ranging up on her starboard quarter, 40 yards astern; the main topsail
  shivered)". "Astern" and "ahead" are measured from his place abreast of her. Alongside, with
  the order done, it reads "keep the hoy alongside (alongside on her starboard side, 7 yards off;
  ...)", for he goes on holding her there.
- **An order that ends his work says so.** Any helm order or sail order ends laying her aboard:
  "Aye aye, sir. I leave off laying the hoy aboard." `belay` stops it as well, and after "Alongside" it names
  what it stops: "Belay keeping the hoy alongside, aye aye, sir."

Which side he takes, when you name none:

- **Her weather side,** the side the wind blows from. The wind then presses the frigate onto the
  hoy and keeps the grapnel lines slack, and the hoy cannot run off to leeward. It is one of
  Steel's two ways of boarding a ship on a wind. It is also the quicker here: over ten seeds and
  twelve of her courses he was alongside in 12 minutes on average, with no firm or hard blow,
  against 16 minutes on her lee side.
- **Her lee side, if you are already close under her lee:** within two cables of her on her lee
  hand, and abreast or ahead of her. To reach her weather side from there he would have to drop
  astern and work up across her wake, which costs more than it gains. He says so: "She's to
  windward of us: I'll take her lee side, and range up on her starboard quarter."
- **On her lee quarter he still takes her weather side.** He is astern of her already, and passes
  under her stern at little cost.
- **To choose, name your own side or hers.** `lay her alongside, starboard side to` puts the
  frigate's starboard side against the hoy, whichever side of her that is. `come alongside the hoy
  on her starboard side` names hers. `on her lee side`, `on her weather side`, `to leeward`, `to
  windward of her` name her side by the wind as it blows when you give the order, and he reads it
  back by name: "Larboard side to, on her starboard side". He then crosses her wake if he must. Her lee side is slow when she sails close to the wind (80 or 90 degrees off it): the
  frigate, close-hauled herself, cannot point high enough to close the last few yards, and may
  take half an hour.

In force 4 he takes about twelve minutes, from the order at the start line to alongside. In a
lighter wind he makes more sail for the chase himself.

## Coming alongside

How hard the hulls meet is measured by how fast they close, straight into each other's side. Two
hulls sliding past each other at two knots, but closing at a quarter of a knot, only touch:

- Up to half a knot: a gentle touch, no harm done.
- Half a knot to a knot and a half: a firm knock, reported but costing nothing.
- More than a knot and a half: a hard blow. It adds 15 minutes to your time, as touching a buoy
  does.

The frigate is about ten times the hoy's weight, so the hoy gives way when pressed: the hulls
never pass through each other.

Touching the hoy is the purpose here, so the game does not stop for it once she is a vessel you
mean to be close to: one the master is laying aboard or keeping station on, one being grappled,
or the vessel engaged when you are at quarters. Then:

- A gentle touch or a firm knock is told in one line ("The hoy is against our starboard quarter,
  sir.") and the game runs on.
- While she rubs and bounces along the side you are told once. You hear of her again only if a
  knock is harder than the last, or after she has been clear of the side for twenty seconds.
- A hard blow stops the game, as before.
- With aggressive auto-pause every touch that is told stops the game.

A touch of anything else (a buoy, a stranger, the hoy before any of those orders) stops the game
as it always did.

## Grapnels and boarders

- `grapple her` (or `throw the grapnels`). The first lieutenant refuses if she is not alongside
  (rail to rail more than 8 metres), if she is not abreast of you ("She's not abreast of us yet,
  sir": her middle must lie between your forecastle and your quarterdeck, where the grapnels are
  thrown from), if there is more than a knot between your speeds, or if your heads are more than
  30 degrees apart, and says which.
- The grapnels are thrown by hand about every 15 seconds. Lying close and steady alongside
  (within about 4 m, and under half a knot between you), the forecastle and the quarterdeck throw
  together, each until its grapnel holds; otherwise one goes at a time, from each end in turn. Each
  holds or misses: more often the closer and the steadier you lie. A
  miss is hauled in and thrown again without a word. A grapnel that holds is reported ("A grapnel
  holds forward, sir") and the game runs on.
- If she cannot be reached for two throws running, the men leave off by themselves and the game
  stops with the reason: "We've left off heaving the grapnels, sir: she's too far off" (more than
  12 metres), "there's too much way between us" (more than a knot), "she's drawn ahead of us" or
  "she's dropped astern" (no longer abreast). Bring her back alongside and give the order again.
- `belay grappling` (or `avast heaving`) stops the throwing while no grapnel holds.
- When one holds forward and one aft, the lines are hauled taut and lashed, which takes half a
  minute: "Fast, sir, fore and aft." The hoy's people let fly her sheets, and she lies lashed
  alongside and goes where the frigate goes.
- Before she is fast, if she goes out of reach in any of those ways while a grapnel holds, the
  lines that hold are torn away ("The grapnel line has parted, sir!"), and you must grapple again.
- `boarders away` when she is fast and cleared for action. A minute later: "Boarders aboard her, sir. The hoy is ours."
  The exercise is finished, timed from the start line.
- `cast off` lets her go. It is refused while the boarders are aboard her.

## The god view

The hoy is drawn as an orange hull pointed along her heading, with an arrow of a minute's run
when she is under way and her state and speed beside her. The Sea trial panel says how the chase
stands.

## A note on history

Boarding at sea was real, not only a thing of films. Ships of every size boarded each other in
action. Nelson's 74, the *Captain*, boarded two Spanish ships at Cape St Vincent in 1797. Broke's
*Shannon* carried the *Chesapeake* by boarding in 1813, in about ten minutes from the moment he
crossed. Cochrane's little *Speedy*, with 54 men, boarded and took the 32-gun *Gamo* in 1801.

It rarely went the way this exercise does. In battle, ships usually came together by fouling: one
had lost a mast or her wheel, could not steer, and swung into her enemy, where anchors, booms or
rigging caught. Men lashed the two together under fire, and grapnels came after. A ship that ran
aboard on purpose drove her bow into the enemy's quarter and broke her own bowsprit doing it.
Boarding mostly finished an enemy already beaten by gunfire. Tried by the side that was losing
the gunnery, it usually failed. The commonest boarding of all was by boats, at night, against a
vessel at anchor ("cutting out").

The game makes this a training exercise in the seamanship of laying a ship alongside another
under way, which Steel's *Seamanship* (1794) describes. No record shows the Royal Navy rehearsing
it against a vessel while working up: crews drilled as boarders on deck. A hoy was taken for
real, though: in June 1810 escaped French prisoners carried the *Union* powder hoy out of the
Hamoaze and reached France, and the cruisers sent after her missed her.
See `docs/references/boarding-in-action.md` and `docs/references/boarding-under-way.md`.

Next: [Working up](working-up.md).

## Ships that run aboard of each other (with `--boarding`)

*Off by default while it is being built:*

    npm start first-command -- --boarding

Any two ships that meet are stopped, shoved and turned by the blow, each by her weight and by where
it falls. A heavier ship is not sailed through, and the enemy's ships run foul of each other as you
may. Your bowsprit goes in over a low deck and brings up in her shrouds; against a side higher than
itself it breaks.

The harm grows with the square of the speed, so four knots is sixteen times as bad as one:

- **At a knot,** coming in square, you will probably lose the jib-boom, and at two knots certainly.
- **The bowsprit** goes into her shrouds, which stretch as hemp does and bring you up over some
  seconds. At one or two knots it mostly holds. At four her shrouds usually part and let it through;
  now and then it breaks.
- **At three or four knots** her bulwark may be stove in, and along her side the chains that hold her
  shrouds may go and the mast they held be sprung.

Her hull is hardly ever stove. The boatswain tells you what is broken, on both ships. The officer of
the watch tells you when two others have run aboard of each other.

### Holding her, and getting clear

Ships that meet may foul: a bowsprit's gear hooks in the shrouds, an anchor catches, yards lock. The
sea works at whatever holds you, and any of it may part. You can hold her better, or cut:

- `grapnels` (or `throw the grapnels`, `throw the grapnels into the brig`): the men throw every
  twenty seconds from wherever she can be reached, about eight metres, and haul in. They hold best
  close to and at her speed; at a knot faster or slower none hold. Too far off yet, but near, they
  stand by and throw as she comes within reach. One grapnel will not stop two ships that are parting
  at two knots.
- `lash her bowsprit to the mainmast` (or `lash her bowsprit`): when a bowsprit lies over the rail,
  hers over you or yours over her. It takes a minute, and holds seven times what a grapnel does.
- `lash her alongside` (or `lash the ships together`): when her side is within a yard of yours. The
  same minute. `pass a lashing` does whichever can be done.
- `cut her clear` (or `cut the lashings`, `cut us free`): everything that holds you is cut, one piece
  after another: ten seconds for a grapnel's line, forty for a lashing, a minute and a half for fouled
  gear. `cast off` does the same. It also stops the throwing and lashing.

The hoy's exercise keeps its own grapnels, described above.

In the god view the layer "ships touching, bowsprits, holds and strain" shows both hulls, the
bowsprit's line, and each hold from end to end: green while easy, amber past half of what it bears, red
past four fifths. The panel "Close aboard" says it in words.
