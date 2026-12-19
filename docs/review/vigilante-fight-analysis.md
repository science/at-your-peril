# The Vigilante's captain in the user's first command (seed 27205)

Written 2026-12-18 by the batteries worktree (T85), on the coordinator's direction, for the user's request of
2026-12-17: "analyzing my current fight and what decisions that AI captain is making will probably help assess how
unrealistic things are".

## How this was done

The user's journal is `journal/2026-12-18T02-45-04-first-command.jsonl` in the main checkout: seed 27205, real
damage, the escorts together, played from 18:46 Pacific on 2026-12-17 for two hours and six minutes of game time. It
was replayed twice, by a script that plays each of the user's lines at its recorded game time and logs the Vigilante's
captain every ten seconds:

- **On the code as it was** when the user played (main at 384ed14). The replay is faithful: 160 of the game's 161
  answers to the user's lines are word for word what the journal recorded. The one that differs is how the first
  lieutenant's name is printed the first time he speaks.
- **On main as it is now** (7da79a1), with the imperfect captain (his eye and his slowness), the missed stays, the
  ragged fire, "her" for the vessel last named and the good-work warning. The first hour plays alike. From about
  70 minutes in the French move differently, so the user's later courses, steered for the old fight, no longer fit it.
  What follows 70 minutes on main is the same orders given to a different fight, not the fight the user would have
  played.

The figures below are from those two replays. A range is in cables of 185 m. "Hits" counts the umpire's log of
strikes on a ship. One ball can leave more than one entry: a raking ball that holes a sail and then goes through the
hull is two. So the counts compare the two runs, not shots with hits.

## The fight as the user played it (the old code)

The wind was 6 knots from SSW all game: force 2, light airs. The Vigilante, a French gun-brig of long sixes, lay hove
to with the convoy under topsails. Her captain's drawn character: eager, favouring the doctrine three times in four,
liking a range a fifth longer than the rule's, quick to think and firm in holding a plan. Every decision he took was
the coded rules'. No live model was asked.

**The approach, 0 to 70 minutes.**
- At 31 minutes the Pelican hoisted her colours. At 32 minutes he chose to fight from leeward, and his first plan,
  engage-abeam on her starboard beam at 4.8 cables. The 4.8 cables are his long guns' reach, which is what a gun-brig
  should want against a sloop of carronades: lie where her long sixes reach and the carronades do not.
- He was 14 cables off and making one to two knots. He held that plan for 38 minutes, re-deciding it at every
  review and each time she altered course, ten times in all.
- He tacked at 32 minutes and missed stays (the physics, in force 2). He tacked again at 41 minutes. He tacked again
  at 49 minutes, missed stays again, was box-hauled and then worn: eleven minutes to come about. For a brig in force
  2 under fighting canvas, that is believable.

**The first exchange, 70 to 90 minutes.**
- At 70 minutes, raked by the Pelican's fire, he chose to bring his broadside to bear, and it succeeded. He opened
  fire at 4.8 cables at 71 minutes.
- From 70 to 82 minutes he twice saw a chance to rake her bow and took it. He fired six shots a minute while the range
  closed from 4.8 to 3 cables. The Pelican was firing at the Furet in this time. From 73 to 76 minutes the Pelican's
  log took 24 strikes at 3 to 4.4 cables, from the two escorts, and the Vigilante took none in return.
- **His intended range flipped six times in two minutes,** between 2.4 and 4.8 cables (4230 s to 4340 s), with no new
  decision. The range he means is weighed afresh at every look, every two seconds. The cause here is the escorts'
  draw (`consortRange` in `captain-rules.ts`): while the sloop's broadside threatens his consort he closes from four
  cables to two to draw her fire, and as the sloop yaws her broadside comes on and off the Furet. (This review first
  named "going in to finish her" as the cause. That too is weighed each look, but it gives 1.25 cables, not 2.)
  The same flicker shows on main (4170 s to 4230 s, 4740 s to 4780 s). It was the most mechanical thing in his conduct.
  *Mended (item 1 below):* the replay now has no change of his range within a minute of the last.

**"She shows no harm that I can see", 85 minutes.**
- This was said once in the game, of the **Furet**, not of the Vigilante. The Pelican had been firing at the Furet
  since 66 minutes, from 2 to 2.6 cables, well inside her carronades' good work (3.3 cables). By then the Furet had
  taken fifteen strikes, four of them through her hull, one on a mast and the rest in her sails and rigging.
- Our first lieutenant reports only what `herHarm` in `src/orders/seen.ts` allows: a sail or mast shot away, a sail
  split, a third or two thirds of her guns dismounted, or her lying low with water. Holes in her canvas, shot through
  her side and a wounded mast are never told.
