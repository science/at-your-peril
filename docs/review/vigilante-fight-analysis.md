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
  Two of his men were killed and five of ours. He never struck.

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
