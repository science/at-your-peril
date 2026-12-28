# The pilot's channel, played by a newcomer (2026-12-27)

An agent played `pilots-channel` from the command line (`src/cli/play.ts`), as main stood at 9c937b13, before it had read the source or the plan. It went by the
written orders, `help` and what the officers said, in the words of a captain who is no seaman. Offline: a line the lexicon does not
know got "I don't understand, sir", where a player with a key would have had Jev read it.

## The evenings

- **First, seed 11: the light missed.** The master, told "take us to the entry", was there at 15:52, twenty-three minutes before there was water on the bar.
  She hove to on the pilot's word, and drifted four cables to leeward. Of the next twenty-five minutes most went in answering the pilot's "I'd fill and stand off":
  a yes to it turned her to the south, toward the sand, twice. The marks went at 16:41 with her five cables to windward of the entry. "Try again tomorrow night"
  ended it. Nobody landed, no soldiers.
- **Second, seed 23: in, and nobody off.** Beaten to by the directions, the entry was abeam at 16:12. In by the marks at three knots, she touched the west bank at 16:26 and
  16:35, lifted, went on by the compass, and took the ground again at the beach side of the pool at 16:56, where she stayed. The kedge was laid out by the launch; when the launch
  came alongside the cutter was let go from the ship's side, with the passengers not yet in her, and drifted off to be lost in the dark. No order would fetch her. Nobody landed, no soldiers, not out.
- **The second again from 16:23, with the course eased when the pilot said so.** In the pool at 16:37. The four landed 17:45 to 18:11.
  The cutter alone brought off 16 at 18:29, 16 at 18:47, 16 at 19:05, and the last 12 at 19:21. How she then went out, tried five ways from the same evening:
  - All sixty aboard, the jolly boat not sent till 19:05, topsails set at her anchor, the cable slipped at 19:39: aground on the east bank at 19:40.
  - Forty-eight aboard, weighed at 19:05, topsails set at 19:13: aground on the east bank at 19:16.
  - All sixty, the jolly boat sent at 18:11, weighed at 19:21, topsails set: aground on the east bank at 19:29.
  - Forty-eight, the jolly boat sent at 18:11, a course of north-west ordered while the anchor was coming up: the master set the topsails of himself, and she was aground on the east bank at 19:13.
  - Forty-eight, under the sweeps alone, steered by the two lights: over the bar at 19:49, the pilot picked up at 19:57. **Out, forty-eight of the sixty.**
- **Third, out of order, from the pool (seed 23).** Soldiers asked for before the passengers were ashore: refused, and well ("They won't come down to the beach till the passengers are ashore, sir").
  Landed with the ship's lights showing: told at the end, and it counted. The jolly boat sent to the bar at once, then wanted for soldiers: the first lieutenant said where she was
  and what would fetch her. Weighed with both boats at the beach: not a word from anybody, and she went off down the channel with the boats pulling after her. Stood out to sea with the pilot and the
  jolly boat lying at the bar: not a word either.

## Faults, the heaviest first