- So the report was true to the code and false to the eye. At two cables with a glass, the splinters flying from her
  side and her sails "like a sieve" are the commonest thing an officer reported.
- The good-work warning built this morning answers a real case, a carronade ship firing as they bear beyond three
  cables, but **it was not the cause here.** I told the coordinator otherwise this morning before replaying the
  journal; this corrects it. The Vigilante was 4.2 to 4.7 cables off when the Furet was reported unharmed.

**The close fight, 88 to 126 minutes.**
- At 88 minutes the user fired on the Vigilante at 3.2 cables. He went for her bow again, raked, came to 1.5 cables,
  and at 92 minutes took station on her larboard beam at 1.5 cables. A minute later he wanted 4.2 cables.
- From 91 minutes to the end the range stayed between **1.1 and 2.0 cables for 36 minutes.** This is the "seeming
  perfection" the user saw. The replay shows what it was:
  - From 103 minutes he was hauling off, re-chosen at five reviews. A gun-brig of long sixes losing an exchange with
    32-pounder carronades at a cable and a half is right to open the range.
  - He tried to open it on a slant with the Pelican on his quarter, where his guns still bore (`openingCourse`). He
    made 2.2 to 4 knots on courses of 90 to 140.
  - The user steered the same courses at 2 to 3 knots. Two ships of nearly one speed on nearly one course keep their
    range, and neither captain was keeping it. He wanted it doubled and could not get it.
- He fired throughout, 113 rounds in all, two thirds of them inside two cables. The Pelican fired 67 at him, all
  but one inside two cables. By the end he had 31 strikes in his log against the Pelican's 83, the Furet's included.
  Two of his men were killed and five of ours. He never struck. *Corrected 2026-12-18 (T97):* the Pelican's fire
  struck down 16 of his men, 2 killed and 14 wounded, a fifth of his complement of 80. The figure above counted only
  the killed.

**What he did right, by the period.** He chose the long range his guns favoured against carronades. He took the
raking chances the Pelican gave him: she crossed his bow repeatedly as the user steered. He turned his broadside to
her each time she raked him. He tried to open the range once she was inside it. None of that is too perfect: it is
what a competent French captain of 1796 should do.

## The same orders on main

The first 70 minutes are as before, but for the tacks: the slower captain is late with his helm, and he tacks or wears
eleven times in the replay against five. The last, at 113 minutes, is mishandled (the spanker left), and he lies in
stays for eleven minutes.

**His judgement of the range** wanders as designed: from 0.76 to 1.42 of the truth over the fight, mostly within a
tenth or two. The ranges he sets his station at move with it: 1.4, 1.6, 2.3, 2.1 and 2.4 cables where the old code
set exactly 1.51 or 4.21 each time. Within each plan the station still steps only when his judgement moves a tenth.

**The fight diverges from 70 minutes.**
- Raked, he brings his broadside to bear, then goes for the Pelican's bow and later her stern. He decides to close to
  1.5 cables at 85 minutes, which in the old fight he never did, and then engages at 2.1 cables.
- The close fight is at **3 to 4 cables** instead of 1.5. The Pelican fired 52 shots at him, 30 of them at 3 to 4
  cables, where her carronades do little.
- The good-work warning spoke in this replay, and showed a fault of its own: it was said at a mile and a half, at
  ten cables and of the Furet at nine, where none of our guns would fire. That is mended with this review: it is now
  said only while some gun of ours would fire at her (`withinWill`). In the close fight at 3 to 4 cables it is the
  warning the user wanted. None of the user's later lines answers it, as they were written for the other fight.
- He hauled off twice and was raking her stern by 109 minutes, when the user's next orders, meant for the old fight,
  carried the Pelican away to ten cables by the end.

Strikes: 29 on the Vigilante and 52 on the Pelican, against 31 and 83 in the old fight. With the user's orders out of
step, that says little about who would win.

## Verdict for the user

**He reads more like a period captain than he did, and the steady range you saw was not him.** In your fight he chose
his range well, took the raking chances you gave him, and was hauling off without success while you kept pace with him
on his quarter. The 1.1 to 2 cables held for half an hour were two ships of one speed on one course. On main he also
misjudges the range by eye, is slow to put his helm over, and now and then misses stays. Four things still read wrong,
two too perfect and two too poor:

1. **Too mechanical: his mind about the range flickers.** The range he means is weighed every two seconds with
   nothing to hold it, so the escorts' draw made it jump between 2.4 and 4.8 cables several times a minute.
   *Recommendation:* change it only when the rules have given the new figure for a while, by his `hold` figure.
   *Built 2026-12-18* (`settledRange` in `routines.ts`): 20 s times his hold, 40 to 80 s. On the user's journal the
   range changes within a minute of the last six times on the code as played, three on main before, none after.
