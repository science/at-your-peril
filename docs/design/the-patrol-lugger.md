# The patrol lugger: a prototype

2026-12-26. Built overnight as a first answer to the user on mission 2: "it's not fun and it should be fun ... Or do we need some
other challenges for the ship while it is out at sea waiting for the cutter?" It is a level of its own. Nothing in the `landing`
level or in the career has changed. Whether it joins mission 2 is the user's decision.

## How to start it

    npm start landing-patrol

It is started by name and is not in the level menu. `help patrol` in the game, or [the guide's page](../player/patrol.md), gives the orders.
`--seed N` plays the same night again.

## What it is

The *Pelican* lies at an anchor a mile and a furlong off the cove at seven in the evening, dark, her sails furled, the four passengers
aboard. There is no moon, and a light breeze off the land. The friends show their light from a quarter past seven. An armed lugger, eight guns and
fifty men, beats along that shore from a half mile to a mile and a third off it, with two lights showing.

**The lugger's commander** (`src/orders/patrol.ts`) knows only what his own people have made out. Each leg of his beat is drawn: how far along
the shore, how far off it, whether he looks into the cove on the way, whether he lies by at the end.
- A light or a sail: he goes to look.
- A ship made out: he puts out his own lights, heaves to three cables off and shows the night's private signal. He waits two minutes. Any light in answer
  brings him within hail. Good French satisfies him half the time, poor French one time in six.
- No answer, a bad answer, or a ship that draws away: a gun, a blue light and two rockets.
- A boat: he goes for her in silence. Within a pistol shot she is his. If she gets in where he cannot follow, he gives the alarm.
- What he loses, he searches for, dark, ten minutes or a quarter of an hour. Then he lights up and goes back to his beat.

**The friends** cover their light while they see her, and go home if the alarm is given. Soldiers reach the beach 40 to 65 minutes after it.

**The boat's officer** pulls out of her way if he sees her coming. He comes home to where he left the ship, not to where she has gone. If she is not
there he waits, and shows a lantern every five minutes, which the lugger may see too. He has a code with the ship: three lights, danger, lie
close; one light, come off.

**Sight by night** has two new rules, in this level only (`src/orders/night-sight.ts`). A dark ship with the land close behind her is harder to
make out, and so is one lying still with no sail set. The land also shuts in a light. As they came out, the lugger makes out the anchored *Pelican* from
seaward at 630 metres (three and a half cables), and at 770 from along the shore. With sail set on the open sea it is 1,111, six cables.

## Measured

`scripts/patrol-plans.ts` plays a plan as a player would, from what is said on deck. Each plan had the same 24 nights (seeds 1 to 24). The plans are fixed rules, and a thinking captain should do better than
some of them.

- **Does nothing,** lying dark at the berth given: landed unseen 4; landed with the coast roused 1; not landed 17; boat taken 2.
- **Warns the boat** by lantern, and otherwise does nothing: unseen 4; roused 2; not landed 16; boat taken 2.
- **Waits for her to pass** before sending the boat: unseen 2; roused 2; not landed 20.
- **Stands off** when told she will pass close, and beats back: unseen 5; roused 8; not landed 3; boat taken 8.
- **Draws her off** with lights and comes back round her: unseen 0; not landed 9; landed but the boat not back 1; boat taken 14.
- **Warns the boat and brazens it out** in French when challenged: unseen 7; roused 2; not landed 13; boat taken 2.
- **Waits for her to pass and brazens it out,** the count still aboard: unseen 7; roused 2; not landed 10; boat taken 5.
- **Does nothing, but lies a third of a mile off the shore instead of two thirds:** unseen 22; not landed 1; boat taken 1.

From the berth given, the lugger made out the ship on 17 to 23 nights of the 24, whatever the plan. From the inner berth, on 2.

How busy the captain is:
- Lying at the berth given he is told something that asks for a decision 4 to 5 times in a night of an hour and a quarter. With the busier plans it is
  5 to 7 times in one and a half to two hours.
- The longest quiet in a night is about 20 minutes on the average, and 32 to 46 at the worst. ("Draws her off" is worse, because the ship loses the cove for hours.)

## Three nights played by hand

I played with `play.ts`, knowing only what is said on deck, on seeds I had not measured. I had written the lugger's mind, so I knew how he thinks.

- **Seed 41.** I held the boat, then slipped and stood out too late. I was challenged at 19:40 and the alarm went at 19:42. I had given two orders in one
  command, so the game ran past the challenge before I could answer. Four decisions.
- **Seed 42.** I held the boat and lay still. She went to look at the friends' light, lost it, and came out dark straight at us. I showed two lights, and the
  count hailed her. She did not believe him: alarm at 19:52. Five decisions; longest wait 13 minutes.
- **Seed 43.** I sent the boat at once and warned her when the lugger showed. The lugger passed three cables off and never altered. I called the boat off, and
  the lugger came back while she was on her way. I showed lights and Mr Rennie tried his French, which bought three minutes: alarm at 21:09, the boat alongside at 21:15.
  Everyone landed, the coast roused. Eight decisions in two hours and a quarter; longest wait 19 minutes.

## Is it fun?

**The third night was. The level is not a game yet.**

What works is the waiting. "She'll pass within two or three cables of us, in about twenty minutes", with the boat on the beach, is worth sitting
through, and so is a dark lugger seen at half a mile. That is what the present landing has nothing of.

What does not:

1. **One choice settles the night, and the level makes it for the player.** The lugger keeps at least 0.6 of a mile off. Anchored inside that, the
   captain can do nothing at all and land unseen 22 times in 24. Anchored where the level puts him, he lies on the inner edge of her beat. There is ample water at
   the inner berth (23 metres at low tide) and the wind is off the land, so lying there costs nothing.
2. **From the berth given, he mostly loses.** The best plan lands unseen on 7 nights of 24.
3. **Drawing her off, the best idea of the three, does not work.** She does come after the lights. But she sails faster than the *Pelican*, and the ship
   then has to beat back three miles against a wind off the land, in the dark, while the master's doubt of his place grows to miles. The boat waits at the old berth, showing her lantern.
4. **One failure ends it.** On two of my three nights the alarm went within the hour, before a boat had left the ship.

What I think would make a game:
- Let the captain bring the ship in and choose where she lies.
- Make the inner berth cost something: a wind that blows onto the shore on some nights, so that close in he may not get out.
- Let a failure change the night rather than end it.

I have not tuned the lugger to get there. The beat and the ranges are as I first set them.

## Sources, and what was not found

- John Wilkinson, *The Narrative of a Blockade-Runner* (1877, on 1863; [Gutenberg 21977](https://www.gutenberg.org/files/21977/21977-h/21977-h.htm)): blockaders "plainly visible to us", while his own ship was
  "invisible against the background of the land"; blockaders avoided by the lights they showed; the alarm of a blue light and two rockets, and false rockets sent up to mislead.
- Thomas E. Taylor, *Running the Blockade* (1896; [Gutenberg 50134](https://www.gutenberg.org/files/50134/50134-h/50134-h.htm)): his ship "absolutely indiscernible at a cable's length".
- E. Keble Chatterton, *King's Cutters and Smugglers* ([Gutenberg 17563](https://www.gutenberg.org/cache/epub/17563/pg17563.txt)): false fires as a night signal.
- The catalogue of the National Maritime Museum: private night signals made with lights existed in the 1790s ([HMS *Netley*'s](https://www.rmg.co.uk/collections/archive/rmgc-object-1487393), 1798). What they were is not given.
- **Not found:** any order, beat, hours or night signal of a French coastal patrol; whether such a vessel showed lights at all; a measured distance at which a dark ship is
  seen against land. The beat, the times, the chance of being believed and the shares by which the land hides a ship are my estimates.

## Not verified

- **The sight ranges.** They decide the night, and they rest on estimates. Wilkinson and Taylor suggest a dark ship was harder to see than I have made her.
- **The browser pages.** I played in text only. The god view writes what the lugger's commander is about under her name; that is tested in code and I have not looked at it on a page, nor
  at the night from the quarterdeck.
- **The guns.** I did not try fighting the lugger, or running at her to drive her off.
- **The orders with Jev.** "Show three lights" and "warn the boat" are read by the game's own word list. Jev has not been taught them; a line is on the re-record queue.
- **"Draws her off" played by hand.** The script does it stiffly. A person may do better.
- One rough edge seen: with the boat in sight and lying close because the lugger is near, nobody tells the captain why she does not come on.

## Questions for the user

1. **Should the level begin an hour earlier, with the ship standing in, so that you choose where she lies?** Recommended: yes. It is the choice that matters most.
2. **Should some nights have the wind onto the shore, so that lying close in is a risk?** Recommended: yes, the wind drawn for each night, and the master saying what it means for the berth.
3. **When the alarm is given, should you be able to stand off and try again the next night, with the coast watched harder?** Recommended: yes. The career has three nights for it already.
4. **Should your boat, in mission 2 itself, look for you where she left you?** Recommended: yes, with the lights to call her. Without it, moving the ship costs nothing.
5. **When she hails, should you give the count his words yourself, and have what you say decide it?** Recommended: yes, but after 1 to 3.
6. **Should she join mission 2 now?** Recommended: no. Play one night of this first (seed 43 is a good one), and decide after 1 to 3 are built.

## Where it is in the code

The handoff log has the entry. Tests: `test/orders/night-sight.test.ts`, `test/orders/patrol.test.ts`, `test/cli/patrol-demo.test.ts` (the demo script).