1. **The cutter let go from the ship's side and lost for good.** A second boat coming under the lee cast her off adrift. Nothing was said, and from then "land the passengers" got "The cutter must be alongside", "hoist out the cutter" got "The cutter's in the water already", and "recall the cutter" got "The cutter's not away", while the first lieutenant asked every forty minutes whether she should take the passengers in.
2. **"What would you advise?" on the way to the entry** was answered with the landing's counsel: "I'd keep the offing until dark". The marks are seen only by daylight, so a captain who took it lost the evening.
3. **"Take us in"** was answered "She's as near as I'd lay her, sir ... The boat can pull that."
4. **The pilot gave two contrary orders in one minute**, at 16:16 and again at 16:19 and 16:20: "Put her about and stand out", and "Follow the rock: steer south by west till they're in one". She was steering south by west at the time, and the marks were closing.
5. **"I'd fill and stand off. Shall we?"**, answered yes, put her on the larboard tack and then turned her to the course last ordered, south, on to the sand he was standing off from.
6. **Ordered to steer while the anchor was coming up**, under the sweeps, the master took the ship, dropped the course given for the one before it, and set the topsails against his own counsel to keep the sail off her.
7. **Topsails set in the pool cast her head off** from north by west to north by east within two minutes, and she was on the east bank in three, four times of four, from a berth half a cable to the east of the line.
8. **`next` stopped for good.** With the soldiers to fetch, or the ship to get out, every `next` printed the same reminder and the clock never moved. "Yes" to the reminder was not understood.
9. **Words not true of the boats.** The jolly boat at the bar with the pilot: "hoist in the jolly boat" got "The jolly boat's on the booms, sir". At the beach for the soldiers: "where is the jolly boat?" got "The jolly boat's aboard, sir".
10. **Weighing, or standing out to sea, with boats and men left behind,** and nobody saying so.
11. **The aim at odds with the officers.** "She is on the sand till the morning tide" while the master asked to press her off with sail; "the jolly boat back in time for the pilot" when she lay at the bar with him in her; "before the bar shuts at eight o'clock in the evening, about forty-eight minutes from now", said at five minutes past seven; "take her out by the channel" in five fathoms outside the bar, with the first lieutenant saying the night's work was done.
12. **The master called the entry abeam again and again** (16:12 and 16:14, and at every drift past it hove to).
13. **"She'll not lie north-northwest, sir"** under bare poles and the sweeps, which can point her there.
14. **Aground, the master "keeping three knots" set all plain sail,** and seven minutes later reported that she would not make three knots.
15. **"Shall we make sail: bare poles?"**, when a question was put a second time.
16. **"How do we get to the entry?"**, once it was marked, still told how to lay it off.

## What was mended

By the number of the fault above.

- **1, the cutter lost.** The boat on the boat rope is veered astern on her painter when another comes alongside, and is hauled up again when she is wanted. A boat ordered out while the hands are at another waits her turn (`src/orders/boat-officer.ts`, `clearRope`).
- **2 and 3, the way in.** By daylight, "what would you advise?" and "take us in" are answered with the way to the entry, and at the entry with the line, its course and the water on the bar (`src/orders/channel-way.ts`).
- **4, two contrary orders.** "She'll not win back to the line" stands for a minute after it was last true, and a captain already steering the course the pilot would give is not told to steer it (`src/orders/channel.ts`).
- **5, standing off on to the sand.** Nothing is said of her setting down while she is in stays, and short of the bar she is never put on the tack that leads in (`src/orders/pilotage.ts`, `settingDown`).
- **6 and 7, sail in the pool and a course ordered while the anchor comes up.** Mended by the coordinating session (`src/orders/to-the-line.ts`, and `sailFor` in `src/orders/anchors.ts`; `test/orders/channel-out.test.ts`). The counsel for the way out is as it was: weigh, topsails, steer north by west. With the sweeps manned, and less than twenty metres to the west of the line, the master now asks to pull her up to the line before sail is set. The plan is `docs/design/the-pilots-channel.md`, "Out of the pool under sail".
- **8, `next` stopped.** The first lieutenant's reminder is given once, and `next` then goes on to ask whether to run on. "Yes" does what he proposed (`src/orders/level-orders.ts`).
- **9, the jolly boat.** Said to be where she is, going in for the soldiers, at the beach or coming off; ordered in while she is away, the answer says where she is and how to recall her (`src/present/channel-words.ts`).
- **10, leaving people behind.** Ordered to weigh with a boat away or men on the beach, he is told so. "Stand out to sea" from the pool had ended the night there and then, with the ship still inside the sands; it is now answered with the way out by the channel and who would be left. Outside, with the pilot still in the jolly boat, he is asked once whether to leave them.
- **11, the aim.** It no longer wants the jolly boat back for a pilot who is away in her, gives the bar's shutting in minutes within the last hour, says when she is over the bar, and on the bank that the wind blows off leaves room for the master's sail.
- **12, the entry called again and again.** Any waypoint is called once, and again only when she has been six cables from it (`src/orders/waypoints.ts`).
- **13, "she'll not lie" under the sweeps.** Mended by the coordinating session, with 6 and 7.
- **14, sail made aground.** Keeping a speed, the master leaves the sails as they are while she is on the ground (`src/crew/master.ts`).
- **15, "make sail: bare poles".** It is "take in all sail".
- **17, found on replaying the second evening: three knots too soon.** The master asked to ease her to three knots while he was still beating up to the entry. At three knots she makes hardly anything to windward against the stream: told yes, he was still beating when the light went, and at her own speed she was there at 16:04. He asks now only on the board that fetches it (`src/orders/channel.ts`, `beatingUp`). At five seeds, told yes each time he asked, she is at the entry between 16:04 and 16:14. The captain who orders three knots of himself, that far out, is still not warned.
- **16, how to get to the entry.** Once it is on the chart, the answer is the boards to it.
- **18, on the same replay: nobody said when there was water.** Told at 16:05 to stand off till a quarter past four, she stood off, and with "next" the evening went by to 16:43 and the light was gone. The pilot now says when to stand in again, in time to be at the entry with the water, and asks whether to make for it. On that evening he spoke at 16:10, and she was at the entry at 16:14.
- **19: "next" ran past the pilot's word for the helm.** Between 16:14 and 16:19 he gave a course for the marks, and one "next" went through it and put her on the sand. His word for the helm (`helm` in `findings.ts`) now stops "next", "wait" and the fast rates. In real time it is told as she runs on, as before.
- **20: "we've the light till about a quarter to five", said at 17:01.** With the light gone and the ship still outside, the aim and the first lieutenant say so, and what may be done: by the compass and the lead, or tomorrow.
- **21, the heaviest of all, and in the game from the start: a question left unanswered silenced the pilot.** The master asked whether to anchor, the captain said "next", and from then on the pilot said nothing of the marks or the bar till she struck. His word for the helm is now said over an open question, and the question stands (`stepOfficers`, `src/orders/officers.ts`).
- **22: he conned her over a bar with no water on it.** Standing in too early, she is now told so in time to turn, and to put about. He calls her in again so that she does not come too soon.
- **23: nobody said that she was in the pool,** and "next" ran her through it on to the sand beyond. The pilot says so, and asks whether to let go; with way on, that the sail should come off her first.
- **24: the pilot undid the master's three knots.** At three knots, four cables short of the pool, he would have the sail off her, and she drifted on the tide till the light was gone. He speaks of her way now only above three knots and a half; from three she brings up well enough.
- **25: "Shall we let go?" waited behind another question** ("Shall I darken ship?") while she ran through the pool. With a question open he tells it, and does not ask.

