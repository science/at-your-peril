# The false lights: a prototype

2026-12-26. Built overnight as step 1 of [mission 3's sketch](mission-3-sketch.md): the sixth beat by itself, on open sea, to answer one question. Is it fun?
Nothing in the career has changed. Whether mission 3 is built on it is the user's decision.

## How to start it

    npm start false-lights

It is started by name and is not in the level menu. `orders` in the game reads the orders again, with examples of what to say. `--seed N` plays the same night again; seed 88 is a good one.

## What it is

Six in the evening, 16 December 1796, an easterly wind. The *Pelican* lies dark on the weather quarter of a French fleet standing out: an admiral, ten ships and a
corvette. The admiral turns the fleet, or holds it, by night signals. The captain learns them by what the ships do, makes them back, and sends as many as he can the wrong way before the moon rises, an hour and forty minutes later.

**A signal** is a call, then a number of guns. The call is a rocket (seen six miles) or two lanterns hoisted together (a mile and a quarter). The number says what is meant: hold your course and show a
light; four points to starboard; four points to larboard; bring to. Which number means which is drawn for each night.

**Each French captain** (`src/orders/night-fleet.ts`) keeps his own belief of where his admiral is. Within a mile he can tell the admiral's three lanterns. Further off he reckons, and is less sure as time goes on.
- He obeys a plain signal that comes from where he thinks the admiral is.
- He doubts one that comes from elsewhere, that unsays the last, or that comes from a place that has lied to him. Then he shows a second light and a gun and asks, or closes the nearest light, or holds on.
- The same signal again from the same place, or "hold your course" in answer to his asking, often settles him.
- He is put right by seeing the admiral, by the corvette speaking to him, or, sometimes, by seeing every light near him go another way.
- A ship with no light that passes within two cables may be seen. He burns a blue light, and the corvette comes.

**The corvette** (`src/orders/night-hunter.ts`) keeps the middle of the fleet and speaks any ship she sees going wrong. She goes to where a false signal was made, by the bearing of the flash and a guess at the range, and searches outward for twelve
minutes. A cask with a lantern draws her till she is a cable and a half from it; the first works, the second makes her look long before she goes to it, and the third she passes by. A brig with no light, she knows and engages. One showing a light, near where a false signal was made, she hails. Good French satisfies her half the time, and seldom
if she saw the signal made.

**The captain's tools:** eight rockets, guns as he likes, three casks, and one gun more put in on the tail of the admiral's own signal, which makes it another number. The midshipman keeps the slate: every signal, what each
ship did, and what a number means once the ships have shown it. The master, told "put us between them and their admiral", works her in and keeps her there. The first lieutenant says who would be taken in from where she lies.

**What his officers tell him is what they see.** They read nothing of a French captain's mind. When two signals come too close together, the midshipman says he cannot tell which the ships are at.

**The end** is told by the first lieutenant when the moon rises: who is in company, who is not and where they lie, how near the corvette came, what it cost in men. It is no score.

## Measured

`scripts/false-lights.ts` plays a plan as a player would, from what is said on deck. Each plan had the same 16 nights (seeds 1 to 16).

- **Shadows them, dark, and makes no signal:** 0.8 ships of ten out of company (0 to 3); 11 killed and wounded a night; taken once.
- **Fires everything from one place, a light showing:** 7.8 (6 to 9); 9 killed and wounded a night, 41 on the two worst; taken twice.
- **Signals and moves:** 6.2 (1 to 9); under one man a night; never taken; the corvette within three cables on 5 nights.
- **The same, and leaves a cask:** 6.1 (3 to 9); almost nobody hurt; the corvette within three cables on 2 nights.
- **Puts one gun more on the admiral's own signals, and spends no rocket:** 3.7 (0 to 9); almost nobody hurt.
- **Leads the rear away and goes with them:** 5.5 (3 to 9), with two or three signals; almost nobody hurt.

Counting a night he was taken as nothing, the most ships were drawn off by the reckless plan on 7 nights, by signalling and moving on 6, by leading the rear on 3, and by the cask and the extra gun on 2 each (ties
counted for each). No plan was best every night.

How busy he is: 27 to 34 reports that ask something of him or stop the clock for him in a night of 98 minutes, about one in three minutes of the game's time. The longest quiet is 8 or 9 minutes on the average. That is with every plan but the one that does nothing. How long a night takes a person I have not measured; the sketch allows 15 minutes.

**The cost of a step:** about 1 thousandth of a second with the thirteen ships and their minds, against 0.24 to 0.33 in ordinary play (`./scripts/test.sh bench course watched false-lights`): about four times as much. The machine was busy with other sessions,
so trust the ratio more than the figures. At that rate an hour of the game takes about seven seconds to compute.

## Nights played by hand

I played with `play.ts`, on seeds I had not measured, knowing only what is said on deck. But I had written the French captains, so I knew how they think. Six nights to the end, each followed by mending what was worst, and one (seed 57) to three minutes short of it. The first two were on earlier versions, in which the fleet carried more sail.

- **Seed 21.** Learned three signals by luck and gambles. Ran down the Candle in the dark. Four of ten.
- **Seed 33.** Worked in, sent seven ships north with one rocket, left a cask, and heard the corvette find it. Seven of ten. The best of them.
- **Seed 71.** Waited fifty minutes for a perfect place before signalling at all. The whole fleet was in company at the end. The orders now say to begin early.
- **Seed 88.** One signal at 18:13 and a cask behind it; five ships went off together, and the corvette was busy with the cask till 18:29. Then I lost the fleet and had a dull half hour. Six of ten. The master now goes to find them again.
- **Seed 102.** Lay by with no light, was seen by the Twins at two cables, and showed a light to look like one of them. The corvette passed six cables off, casting about. Four of ten.
- **Seed 140.** With a light showing all night. Five ships turned at 18:40 and a sixth later. The corvette never came within a mile, and from seven o'clock there was nothing to do but wait for the moon. Six of ten.

## Is it fun?

**Yes, for the first hour. The last half hour is flat.**

What works:
- **Learning the code.** By a quarter past six he has a number or two, and he worked them out by watching.
- **"She has taken it, sir!"** Seeing one lantern in the dark turn the wrong way because of him is the best thing in it.
- **Make it and move.** With the corvette eight minutes off, one more signal or gone is a real choice, and it is put to him in words he can act on.
- **The cask.** It is cheap, it works once, and he hears it work.
- It goes wrong in ways that make sense: signals crossing, a ship half convinced, a blue light close aboard.

What does not:
1. **After about seven o'clock little he does counts.** A ship turned out of the line needs some forty minutes to be out of company. So the night is decided in its first hour.
2. **The officers do much of the finding of the place.** "Put us between them and their admiral" is nearly always the right order. Without it, by hand, the geometry was hard to follow in text. On the deck or the god view it may be easier; I have not looked.
3. **The reckless plan is too safe for my liking.** He is taken only two nights in sixteen, because one corvette of his own size is all that comes for him. I did not make her stronger to mend it.
4. **What a player reads is long.** The slate read out in full is a paragraph.
5. **Things I wanted to do and could not:** put a rocket on a cask to go off by itself; send the boat with a lantern; go alongside a straggler and take her.

## Stand-ins, and what I chose

- **The ships of the line** are the frigate's hull and rig made twice as heavy, slower to turn. The admiral and two others are plain frigates. The corvette is the *Pelican*'s own class.
- **Twelve French ships** for a fleet of more than forty, and open sea for the Iroise.
- **The moon** is the next night's, rising at about twenty minutes to eight. On the 16th it truly rose at about twenty-five past six, which would have ended it in half an hour.
- **The fleet's sail:** close-reefed topsails alone, about four and a half knots, to keep together in the dark. An estimate. Under more sail the brig could hardly gain on them, and an evening went in getting into place.
- **The code** is invented. That they used guns, rockets and lights, that the *Atalante* was sent among them to enforce the signals, and that a British frigate added to the confusion is in [the Brest fleet's note](../references/the-brest-fleet-1796.md).
- **How far a rocket, a gun or a lantern is seen or heard, and how readily a captain doubts,** are my estimates, marked so in the code.
- **What I changed after playing or measuring.** For the play: the *Pelican* starts nearer the fleet, and the fleet carries less sail. For realism, having seen something false in the measures: a dark hull is made out by chance and not at a fixed distance; the corvette is at
  quarters from the start, is no longer satisfied by a ship that signals again, and stays on an enemy who goes on signalling; and the *Pelican* is not counted taken merely for having her wheel and braces shot away. Those did move the figures. None was chosen to reach one.
- **Ships in the dark** obey the code only. No captain sends an officer across to ask, and no second warship comes to the sound of a fight.

## Not verified

- **The pages.** I played in text only. The god view writes what each French captain is about under her name, which is tested in code; I have not looked at it, nor at the night from the quarterdeck.
- **Hailing the corvette in French, by hand.** The scripts do it; I never had the chance in my own nights.
- **The orders with Jev.** They are read by the game's own word list. Jev has not been taught them; they are on the re-record queue.

## Questions for the user

1. **Is the false lights worth building mission 3 on?** Recommended: yes, after you have played one night (seed 88).
2. **Should something else begin at about seven, when signals stop counting: a straggler to take, or word of where the fleet is bound?** Recommended: yes, a straggler. She is the reward of the first hour.
3. **Should a frigate come to the sound of a fight with the corvette?** Recommended: yes. It is what a frigate would do, and it makes the reckless plan dearer.
4. **Should the captain find the place himself, the master only steering where he is told?** Recommended: no, keep the order; but show the lines of bearing on the chart so that he can see why.
5. **Should the moon be the true one, half an hour after dusk, with cloud over it?** Recommended: keep the later moon, and say so in the mission's notes.
6. **Should there be real two-deckers in the shipyard for this mission?** Recommended: not until 1 is answered yes.

## Where it is in the code

The handoff log has the entry. Tests: `test/orders/night-fleet.test.ts`, `test/cli/false-lights-demo.test.ts` (the demo script).