2. **Too poor: our first lieutenant cannot see hits.** Fifteen strikes on the Furet, four through her hull, were "no
   harm that I can see". *Recommendation:* let him say what a glass shows at two or three cables: "We're hulling her,
   sir", "her topsails are full of holes", "her foremast is wounded", from the umpire's log, within a closer range than
   a sail shot away. It is real-damage.md's "Her damage, as seen", and the user's own point about a blind fight.
   *Built 2026-12-18* (`herHarm` with the range, `HOLES_SEEN_RANGE` in `src/orders/seen.ts`): within three cables
   the ten-minute report and the glass study say she is hulled, her canvas holed, a mast wounded, her rigging cut
   about. The Furet's harm at 85 minutes would now read "we're hulling her again and again; her canvas full of holes;
   her foremast wounded".
3. **Too eager to manoeuvre in light airs.** On main he tacked eleven times in a force 2 fight, lying in stays for
   minutes at a time. On both codes he chose to rake while making under a knot. A period captain in light airs keeps
   his way and his broadside and does not throw them away for a rake he cannot complete. *Recommendation:* weigh the
   rake chance and a plan's tack by her way and the wind. Below about two knots of way he should take neither unless
   the enemy is close aboard.
   *Built 2026-12-18* (`LIGHT_WAY_KN`, 2 knots, in `routines.ts`). Below it, and further than a cable and a half from
   her, he does not turn for a rake he foresees (`turnsToRake` in `captain.ts`; a rake that bears already he still
   fires). Nor does he tack at once: he stands on close-hauled to gather way, five minutes at the most, then tacks,
   whether he steers himself (`standsOnForWay`) or his master keeps his station (`standingOnForWay` in
   `crew/station.ts`). Forbidding the tack outright would strand him: in force 2 a gun-brig close-hauled may never
   reach two knots, and would stand away on one tack for good. On the user's journal his tacks and wears fall from 11
   to 6, and he comes to the fight sooner (4.5 cables off at 65 minutes, against 7.7).
4. **Too poor in light airs: he never makes sail to open the range.** Hauling off from a carronade ship he keeps his
   fighting canvas (plain sail in force 2), so he cannot get away from a sloop of his own speed. *Recommendation:* when
   a haul-off has failed once, he should crowd sail as he does to chase (`chaseSail`: studding sails and the like) to
   open the range, as a captain who means to fight at long gun range would.
   *Built 2026-12-18* (`Captain.crowdToOpen`, the haul-off routine in `routines.ts`): a haul-off that has not opened
   the range in five minutes marks it, and hauling off again he sets his chase canvas until one succeeds. For every
   French captain, the Circe's too; the demos, matches and strategies hold their seeds.

His intended ranges and stations are still exact numbers drawn from rules, but now with an error from his eye laid on
them. This analysis found nothing else that is unrealistically perfect. Whether a gun-brig's long sixes should strike
the Pelican as often as they do at 3 to 4 cables in force 2 is a matter for the gunnery, and is left to the user's next
play.

## What changed the fair fight (2026-12-18)

The four changes above were measured together over the first command's seeds 1 to 20. Our ship is the coded Pelican,
and the escorts fight together. Fighting fair (our colours, the gun-brig first and then the lugger) fell to half its
wins. Under false colours (the ruse) it changed little. Your targets are about 50% fighting fair and about 75% under
false colours. Nothing in the game has been changed for this section: the retune is yours to decide.

**Wins out of 20, before and after the four changes:**
- Fighting fair, umpires' damage: 9 before, 5 after.
- Fighting fair, real damage: 14 before, 7 after, with one fight unfinished.
- False colours, umpires' damage: 10 before, 9 after.
- False colours, real damage: 14 before, 13 after, with one fight unfinished.

With 20 seeds, one standard deviation of a count of wins is about 2. The fair fight's drops of 4 and 7 are beyond
chance. False colours now beats fighting fair clearly (13 against 7 in real damage), where before the two were level.

**Leave-one-out, fighting fair only.** Each change was switched off in turn, the others left on, in a scratch copy of
the code that was not committed. Same seeds and plans. Wins, umpires' damage then real damage:
- All four on (as main is): 5 and 7.
- Item 1 off (his range changes at once again): 8 and 11. A gain of 3 and 4, at the edge of chance. If it is real,
  a captain whose range wavers fights worse, which is what you would expect.
- Item 2 off: not run. It changes only what our first lieutenant says. No decision reads it, so it cannot change a
  fight.