**What it comes to:** a captain who does only what the pilot tells him, with nothing but "next" between, and lies afloat ten minutes after letting go, at seeds 23, 11, 1, 5 and 8. At her own speed, four of five, let go between 16:30 and 16:35. At the master's three knots, three of five, let go between 16:38 and 16:43. Three such runs are kept as tests (`test/orders/channel-newcomer.test.ts`, "the pilot obeyed").

## What was left, and why

- **At the master's three knots the light can fail her.** Seed 11: the light went at 16:43 with her a quarter of a mile short of the pool, and she grounded at 16:49. It is the level's light and tide, which were not to be touched.
- *(Mended 2026-12-28, `BERTH_FROM` in `channel.ts`. Measured at seed 5 over eighteen berths: she drops thirty-five metres down the wind, and only one berth was foul that was not on the ground at once, thirty metres east of the line at the foot of the pool. The pilot does not say "let go" there while she has way on.)* **The pool is narrow for a ship at anchor in this wind.** At seed 5, at both paces, she let go in the middle of its length and swung on to the east bank within a few minutes, some sixty metres off the line. It is the level's ground, not to be touched here.
- *(Mended 2026-12-28: `Morning.down` and `over`.)* **The night's end has a fixed hour in it:** it tells that she sits down "at about half past eight", whatever the hour. In one replay she had been on the sand since 18:33, and it was past ten.

