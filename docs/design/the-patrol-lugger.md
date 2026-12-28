# The patrol lugger: a prototype

2026-12-26. Built overnight as a first answer to the user on mission 2: "it's not fun and it should be fun ... Or do we need some
other challenges for the ship while it is out at sea waiting for the cutter?" It is a level of its own. Nothing in the `landing`
level or in the career has changed. Whether it joins mission 2 is the user's decision.

## How to start it

    npm start landing-patrol

It is started by name and is not in the level menu. `help patrol` in the game, or [the guide's page](../player/patrol.md), gives the orders.
`--seed N` plays the same night again.

## What it is

It is half past five in the evening, with the light going and no moon to come. The *Pelican* is hove to three miles off the cove, dark, with the four passengers and a
Jersey pilot aboard. The friends show their light from a quarter to seven. An armed lugger, eight guns and
fifty men, beats along that shore from a half mile to a mile and a third off it, with two lights showing. The captain chooses where she lies, and takes her in.
(The first form of the level, built the night before, began at seven with the ship already at an anchor. It is kept as `patrolAtAnchor`, for the tests.)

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

## Where she lies

There are three berths on the chart. As the level opens the master and the first lieutenant say what each costs. They do not agree, and neither
decides (`src/orders/patrol-counsel.ts`). What they say is worked out from the coast, the tide, the sky and the lugger's road.

- **The outer,** a mile and three quarters off: outside the lugger's road; three quarters of an hour's pull for the boat, across that road both ways. The master would lie here.
- **The middle,** six cables off: in her road; twenty minutes' pull. It is the berth the first form gave.
- **The inner,** three cables off: inside her road; a quarter of an hour's pull; half a mile from the watch-house. The first lieutenant would lie here.

**What was already in the game,** and is now told: the depth at low water (thirteen fathoms at the inner, so the tide costs nothing there), the stream, and how far a ship shows with and without sail.

**What was added:**
- **The night's wind,** drawn by the rule the week already has for the season: mostly westerly, one night in four round a quarter. The week leaves out the nights it blows on the shore. This level keeps them. They
  are about one night in eight.
- **The sky,** covered on half the nights. That share is my estimate. A covered sky lets less starlight through: a ship under sail shows at four cables, against six under stars.
- **A watch-house** on the east point. The parish coast guard is documented; that it stood there is my estimate. A man looks out every two to ten minutes, and rouses the coast if he keeps a ship in sight for three.
  He sees by the same rule as everyone.
- **No battery.** There is none at this cove, and by night one gun would see no more than the watch-house does.

**What lying close really costs** turned out to be getting there. Furled at the inner berth she is seldom seen. But she has to cross the lugger's road and come within half a mile of the watch-house with sail set.
On 14 of 24 nights she was found on her way in, 8 times by the lugger and 6 by the watch-house. At her anchor there she was found on 6. With the wind on the land the master will not lie as close as the berth at all.

## Drawing her off

The lugger's commander behaves sensibly, and I left him as he was. He goes to where he last saw the light, searches round it for ten or fifteen minutes, and goes back to his beat.
The old script played it badly: it put the lights out too near the berth and came straight back, so the lugger was searching where the ship was returning to.

The better way is to put the boat in, stand out with the lights showing for half an hour, darken, run off to one side for ten minutes, and then come home.
Played by hand (seed 44) it worked: she followed the lights for three miles and more to the northward while the boat landed all four unmolested. What still goes wrong is the pickup. The boat's lantern and the ship's
answer to it bring the lugger back.

As a fixed plan it depends on where the boat is put in. From the middle berth it lands them unseen on 4 nights of 24, for the ship is mostly found on her way in or out. From the outer berth it is 10, with 5 more landed and the coast roused, and the captain has
18 or 19 decisions to make in five hours. It is the best of the plans that do anything. It is still not as safe as lying at the outer berth and doing nothing (16).

## What is left when it goes wrong

Twenty seconds after an alarm the first lieutenant says what can still be done.

- **The passengers aboard:** stand out of sight, and come in again for two in the morning, a second hour agreed with the friends beforehand. The lugger gives up when she has seen nothing for an hour and a half. On half the nights
  soldiers are left on the beach, and then no light is shown. The captain is not told which it is. After one alarm the lugger does not stop to ask questions. There is no third time.
- **The boat away:** one light calls her off, and the lugger may see it too.

The hour, the chance of a guard and the hour and a half are my estimates.

## Measured

`scripts/patrol-plans.ts` plays fixed plans from what is said on deck, over the same 24 seeds before and after. The plans now begin at dusk, choose the berth, wait at the outer until she has gone by, and then go in. So "before" is a ship given
her berth, and "after" is one that has to reach it.

**Nights landed unseen, of 24** (and, in brackets, not landed at all; boat taken):

- **Does nothing, middle berth:** before 4 (17; 2). After 4 (17; 0).
- **Does nothing, inner berth:** before 22 (1; 1). After 4 (18; 0).
- **Does nothing, outer berth:** new. 16 (2; 3). Measured again on 2026-12-28, after the master came to reckon a slow ship rightly: 21 (0; 1), and landed with the coast roused on 2 more. The other plans have not been measured again.
- **Warns the boat by lantern, middle:** before 4 (16; 2). After 3 (17; 2).
- **Warns the boat by lantern, outer:** new. 2 (16; 3). The lugger is between the ship and the cove, and sees the lantern first. The officer of the watch now says so.
- **Waits for her to pass:** before 2 (20; 0). After 2 (19; 3).
- **Stands off:** before 5 (3; 8). After 5 (15; 1).
- **Draws her off, the old way:** before 0 (9; 14). After 1 (13; 4).
- **Leads her off, the better way, middle berth:** new. 4 (15; 1).
- **Leads her off, from the outer berth:** new. 10 (7; 2), and landed with the coast roused on 5 more.
- **Warns the boat and brazens it out:** before 7 (13; 2). After 7 (14; 2).
- **Waits and brazens it out:** before 7 (10; 5). After 5 (16; 3).
- **Reads the night** (inner under cloud with the wind off the land, otherwise outer): new. 11 (8; 3).
- **Comes in again at two,** middle berth, the boat warned: new. 6 (12; 4), against 3 without it.
- **Gives her the road** when told she will pass close on the way in, the boat warned: new. Middle 3 (19; 0). Inner 4 (18; 0).

The rest of the 24 landed with the coast roused, or landed without getting the boat back.

**How busy the captain is.** Before, something asked for a decision 4 to 7 times in a night of one to two hours. Now it is 8 to 11 times in two to four hours, and 18 or 19 for leading her off from the outer berth. The longest quiet was about 20 minutes on the average. It is now
about 25 from the middle and inner berths and 36 from the outer, and 89 at the worst.

## Four nights played by hand

One order at a time with `play.ts`, on seeds I had not measured. I wrote the lugger's mind, so I know how he thinks. I corrected small faults in what is said between orders, and one in what the lugger does (below).

- **Seed 42,** thick, light westerly. I waited outside, saw her go by a mile off, and started for the inner berth. Her lights went out ahead of me, so I anchored where I was, well out. Then the boat went in, and **for two hours and ten minutes nobody told me anything.** Landed unseen at 22:04.
  Six decisions, all before eight o'clock.
- **Seed 43,** clear, fresh southerly. I beat in to the middle berth and she found me on the way. I showed two lights, she hailed, and the count's French satisfied her. She came past three more times while the boat was in. I warned the boat, then showed a light too soon and brought the
  lugger down on myself. Landed unseen at 21:16. About fourteen decisions in under four hours. This is the best night I have had in it. (Here she ran into us at anchor, coming to our light. A ship that has been answered now knows our light for ours, and goes round.)
- **Seed 44,** clear, light westerly: the drawing off, above. The lugger caught me on the way back to the boat, and Mr Rennie's French failed. Landed, the coast roused, the boat back at 23:27. A dozen decisions in six hours.
- **Seed 45,** clear. I started for the inner berth and lost forty minutes to her passing. She searched round the friends' light for half an hour, four cables from me, and then found me. Alarm at 19:59. I went out to sea and came back for two.
  I was an hour late, no light showed, and I gave it up at 04:14. The last six hours held four decisions.

## Is it better?

**Yes, and it is now a game in its first half.** Choosing the berth, watching her go by, and crossing her road in the dark kept me busy and unsure on all four nights. An alarm no longer ends the night in the first hour. The inner berth no longer wins by itself.

**Where it still drags or falls short:**

1. **The safest choice is the dullest.** Lying at the outer berth and doing nothing lands them unseen on 16 nights of 24, better than any other plan, and that night has two hours in it with nothing to do. That is the user's complaint about the landing, still there for a cautious captain.
2. **The middle and inner berths mostly fail on the way in** when played by a fixed plan. The first lieutenant's advice to lie in the inner is honest reasoning about the boat, but on the figures it is wrong on most nights.
3. **The second hour is long and often comes to nothing.** Six hours of the clock pass quickly with `call me at half past twelve`, but there is little to decide in them.
4. **The pickup undoes a good drawing off.**

I have not tuned anything to change these figures.

## A newcomer's four faults, mended

A fresh agent that had read only the help and the guide played seed 43 (told in the overnight notes, `docs/review/overnight-2026-12-25.md`). It would play her again. Four faults were found and mended, 2026-12-26, with none of her odds or times changed:

1. **She turned back and nobody said so.** The watch spoke only when her bow came within 20 degrees of us. It now keeps the course she stands on (`sight.stood`), and when she has held a new one for a minute, 45 degrees or more from the old, and it brings her toward us or takes her away, that is told (`turned`). Toward us, it stops the clock. "Heading straight for us" now needs her head held on us for ten seconds.
2. **The advice with her coming at us** (`luggerComing` in `patrol-watch.ts`, `comingWords` in `patrol-words.ts`), before anything else the master might advise, the ship aground excepted.
3. **One range.** `judgedRange` (`clarity.ts`) gives our people the watch's guess for her, so the master, the page and the watch agree.
4. **The end** says that she stopped us and took our answer, or challenged us and lost us, and not "landed unseen".

The minute, the 45 degrees and the ten seconds are ESTIMATES of what a watch would want before he spoke. The dull last part of the night, once she is satisfied, is left for the user (question 1).

## A second newcomer, and the boat that did not come back

A second fresh agent played seeds 43 and 5 on the mended game, 2026-12-26. On seed 43 it refused the anchor, lay hove to with the boat away, drifted ten miles and lost the boat to the lugger out of its sight. It never learned why, and could not end the night. Mended, with none of the lugger's odds or times touched (`test/cli/boat-not-back.test.ts`):

1. **What nobody aboard can know is not said.** The alarm given, or the boat taken, too far off to hear is marked so (`roused.unheard`, `taken.seen`). The aim no longer says "The boat is taken", and at daybreak the first lieutenant has no word of the passengers, where he used to say that they were ashore. That line is the plain landing's too.
2. **Carried off the place where the boat will look for the ship,** he says so again at one mile, two, four and eight, and what would serve. This stops the clock.
3. **Long overdue,** she is asked after every forty minutes, as on the plain landing.
4. **The advice with the boat away** is to lie where she will look for us, or to work back there; and with the friends' light seen, it is about the answer. It was always "stand in until we have their light".
5. **The night ends** by standing out to sea once it is day, however far off the land is.
6. **Smaller things.** Gone by, she is not said to be about to pass us because we swing at our anchor. A vessel lost for half an hour is not reckoned to a place thirty miles off. The lugger is not named before anyone knows her name. At an anchor, hooking on the boat, it is the tide that runs past us and not our way. "Will the lugger see us?" is understood.

Left for the user: it asked most of all to see its boat's fate and be able to change it (question 1), and it found the waiting dull.

## A captain who does as he is told

2026-12-28: `npx tsx scripts/yes-man.ts landing-patrol --seeds 1-12`, a captain who does only what his officers say. Two faults, mended:

1. **She slipped as advised, and nobody offered to get her under way.** She drifted under bare poles for the rest of the night, or until the boat was a mile off. The master's question to cast her was made only when an anchor was weighed.
   He now asks it in every level when her last cable is slipped, cut or parted (`freeOfAll` in `src/orders/anchors.ts`).
2. **The watch asked for one light in answer to the boat's lantern seven times running** (seed 7), and each was shown. The boat saw none of them. Every light was shown toward the place where the friends' light had borne from the ship, and the boat lay 50 to 75
   degrees off it, outside the lantern's arc. She waited, and the lugger took her. A light is now shown toward the boat's own lantern once that has been seen. Asked for once, it is not asked for again until the ship has moved three cables, the
   lantern bears 45 degrees otherwise, or the lugger has come between or gone (`asksForLight` in `src/orders/patrol-boat.ts`). An officer who has seen the ship's light stops showing his own.

**Seeds 1 to 12, before and after:** landed on 4, now 8. Seeds 1, 2, 3 and 7 are the ones gained; 5, 6, 8 and 12 are still lost, and in 5 she now went aground on her second time in. "Landed" is the level's own word for the end, whether the coast was roused or not.

**Three more, found in the same runs and mended the same day** (in every level, for the causes were not the lugger's):

1. **Aground, the first lieutenant asked every minute to carry out the stream anchor, and was told each time that it must wait for the launch** (seed 5, 16 times). She was on her booms: the cutter lay on the boat rope, and that refused the hoisting out.
   An idle boat there now makes room for her. He offers it only when the launch can go; ordered while she is away, it is kept and done when she is back. In seed 5 the anchor was laid out in a quarter of an hour, and she floated.
2. **"Come back tomorrow", and a yes to the two lights, did not end the night,** and he offered them again and again (seed 5, 24 times by turns; seed 12, 6), to friends who had gone home at the alarm. Once our people know of the alarm there is nobody to
   show lights to, and he goes. In any landing, the two shown once from about where she lies and theirs not seen since, he goes when told again, and says that they are left with no word.
3. **He advised closing the land while the anchor was being hove up to do it,** and asked after a boat "and no sign of her" when she was in sight (seed 2, 4 times).

**Seeds 1 to 12 after these three:** no order asked for by turns, and none asked for over and over. The same eight are landed. Of the other four, 5 and 12 now end when he is told to come back tomorrow, at about three in the morning, and not at daylight; 6 and 8 as before.

## Sources, and what was not found

- John Wilkinson, *The Narrative of a Blockade-Runner* (1877, on 1863; [Gutenberg 21977](https://www.gutenberg.org/files/21977/21977-h/21977-h.htm)): blockaders "plainly visible to us", while his own ship was
  "invisible against the background of the land"; blockaders avoided by the lights they showed; the alarm of a blue light and two rockets, and false rockets sent up to mislead.
- Thomas E. Taylor, *Running the Blockade* (1896; [Gutenberg 50134](https://www.gutenberg.org/files/50134/50134-h/50134-h.htm)): his ship "absolutely indiscernible at a cable's length".
- E. Keble Chatterton, *King's Cutters and Smugglers* ([Gutenberg 17563](https://www.gutenberg.org/cache/epub/17563/pg17563.txt)): false fires as a night signal.
- The catalogue of the National Maritime Museum: private night signals made with lights existed in the 1790s ([HMS *Netley*'s](https://www.rmg.co.uk/collections/archive/rmgc-object-1487393), 1798). What they were is not given.
- **Not found:** how often each wind blows on that coast in November; what share of the nights are clear; where the parish's watch stood at any such cove; whether agents and their friends agreed a second hour.
- **Not found:** any order, beat, hours or night signal of a French coastal patrol; whether such a vessel showed lights at all; a measured distance at which a dark ship is
  seen against land. The beat, the times, the chance of being believed and the shares by which the land hides a ship are my estimates.

## Not verified

- **The sight ranges.** They decide the night, and they rest on estimates. Wilkinson and Taylor suggest a dark ship was harder to see than I have made her.
- **The pages in play.** I looked at still pictures of the opening in both. The god view shows the berths, the lugger and what her commander is about. From the quarterdeck it is very dark: the lugger's lights are named at the edge of the view, and little else can be made out.
- **The guns.** I did not try fighting the lugger, or running at her to drive her off.
- **The orders with Jev.** "Show three lights" and "warn the boat" are read by the game's own word list. A line is on the re-record queue.

## Questions for the user

1. **The outer berth is safe and dull. Should lying there ask something of you?** The true thing to add would be the boat's own story: Mr Lisle's lantern seen on the beach, musketry heard, the tide leaving him dry. Recommended: yes.
2. **Should you be able to set a lantern adrift on a cask as a decoy?** Cochrane tells of doing it in the *Speedy* (I have this from memory, and have not looked the passage up). It would let you draw her off without leaving your boat. It needs a new order. Recommended: yes, next.
3. **After an alarm, is the second hour the same night right, or should it be the next night, with the coast watched harder?** The career has three nights already. Recommended: the next night, and drop the second hour.
4. **Should your boat, in mission 2 itself, look for you where she left you?** Recommended: yes, with the lights to call her. Without it, moving the ship costs nothing.
5. **When she hails, should you give the count his words yourself, and have what you say decide it?** Recommended: yes, but after 1 and 2.
6. **Should she join mission 2 now?** Recommended: not until you have played a night. Seed 43 is a good one (`npm start landing-patrol -- --seed 43`), and make for the middle berth.

## Where it is in the code

The handoff log has the entry. Tests: `test/orders/night-sight.test.ts`, `test/orders/patrol.test.ts`, `test/orders/patrol-dusk.test.ts`, `test/cli/patrol-demo.test.ts` (the demo script), `test/orders/patrol-watch.test.ts`, `test/cli/boat-not-back.test.ts`.