- Item 3 off (light airs): 10 and 14. The fair fight comes back in full.
- Item 4 off (crowding sail to open the range): 5 and 7, the same fight for fight. In these 40 fights a French
  haul-off never went five minutes without opening the range, so the rule never acted.

**Item 3 has two parts. Each was switched off alone:**
- No turn for a rake in light airs, switched off: 6 and 4. No better than with all four on.
- Standing on for way before a tack, switched off: 12 and 13. At or above where the fair fight was before.

So the cause is one rule: a French captain with under two knots of way, more than a cable and a half from us, stands on
close-hauled for up to five minutes before he tacks.

**Why, as I read it.** This is a reading, not yet measured.
- Before the change, every tack in light airs cost him his way. One tack in seven was mishandled (missed stays, from
  earlier today), and a gun-brig in force 2 lay for minutes with little way after each. Those were the times the
  Pelican could close him and bring her carronades to bear.
- Standing on takes most of those tacks away. On your journal his tacks and wears fell from 11 to 6, and he came to
  the fight sooner.
- He keeps his way, and he keeps his distance. The Pelican's broadside is 32-pounder carronades. They reach far less
  than the brig's long sixes, which keep hitting her at 3 to 4 cables.
- The sign of it: in the fair fight the brig ended with no men out in 6 fights after the change, and in none before.
  With standing on switched off, that falls to 2. In those fights we never reached him.
- We lose about 11 more men on average in real damage (58.5 against 47.3), and the fights we win take longer (median
  86 minutes against 73).

**The long fights with the lugger on our quarter.** The fair-fight plan fights the gun-brig first and turns to the
lugger only after. Meanwhile the escorts fighting together put the lugger on our quarter. The longer the brig holds
out, the longer the lugger sits there, raking when she can. These are the fights where she was on our quarter for 15
minutes or more:
- After the four changes, umpires' damage: seed 2 (17 min, lost), seed 12 (32 min, lost, a fight of 157 min), seed
  16 (20 min, lost).
- After the four changes, real damage: seed 2 (19 min, lost), seed 9 (23 min, lost, the brig with no men out), seed
  12 (33 min, raking 34 min, lost, a fight of 208 min), seed 16 (57 min, raking 31 min, lost), seed 18 (20 min,
  lost).
- Before, umpires' damage: seeds 2, 13 and 15 (15 to 24 min, all lost).
- Before, real damage: seeds 2, 3, 9, 11, 13, 14 and 15 (15 to 30 min; 9 and 14 won).

The lugger's long spells on our quarter were there before the change. On average they are a little longer now (11.4
minutes against 9.6 in real damage), because the brig fight lasts longer. With standing on switched off the average is
11.8, so standing on does not change them. They come from the plan and the escorts' tactic, not from item 3.

**What you might decide.** None of these is built. Each would be measured over the same 20 seeds, in both plans.
- Keep it as it is. The French captain keeps his way, as a period captain in light airs would. The fair fight is
  harder, at about 25% to 35%, and false colours is worth more, at about 45% to 65%.
- Take standing on out, and keep "no turn for a rake in light airs". On the leave-one-out the fair fight is back at
  about 60% to 65%. False colours with this was not measured.
- Something between. Stand on for less than five minutes, or stand on only when we are beyond our carronades' reach
  of him, so that standing on is not also a way to keep out of our guns.

Figures: the runs' full output is in the session's scratch folder (after.txt, baseline.txt, loo-*.txt), not in the
repo. `npx tsx scripts/escorts.ts straight --seeds 1-20 --damage umpires,real --escorts coordinated` makes them again.

## Why the close fight did not pay (2026-12-18, T97)

The user found the fair fight too hard and asked why the close fight they tried did not pay: the carronades at one
to two cables, the Pelican's speed, and ranging up on the brig's beam from his quarter. The user's journal was
replayed again on the code as played (384ed14), real damage, the escorts together. Every round, every strike and
both ships' sails and speed were logged every two minutes. The Pelican's broadside was also fired at the Vigilante
held abeam at fixed ranges on main. Period sources were read for each question.

**The carronades: no fault found.**
- In the user's fight the Pelican fired 64 rounds at him, all but two inside two cables. They struck down 16 of his
  men (2 killed, 14 wounded).
- Held abeam on main, 57% of her rounds hit his hull at one cable, 52% at a cable and a half, 37% at two. In the
  user's fight 13 of the 43 rounds of round shot hit his hull (30%), firing while yawing and at the limit of the
  guns' training. From 103 minutes the user had chain loaded and aimed at his rigging.