- **The four things under "Dull, or not to be known"** (the leadsman's repeated casts, the time told for weighing, the jolly boat offered late, and how far off the line she is by night) are with the coordinating session.
- **The cutter's first trip,** told as "back by seven o'clock", and she was back at 18:11. The estimate is the landing's, in every level.
- *(Mended 2026-12-28: `clearWay` in `beat-words.ts`.)* **"How do we beat up to the entry?"** may lay a board over the sands. It is reckoned from the wind and the stream alone, and knows nothing of the ground.
- *(Read since 2026-12-28: "send the boats", "take a fix", "send in the four", "send the cutter in again", "press her off with sail", "can we go in by night?", "how long have we till the light goes?".)* **Lines still not read:** "leave the soldiers"; "how far is it from the entry to the pool?"; "tell me when we are in the pool", which the pilot now says without being asked (23). "Tell me when the spire bears southeast half south" has the master sing out at it, once, and "turn her head out" puts the sweeps to it.
- **`./scripts/test.sh` printed "test.sh: PASSED" for a run stopped before it ended.** One such "pass" here hid a failing test. Another worker's mend, whose last line is then "test.sh: STOPPED", was staged on 2026-12-28.

## Lines not understood

- "What's our situation?"; "what should we do now?" (while "what do we do now?" was); "are we at the entry?"; "can we still go in?"; "is it too late to go in?"; "can we go in by night?"
- "South one half sbw"; "wait 28 minutes" (while "wait 28" was); "take a fix"; "do the marks stand in line?"
- "Tell me when the spire bears southeast half south", which is what the written directions ask a captain to watch for.
- "Turn her head out" and "turn her head to north by west", which are the aim's own words, and the master's.
- "Get her off", the aim's own words aground; "get us off"; "how do we get off the sand?"; "press her off with sail".
- "Send the boats", the first lieutenant's own words; "send both boats for the soldiers"; "send the cutter in again"; "send in the four"; "send the jolly boat to the bar with the pilot".
- "How far is the bar?"; "how far are we from the bar?"; "how far is it from the entry to the pool?"; "how long have we till the light goes?"; "tell me when we are in the pool".
- "Anchor in the pool" was read as "how far is the pool?", and she was not anchored.
- "Leave the soldiers" was answered "I see no soldiers hereabouts, sir. Which mark?"
- "Mark a waypoint a mile north of the entry".

## Dull, or not to be known

*All five mended, 2026-12-28, by the coordinating session: the same cast is not called over again for two minutes; weighing is told till she is a-weigh; the jolly boat is asked for half an hour sooner; the cutter's first trip is told to the quarter hour; and he says how many yards off the line she is. Found with them: "wait for it", of the friends' light, dropped the order to land the passengers, and nobody spoke of answering the light.*

- The leadsman's cast every forty-five seconds in the channel, the same one three and four times over, some forty lines on the way out.
- That weighing takes four or five minutes, and not the twelve or thirteen told, which count the anchor's being catted. It decides whether there is a last trip in it.
- That the jolly boat wants half an hour to be at the bar. The master offers her at about seven, and her light is then seen with eighteen minutes of water left; under the sweeps the way out is forty.
- That the cutter looks to be back "by seven o'clock" from the first trip. She was back at 18:11.
- How far off the line she is by night: "They both lie to larboard" is said a yard off and half a cable off.

# The second newcomer (2026-12-28)

Another agent, four evenings, offline, as main stood at 36c88c20 with everything above mended. It read nothing but the written orders, `help` and what the officers said until it had played.

## The evenings, and whether they were fun

- **Seed 11, played as well as it could: on the sand, no soldiers.** At the entry at 16:09, four minutes before the water. A yes to "I'd fill and stand off" cost the line, and the light went as she came back to it. Aground at 16:50 in the dark, kedged and floated several times, aground for the night at 18:02. The four were landed. It was tense, and the night on the sand is told well. It was also vexing, for it was the officers' advice that lost the light.
- **Seed 23, asking everything: out over the bar, 32 of the 60 brought off.** In by the marks at three knots, in the pool at 16:41, out at 19:45 by the two lights. This was real fun, and the way out by the lights is the best of the level.
- **Seed 31, careless: on the sand at 18:55,** gone in blind at five knots. The four were landed. The cutter, with sixteen soldiers in her, spent forty minutes half a cable off and never got back.
- **Seed 47, no to every offer: nobody landed.** The warnings were good, and she came off the bank. From 17:03 to 20:12 nothing happened at all.

## Mended

- **The jolly boat asked for four times after his yes.** "Shall I send her?", "The jolly boat, aye aye, sir, as soon as she has put her soldiers aboard", and a minute later "Shall I send her?".
- **"I've left off pulling her up to the line, sir. The sail's not set yet",** a second after the captain had said yes to it. The course that the master himself had advised with the weighing was given as the anchor broke out, and ended the pull. She was on the east bank in eight minutes.
- **"The cutter's trying to come back to us, sir, and has got no nearer these forty-four minutes",** the ship being on the sand. The boat was beating about in shoal water under sail. She pulls home now, as to a ship at anchor.
- **"Shall we run down to her?"**, with the ship on the sand, or fast to a kedge.
- **"What would you advise?" with the light gone** was answered with the cove: "stand in ... and lie off in about ten fathoms", which is over the sands. He speaks of the channel now, or of tomorrow. "We should darken ship before dusk" is no longer said after it.
- **The marks gone, with her in the channel, and no course given.** This was the heaviest. The pilot's last word was "steer south now, and hold them so", the tide eased, and a captain who held it went on the bank (seeds 11 and 31, in eight). The pilot now gives the course by the compass, and again as the set alters. Both now reach the pool.
- **"The white rock and the mill are in one, sir",** from the master, and in the same minute "They're opening, Captain", from the pilot. They go by one measure now. West of the line the pilot has her come back till the marks are "near one", for the west is "the side to be on".
- **The pilot silent while the marks opened for ten minutes,** until she struck. He speaks again when the sand is close.
- **"Put her about and stand out", and within a minute "Steer south by west".** He does not call her back while she is standing out. Nor does he say "she'll not win back to the line" when she is within ten metres of doing it.
- **"I'd fill and stand off", with the water four minutes away.** He lets her lie, and the pilot says when there is water, though she lies at the entry with her head in.
- **"Shoal water ahead, Captain: no more than three fathoms and a quarter, and ten yards off. I'd heave her to",** as she stood out over ground that floated her. Heaving to there would have put her on the bank.
- **"You'll have the marks through the glass",** said at the entry in the dark.
- **"There's nothing to do till their light, sir",** with her hanging to a kedge on the bank.
- **"The jolly boat bears south by east, ten yards off",** when she lay at the bar with the pilot. Hoisted out beforehand, she was in two places.
- **"She sits down in the pool", "lies to her anchor",** of a ship on the bank under sail.
- **"Until eight o'clock", of a bar that shuts at six minutes to.** It is "a little before eight o'clock".
- **Small ones:** "Are we afloat?", "No, sir: she's afloat"; "with no aboard"; the leadsman's "And a half no!"; "land the passengers from where she lies" when they had gone.
- **Lines read now:** "hold the course"; "when should we tack for the entry?"; "can we lay the entry on this tack?"; "when does the bar shut?"; "when must we be out?"; "how deep is the channel?"; "how does the tide run?"; "what are the marks?"; "ask the pilot what to do"; "what should I steer?"; "how do we go out?"; "how do we get under way?".

**The captain who does only as the pilot says,** eight games at seven seeds, at the master's three knots or at her own speed: all eight lie afloat to their anchor, where six did before (with the coordinating session's mend of where she lets go in the pool). **Whole evenings** (`scripts/channel-nights.ts out`, seeds 1 to 4, under sail and by the lights): all eight come out over the bar.