- One ball through his side strikes down 1.2 to 1.75 men on average. Period brig actions lost tens of men within the
  hour: the *Alacrity* against the *Abeille* (1811), 45 minutes, 15 British and 19 French casualties (James V,
  pp. 249-250). We are in that range.
- What fell short was the number of rounds. In 38 minutes within two cables she fired 64, where eight carronades a
  side could fire about 200. She lay on his quarter with him 35 to 80 degrees off her bow, outside the 25 degrees her
  guns train either side of the beam, while his broadside bore.
- The rate of fire was not right against the sources. A carronade took 0.75 of a long 18-pounder's time over a
  round, a French long 6 0.8. Quick service was the carronade's chief merit: Douglas ("the advantages of quick
  firing"); the Carron Company's pamphlet of 1779 ("twice in three minutes", which "doubles the strength"); the
  *Bonne-Citoyenne*, 129 broadsides to the *Furieuse*'s 70 in nearly seven hours (James V, pp. 23-25; the
  *Furieuse* was armed en flûte). *The user's decision:* every carronade at 0.6 of a long 18-pounder's time, an
  estimate. It is less than Carron's "doubles" because the long guns' drill was much quicker by the 1790s.

**The Pelican's speed: not slow by her calibration.**
- By live trial in the fight's six-knot wind, under plain sail on the beam, the Pelican makes 3.93 knots, the
  *Apollo* frigate 3.85 and the gun-brig 3.77. In light airs the physics goes by sail area against wetted surface;
  her targets, the frigate's scaled by length, bear only in a breeze.
- What made her slow in the user's fight was a rule. Her foremast was wounded at 75 minutes and her mainmast at 93.
  A wounded mast not yet fished was spared by setting nothing above its topsail, whatever the wind (T28). The class
  has no plan of courses and whole topsails, so sparing the topgallants cost a reef in both topsails as well. From 90
  minutes to the end she sailed under single-reefed topsails, the spanker and jibs at 2 to 3 knots, her courses shot
  away. He carried plain sail with topgallants at 3 to 4 knots. In force 2 a topgallant puts next to no strain on a
  mast: the sail table's strains there are about one hundredth of the limit.
- *Built (T97):* the master spares a wounded mast by its load. He carries no plan whose busiest spar would bear more
  than half its limit at the top of the force (`SPARED_STRAIN`, `spareWounded` in `src/orders/judgement.ts`). In
  force 1 to 3 that is every plan; on the beam in force 4, plain sail but not all plain sail; in force 5, reefed
  topsails.
- The 1799 trial of the *Cruizer*, the Albatross's successor (TNA ADM 1/2689/70, the catalogue's summary only):
  "best upon a wind, and very weatherly", "almost seven knots" close-hauled against the *Victor*'s five, the wind not
  given. Ours makes 5.1 to 5.6 knots close-hauled in force 4 to 5. *The user's decision:* recalibrate toward it, after
  T98 and the re-measure.
- The gun-brig: the sources call French brigs fast (the *Faune* "extremely fast"); the tenth taken off her speed is
  the scenario's choice. In light airs the physics gives her only 4% less than the Pelican. No change.

**Ranging up from his quarter.**
- The quarter is the safe place, and both sides knew it. James on the *Abeille*, "just upon the British brig's
  quarter: so that ... the Alacrity had scarcely a gun which she could bring to bear"; when the *Alacrity* threw all
  aback to pass astern, the *Abeille* bore up (James V, p. 249).
- The period's remedies:
  - Yaw to fire, losing ground. The *Endymion* "kept her position by yawing" on the *President*'s quarter
    (Roosevelt, ch. VIII). Douglas held that a broadside fired while yawing did little.
  - Bear up, pass his stern raking him, and range up on his other quarter: the *Pelican* against the *Argus*, 1813
    (Roosevelt, ch. V).
  - In a calm, the sweeps: the *Seagull* closed the Danish *Lougen*'s long guns by them in 1808 (James IV, p. 318).
  - No account was found of studding sails set to range up on a beam.
- The game reads "take station on the vigilante's starboard beam at one cable", "close the vigilante to one cable",
  "cross her stern and rake her", "luff up and give her a broadside", "make all sail" and "set the topgallants". All
  of them need her to be the faster ship, which the wounded-mast rule took away.
- *The user's decisions:* the words not yet read ("range up on her beam", "shake out the reefs", "crowd sail",
  "yaw", "bear up and rake her", "come up on her weather beam") to be added to the lexicon; sweeps for brig-sloops,
  gun-brigs and luggers, by a plan first, after T98.

The re-measure over 20 seeds in both plans follows T98, with what the wounded-mast rule did alone reported apart.