## Left, and why

- **"Take her out by the channel under the sweeps", told to a captain who is under sail.** It is the master's advice for that wind, and a test holds it.
- **"Should lift in about nine minutes", then twelve, fourteen, nineteen.** Each is true when it is said: the wind walks her up the bank as the water rises.
- **"By nine o'clock there'll be a thousand and twenty fathoms of wet sand".** It is true of this bay. "A mile" would be a better word.
- **"She's losing ground to leeward, sir",** with an offer to anchor, while the master is beating to the entry by order. The danger is true, so it was not silenced.
- **"Mr Lisle is away to land the passengers",** for the twelve minutes in which they are going down into the cutter. That is the landing's, in every level.
- **"Pull her up to the line"** is not read, though the words are the master's own; nor are "how many trips can we make?", "how long will the boats take?", "how many can the boats carry?", "heave to until there's water on the bar" and "will the wind hold?". The first and the last two want orders or answers of their own, and Jev to learn them.

## For the user

- **The good ending is one line in brackets, and the bad one a page.** Is the way out over the bar, with the soldiers aboard, to be told as the night on the sand is?
- **Three hours with nothing to decide,** for a captain who misses the light and will not say "tomorrow". Is the first lieutenant to ask again, say at six, when the friends' light has shown and she is still outside?
- **No soldier is spoken of in the endings that lose them.** Sixteen men in a cutter that did not get back are worth a sentence.
